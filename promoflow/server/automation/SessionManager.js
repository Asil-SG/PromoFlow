import puppeteer from 'puppeteer';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSIONS_DIR = path.join(__dirname, '..', 'sessions');

if (!fs.existsSync(SESSIONS_DIR)) {
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
}

class SessionManager {
  constructor() {
    this.activeBrowsers = new Map();
  }

  async createNewSession() {
    const sessionId = uuidv4();
    const sessionPath = path.join(SESSIONS_DIR, sessionId);
    
    const browser = await puppeteer.launch({
      headless: false, // Must be visible for QR scan
      userDataDir: sessionPath,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.goto('https://web.whatsapp.com', { waitUntil: 'networkidle2' });

    this.activeBrowsers.set(sessionPath, browser);
    
    return { sessionId, sessionPath, browser };
  }

  async closeSessionByPath(sessionPath) {
    const browser = this.activeBrowsers.get(sessionPath);
    if (browser) {
      await browser.close();
      this.activeBrowsers.delete(sessionPath);
    }
  }

  async checkSessionStatus(sessionPath) {
    // Ensure any existing browser with this path is closed first
    await this.closeSessionByPath(sessionPath);
    
    const browser = await puppeteer.launch({
      headless: false,
      userDataDir: sessionPath,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    try {
      const page = await browser.newPage();
      await page.goto('https://web.whatsapp.com', { waitUntil: 'networkidle2', timeout: 30000 });
      
      // Wait a bit to see if we are logged in
      const isLoggedIn = await page.evaluate(() => {
        return !!document.querySelector('canvas[aria-label="Scan me!"]') === false;
      });

      await browser.close();
      return isLoggedIn ? 'active' : 'disconnected';
    } catch (err) {
      await browser.close();
      return 'disconnected';
    }
  }
}

export default new SessionManager();
