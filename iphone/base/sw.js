/* Guarda o curso inteiro no aparelho. Depois da instalação, nada é buscado na internet para abrir ou usar. */
const NOME = 'doze-furos-@VERSAO@', ARQUIVOS = @ARQUIVOS@;
const pega = ([u, sri]) => new Request(u, { cache: 'reload', credentials: 'same-origin', ...(sri ? { integrity: sri } : {}) });
/* a página de entrada é conferida pela versão: uma tela de login de Wi-Fi, por exemplo, nunca entra no lugar do curso */
async function guarda(c, item) {
  const r = await fetch(pega(item)); if (!r.ok || r.type !== 'basic') throw Error(item[0]);
  if (item[1]) return c.put(item[0], r);
  const t = await r.text(); if (!t.includes('content="@VERSAO@"')) throw Error(item[0]);
  return c.put(item[0], new Response(t, { headers: { 'content-type': 'text/html; charset=utf-8', ...(r.headers.get('content-security-policy') ? { 'content-security-policy': r.headers.get('content-security-policy') } : {}) } }));
}
self.addEventListener('install', e => e.waitUntil((async () => {
  try { const c = await caches.open(NOME); await Promise.all(ARQUIVOS.map(x => guarda(c, x))); }
  catch (x) { await caches.delete(NOME); throw x; }
  if (!self.registration.active) await self.skipWaiting();
})()));
self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith('doze-furos-') && n !== NOME) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener('message', e => {
  if (e.data === 'troca') e.waitUntil(self.skipWaiting());
  /* se o aparelho apagou algum arquivo por falta de espaço, repõe na próxima vez com internet */
  if (e.data === 'confere') e.waitUntil((async () => { const c = await caches.open(NOME); for (const x of ARQUIVOS) if (!await c.match(x[0])) await guarda(c, x).catch(() => {}); })());
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const chave = e.request.mode === 'navigate' ? './' : u.pathname.startsWith(new URL('./', location).pathname) ? './' + u.pathname.slice(new URL('./', location).pathname.length) : null;
  if (chave === null) return;
  e.respondWith((async () => (await (await caches.open(NOME)).match(chave)) || fetch(e.request))());
});
