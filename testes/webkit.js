// conversa com o WebKitWebDriver (motor do Safari). wk(porta, {ua}) -> {ir, js, jsa, toca, foto, espera, fecha}
const http = require('http'), { spawn } = require('child_process'), fs = require('fs');
module.exports = async (porta, op = {}) => {
  const env = { ...process.env, DISPLAY: op.display || ':77', GDK_BACKEND: 'x11', WEBKIT_DISABLE_DMABUF_RENDERER: '1', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', XDG_DATA_HOME: require('path').join(require('os').tmpdir(), 'wkd' + porta), XDG_CACHE_HOME: require('path').join(require('os').tmpdir(), 'wkc' + porta) }; delete env.HTTPS_PROXY; delete env.HTTP_PROXY; delete env.http_proxy; delete env.https_proxy;
  const d = spawn('dbus-run-session', ['--', 'WebKitWebDriver', '--port=' + porta], { env, stdio: 'ignore', detached: true });
  const pede = (m, u, corpo) => new Promise((ok, no) => { const t = corpo === undefined ? null : JSON.stringify(corpo), q = http.request({ host: '127.0.0.1', port: porta, method: m, path: u, headers: t ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(t) } : {} }, r => { let x = ''; r.on('data', y => x += y); r.on('end', () => { let v; try { v = JSON.parse(x).value; } catch { return no(Error(x.slice(0, 200))); } v?.error ? no(Error(v.error + ': ' + String(v.message).slice(0, 300))) : ok(v); }); }); q.on('error', no); q.setTimeout(30000, () => q.destroy(Error('demorou ' + u))); q.end(t); });
  for (let i = 0; ; i++) { try { await pede('GET', '/status'); break; } catch (e) { if (i > 40) throw e; await new Promise(r => setTimeout(r, 150)); } }
  const args = ['--automation', ...(op.args || [])]; if (op.ua) args.push('--user-agent=' + op.ua);
  const s = await pede('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args } } } }), S = '/session/' + s.sessionId;
  const espera = ms => new Promise(r => setTimeout(r, ms)), js = (f, ...a) => pede('POST', S + '/execute/sync', { script: `return (${f}).apply(null, arguments)`, args: a }), jsa = (f, ...a) => pede('POST', S + '/execute/async', { script: `const fim = arguments[arguments.length - 1]; (${f}).apply(null, [...arguments].slice(0, -1)).then(v => fim(v ?? null), e => fim('ERRO ' + e))`, args: a });
  return { versao: s.capabilities.browserVersion, espera, js, jsa, ir: u => pede('POST', S + '/url', { url: u }), recarrega: () => pede('POST', S + '/refresh', {}), tam: (w, h) => pede('POST', S + '/window/rect', { width: w, height: h }),
    async toca(q) { const e = await pede('POST', S + '/element', { using: 'css selector', value: q }); return pede('POST', S + '/element/' + Object.values(e)[0] + '/click', {}); },
    async foto(f) { fs.writeFileSync(f, Buffer.from(await pede('GET', S + '/screenshot'), 'base64')); },
    async fecha() { await pede('DELETE', S).catch(() => {}); try { process.kill(-d.pid); } catch {} } };
};
