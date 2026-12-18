const fs = require('fs');
const url = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
if (!/^https:\/\/.+/.test(url)) {
  console.error('APP_URL must be an https link, for example https://campushub.onrender.com');
  process.exit(1);
}
const cfg = JSON.parse(fs.readFileSync('capacitor.config.json', 'utf8'));
cfg.server.url = url;
fs.writeFileSync('capacitor.config.json', JSON.stringify(cfg, null, 2));
console.log('Capacitor server url set to ' + url);
