// app da Tela de Início: guarda tudo, funciona com o servidor desligado, atualiza sem quebrar, não fala com ninguém de fora
const { chromium } = require('playwright'); const fs = require('fs'), { execSync } = require('child_process'); const serve = require('./servidor.js');
const SITE = require('path').join(__dirname, '../iphone/site'), PORTA = 8601 + +(process.argv[2] || 0), BASE = process.argv[3] || '/';
const ok = (n, c, x = '') => console.log(c ? 'ok  ' : 'FALHA', n, x);
(async () => {
  const s = serve(PORTA, SITE, BASE), b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, permissions: ['microphone'] }); const fora = [], er = [];
  c.on('request', q => { if (!q.url().startsWith(`http://localhost:${PORTA}/`)) fora.push(q.url()); });
  await c.addInitScript(() => { window.csp = []; document.addEventListener('securitypolicyviolation', e => csp.push(e.violatedDirective + ' ' + e.blockedURI + ' ' + e.sample)); });
  const p = await c.newPage(); p.on('pageerror', e => er.push(e.message)); p.on('console', m => { if (m.type() === 'error') er.push(m.text()); });
  const esp = ms => p.waitForTimeout(ms), url = `http://localhost:${PORTA}${BASE}`; const esconde = v => p.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
  await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await esp(700);
  const q = await p.evaluate(async () => { const n = await caches.keys(); return [n, (await (await caches.open(n[0])).keys()).length]; }); const lista = JSON.parse(fs.readFileSync(SITE + '/sw.js', 'utf8').match(/ARQUIVOS = (\[.*?\]\]);/)[1]);
  ok('guardou tudo na primeira visita', q[0].length === 1 && q[1] === lista.length, JSON.stringify(q)); ok('avisa em Ajustes', /funciona sem internet/.test(await p.textContent('#offline')));
  const cdp = await c.newCDPSession(p), mani = await cdp.send('Page.getAppManifest'); await cdp.detach(); ok('manifesto sem erros', !mani.errors.length && !!mani.data, JSON.stringify(mani.errors));
  // servidor morto e sem rede
  s.fecha(); await c.setOffline(true); await p.reload(); await esp(500); ok('abre com o servidor desligado', (await p.textContent('h1')).includes('ocarina'));
  ok('fontes do próprio aparelho', await p.evaluate(async () => { await document.fonts.ready; return document.fonts.check('600 16px Lexend') && document.fonts.check('16px "Atkinson Hyperlegible Next"') && [...document.fonts].filter(f => f.status === 'loaded').length >= 2; }));
  await p.tap('nav.main a[data-v=musicas]'); await esp(200); await p.tap('a[href="#musica-tico-tico"]'); await esp(300); await p.tap('#go'); await esp(2500); ok('toca sem internet', await p.evaluate(() => document.body.classList.contains('tocando') && Som.ctx.state === 'running')); await p.tap('#go'); await esp(200);
  await p.goto(url + '#afinador'); await esp(300); await p.tap('#lig'); await esp(700); ok('microfone sem internet', await p.evaluate(() => Som.mic.ligado));
  await p.tap('.brand'); await esp(300); ok('sair do afinador desliga o microfone', !await p.evaluate(() => Som.mic.ligado));
  ok('o navegador sabe que está sem internet', await p.evaluate(() => navigator.onLine === false)); await p.tap('nav.main a[data-v=jogos-e-filmes]'); await esp(300); const abas = c.pages().length; await p.tap('.links a[target=_blank]'); await esp(400); ok('link de fora sem internet: só avisa', c.pages().length === abas && /precisa de internet/.test(await p.textContent('#toast')));
  // progresso salvo resiste a reabrir
  await p.evaluate(() => { __app.estado.aulas[1] = { v: true, t: Date.now() }; }); await p.tap('nav.main a[data-v=curso]'); await esp(200); await p.tap('#open-set'); await p.selectOption('#p-tam', '2'); await p.tap('#close-set'); await esp(200); await p.reload(); await esp(400); ok('progresso continua depois de reabrir', await p.evaluate(() => __app.estado.aulas[1]?.v === true && document.documentElement.dataset.size === '2'));
  // atualização: versão 2
  await c.setOffline(false); const V2 = require('path').join(require('os').tmpdir(), 'doze-furos-v2-' + PORTA); fs.cpSync(SITE, V2, { recursive: true }); const vs = fs.readFileSync(V2 + '/sw.js', 'utf8').match(/doze-furos-([0-9a-f]{12})/)[1];
  for (const f of ['index.html', 'sw.js']) fs.writeFileSync(V2 + '/' + f, fs.readFileSync(V2 + '/' + f, 'utf8').replaceAll(vs, 'aaaaaaaaaaaa'));
  // primeiro, uma atualização defeituosa: um arquivo trocado no caminho, depois uma tela de login no lugar da página
  const s2 = serve(PORTA, V2, BASE); for (const [nome, falha] of [['arquivo adulterado', u => u === 'app.js' && [200, { 'content-type': 'text/javascript' }, 'alert(1)']], ['arquivo faltando', u => u === 'dados.js' && [500, {}, '']], ['tela de login no lugar', u => u === 'index.html' && [200, { 'content-type': 'text/html' }, '<h1>Login</h1>']]]) {
    s2.falha = falha; await p.reload(); await esp(900); await esconde(true); await esp(400); await p.reload(); await esp(400);
    ok(`atualização com ${nome}: fica na versão boa`, await p.evaluate(v => document.querySelector('meta[name=versao]').content === v && !!window.__app, vs) && (await p.evaluate(() => caches.keys())).join() === 'doze-furos-' + vs);
  }
  s2.falha = null; er.length = 0; await p.reload(); for (let i = 0, u = ''; i < 80; i++) { const e = await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return [r.installing?.state, r.waiting?.state, r.active?.state, (await caches.keys()).join()].join(' '); }); if (e !== u) console.log('     ', i, e, s2.log.length); u = e; if (/ installed /.test(e)) break; await esp(100); } ok('versão nova espera a vez', await p.evaluate(async v => document.querySelector('meta[name=versao]').content === v && !!(await navigator.serviceWorker.getRegistration()).waiting, vs));
  await p.tap('nav.main a[data-v=musicas]'); await esp(200); await p.tap('a[href="#musica-tico-tico"]'); await esp(300); await p.evaluate(() => { window.marca = 1; });
  await esconde(true); await p.waitForFunction(() => !window.marca, null, { timeout: 5000 }).catch(() => {}); await esp(600);
  ok('troca de versão com a tela escondida, na mesma tela', await p.evaluate(() => document.querySelector('meta[name=versao]').content === 'aaaaaaaaaaaa' && location.hash === '#musica-tico-tico' && __app.estado.aulas[1]?.v === true) && (await p.evaluate(() => caches.keys())).join() === 'doze-furos-aaaaaaaaaaaa');
  await p.tap('.brand'); await esp(400); ok('voltar ao menu depois da troca', /^(#curso)?$/.test(await p.evaluate(() => location.hash)));
  // repõe arquivo apagado pelo aparelho
  await p.evaluate(async () => { const c = await caches.open((await caches.keys())[0]); await c.delete('./curso.js'); }); await p.reload(); await esp(900); ok('repõe arquivo que sumiu', await p.evaluate(async () => !!await (await caches.open((await caches.keys())[0])).match('./curso.js') && !!window.__app));
  ok('nenhum pedido para fora', !fora.length, fora.join()); const v = await p.evaluate(() => csp); ok('nenhuma violação de segurança', !v.length, v.join('; ')); ok('sem erros', !er.length, er.join(' | '));
  let chegou = 0; const espia = require('http').createServer((q, r) => { chegou++; r.setHeader('access-control-allow-origin', '*'); r.end('x'); }).listen(PORTA + 40);
  const vaza = await p.evaluate(async P => { const E = `http://localhost:${P}/`; const r = []; try { await fetch(E + '?x=1'); r.push('fetch'); } catch {} try { if (navigator.sendBeacon(E)) r.push('beacon?'); } catch {} await new Promise(o => { const i = new Image(); i.onload = () => { r.push('img'); o(); }; i.onerror = o; i.src = E + 'a.png'; }); const f = document.createElement('form'); f.action = E; f.method = 'post'; f.target = '_blank'; document.body.append(f); f.submit(); const s = document.createElement('script'); s.src = E + 's.js'; document.body.append(s); await new Promise(o => setTimeout(o, 400)); return [r, csp.length]; }, PORTA + 40); espia.closeAllConnections(); espia.close(); ok('mesmo forçando, a página não sai do aparelho', !chegou && vaza[1] >= 5, JSON.stringify(vaza) + ' chegaram ' + chegou);
  await b.close(); s2.fecha();
})().catch(e => { console.error('FALHA', e); process.exit(1); });
