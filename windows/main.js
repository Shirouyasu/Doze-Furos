// Encyclerina para Windows: abre o curso numa janela própria, com tudo dentro do programa e nada de internet.
const { app, BrowserWindow, Menu, protocol, session, shell } = require('electron');
const fs = require('fs'), path = require('path');
const SITE = path.join(__dirname, 'site'), CASA = 'app://encyclerina';
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const nossa = u => { try { const x = new URL(u); return x.protocol === 'app:' && x.host === 'encyclerina'; } catch { return false; } };
// links de fora só abrem no navegador do computador, e só https
const fora = u => { try { if (new URL(u).protocol === 'https:') shell.openExternal(u); } catch {} };

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true } }]);
app.setName('Encyclerina'); app.setAppUserModelId('br.encyclerina.app');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// nada de baixar dicionário, componentes ou atualizações do navegador interno
for (const x of ['disable-component-update', 'disable-background-networking', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(x);

let janela = null;
function abre() {
  janela = new BrowserWindow({
    width: 1200, height: 860, minWidth: 360, minHeight: 480, show: false, title: 'Encyclerina', autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webviewTag: false, spellcheck: false, backgroundThrottling: false }
  });
  janela.once('ready-to-show', () => janela.show());
  janela.on('closed', () => { janela = null; });
  // botões "voltar" e "avançar" do mouse
  janela.on('app-command', (e, c) => { const h = janela.webContents.navigationHistory; if (c === 'browser-backward' && h.canGoBack()) h.goBack(); if (c === 'browser-forward' && h.canGoForward()) h.goForward(); });
  janela.loadURL(CASA + '/index.html');
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (janela) { if (janela.isMinimized()) janela.restore(); janela.focus(); } });
  app.on('web-contents-created', (_, c) => {
    c.setWindowOpenHandler(({ url }) => { fora(url); return { action: 'deny' }; });
    c.on('will-navigate', (e, u) => { if (!nossa(u)) { e.preventDefault(); fora(u); } });
  });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(() => {
    const s = session.defaultSession; s.setSpellCheckerEnabled(false); s.setSpellCheckerLanguages([]);
    s.protocol.handle('app', async q => {
      const u = new URL(q.url), f = path.normalize(path.join(SITE, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname)));
      if (u.host !== 'encyclerina' || !f.startsWith(SITE + path.sep)) return new Response('', { status: 404 });
      try { return new Response(await fs.promises.readFile(f), { headers: { 'content-type': TIPOS[path.extname(f)] || 'application/octet-stream', 'x-content-type-options': 'nosniff' } }); } catch { return new Response('', { status: 404 }); }
    });
    // o programa não fala com a internet
    s.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] }, (_, r) => r({ cancel: true }));
    // permissões: microfone, tela acesa e copiar o código do progresso
    const pode = (p, o, d) => nossa(o) && (p === 'media' ? !(d?.mediaTypes || [d?.mediaType]).includes('video') : ['screen-wake-lock', 'clipboard-sanitized-write'].includes(p));
    s.setPermissionRequestHandler((c, p, r, d) => r(pode(p, c.getURL(), d)));
    s.setPermissionCheckHandler((c, p, o, d) => pode(p, o, d));
    // sem barra de menu, mas com os atalhos de zoom, tela cheia e edição
    Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Exibir', submenu: [{ role: 'zoomIn', label: 'Aumentar' }, { role: 'zoomIn', accelerator: 'CommandOrControl+=', visible: false }, { role: 'zoomOut', label: 'Diminuir' }, { role: 'resetZoom', label: 'Tamanho normal' }, { role: 'togglefullscreen', label: 'Tela cheia' }] },
      { label: 'Editar', submenu: [{ role: 'cut', label: 'Recortar' }, { role: 'copy', label: 'Copiar' }, { role: 'paste', label: 'Colar' }, { role: 'selectAll', label: 'Selecionar tudo' }] }]));
    abre();
  });
}
