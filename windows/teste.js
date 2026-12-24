// abre o programa de verdade e usa: node teste.js [caminho do .exe instalado]
const { _electron } = require('playwright-core'); const path = require('path'), os = require('os'), fs = require('fs');
let ruim = 0; const ok = (n, c, x = '') => { console.log(c ? 'ok   ' : 'FALHA', n, x); if (!c) ruim++; };
(async () => {
  const exe = process.argv[2], dados = fs.mkdtempSync(path.join(os.tmpdir(), 'ency-')), extra = ['--user-data-dir=' + dados, '--use-fake-device-for-media-stream'];
  if (process.platform === 'linux') extra.push('--no-sandbox');
  const abre = async () => { const a = await _electron.launch(exe ? { executablePath: exe, args: extra } : { executablePath: require('electron'), args: [__dirname, ...extra] }), p = await a.firstWindow(); const e = []; p.on('pageerror', x => e.push(x.message)); await p.waitForSelector('main h1, main h2', { timeout: 20000 }); return { a, p, e }; };
  let { a, p, e } = await abre(); const vai = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(500); };
  ok('abre com o nome novo', await p.title() === 'Encyclerina', await p.title());
  ok('programa empacotado', !exe || await a.evaluate(({ app }) => app.isPackaged));
  ok('página sem acesso ao computador', await p.evaluate(() => typeof require === 'undefined' && typeof process === 'undefined'));
  await p.evaluate(() => document.fonts.ready); ok('fontes de dentro do programa', await p.evaluate(() => document.fonts.check('16px Lexend') && [...document.fonts].some(f => f.family.includes('Atkinson') && f.status === 'loaded')));
  const telas = ['curso', 'musicas', 'treino', 'afinador', 'notas', 'revisao', 'jogos-e-filmes', 'bordao', 'eco', 'leitura', 'ritmo', 'escalas', 'gravador', 'aula-1', 'aula-36', 'musica-tico-tico']; const vazias = [];
  for (const t of telas) { await vai(t); if ((await p.evaluate(() => document.querySelector('main').innerText.length)) < 80) vazias.push(t); } ok(telas.length + ' telas abrem', !vazias.length, vazias.join());
  await p.click('#go'); await p.waitForTimeout(2000); ok('toca a música', await p.evaluate(() => document.body.classList.contains('tocando') && Som.ctx.state === 'running' && Som.ctx.currentTime > .5)); await p.screenshot({ path: path.join(os.tmpdir(), 'ency-musica.png') });
  await p.keyboard.press('Escape'); await vai('afinador');
  ok('microfone liberado', await p.evaluate(async () => { const f = await navigator.mediaDevices.getUserMedia({ audio: true }); const v = f.getAudioTracks().length === 1; f.getTracks().forEach(t => t.stop()); return v; }).catch(x => (console.log(x.message), false)));
  ok('câmera negada', await p.evaluate(() => navigator.mediaDevices.getUserMedia({ video: true }).then(() => false, () => true)));
  ok('não fala com a internet', await p.evaluate(() => fetch('https://github.com', { mode: 'no-cors' }).then(() => false, () => true)));
  await a.evaluate(({ shell }) => { global.abertos = []; shell.openExternal = async u => { global.abertos.push(u); }; }); await vai('jogos-e-filmes'); await p.evaluate(() => Object.defineProperty(navigator, 'onLine', { value: true, configurable: true })); await p.click('#ll a'); await p.waitForTimeout(500);
  const ab = await a.evaluate(() => global.abertos); ok('link de fora vai para o navegador', ab.length === 1 && ab[0].startsWith('https://') && a.windows().length === 1, ab.join());
  await vai('aula-1'); await p.click('#fim'); await p.waitForTimeout(700); await vai('curso'); await p.screenshot({ path: path.join(os.tmpdir(), 'ency-menu.png') }); ok('sem erros', !e.length, e.join(' | ')); await a.close();
  ({ a, p, e } = await abre()); ok('progresso continua depois de fechar', await p.evaluate(() => __app.estado.aulas[1]?.v === true)); await a.close();
  console.log(ruim ? ruim + ' falhas' : 'tudo certo'); process.exit(ruim ? 1 : 0);
})().catch(x => { console.error('FALHA', x.message); process.exit(1); });
