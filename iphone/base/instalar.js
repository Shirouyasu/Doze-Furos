/* Versão da Tela de Início: guarda tudo no aparelho, abre sem internet e só troca de versão quando ninguém está usando. */
{
const $ = s => document.querySelector(s), app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const linha = document.createElement('p'); linha.className = 'soft'; linha.id = 'offline'; linha.textContent = 'Guardando o curso neste aparelho.'; $('#sync').after(linha);
const diz = t => { linha.textContent = t; };

if ('serviceWorker' in navigator && isSecureContext) {
  const sw = navigator.serviceWorker, tinha = !!sw.controller; let nova = false, feito = false;
  /* recarregar só com a tela escondida e nada em andamento: som, microfone, rascunho ou gravação */
  const livre = () => document.hidden && !feito && window.__app?.livre() !== false;
  sw.addEventListener('controllerchange', () => { if (tinha) { nova = true; recarrega(); } });
  const recarrega = () => { if (nova && livre()) { feito = true; location.reload(); } };
  sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
    const troca = () => { if (livre() && reg.waiting) reg.waiting.postMessage('troca'); recarrega(); };
    document.addEventListener('visibilitychange', troca);
    return sw.ready;
  }).then(reg => { reg.active?.postMessage('confere'); diz('O curso está inteiro neste aparelho e funciona sem internet.'); })
    .catch(() => diz(navigator.onLine ? 'Não consegui guardar o curso para uso sem internet. Feche e abra de novo com internet.' : 'Sem internet agora. Abra uma vez com internet para guardar o curso.'));
} else diz('Este navegador não guarda o curso para uso sem internet.');
/* pede ao aparelho para não apagar o progresso quando faltar espaço */
if (app) navigator.storage?.persist?.().catch(() => {});

/* ---------- Cartão de instalação, só no navegador e só no menu ---------- */
const CH = 'doze-furos-instalar', viu = () => { try { return localStorage.getItem(CH); } catch { return null; } };
if (!app && !viu()) {
  const c = document.createElement('section'), some = () => { c.hidden = true; try { localStorage.setItem(CH, '1'); } catch {} };
  c.className = 'inst'; c.hidden = true; c.setAttribute('aria-labelledby', 'inst-t');
  const miolo = Som.IOS ? `<h2 id="inst-t">Pôr na Tela de Início</h2><p>Abra esta página no Safari e siga os três passos. Depois, use sempre pelo ícone: o progresso feito aqui no navegador não vai junto.</p>
    <ol><li>Toque em Compartilhar <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>. Se não aparecer, toque antes nos três pontos.</li><li>Escolha “Adicionar à Tela de Início”.</li><li>Deixe ligada a opção de abrir como app, se ela aparecer, e toque em Adicionar.</li></ol><button type="button" id="inst-n">Agora não</button>`
    : '<h2 id="inst-t">Instalar neste aparelho</h2><p>O curso abre em janela própria e funciona sem internet.</p><div class="row"><button type="button" class="pri" id="inst-s">Instalar</button><button type="button" id="inst-n">Agora não</button></div>';
  c.innerHTML = `<div class="wrap">${miolo}</div>`; $('#conteudo').before(c); $('#inst-n').onclick = some;
  if (Som.IOS) c.hidden = false;
  else { let ev = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ev = e; c.hidden = false; }); $('#inst-s').onclick = async () => { const e = ev; ev = null; c.hidden = true; await e?.prompt(); }; addEventListener('appinstalled', some); }
}
}
