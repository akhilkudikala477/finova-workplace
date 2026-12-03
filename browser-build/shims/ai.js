// Optional live AI for the bots, through the page's "sample" capability (set from the Coach > Settings click).
const usage = { calls: 0, inChars: 0, outChars: 0, errors: 0, lastError: null };
const hasKey = () => typeof window !== 'undefined' && !!window.__sample;
async function ask(system, messages, maxTokens) {
  if (!hasKey()) return null; usage.calls++;
  const convo = messages.map(m => ({ role: m.role, content: m.content }));
  convo[0] = { role: 'user', content: 'INSTRUCTIONS (follow exactly, reply with only the message text):\n' + system + '\n\n---\n' + convo[0].content };
  usage.inChars += system.length + messages.reduce((s, m) => s + m.content.length, 0);
  try { const r = await window.__sample(convo.length === 1 ? convo[0].content : convo, { modelTier: 'quick', cache: false }); const t = String(r.text || '').trim(); if (t) { usage.outChars += t.length; return t; } usage.errors++; return null; }
  catch (e) { usage.errors++; usage.lastError = (e && e.message) || String(e); if (e && e.code === 'not_granted') window.__sample = null; return null; }
}
module.exports = { ask, hasKey, cost: () => ({ ...usage, approxUSD: 0, hasKey: hasKey() }) };
