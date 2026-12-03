// Optional live AI for the bots. Works only if ANTHROPIC_API_KEY is set (in .env). No SDK needed.
const fs = require('fs');
const path = require('path');
(function loadEnv() {
  try {
    const f = path.join(__dirname, '..', '.env');
    if (!fs.existsSync(f)) return;
    fs.readFileSync(f, 'utf8').split(/\r?\n/).forEach(l => {
      const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    });
  } catch (e) {}
})();

const usage = { calls: 0, inChars: 0, outChars: 0, errors: 0, lastError: null };
const hasKey = () => !!process.env.ANTHROPIC_API_KEY;

async function ask(system, messages, maxTokens) {
  if (!hasKey()) return null;
  usage.calls++;
  usage.inChars += system.length + messages.reduce((s, m) => s + m.content.length, 0);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5', max_tokens: maxTokens || 220, system, messages })
    });
    const j = await r.json();
    if (j && j.content && j.content[0] && j.content[0].text) { const t = j.content[0].text.trim(); usage.outChars += t.length; return t; }
    usage.errors++; usage.lastError = (j && j.error && j.error.message) || 'empty response'; return null;
  } catch (e) { usage.errors++; usage.lastError = e.message; return null; }
}
// very rough estimate: 4 chars ~ 1 token, haiku-class pricing ~ $1/M in, $5/M out
const cost = () => ({ ...usage, approxUSD: +((usage.inChars / 4) / 1e6 * 1 + (usage.outChars / 4) / 1e6 * 5).toFixed(4), hasKey: hasKey() });
module.exports = { ask, hasKey, cost };
