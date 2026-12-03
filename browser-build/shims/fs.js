// In-memory file system persisted to localStorage (so company state survives a page reload).
const mem = new Map(); const PFX = 'fw3:';
const norm = p => String(p).replace(/\/+/g, '/');
function lsGet(k) { try { return localStorage.getItem(PFX + k); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(PFX + k, v); } catch (e) {} }
module.exports = {
  preload(p, text) { mem.set(norm(p), text); },
  existsSync(p) { p = norm(p); return mem.has(p) || lsGet(p) != null; },
  readFileSync(p) { p = norm(p); if (mem.has(p)) return mem.get(p); const v = lsGet(p); if (v == null) { const e = new Error('ENOENT: ' + p); e.code = 'ENOENT'; throw e; } return v; },
  writeFileSync(p, d) { p = norm(p); const s = typeof d === 'string' ? d : String(d); mem.set(p, s); if (!/hidden\//.test(p)) lsSet(p, s); },
  mkdirSync() {}, readdirSync() { return []; }, unlinkSync(p) { try { localStorage.removeItem(PFX + norm(p)); } catch (e) {} mem.delete(norm(p)); }
};
