# PromoFlow

PromoFlow is a lightweight, browser-native automation tool for sending promotional messages via WhatsApp Web and SMTP Email. It features a premium **White Neumorphic** design and prioritizes account safety through human-in-the-loop automation.

## Features
- **CSV Contact Management**: Upload and store contacts locally in a SQLite database.
- **Dynamic Campaigns**: Create templates with personalizable variables like `{{name}}`.
- **WhatsApp Web Integration**: Generates `wa.me` links to automate queue management without the risk of API bans.
- **SMTP Email Automation**: Send bulk emails directly from your own mail server.
- **Smart Send Mode**: Auto-advances the queue with randomized delays to mimic human behavior.
- **Dashboard**: Track your campaign progress and delivery stats.

## Setup Instructions

### Prerequisites
- Node.js installed on your machine.

### 1. Server Setup
1. Navigate to the `server` directory.
2. Run `npm install`.
3. Start the server: `npm start`.
   - The server runs on `http://localhost:3001`.

### 2. Frontend Setup
1. Navigate to the `client` directory.
2. Run `npm install`.
3. Start the app: `npm run dev`.
   - Open your browser to the URL provided (typically `http://localhost:5173`).

### 3. Using PromoFlow
1. **Import Contacts**: Go to the **Contacts** tab and upload a CSV. The CSV should have headers like `name`, `phone`, `email`.
2. **Setup Email**: If using email, go to **Settings** and enter your SMTP details.
3. **Create Campaign**: Go to **Campaigns**, click "New Campaign", and write your template.
4. **Launch**: Click "Start Campaign" and use the "Smart Send" or manual controls to message your contacts.

## Design
The app uses a **White Neumorphic** design system, providing a clean, tactile, and modern interface with soft shadows and subtle depth.
