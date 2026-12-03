const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'data'), out = path.join(__dirname, '..', 'backups', new Date().toISOString().replace(/[:.]/g, '-'));
fs.mkdirSync(out, { recursive: true });
['state.json', 'finova.json'].forEach(f => { const p = path.join(dir, f); if (fs.existsSync(p)) fs.copyFileSync(p, path.join(out, f)); });
console.log('Backup saved to', out);
