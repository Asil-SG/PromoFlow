import puppeteer from 'puppeteer';
import { parseSpinSyntax, getRandomDelay, sleep } from './Utils.js';
import db from '../db.js';

class AutomationEngine {
  constructor() {
    this.activeWorkers = new Map(); // campaignId -> Set of browser instances
    this.isRunning = false;
    
    // Clear any stale pending logs from previous crashes
    try {
      db.prepare("DELETE FROM campaign_logs WHERE status = 'pending'").run();
    } catch (e) {
      console.error('Failed to clear pending logs:', e);
    }
  }

  async sendToContact(page, contact, template, campaignId) {
    try {
      const message = parseSpinSyntax(template.replace(/{{name}}/g, contact.name || ''));
      const encodedMsg = encodeURIComponent(message);
      const url = `https://web.whatsapp.com/send?phone=${contact.phone}&text=${encodedMsg}`;

      await page.goto(url, { waitUntil: 'networkidle2', timeout: 60000 });

      // Wait for the send button to appear (DOM based)
      // More robust selector including common WhatsApp variations
      const sendButtonSelector = 'span[data-icon="send"], button[aria-label="Send"], span[data-testid="send"], button[data-testid="compose-btn-send"]';
      await page.waitForSelector(sendButtonSelector, { timeout: 60000 });
      
      // Add a small human-like delay before clicking
      await sleep(getRandomDelay(2, 4));
      
      await page.click(sendButtonSelector);
      await page.keyboard.press('Enter'); // Backup
      
      await sleep(4000); // Wait for send to process

      // Log success
      db.prepare(`
        INSERT INTO campaign_logs (campaign_id, contact_id, channel, status, sent_at)
        VALUES (?, ?, 'whatsapp', 'sent', CURRENT_TIMESTAMP)
      `).run(campaignId, contact.id);

      return true;
    } catch (err) {
      console.error(`Failed to send to ${contact.phone}:`, err);
      db.prepare(`
        INSERT INTO campaign_logs (campaign_id, contact_id, channel, status, error_message, sent_at)
        VALUES (?, ?, 'whatsapp', 'failed', ?, CURRENT_TIMESTAMP)
      `).run(campaignId, contact.id, err.message);
      return false;
    }
  }

  async processCampaign(campaignId) {
    if (this.activeWorkers.has(campaignId)) {
      console.log(`Campaign ${campaignId} is already running.`);
      return;
    }
    
    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    if (!campaign) return;

    // Get active accounts
    const accounts = db.prepare("SELECT * FROM accounts WHERE status = 'active'").all();
    if (accounts.length === 0) {
      console.error('No active accounts found for automation');
      return;
    }

    // Mark campaign as active
    db.prepare("UPDATE campaigns SET status = 'active' WHERE id = ?").run(campaignId);

    const workers = new Set();
    this.activeWorkers.set(campaignId, workers);

    // Launch one browser per account
    for (const account of accounts) {
      const browser = await puppeteer.launch({
        headless: false,
        userDataDir: account.session_path,
        defaultViewport: null,
        args: ['--no-sandbox', '--disable-setuid-sandbox', '--start-maximized']
      });
      workers.add(browser);

      // Start worker thread (non-blocking)
      this.runWorker(browser, account, campaignId, campaign.template).catch(console.error);
    }
  }

  async runWorker(browser, account, campaignId, template) {
    const pages = await browser.pages();
    const page = pages.length > 0 ? pages[0] : await browser.newPage();
    
    while (true) {
      // Find next pending contact for this campaign
      const contact = db.prepare(`
        SELECT * FROM contacts 
        WHERE id NOT IN (SELECT contact_id FROM campaign_logs WHERE campaign_id = ?)
        LIMIT 1
      `).get(campaignId);

      if (!contact) break;

      // Log that we are attempting this contact (prevent other workers from picking it up)
      // We use a temporary log entry or a better queue system. 
      // For now, let's use a transaction-like check.
      try {
        db.prepare(`
          INSERT INTO campaign_logs (campaign_id, contact_id, channel, status, sent_at)
          VALUES (?, ?, 'whatsapp', 'pending', CURRENT_TIMESTAMP)
        `).run(campaignId, contact.id);
      } catch (e) {
        // Someone else picked it up
        continue;
      }

      const success = await this.sendToContact(page, contact, template, campaignId);
      
      // Cleanup the 'pending' log
      db.prepare(`DELETE FROM campaign_logs WHERE campaign_id = ? AND contact_id = ? AND status = 'pending'`).run(campaignId, contact.id);

      // Random delay before next
      await sleep(getRandomDelay(5, 15));
      
      // Long pause every 15 messages
      const count = db.prepare("SELECT COUNT(*) as count FROM campaign_logs WHERE campaign_id = ? AND status = 'sent'").get(campaignId).count;
      if (count > 0 && count % 15 === 0) {
        console.log('Taking a long break...');
        await sleep(getRandomDelay(60, 120));
      }
    }

    await browser.close();
  }

  async stopCampaign(campaignId) {
    const cluster = this.activeWorkers.get(campaignId);
    if (cluster) {
      try {
        await cluster.idle();
        await cluster.close();
      } catch (e) {
        console.error('Error closing cluster:', e);
      }
      this.activeWorkers.delete(campaignId);
    }
    try {
      db.prepare("UPDATE campaigns SET status = 'paused' WHERE id = ?").run(campaignId);
    } catch (e) {
      console.error('Error updating campaign status:', e);
    }
  }
}

export default new AutomationEngine();
