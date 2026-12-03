const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'data');
['state.json', 'finova.json'].forEach(f => { try { fs.unlinkSync(path.join(dir, f)); console.log('removed', f); } catch (e) {} });
console.log('World reset to Day 1. Start again with: npm start');
