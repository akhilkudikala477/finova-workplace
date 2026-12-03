const fs = require('fs'), path = require('path');
const SRC = path.resolve(__dirname, '../public'), OUT = path.join(__dirname, 'dist');
const rd = p => fs.readFileSync(p, 'utf8');
function must(s, a, b, label) { if (!s.includes(a)) throw new Error('missing: ' + label); return s.split(a).join(b); }
let js = ['core', 'chat', 'mail', 'meet', 'board', 'tools', 'misc'].map(n => rd(path.join(SRC, 'js', n + '.js'))).join('\n;\n');
js = js.replace(/confirm\(/g, 'await askOk(');
// finova iframe + toolbar
js = must(js, 'src="/finova/"', 'data-fin="1"', 'iframe src');
js = must(js, `$('#fOut', el).onclick = () => window.open('/finova/'); $('#fAdm', el).onclick = () => window.open('/finova/admin.html'); $('#fSw', el).onclick = () => window.open('/finova-api/swagger'); $('#fRl', el).onclick = () => { $('#fF', el).src = '/finova/'; };`,
  `const load = () => { $('#fF', el).srcdoc = A.finovaHtml(false); }; load(); $('#fOut', el).style.display = 'none'; $('#fAdm', el).onclick = () => A.page('Finova Admin', A.finovaHtml(true)); $('#fSw', el).onclick = () => A.apiDocs(); $('#fRl', el).onclick = load;`, 'finova toolbar');
js = must(js, 'Swagger ↗', 'API docs', 'swagger label'); js = must(js, 'Admin ↗', 'Admin', 'admin label');
js = must(js, `<a href="/api/coach/export"><button class="sec">/export portfolio</button></a>`, `<button class="sec" id="cX">/export portfolio</button>`, 'export link');
js = must(js, `$('#cV', el).onclick =`, `$('#cX', el).onclick = async () => { const t = await fetch('/api/coach/export').then(r => r.text()); A.downloadText('qa-portfolio.md', t); };\n    $('#cV', el).onclick =`, 'export handler');
js = must(js, `A.settings.botMode = e.target.value; await api(`, `A.settings.botMode = e.target.value; if (e.target.value !== 'scripted') A.enableAI(); await api(`, 'botmode');
js = js.replace("document.body.innerHTML = '<p style=\"padding:30px;font:16px system-ui\">Cannot reach the server. Run <code>npm start</code> and open http://localhost:3000</p>'", "document.body.innerHTML = '<p style=\"padding:30px;font:16px system-ui\">Could not start the workplace. Reload the page.</p>'");
// finova pages
let fi = rd(path.join(SRC, 'finova/index.html')), fa = rd(path.join(SRC, 'finova/admin.html'));
fi = must(fi, `const pin=prompt('Enter your 4-digit PIN to pay');`, `const pin=await pinAsk();`, 'pin prompt');
fi = must(fi, `const API='/finova-api';`, `const API='/finova-api';function pinAsk(){return new Promise(res=>{const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;background:#0008;display:grid;place-items:center;z-index:99';o.innerHTML='<div style="background:#fff;padding:18px;border-radius:12px;width:min(300px,90%)"><b>Enter your 4-digit PIN to pay</b><input id="pnx" type="password" inputmode="numeric" maxlength="4" style="width:100%;margin:10px 0;padding:8px"><div style="display:flex;gap:8px;justify-content:flex-end"><button id="pnc">Cancel</button><button id="pno">Pay</button></div></div>';document.body.appendChild(o);o.querySelector('#pnc').onclick=()=>{o.remove();res(null)};o.querySelector('#pno').onclick=()=>{const v=o.querySelector('#pnx').value;o.remove();res(v)}})}`, 'pinAsk');
const bridge = `<script>(function(){try{sessionStorage.getItem('x')}catch(e){var m={};Object.defineProperty(window,'sessionStorage',{value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]}}})}var pend={};window.fetch=function(u,o){return new Promise(function(res,rej){var id=Math.random();pend[id]=[res,rej];o=o||{};parent.postMessage({fv:1,id:id,u:String(u),o:{method:o.method,headers:o.headers,body:o.body}},'*')})};addEventListener('message',function(e){var d=e.data;if(!d||!d.fvr)return;var p=pend[d.id];if(!p)return;delete pend[d.id];if(d.err)p[1](new TypeError(d.err));else p[0](new Response(d.body,{status:d.status,headers:{'content-type':'application/json'}}))})})();<\/script>`;
const pre = rd(path.join(__dirname, 'prelude.js'));
const finJs = 'window.__FIN=' + JSON.stringify({ index: fi, admin: fa, bridge }) + ';';
const server = rd(path.join(OUT, 'server.bundle.js'));
fs.writeFileSync(path.join(OUT, 'app.js'), [finJs, server, js, pre, 'A.start();'].join('\n;\n'));
// css: + responsive + single-look tokens
let css = rd(path.join(SRC, 'style.css'));
css += `
:root{color-scheme:light}
#shell{height:100vh;height:100dvh}
@media(max-width:720px){
 #shell{flex-direction:column-reverse}#top{height:auto;min-height:52px}
 #dock{width:100%;height:62px;flex-direction:row;overflow-x:auto;overflow-y:hidden;padding:4px 6px;gap:2px;justify-content:flex-start}
 .dk{flex:none;width:58px}.sepd{width:1px;height:34px;margin:0 4px;flex:none}
 #top{flex-wrap:wrap;gap:6px;padding:6px 10px}#top .brand small{display:none}.clock{flex-wrap:wrap;gap:4px}#clkNext,#clkDayBtn{padding:3px 7px;font-size:12px}
 .csb,.side{width:132px}.mbox{width:100%!important}.cols{grid-template-columns:1fr}
 .tiles{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))!important}
}
`;
fs.writeFileSync(path.join(OUT, 'style.css'), css);
fs.writeFileSync(path.join(OUT, 'index.html'), `<title>Finova Workplace</title>
<link rel="stylesheet" href="style.css">
${rd(path.join(SRC, 'index.html')).replace(/^[\s\S]*<body>/, '').replace(/<script[\s\S]*$/, '')}
<script src="app.js"></script>
`);
console.log('assembled', fs.statSync(path.join(OUT, 'app.js')).size);
