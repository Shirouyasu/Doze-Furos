// serve a pasta do app como um servidor de verdade: tipos certos, cabeçalhos do _headers e falhas de propósito
const http = require('http'), fs = require('fs'), path = require('path');
const T = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json', txt: 'text/plain' };
module.exports = (port, raiz, base = '/', cab = true) => {
  const st = { raiz, falha: null, log: [] };
  const s = http.createServer((q, r) => {
    let u = decodeURIComponent(q.url.split('?')[0]); st.log.push(u); if (!u.startsWith(base)) { r.writeHead(404); return r.end(); } u = u.slice(base.length) || 'index.html';
    const f = st.falha?.(u); if (f) { r.writeHead(f[0], f[1]); return r.end(f[2]); }
    fs.readFile(path.join(st.raiz, u), (e, d) => {
      if (e) { r.writeHead(404); return r.end(); } const h = { 'content-type': T[u.split('.').pop()] || 'application/octet-stream' };
      if (cab) for (const l of fs.readFileSync(path.join(st.raiz, '_headers'), 'utf8').split('\n').slice(1)) { const m = l.match(/^\s+([^:]+): (.*)$/); if (m) h[m[1]] = m[2]; }
      r.writeHead(200, h); r.end(d);
    });
  }); s.listen(port); st.fecha = () => { s.closeAllConnections(); s.close(); }; return st;
};
