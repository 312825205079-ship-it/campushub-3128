const fs = require('fs');
const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
const raw = (process.env.APP_URL || cfg.server.url || '').trim().replace(/\/+$/, '');
let url;
try { url = new URL(raw); } catch { console.error('Set APP_URL to your deployed HTTPS address.'); process.exit(1); }
if (url.protocol !== 'https:' || url.hostname === 'YOUR-APP.onrender.com' || /YOUR-APP/i.test(url.hostname)) {
  console.error('Set APP_URL to your deployed HTTPS address.'); process.exit(1);
}
cfg.server.url = raw;
fs.writeFileSync('capacitor.config.json', JSON.stringify(cfg, null, 2) + '\n');
const html = fs.readFileSync('www/index.html', 'utf8');
const escaped = raw.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
fs.writeFileSync('www/index.html', html.replace(/href="[^"]*"/, 'href="' + escaped + '"'));
console.log('CampusHub Android address: ' + raw);
