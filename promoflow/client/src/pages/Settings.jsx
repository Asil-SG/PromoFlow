import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Save, ShieldCheck } from 'lucide-react';

const Settings = () => {
  const [smtp, setSmtp] = useState({
    smtp_host: '',
    smtp_port: '465',
    smtp_user: '',
    smtp_pass: '',
    smtp_from: ''
  });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const res = await axios.get('http://localhost:3001/api/email/settings');
      if (res.data.host) {
        setSmtp({
          smtp_host: res.data.host,
          smtp_port: res.data.port,
          smtp_user: res.data.user,
          smtp_pass: res.data.pass,
          smtp_from: res.data.from
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axios.post('http://localhost:3001/api/email/settings', smtp);
      setMessage('Settings saved successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      alert('Error saving settings');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="animate-fade">
      <h1>Settings</h1>
      
      <div className="neu-flat animate-fade" style={{ padding: '40px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <ShieldCheck style={{ color: 'var(--primary)' }} />
          SMTP Email Configuration
        </h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '30px' }}>
          Configure your SMTP server to send promotional emails to your contacts.
        </p>

        <form onSubmit={handleSave}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px', marginBottom: '30px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>SMTP Host</label>
              <input 
                type="text" 
                className="neu-input" 
                placeholder="smtp.gmail.com" 
                value={smtp.smtp_host}
                onChange={(e) => setSmtp({...smtp, smtp_host: e.target.value})}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>SMTP Port</label>
              <input 
                type="text" 
                className="neu-input" 
                placeholder="465" 
                value={smtp.smtp_port}
                onChange={(e) => setSmtp({...smtp, smtp_port: e.target.value})}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>SMTP User (Username/Email)</label>
              <input 
                type="text" 
                className="neu-input" 
                placeholder="user@example.com" 
                value={smtp.smtp_user}
                onChange={(e) => setSmtp({...smtp, smtp_user: e.target.value})}
                required
              />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>SMTP Password / App Password</label>
              <input 
                type="password" 
                className="neu-input" 
                value={smtp.smtp_pass}
                onChange={(e) => setSmtp({...smtp, smtp_pass: e.target.value})}
                required
              />
            </div>
            <div style={{ gridColumn: '1 / span 2' }}>
              <label style={{ display: 'block', marginBottom: '10px', fontSize: '0.9rem', fontWeight: 600 }}>Sender Email (From)</label>
              <input 
                type="text" 
                className="neu-input" 
                placeholder="PromoFlow <noreply@example.com>" 
                value={smtp.smtp_from}
                onChange={(e) => setSmtp({...smtp, smtp_from: e.target.value})}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button type="submit" className="neu-button primary" disabled={loading}>
              <Save size={18} />
              <span>{loading ? 'Saving...' : 'Save Settings'}</span>
            </button>
            {message && <span style={{ color: 'var(--success)', fontWeight: 600 }}>{message}</span>}
          </div>
        </form>
      </div>

      <div className="neu-flat" style={{ marginTop: '40px', padding: '30px' }}>
        <h3>Gmail Note</h3>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', marginTop: '10px' }}>
          If using Gmail, use an **App Password**. Enable 2FA in your Google Account settings, search for "App Passwords", and generate one for "Mail". Use `smtp.gmail.com` and port `465`.
        </p>
      </div>
    </div>
  );
};

export default Settings;
