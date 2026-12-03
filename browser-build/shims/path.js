function join(...a) { const out = []; a.join('/').split('/').forEach(s => { if (s === '..') out.pop(); else if (s && s !== '.') out.push(s); }); return '/' + out.join('/'); }
module.exports = { join, resolve: join, dirname: p => p.replace(/\/[^/]*$/, '') || '/', basename: p => p.split('/').pop(), sep: '/' };
