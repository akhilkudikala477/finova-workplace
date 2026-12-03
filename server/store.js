const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'data');
const FILE = path.join(DIR, 'state.json');
let state = null, timer = null;

function save(now) {
  if (now) { try { fs.writeFileSync(FILE, JSON.stringify(state)); } catch (e) { console.error('save failed', e.message); } return; }
  clearTimeout(timer); timer = setTimeout(() => save(true), 500);
}
function load() {
  if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });
  if (fs.existsSync(FILE)) {
    try { state = JSON.parse(fs.readFileSync(FILE, 'utf8')); return state; }
    catch (e) { console.error('state.json unreadable, starting fresh'); }
  }
  state = require('./seed').fresh(); save(true); return state;
}
function reset() { state = require('./seed').fresh(); save(true); return state; }
module.exports = { get: () => state, load, save, reset, DIR };
