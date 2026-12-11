#!/usr/bin/env node
/**
 * Send Bark push + update progress
 * Reads output.json, sends to Bark with GitHub Pages link, updates progress.json
 */
const fs = require('fs');
const https = require('https');

const BARK_KEY = process.env.BARK_KEY;
const PAGES_URL = 'https://388944-code.github.io/c1-pus/';

async function main() {
  // 1. Read output
  const j = JSON.parse(fs.readFileSync('output.json', 'utf8'));
  const title = 'C1 Day ' + j.currentDay + ' \u00b7 ' + j.unitEmoji + ' ' + j.unitTitle;
  const body = j.plainText + '\n\n📱 Tap to open: ' + PAGES_URL;
  console.log('Title:', title);
  console.log('Body length:', body.length, 'chars');
  console.log('Link:', PAGES_URL);

  // 2. Send Bark — with url field so tap opens learning page
  if (BARK_KEY) {
    await new Promise((resolve, reject) => {
      const data = JSON.stringify({
        title, body,
        group: 'C1 Navigator',
        url: PAGES_URL,
        sound: 'alarm'
      });
      const req = https.request({
        hostname: 'api.day.app',
        path: '/' + BARK_KEY,
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) }
      }, res => {
        let resp = '';
        res.on('data', c => resp += c);
        res.on('end', () => {
          console.log('Bark:', res.statusCode, resp);
          if (res.statusCode !== 200) reject(new Error('Bark ' + res.statusCode));
          else resolve();
        });
      });
      req.on('error', reject);
      req.write(data);
      req.end();
    });
  } else {
    console.log('No BARK_KEY, skipping push');
  }

  // 3. Update progress
  try {
    const p = JSON.parse(fs.readFileSync('progress.json', 'utf8'));
    const days = Math.floor((new Date() - new Date(p.startDate)) / 86400000);
    p.currentDay = days + 1;
    fs.writeFileSync('progress.json', JSON.stringify(p, null, 2));
    console.log('Progress updated to Day', p.currentDay);
  } catch (e) {
    console.log('Progress update skipped:', e.message);
  }

  console.log('Done!');
}

main().catch(e => { console.error(e); process.exit(1); });
