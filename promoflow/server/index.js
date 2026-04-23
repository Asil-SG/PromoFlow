import express from 'express';
import cors from 'cors';
import multer from 'multer';
import csv from 'csv-parser';
import stream from 'stream';
import nodemailer from 'nodemailer';
import db from './db.js';
import sessionManager from './automation/SessionManager.js';
import engine from './automation/Engine.js';

const app = express();
const port = 3001;

app.use(cors());
app.use(express.json());

const upload = multer({ storage: multer.memoryStorage() });

// --- Contacts API ---

app.post('/api/contacts/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const results = [];
  const bufferStream = new stream.PassThrough();
  bufferStream.end(req.file.buffer);

  bufferStream
    .pipe(csv())
    .on('data', (data) => {
      // Only push if at least one of the primary fields has a value
      const hasValue = Object.values(data).some(val => val && val.toString().trim() !== '');
      if (hasValue) {
        results.push(data);
      }
    })
    .on('end', () => {
      try {
        const insert = db.prepare('INSERT INTO contacts (name, phone, email, tags, custom_fields) VALUES (?, ?, ?, ?, ?)');
        const transaction = db.transaction((contacts) => {
          for (const contact of contacts) {
            const { name, phone, email, tags, ...custom } = contact;
            insert.run(name || '', phone || '', email || '', tags || '', JSON.stringify(custom));
          }
        });

        transaction(results);
        res.json({ message: `Successfully imported ${results.length} contacts` });
      } catch (err) {
        console.error('Upload processing error:', err);
        res.status(500).json({ error: 'Failed to process CSV data' });
      }
    })
    .on('error', (err) => {
      console.error('CSV stream error:', err);
      res.status(500).json({ error: 'Failed to read CSV file' });
    });
});

app.get('/api/contacts', (req, res) => {
  const contacts = db.prepare('SELECT * FROM contacts ORDER BY id DESC').all();
  res.json(contacts.map(c => ({ ...c, custom_fields: JSON.parse(c.custom_fields || '{}') })));
});

app.put('/api/contacts/:id', (req, res) => {
  const { id } = req.params;
  const { name, phone, email, tags } = req.body;
  console.log(`Updating contact ${id} with:`, req.body);
  try {
    const result = db.prepare('UPDATE contacts SET name = ?, phone = ?, email = ?, tags = ? WHERE id = ?')
      .run(name || '', phone || '', email || '', tags || '', id);
    console.log('Update result:', result);
    if (result.changes === 0) {
      console.warn(`No contact found with ID ${id}`);
      return res.status(404).json({ error: 'Contact not found' });
    }
    res.json({ success: true });
  } catch (err) {
    console.error('Contact update error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/contacts/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM contacts WHERE id = ?').run(id);
  res.json({ success: true });
});

// --- Campaigns API ---

app.post('/api/campaigns', (req, res) => {
  const { name, template, attachments, channels, mode } = req.body;
  const info = db.prepare('INSERT INTO campaigns (name, template, attachments, channels, mode) VALUES (?, ?, ?, ?, ?)')
    .run(name, template, attachments, channels, mode || 'SAFE');
  res.json({ id: info.lastInsertRowid });
});

app.get('/api/campaigns', (req, res) => {
  const campaigns = db.prepare('SELECT * FROM campaigns ORDER BY id DESC').all();
  res.json(campaigns);
});

app.put('/api/campaigns/:id', (req, res) => {
  const { id } = req.params;
  const { name, template, channels, mode } = req.body;
  db.prepare('UPDATE campaigns SET name = ?, template = ?, channels = ?, mode = ? WHERE id = ?')
    .run(name, template, channels, mode, id);
  res.json({ success: true });
});

app.delete('/api/campaigns/:id', async (req, res) => {
  const { id } = req.params;
  try {
    // Stop campaign if it is running - now awaited correctly
    await engine.stopCampaign(id);
    
    // Delete logs first to maintain integrity
    db.prepare('DELETE FROM campaign_logs WHERE campaign_id = ?').run(id);
    db.prepare('DELETE FROM campaigns WHERE id = ?').run(id);
    res.json({ success: true });
  } catch (err) {
    console.error('Campaign delete error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/campaigns/:id/queue', (req, res) => {
  const { id } = req.params;
  const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  // Get logs to see who was already sent
  const logs = db.prepare('SELECT contact_id, status FROM campaign_logs WHERE campaign_id = ?').all(id);
  const sentContactIds = new Set(logs.filter(l => l.status === 'sent').map(l => l.contact_id));

  const contacts = db.prepare('SELECT * FROM contacts').all();
  const queue = contacts.map(c => ({
    ...c,
    custom_fields: JSON.parse(c.custom_fields || '{}'),
    status: sentContactIds.has(c.id) ? 'sent' : 'pending'
  }));

  res.json({ campaign, queue });
});

app.post('/api/campaigns/:id/log', (req, res) => {
  const { id: campaign_id } = req.params;
  const { contact_id, channel, status, error_message } = req.body;
  
  db.prepare(`
    INSERT INTO campaign_logs (campaign_id, contact_id, channel, status, error_message, sent_at)
    VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
  `).run(campaign_id, contact_id, channel, status, error_message || null);
  
  res.json({ success: true });
});

app.post('/api/campaigns/:id/start-aggressive', async (req, res) => {
  const { id } = req.params;
  // This is non-blocking
  engine.processCampaign(id).catch(console.error);
  res.json({ success: true, message: 'Aggressive campaign started in background' });
});

// --- Accounts API ---

app.get('/api/accounts', (req, res) => {
  const accounts = db.prepare('SELECT * FROM accounts ORDER BY id DESC').all();
  res.json(accounts);
});

app.post('/api/accounts', (req, res) => {
  const { name, phone } = req.body;
  const info = db.prepare('INSERT INTO accounts (name, phone) VALUES (?, ?)').run(name, phone);
  res.json({ id: info.lastInsertRowid });
});

app.post('/api/accounts/:id/auth', async (req, res) => {
  const { id } = req.params;
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
  
  try {
    const { sessionId, sessionPath } = await sessionManager.createNewSession();
    db.prepare('UPDATE accounts SET session_path = ?, status = ? WHERE id = ?')
      .run(sessionPath, 'authenticating', id);
    
    // We'll keep the browser open for the user to scan. 
    // They should click a "Done" button in UI when finished.
    res.json({ success: true, sessionId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/accounts/:id/confirm-auth', async (req, res) => {
  const { id } = req.params;
  const account = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id);
  
  // Close the authentication browser and check status
  const status = await sessionManager.checkSessionStatus(account.session_path);
  db.prepare('UPDATE accounts SET status = ? WHERE id = ?').run(status, id);
  
  res.json({ status });
});

app.delete('/api/accounts/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM accounts WHERE id = ?').run(id);
  res.json({ success: true });
});

// --- Email API ---

app.post('/api/email/settings', (req, res) => {
  const { smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from } = req.body;
  db.prepare('REPLACE INTO settings (key, value) VALUES (?, ?)').run('smtp', JSON.stringify({
    host: smtp_host,
    port: smtp_port,
    user: smtp_user,
    pass: smtp_pass,
    from: smtp_from
  }));
  res.json({ success: true });
});

app.get('/api/email/settings', (req, res) => {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp');
  res.json(row ? JSON.parse(row.value) : {});
});

app.post('/api/email/send', async (req, res) => {
  const { campaign_id, contact_id, to, subject, html } = req.body;
  
  const smtpRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp');
  if (!smtpRow) return res.status(400).json({ error: 'SMTP settings not configured' });
  const smtp = JSON.parse(smtpRow.value);

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: Number(smtp.port),
    secure: Number(smtp.port) === 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass
    }
  });

  try {
    await transporter.sendMail({
      from: smtp.from,
      to,
      subject,
      html
    });

    db.prepare(`
      INSERT INTO campaign_logs (campaign_id, contact_id, channel, status, sent_at)
      VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
    `).run(campaign_id, contact_id, 'email', 'sent');

    res.json({ success: true });
  } catch (error) {
    console.error('Email error:', error);
    res.status(500).json({ error: error.message });
  }
});

// --- Dedicated Email API ---

app.get('/api/email/groups', (req, res) => {
  const groups = db.prepare(`
    SELECT g.*, COUNT(c.id) as contact_count 
    FROM email_groups g 
    LEFT JOIN email_contacts c ON g.id = c.group_id 
    GROUP BY g.id ORDER BY g.id DESC
  `).all();
  res.json(groups);
});

app.post('/api/email/groups', (req, res) => {
  const { name } = req.body;
  const info = db.prepare('INSERT INTO email_groups (name) VALUES (?)').run(name);
  res.json({ id: info.lastInsertRowid });
});

app.delete('/api/email/groups/:id', (req, res) => {
  const { id } = req.params;
  db.prepare('DELETE FROM email_contacts WHERE group_id = ?').run(id);
  db.prepare('DELETE FROM email_groups WHERE id = ?').run(id);
  res.json({ success: true });
});

app.post('/api/email/groups/:id/upload', upload.single('file'), (req, res) => {
  const groupId = req.params.id;
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

  const results = [];
  const bufferStream = new stream.PassThrough();
  bufferStream.end(req.file.buffer);

  bufferStream
    .pipe(csv())
    .on('data', (data) => {
      if (data.email && data.email.trim() !== '') {
        results.push(data);
      }
    })
    .on('end', () => {
      try {
        const insert = db.prepare('INSERT INTO email_contacts (group_id, email, name, custom_fields) VALUES (?, ?, ?, ?)');
        const transaction = db.transaction((contacts) => {
          for (const contact of contacts) {
            const { email, name, ...custom } = contact;
            insert.run(groupId, email.trim(), name || '', JSON.stringify(custom));
          }
        });

        transaction(results);
        res.json({ message: `Successfully imported ${results.length} contacts to group` });
      } catch (err) {
        console.error('Upload processing error:', err);
        res.status(500).json({ error: 'Failed to process CSV data' });
      }
    })
    .on('error', (err) => {
      console.error('CSV stream error:', err);
      res.status(500).json({ error: 'Failed to read CSV file' });
    });
});

app.get('/api/email/groups/:id/contacts', (req, res) => {
  const { id } = req.params;
  const contacts = db.prepare('SELECT * FROM email_contacts WHERE group_id = ?').all(id);
  res.json(contacts.map(c => ({ ...c, custom_fields: JSON.parse(c.custom_fields || '{}') })));
});

// File upload for attachments
const attachmentUpload = multer({ 
  dest: 'uploads/',
  limits: { fileSize: 25 * 1024 * 1024 } // 25MB limit
});

app.post('/api/email/campaigns', attachmentUpload.array('attachments', 5), (req, res) => {
  const { subject, body, group_id } = req.body;
  const attachments = req.files ? req.files.map(f => ({
    filename: f.originalname,
    path: f.path,
    mimetype: f.mimetype
  })) : [];
  
  const info = db.prepare('INSERT INTO email_campaigns (subject, body, group_id, attachments) VALUES (?, ?, ?, ?)')
    .run(subject, body, group_id, JSON.stringify(attachments));
  res.json({ id: info.lastInsertRowid });
});

app.get('/api/email/campaigns', (req, res) => {
  const campaigns = db.prepare(`
    SELECT c.*, g.name as group_name 
    FROM email_campaigns c 
    LEFT JOIN email_groups g ON c.group_id = g.id 
    ORDER BY c.id DESC
  `).all();
  res.json(campaigns.map(c => ({ ...c, attachments: JSON.parse(c.attachments || '[]') })));
});

app.post('/api/email/campaigns/:id/send', async (req, res) => {
  const { id } = req.params;
  
  const campaign = db.prepare('SELECT * FROM email_campaigns WHERE id = ?').get(id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  
  const contacts = db.prepare('SELECT * FROM email_contacts WHERE group_id = ?').all(campaign.group_id);
  
  const smtpRow = db.prepare('SELECT value FROM settings WHERE key = ?').get('smtp');
  if (!smtpRow) return res.status(400).json({ error: 'SMTP settings not configured' });
  const smtp = JSON.parse(smtpRow.value);

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: Number(smtp.port),
    secure: Number(smtp.port) === 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass
    }
  });

  const attachments = JSON.parse(campaign.attachments || '[]');

  db.prepare('UPDATE email_campaigns SET status = ? WHERE id = ?').run('sending', id);

  // Send asynchronously
  (async () => {
    let sentCount = 0;
    let failCount = 0;
    for (const contact of contacts) {
      try {
        let personalizedBody = campaign.body || '';
        personalizedBody = personalizedBody.replace(/{{name}}/g, contact.name || '');
        personalizedBody = personalizedBody.replace(/{{email}}/g, contact.email || '');
        
        const customFields = JSON.parse(contact.custom_fields || '{}');
        for (const [key, value] of Object.entries(customFields)) {
          const regex = new RegExp(`{{${key}}}`, 'g');
          personalizedBody = personalizedBody.replace(regex, value || '');
        }

        await transporter.sendMail({
          from: smtp.from,
          to: contact.email,
          subject: campaign.subject,
          html: personalizedBody,
          attachments: attachments.map(a => ({
            filename: a.filename,
            path: a.path,
            contentType: a.mimetype
          }))
        });
        
        db.prepare('INSERT INTO email_logs (campaign_id, contact_id, status) VALUES (?, ?, ?)').run(id, contact.id, 'sent');

        // Add artificial delay to avoid rate limiting
        await new Promise(r => setTimeout(r, 1000));
        sentCount++;
      } catch (err) {
        console.error(`Failed to send to ${contact.email}:`, err);
        db.prepare('INSERT INTO email_logs (campaign_id, contact_id, status, error_message) VALUES (?, ?, ?, ?)').run(id, contact.id, 'failed', err.message);
        failCount++;
      }
    }
    db.prepare('UPDATE email_campaigns SET status = ? WHERE id = ?').run('completed', id);
    console.log(`Email campaign ${id} completed. Sent: ${sentCount}, Failed: ${failCount}`);
  })();

  res.json({ success: true, message: 'Campaign sending started in background' });
});

app.get('/api/email/campaigns/:id/logs', (req, res) => {
  const { id } = req.params;
  const logs = db.prepare(`
    SELECT l.*, c.email, c.name 
    FROM email_logs l
    JOIN email_contacts c ON l.contact_id = c.id
    WHERE l.campaign_id = ?
    ORDER BY l.sent_at DESC
  `).all(id);
  res.json(logs);
});

// --- Stats API ---

app.get('/api/stats', (req, res) => {
  const totalContacts = db.prepare('SELECT COUNT(*) as count FROM contacts').get().count;
  const totalCampaigns = db.prepare('SELECT COUNT(*) as count FROM campaigns').get().count;
  const totalSent = db.prepare("SELECT COUNT(*) as count FROM campaign_logs WHERE status = 'sent'").get().count;
  
  // Recent activity (last 10 logs)
  const recentActivity = db.prepare(`
    SELECT l.*, c.name as campaign_name, con.name as contact_name 
    FROM campaign_logs l
    JOIN campaigns c ON l.campaign_id = c.id
    JOIN contacts con ON l.contact_id = con.id
    ORDER BY l.sent_at DESC
    LIMIT 10
  `).all();
  
  res.json({ totalContacts, totalCampaigns, totalSent, recentActivity });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
