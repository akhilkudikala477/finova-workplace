// Minimal Buffer: only what the demo JWT code needs.
function b64uToBytes(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const bin = atob(s); return Uint8Array.from(bin, c => c.charCodeAt(0)); }
function mk(bytes) { return { bytes, toString(enc) { if (enc === 'base64url' || enc === 'base64') { const s = btoa(String.fromCharCode(...bytes)); return enc === 'base64url' ? s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : s; } return new TextDecoder().decode(bytes); } }; }
globalThis.Buffer = { from(x, enc) { if (typeof x === 'string' && (enc === 'base64url' || enc === 'base64')) return mk(b64uToBytes(x)); return mk(typeof x === 'string' ? new TextEncoder().encode(x) : new Uint8Array(x)); } };
globalThis.process = globalThis.process || { env: {} };
