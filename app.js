/* Encyclerina: telas, player, afinador e progresso. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const main = $('#conteudo'), live = $('#live');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const COMP = { '4/4': 4, '3/4': 3, '2/4': 2, '6/8': 3, '3/8': 1.5 }, NIVEIS = ['Básico', 'Intermediário', 'Avançado'], nivelDe = n => Math.ceil(n / 12);
const limita = (v, a, b) => Math.min(b, Math.max(a, v));
let falaT = 0;
const dizer = t => { clearTimeout(falaT); live.textContent = ''; falaT = setTimeout(() => live.textContent = t, 60); };
let toastT = 0;
const aviso = t => { $('#toast').textContent = t; dizer(t); clearTimeout(toastT); toastT = setTimeout(() => $('#toast').textContent = '', 3500); };
const calmo = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Progresso: neste aparelho e, quando dá, na conta ---------- */
const CHAVE = 'doze-furos-v1', PADRAO = { nomes: 'pt', tam: '1', tom: 0, vari: 'a', vol: 80, pauta: true, atalhos: true, met: false, acordes: true, dig: true, guia: false, vista: 'auto', conta: true, cheia: true }, NA = AULAS.length;
const VALIDA = { nomes: v => ['pt', 'en'].includes(v), tam: v => ['1', '2', '3'].includes(v), tom: v => Number.isInteger(v) && Math.abs(v) <= 24, vari: v => ['a', 'b'].includes(v), vol: v => Number.isFinite(v) && v >= 0 && v <= 100, pauta: v => typeof v === 'boolean', atalhos: v => typeof v === 'boolean', met: v => typeof v === 'boolean', acordes: v => typeof v === 'boolean', dig: v => typeof v === 'boolean', vista: v => ['auto', 'comp', 'dig'].includes(v), conta: v => typeof v === 'boolean', cheia: v => typeof v === 'boolean', guia: v => typeof v === 'boolean' };
const GRUPO = ['aulas', 'musicas', 'prefs', 'marcas', 'minhas', 'revisoes'], MARCAS = ['eco', 'leitura', 'ritmo'];
const num = v => Number.isFinite(v) ? v : 0;
/* música própria: só entra no formato que o editor escreve. Vale para o que vem salvo, da conta ou de um código colado. */
const NOTAS_OK = n => n.length <= 4000 && /[A-G]/.test(n) && n.split(/\s+/).every(x => !x || /^(\||([A-G][#b]?[,']?|r|~)(:(\d{1,2}(\.\d{1,3})?|\.\d{1,3}))?)$/.test(x));
function limpa(d) {
  const e = { aulas: {}, musicas: {}, prefs: {}, marcas: {}, minhas: {}, revisoes: {}, dias: {} }; if (!d || typeof d !== 'object') return e;
  for (let n = 1; n <= NA; n++) { const a = d.aulas?.[n]; if (a) e.aulas[n] = { v: !!a.v, t: num(a.t) }; }
  for (const [k, x] of Object.entries(d.minhas || {}).slice(0, 80)) if (/^m-[a-z0-9]{4,12}$/.test(k) && x) { const v = x.v; e.minhas[k] = { v: v && typeof v.n === 'string' && typeof v.t === 'string' && Object.hasOwn(COMP, v.m) && NOTAS_OK(v.n) ? { t: v.t.slice(0, 80), n: v.n.slice(0, 4000), m: v.m, b: limita(Math.round(num(v.b)) || 90, 40, 220) } : null, t: num(x.t) }; }
  for (const id of [...PECAS.map(p => p.id), ...Object.keys(e.minhas)]) { const m = d.musicas?.[id]; if (m) { e.musicas[id] = { s: ['aprendendo', 'bem'].includes(m.s) ? m.s : '', v: limita(num(m.v) || 70, 40, 120), t: num(m.t) }; if (num(m.p) > 0) Object.assign(e.musicas[id], { p: limita(Math.round(num(m.p)), 0, 100), pv: limita(Math.round(num(m.pv)) || 100, 40, 120) }); } }
  for (const k in PADRAO) { const q = d.prefs?.[k]; if (q && VALIDA[k](q.v)) e.prefs[k] = { v: q.v, t: num(q.t) }; }
  for (const k of MARCAS) { const q = d.marcas?.[k]; if (q) e.marcas[k] = { v: limita(Math.round(num(q.v)), 0, 100), t: num(q.t) }; }
  for (const [k, q] of Object.entries(d.revisoes || {})) if (/^[a-z-]{2,20}$/.test(k) && q) e.revisoes[k] = { v: limita(Math.round(num(q.v)), 0, 5), t: num(q.t) };
  Object.keys(d.dias || {}).filter(k => /^\d{4}-\d\d-\d\d$/.test(k)).sort().slice(-400).forEach(k => e.dias[k] = 1);
  return e;
}
function junta(a, b) {
  const r = { dias: { ...a.dias, ...b.dias } };
  for (const g of GRUPO) { r[g] = { ...a[g] }; for (const k in b[g]) if (!r[g][k] || b[g][k].t > r[g][k].t) r[g][k] = b[g][k]; }
  return r;
}
const igual = (a, b) => { const o = x => JSON.stringify(x, (k, v) => v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).sort()) : v); return o(a) === o(b); };
let estado = limpa(null); try { estado = limpa(JSON.parse(localStorage.getItem(CHAVE))); } catch {}
let doc = null, remoto = null, gravando = false, espera = 0, sincro = 'Seu progresso fica salvo neste aparelho.';
const local = () => { try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch { sincro = 'Este aparelho não deixou salvar o progresso.'; } };
function salvar() { local(); clearTimeout(espera); espera = setTimeout(enviar, 900); }
async function enviar() {
  if (!doc || !remoto || gravando || igual(estado, remoto)) return;
  gravando = true; const copia = JSON.parse(JSON.stringify(estado));
  try { await doc.set(copia); remoto = copia; mostraSincro('Progresso salvo na sua conta. Ele aparece em todos os seus aparelhos.'); }
  catch { mostraSincro('Não consegui salvar na conta agora. O progresso continua salvo neste aparelho.'); }
  gravando = false; if (remoto && !igual(estado, remoto)) espera = setTimeout(enviar, 4000);
}
const mostraSincro = t => { sincro = t; $('#sync').textContent = t; };
async function conectar() {
  try {
    const [db, user] = await Promise.all([window.claude?.use?.('db'), window.claude?.use?.('user')]); if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    doc = db.doc('data/users/' + id + '/progresso');
    doc.onSnapshot(s => {
      if (s.metadata.hasPendingWrites) return;
      const veio = limpa(s.exists ? s.data() : null), antes = estado; estado = junta(estado, veio);
      if (!s.metadata.fromCache) { remoto = veio; mostraSincro('Progresso salvo na sua conta. Ele aparece em todos os seus aparelhos.'); if (!igual(estado, veio)) salvar(); }
      if (!igual(antes, estado)) { local(); aplicaPrefs(); if (!ocupado()) rota(false); }
    }, () => { doc = null; mostraSincro('A conta não respondeu. O progresso continua salvo neste aparelho.'); });
  } catch {}
}
const pref = k => estado.prefs[k]?.v ?? PADRAO[k];
const setPref = (k, v) => { estado.prefs[k] = { v, t: Date.now() }; salvar(); aplicaPrefs(); };
const feita = n => !!estado.aulas[n]?.v;
/* continua depois da última aula concluída, para quem já toca poder começar mais adiante */
const atual = () => { const f = Object.entries(estado.aulas).filter(([, a]) => a.v).sort((x, y) => y[1].t - x[1].t || y[0] - x[0])[0], i = f ? +f[0] : 0; for (let k = 0; k < NA; k++) { const n = (i + k) % NA + 1; if (!feita(n)) return n; } return NA; };
const alcance = () => Math.max(atual(), ...Object.keys(estado.aulas).filter(feita).map(Number));
const marca = k => estado.marcas[k]?.v || 0, setMarca = (k, v) => { if (v > marca(k)) { estado.marcas[k] = { v, t: Date.now() }; salvar(); return true; } return false; };
const musica = id => estado.musicas[id] || { s: '', v: 70, t: 0 };
const setMusica = (id, o) => { estado.musicas[id] = { ...musica(id), ...o, t: Date.now() }; salvar(); };
const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const marcaDia = () => { if (!estado.dias[dia()]) { estado.dias[dia()] = 1; salvar(); } };
function aplicaPrefs() { document.documentElement.dataset.size = pref('tam'); Som.volume = pref('vol') / 100; }

/* ---------- Notas ---------- */
const PT = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'], EN = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const BEM = { 1: 2, 3: 4, 6: 7, 8: 9, 10: 11 };
const nome = (m, b) => { const L = pref('nomes') === 'en' ? EN : PT, p = ((m % 12) + 12) % 12; return b && BEM[p] ? L[BEM[p]] + '♭' : L[p]; };
const reg = m => m < 72 ? 'grave' : m >= 84 ? 'agudo' : '';
const cheio = (m, b) => (nome(m, b) + ' ' + reg(m)).trim();
const dois = m => BEM[m % 12] ? `${nome(m)} ou ${nome(m, 1)}` : nome(m);
const furos = m => (pref('vari') === 'b' && VARIANTE_B[m]) || DIGITACAO[m] || [];
const lista = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a.at(-1);
/* agrupa por mão: "médio, anelar e mínimo direitos" */
function nomes(f) {
  const mao = (l, pl) => { const d = f.filter(h => h[0] === l && !FUROS[h].sub).map(h => FUROS[h].n.split(' ')[0]); return !d.length ? '' : d.length === 5 ? `a mão ${l === 'L' ? 'esquerda' : 'direita'} inteira` : lista(d) + ' ' + pl + (d.length > 1 ? 's' : ''); };
  const p = [mao('L', 'esquerdo'), mao('R', 'direito')].filter(Boolean).join(', mais '), s = f.filter(h => FUROS[h].sub), a = s.length === 2 ? 'os dois auxiliares' : s.length ? 'o ' + FUROS[s[0]].n.replace('furo ', '') : '';
  return [p, a].filter(Boolean).join(' e ');
}
function cobrir(m) { const f = furos(m); if (!f.length) return 'Deixe todos os furos abertos.'; const ab = Object.keys(FUROS).filter(h => !f.includes(h)); return f.length > 6 ? (ab.length ? `Cubra tudo, menos ${nomes(ab)}.` : 'Cubra os doze furos.') : `Cubra só ${nomes(f)}.`; }
function troca(a, b) {
  const x = furos(a), y = furos(b), sai = x.filter(h => !y.includes(h)), entra = y.filter(h => !x.includes(h)), p = [];
  if (a === b) return 'Mesma digitação.'; if (sai.length) p.push('levante ' + nomes(sai)); if (entra.length) p.push('cubra ' + nomes(entra));
  const t = p.join('; '); return t.charAt(0).toUpperCase() + t.slice(1) + '.';
}
const sopro = m => limita(Math.round(1 + (m - 69) / 5), 1, 5), SOPRO = ['', 'bem leve', 'leve', 'médio', 'firme', 'bem firme'];

const circ = (h, on, r) => { const f = FUROS[h]; return `<circle class="h${f.th ? ' th' : ''}${on ? ' on' : ''}" data-h="${h}" cx="${f.x}" cy="${f.y}" r="${r ?? f.r}"/>`; };
const CORPO = 'M14 60C12 30 44 13 88 12C138 11 186 23 215 50C226 60 234 68 230 75C226 82 214 80 204 83C180 98 152 105 136 107L133 129C132 134 104 134 103 129L100 108C56 109 16 94 14 60Z';
const grande = (m, rot = true) => `<svg class="fing" viewBox="0 -9 240 146" role="img" aria-label="${m == null ? 'Os doze furos vistos por quem toca' : esc(cheio(m) + '. ' + cobrir(m))}"><path class="body" d="${CORPO}"/>${Object.keys(FUROS).map(h => circ(h, m != null && furos(m).includes(h))).join('')}${rot ? '<text x="62" y="3">mão esquerda</text><text x="172" y="3">mão direita</text><text x="108" y="86">polegares</text><text x="118" y="121">bocal</text><text x="222" y="95">cauda</text>' : ''}</svg>`;
const mini = m => `<svg class="mini" viewBox="19 17 186 77" aria-hidden="true">${Object.keys(FUROS).map(h => circ(h, furos(m).includes(h), FUROS[h].sub ? 5.4 : 9.6)).join('')}</svg>`;

/* ---------- Leitura das peças ---------- */
/* tercinas vêm escritas com três casas: :0.333, :0.667 e :0.167 viram um terço, dois terços e um sexto exatos */
const terco = d => [1 / 6, 1 / 3, 2 / 3].find(x => Math.abs(x - d) < .002) ?? d;
const LET = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, GRAU = 'CDEFGAB';
function ler(p) {
  if (p.notas) return p;
  const barras = p.n.split('|').map(b => b.trim().split(/\s+/)), silabas = p.l?.split(/\s+/), notas = [], compassos = [], comp = COMP[p.m], k = p.k || { '6/8': 1.5, '3/8': .5 }[p.m] || 1;
  const dur = b => b.reduce((s, t) => s + terco(+(t.split(':')[1] || 1)), 0), ana = dur(barras[0]) < comp - .01 && barras.length > 1 ? dur(barras[0]) : 0; let s = -ana, si = 0, base = null; const ini = [];
  barras.forEach((b, bi) => { compassos.push(notas.length); ini.push(s); b.forEach((t, ti) => {
    const m = t.match(/^([A-Gr~])([#b]?)([',]?)(?::([\d.]+))?$/); if (!m) throw Error((p.id || '') + ': ' + t);
    const d = terco(+(m[4] || 1)), n = { d, s, bar: bi, ini: ti === 0 }; if (/^0?\.(333|667|167)$/.test(m[4])) n.ter = true; n.v = n.ter ? d * 1.5 : d; /* v é a figura escrita */
    if (m[1] === '~') { if (base) { Object.assign(n, { m: base.m, b: base.b, g: base.g, ac: '', lig: true }); base.som += d; } }
    else if (m[1] !== 'r') { const o = m[3] === "'" ? 6 : m[3] === ',' ? 4 : 5; n.m = 12 * (o + 1) + LET[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); n.b = m[2] === 'b'; n.ac = m[2]; n.g = (o - 1) * 7 + GRAU.indexOf(m[1]) - 30; n.som = d; if (silabas) n.l = silabas[si++] || ''; base = n; } else base = null;
    s += d; notas.push(n); }); });
  /* acordes: um grupo por compasso, tempos iguais quando a duração não vem escrita */
  const pulsos = [], cifras = [], ac = [];
  if (p.h) { p.h.split('|').forEach((c, i) => { const q = c.trim().split(/\s+/), total = i + 1 < ini.length ? ini[i + 1] - ini[i] : dur(barras[i]); cifras.push(q.filter(x => x !== '-').map(x => x.split(':')[0]).join(' ')); if (q[0] === '-') return; let t = ini[i]; const mista = q.some(x => x.includes(':')); for (const x of q) { const [nm, y] = x.split(':'), d = y ? +y : mista ? 1 : total / q.length; ac.push({ t, d, nm }); t += d; } });
    for (const a of ac) { const f = a.t + a.d - .02; pulsos.push({ t: a.t, nm: a.nm, forte: true, d: k }); for (let b = Math.ceil(a.t / k + 1e-6) * k; b < f; b += k) if (b > a.t + 1e-6) pulsos.push({ t: b, nm: a.nm, forte: Math.abs(b / comp - Math.round(b / comp)) < 1e-6, d: k }); } }
  return Object.assign(p, { comp, k, notas, compassos, ini, ana, pulsos, cifras, ac });
}
const geradas = {}, minha = id => { const v = estado.minhas[id]?.v; return v && { id, t: v.t, o: 'Minhas músicas', m: v.m, bpm: v.b, n: v.n, minha: 1 }; };
const peca = id => PECAS.find(p => p.id === id) || geradas[id] || minha(id) || null, MUSICAS = PECAS.filter(p => p.a);
const FR = { .25: '¼', .5: '½', .75: '¾', 1.5: '1½', 2.5: '2½' }, fr = d => FR[d] || String(d);
const extensao = p => { const m = ler(p).notas.filter(n => n.m).map(n => n.m); return `de ${cheio(Math.min(...m))} a ${cheio(Math.max(...m))}`; };

/* pauta: escrita uma oitava abaixo do som, como nos songbooks de ocarina */
function pauta(n, K) {
  const e = 7 * K, y0 = 58 * K, y = g => y0 - g * e / 2, w = 1.3 * K, gl = (k, x, yy, f = .7) => `<path fill="currentColor" d="${GLIFOS[k]}" transform="translate(${x} ${yy}) scale(${f * K})"/>`;
  const linhas = [0, 2, 4, 6, 8].map(g => `<line x1="0" x2="100%" y1="${y(g)}" y2="${y(g)}" stroke="currentColor" stroke-width="${.9 * K}" stroke-opacity=".55"/>`).join('');
  let o = '';
  if (n.clave) return `<svg class="st" aria-hidden="true">${linhas}${gl('gClef', 6 * K, y(2))}<text x="${17 * K}" y="${7 * K}" font-size="${10 * K}" fill="currentColor">8</text><text x="${40 * K}" y="${y(4)}" font-size="${17 * K}" font-weight="700" fill="currentColor">${n.clave.split('/')[0]}</text><text x="${40 * K}" y="${y(0)}" font-size="${17 * K}" font-weight="700" fill="currentColor">${n.clave.split('/')[1]}</text></svg>`;
  if (n.m == null) o = n.d >= 4 ? `<rect x="${-5 * K}" y="${y(6)}" width="${10 * K}" height="${3.5 * K}" fill="currentColor"/>` : n.d >= 2 ? `<rect x="${-5 * K}" y="${y(4) - 3.5 * K}" width="${10 * K}" height="${3.5 * K}" fill="currentColor"/>` : gl(n.d >= 1 ? 'restQuarter' : 'rest8th', -5 * K, y(4));
  else {
    const g = n.g, yy = y(g), cima = g < 4, x = (cima ? 4.3 : -4.3) * K, yf = yy + (cima ? -1 : 1) * 25 * K;
    for (let q = -2; q >= g; q -= 2) o += `<line x1="${-8 * K}" x2="${8 * K}" y1="${y(q)}" y2="${y(q)}" stroke="currentColor" stroke-width="${w}"/>`;
    o += `<ellipse cx="0" cy="${yy}" rx="${4.6 * K}" ry="${3.3 * K}" transform="rotate(-20 0 ${yy})" ${n.d >= 2 ? `fill="none" stroke="currentColor" stroke-width="${1.7 * K}"` : 'fill="currentColor"'}/>`;
    if (n.d < 4) o += `<line x1="${x}" x2="${x}" y1="${yy}" y2="${yf}" stroke="currentColor" stroke-width="${w}"/>`;
    if (n.d < 1) o += gl((n.d <= .375 ? 'flag16th' : 'flag8th') + (cima ? 'Up' : 'Down'), x, yf);
    if ([3, 1.5, .75, .375].includes(n.d)) o += `<circle cx="${9 * K}" cy="${yy - (g % 2 ? 0 : e / 2)}" r="${1.5 * K}" fill="currentColor"/>`;
    if (n.lig) o += `<path d="M${-46 * K} ${yy + (cima ? 7 : -7) * K}Q${-27 * K} ${yy + (cima ? 14 : -14) * K} ${-8 * K} ${yy + (cima ? 7 : -7) * K}" fill="none" stroke="currentColor" stroke-width="${1.6 * K}"/>`;
    if (n.ac) o += gl(n.ac === '#' ? 'accidentalSharp' : 'accidentalFlat', -17 * K, yy);
  }
  return `<svg class="st" aria-hidden="true">${linhas}<svg x="50%" overflow="visible">${o}</svg></svg>`;
}

/* ---------- Telas ---------- */
let limpar = null, tocandoAgora = false, paraPeca = null;
const ocupado = () => tocandoAgora || Som.mic.ligado || $('#set').open;
const cab = (t, p, extra = '') => `<div class="field"><div class="wrap head">${extra}<h1 tabindex="-1">${t}</h1>${p ? `<p>${p}</p>` : ''}</div></div>`;
const ext = u => u.startsWith('#') ? `href="${esc(u)}"` : `href="${esc(u)}" target="_blank" rel="noopener noreferrer"`;

function doDia() {
  const a = atual(), n = nivelDe(a), c = MUSICAS.filter(p => p.a <= alcance() && musica(p.id).s !== 'bem').sort((x, y) => (musica(y.id).s === 'aprendendo') - (musica(x.id).s === 'aprendendo') || (nivelDe(y.a) === n) - (nivelDe(x.a) === n) || y.a - x.a);
  return c[0] || PECAS.find(p => p.ex === a) || peca('ex2');
}
/* No desenho da capa, cada furo é uma aula. */
const ORDEM = ['LI', 'LM', 'LR', 'LP', 'RI', 'RM', 'RR', 'RP', 'LT', 'RT', 'LS', 'RS'];
function capa(nv) {
  const a = atual();
  return `<svg viewBox="4 0 232 140" role="group" aria-label="Ocarina com doze furos. Cada furo leva a uma aula."><defs><linearGradient id="vz" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="var(--glaze1)"/><stop offset=".45" stop-color="var(--glaze2)"/><stop offset="1" stop-color="var(--glaze3)"/></linearGradient><linearGradient id="pr" x1="0" x2="1"><stop offset="0" stop-color="#8f96a8"/><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#7c8398"/></linearGradient></defs>
  <ellipse cx="122" cy="133" rx="92" ry="5" fill="#0b0f33" opacity=".18"/><path d="${CORPO}" fill="url(#vz)"/><path d="M26 45C38 25 66 18 96 18" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/><path d="M196 45C206 51 214 58 220 64" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".4"/>
  <path d="M99.6 105L136.6 104L135.6 112L100.8 113Z" fill="url(#pr)"/>
  ${ORDEM.map((h, i) => { const n = (nv - 1) * 12 + i + 1, f = FUROS[h], ok = feita(n), r = f.sub ? 6.4 : 9.6; return `<a href="#aula-${n}" aria-label="Aula ${n}: ${esc(AULAS[n - 1].t)}${ok ? ', concluída' : n === a ? ', próxima' : ''}"><circle class="ring" cx="${f.x}" cy="${f.y}" r="12.4"/><circle cx="${f.x}" cy="${f.y}" r="${r}" fill="${ok ? '#fff' : '#0b1140'}" stroke="${n === a && !ok ? '#ffb39e' : '#c9d2ff'}" stroke-width="${n === a && !ok ? 2.4 : 1}"/><text x="${f.x}" y="${f.y + .5}" fill="${ok ? '#14268a' : '#fff'}" ${f.sub ? 'style="font-size:6.2px"' : ''}>${n}</text></a>`; }).join('')}</svg>`;
}
let nivelVisto = 0;
const TREINO_DIA = [['eco', 'Eco', 'O app toca, você repete.'], ['leitura', 'Leitura', 'Notas na pauta e digitações.'], ['ritmo', 'Ritmo', 'Bata o padrão no tempo.'], ['bordao', 'Bordão', 'Afine contra um som contínuo.']];
function telaCurso() {
  const a = atual(), nv = nivelVisto || nivelDe(a), total = AULAS.filter((_, i) => feita(i + 1)).length, f = AULAS.filter((_, i) => nivelDe(i + 1) === nv && feita(i + 1)).length, p = doDia(), sem = [...Array(7)].filter((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return estado.dias[dia(d)]; }).length, td = TREINO_DIA[Math.floor(Date.now() / 864e5) % 4], rev = paraRever();
  const t1 = AULAS.slice((nv - 1) * 12, nv * 12), frase = ['Do primeiro som às 21 notas da ocarina.', 'Frase, afinação, escalas, 6/8, ouvido e leitura.', 'Enfeites, velocidade, tons novos e o seu recital.'][nv - 1];
  main.innerHTML = `<div class="field"><div class="wrap hero"><div><h1 tabindex="-1">Aprenda ocarina, um furo por aula</h1><p>${total ? `${f} de 12 furos completos no nível ${NIVEIS[nv - 1].toLowerCase()}.` : 'São três níveis de doze aulas. Cada aula que você conclui preenche um furo da ocarina.'}</p><a class="btn pri" href="#aula-${a}">${total ? 'Continuar' : 'Começar'}: aula ${a}</a></div>${capa(nv)}</div></div>
  <div class="wrap sec"><h2>Treino de hoje, 15 minutos</h2>${sem ? `<p>Você praticou em ${sem} dos últimos 7 dias.</p>` : ''}<ol class="today">
   <li><span class="big">2 min</span> <p><a href="#afinador">Nota longa</a><br>Quatro segundos sem balançar.</p></li>
   <li><span class="big">3 min</span> <p><a href="#${td[0]}">${td[1]}</a><br>${td[2]}</p></li>
   <li><span class="big">5 min</span> <p><a href="#aula-${a}">Aula ${a}</a><br>${AULAS[a - 1].t}.</p></li>
   <li><span class="big">5 min</span> <p><a href="#musica-${p.id}">${esc(p.t)}</a><br>${p.a ? 'Uma música para terminar bem.' : 'O exercício desta aula.'}</p></li></ol>${rev.length ? `<p style="margin-top:1rem">Para rever hoje: ${rev.slice(0, 3).map(x => `<a href="#revisao-${x.id}">${x.t}</a>`).join(', ')}${rev.length > 3 ? ` e mais ${rev.length - 3}` : ''}.</p>` : ''}</div>
  <div class="wrap sec" style="padding-top:0"><h2>As aulas</h2><fieldset class="chips"><legend class="vh">Nível</legend>${NIVEIS.map((t, i) => `<label class="chip"><input type="radio" name="nv" value="${i + 1}"${nv === i + 1 ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><p>${frase} ${nv > 1 && !total ? 'Se você já toca, pode começar por aqui: o app continua a partir da última aula que você concluir.' : ''}</p>
  <ol class="lessons" start="${(nv - 1) * 12 + 1}">${t1.map((l, i) => { const n = (nv - 1) * 12 + i + 1, ok = feita(n); return `<li><a href="#aula-${n}" class="${ok ? 'done' : n === a ? 'next' : ''}"><span class="dot" aria-hidden="true">${n}</span><span><span class="vh">Aula ${n}: </span><b>${l.t}</b><span class="soft">${l.g}</span></span><span class="tagx">${ok ? 'Concluída' : n === a ? 'Próxima' : l.min + ' min'}</span></a></li>`; }).join('')}</ol></div>`;
  $$('[name=nv]', main).forEach(x => x.onchange = () => { nivelVisto = +x.value; const y = scrollY; telaCurso(); scrollTo(0, y); $(`[name=nv][value="${nivelVisto}"]`, main).focus({ preventScroll: true }); dizer(`Nível ${NIVEIS[nivelVisto - 1]}. Doze aulas.`); });
}
const fontes = f => `<p class="soft src">Fonte${f.length > 1 ? 's' : ''}: ${f.map(k => `<a ${ext(FONTES[k][1])}>${esc(FONTES[k][0])}<span class="vh"> (abre em outra aba)</span></a>`).join('; ')}.</p>`;
const LINGUA = { pt: 'em português', en: 'em inglês', es: 'em espanhol' }, video = ([id, t, l]) => `<a ${ext(VIDEOS[id] || 'https://www.youtube.com/watch?v=' + id)}>${esc(t)}<span class="vh"> (abre em outra aba)</span></a> <span class="soft">YouTube, ${LINGUA[l]}</span>`;
const botaoNota = (m, p) => `<li><button type="button" data-m="${m}"${p == null ? '' : ` aria-pressed="${p}"`} aria-label="${esc(cheio(m) + '. ' + (p == null ? 'Ouvir. ' + cobrir(m) : ''))}">${mini(m)}<span>${BEM[m % 12] && p != null ? nome(m) + ' / ' + nome(m, 1) : nome(m)}</span><small>${reg(m) || 'meio'}</small></button></li>`;
function telaAula(n) {
  const l = AULAS[n - 1], ex = PECAS.filter(p => p.ex === n), mus = MUSICAS.filter(p => p.a === n), ok = feita(n), nv = nivelDe(n);
  main.innerHTML = cab(l.t, l.g, `<p style="margin:0 0 .3rem"><a href="#curso">Curso</a>, aula ${n} de ${NA}, nível ${NIVEIS[nv - 1].toLowerCase()}</p>`) + `<div class="wrap sec lesson"><div>
   ${l.mapa ? `<section><h2>Os doze furos</h2><div style="max-width:36rem">${grande(null)}</div><p>Este é o ponto de vista de quem toca. Em todas as figuras, furo cheio é coberto e furo vazio é aberto. O contorno tracejado marca os dois furos dos polegares, na parte de baixo.</p></section>` : ''}
   ${l.notas?.length ? `<section><h2>Notas desta aula</h2><ul class="notes">${l.notas.map(m => botaoNota(m)).join('')}</ul><p class="soft">Toque numa nota para ouvir.</p></section>` : ''}
   ${l.s.map(([h, it]) => `<section><h2>${h}</h2><ul>${it.map(t => `<li>${t}</li>`).join('')}</ul></section>`).join('')}
   ${l.link ? `<p><a class="btn" href="${l.link[0]}">${l.link[1]}</a></p>` : ''}
   <section class="why"><h2>Por que assim</h2><p>${l.e}</p>${fontes(l.f)}</section></div>
   <aside class="side" aria-label="Praticar e concluir">${ex.length ? `<h2>Exercícios</h2><ul class="pieces" style="padding:0;margin:0 0 1.4rem">${ex.map(p => `<li><a href="#musica-${p.id}">${esc(p.t)}</a></li>`).join('')}</ul>` : ''}
   ${mus.length ? `<h2>Músicas liberadas</h2><ul class="pieces" style="padding:0;margin:0 0 1.4rem">${mus.map(p => `<li><a href="#musica-${p.id}">${esc(p.t)}</a></li>`).join('')}</ul>` : ''}
   ${REV.T.some(x => x.a.includes(n)) ? `<h2>Rever com imagens</h2><ul class="pieces" style="padding:0;margin:0 0 1.4rem">${REV.T.filter(x => x.a.includes(n)).map(x => `<li><a href="#revisao-${x.id}">${x.t}</a></li>`).join('')}</ul>` : ''}
   <h2>Ver em vídeo</h2><p>${video(l.v)}</p>
   <h2>Pronto quando</h2><ul>${l.ok.map(t => `<li>${t}</li>`).join('')}</ul>
   <div class="row"><button type="button" class="${ok ? '' : 'pri'}" id="fim">${ok ? 'Reabrir esta aula' : `Concluir aula ${n}`}</button>${n < NA ? `<a class="btn" href="#aula-${n + 1}">Aula ${n + 1}</a>` : ''}</div></aside></div>`;
  $$('.notes button', main).forEach(b => b.onclick = () => { Som.tocar(+b.dataset.m + pref('tom'), 1.6); dizer(cobrir(+b.dataset.m)); });
  $('#fim').onclick = () => { estado.aulas[n] = { v: !ok, t: Date.now() }; marcaDia(); salvar(); if (ok) { telaAula(n); $('#fim').focus(); } else { nivelVisto = 0; const doze = AULAS.every((_, i) => nivelDe(i + 1) !== nv || feita(i + 1)); aviso(doze ? `Doze furos completos: nível ${NIVEIS[nv - 1].toLowerCase()} concluído.` : `Aula ${n} concluída.`); ir(n < NA && !doze ? `aula-${n + 1}` : 'curso'); } };
}
const TIPO = { pop: ['Você conhece de algum lugar', p => /pop/.test(p.g)], jp: ['Do Japão', p => /jp/.test(p.g)], br: ['Brasileiras', p => /br/.test(p.g)], celta: ['Celtas', p => /celta/.test(p.g)], cls: ['Clássicas', p => /cls/.test(p.g)], med: ['Renascença', p => /med/.test(p.g)], natal: ['Natal', p => /natal/.test(p.g)], mundo: ['Do mundo', p => /mundo/.test(p.g)], canon: ['Para duas vozes', p => p.cn] };
const SIT = { agora: ['Já posso tocar', p => p.a <= alcance()], aprendendo: ['Aprendendo', p => musica(p.id).s === 'aprendendo'], bem: ['Toco bem', p => musica(p.id).s === 'bem'], nova: ['Não comecei', p => !musica(p.id).s] };
const chato = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), F = { q: '', nv: '', tp: '', st: '' };
const opcoes = (o, v, t) => `<option value="">${t}</option>` + Object.entries(o).map(([k, x]) => `<option value="${k}"${k === v ? ' selected' : ''}>${Array.isArray(x) ? x[0] : x}</option>`).join('');
function telaMusicas() {
  const S = { bem: 'Toco bem', aprendendo: 'Aprendendo', '': '' }, NV = { 1: NIVEIS[0], 2: NIVEIS[1], 3: NIVEIS[2] };
  main.innerHTML = cab('Músicas', `${MUSICAS.length} melodias em domínio público, da mais fácil à mais difícil. O número é a aula que prepara para cada uma.`) + `<div class="wrap sec"><form class="filt" role="search"><label>Buscar<input type="search" id="fq" value="${esc(F.q)}" autocomplete="off"></label><label>Nível<select id="fn">${opcoes(NV, F.nv, 'Todos')}</select></label><label>Tipo<select id="ft">${opcoes(TIPO, F.tp, 'Todos')}</select></label><label>Situação<select id="fs">${opcoes(SIT, F.st, 'Todas')}</select></label></form><div class="row" style="justify-content:space-between;margin-bottom:.6rem"><p id="qt" class="soft" role="status" style="margin:0"></p><a class="btn" href="#minhas">Escrever ou editar as minhas</a></div><div id="lm"></div><p style="margin-top:1.6rem">Procurando Zelda, Ghibli ou Naruto? <a href="#jogos-e-filmes">Veja a lista de jogos, animes e filmes</a>.</p></div>`;
  const pinta = () => {
    const q = chato(F.q.trim()), l = MUSICAS.filter(p => (!F.nv || nivelDe(p.a) === +F.nv) && (!F.tp || TIPO[F.tp][1](p)) && (!F.st || SIT[F.st][1](p)) && (!q || chato(`${p.t} ${p.o} ${p.c || ''}`).includes(q)));
    /* as que a pessoa guardou vêm primeiro; não têm nível nem tipo, então esses filtros as escondem */
    const meu = F.nv || F.tp ? [] : Object.entries(estado.minhas).filter(([, x]) => x.v).sort((a, b) => b[1].t - a[1].t).map(([id]) => minha(id)).filter(p => (!F.st || SIT[F.st][1](p)) && (!q || chato(p.t).includes(q))), qt = l.length + meu.length;
    $('#qt').textContent = qt ? `${qt} ${qt === 1 ? 'música' : 'músicas'}` : 'Nenhuma música com esses filtros.';
    $('#lm').innerHTML = (meu.length ? `<h2 class="gr">Minhas músicas</h2><ul class="lessons">${meu.map(p => { const u = musica(p.id); return `<li><a href="#musica-${p.id}" class="${u.s === 'bem' ? 'done' : ''}"><span class="dot" aria-hidden="true">♪</span><span><b>${esc(p.t)}</b><span class="soft">${p.m}, ${p.bpm} por minuto</span></span><span class="tagx">${u.p ? `${S[u.s]}<br>${u.p}% das notas` : S[u.s] || extensao(p)}</span></a></li>`; }).join('')}</ul>` : '') + [1, 2, 3].map(n => { const g = l.filter(p => nivelDe(p.a) === n); return g.length ? `<h2 class="gr">${NIVEIS[n - 1]}</h2><ul class="lessons">${g.map(p => { const u = musica(p.id); return `<li><a href="#musica-${p.id}" class="${u.s === 'bem' ? 'done' : ''}"><span class="dot" aria-hidden="true">${p.a}</span><span><b>${esc(p.t)}</b><span class="soft">${esc(p.o)}.${p.c ? ' ' + esc(p.c) : ''}</span><span class="vh"> Aula ${p.a}.</span></span><span class="tagx">${u.p ? `${S[u.s]}<br>${u.p}% das notas` : S[u.s] || extensao(p)}</span></a></li>`; }).join('')}</ul>` : ''; }).join('');
  };
  $('#fq').oninput = e => { F.q = e.target.value; pinta(); }; $('#fn').onchange = e => { F.nv = e.target.value; pinta(); }; $('#ft').onchange = e => { F.tp = e.target.value; pinta(); }; $('#fs').onchange = e => { F.st = e.target.value; pinta(); }; pinta();
}
let notaSel = 79;
function telaNotas() {
  const nat = [], ac = []; for (let m = 69; m <= 89; m++) (BEM[m % 12] ? ac : nat).push(m);
  main.innerHTML = cab('As 21 notas', 'Escolha uma nota para ver, ouvir e comparar a digitação.') + `<div class="wrap sec"><div class="one" id="uma"></div><h2 style="margin-top:2rem">Naturais</h2><ul class="notes">${nat.map(m => botaoNota(m, m === notaSel)).join('')}</ul><h2>Sustenidos e bemóis</h2><ul class="notes">${ac.map(m => botaoNota(m, m === notaSel)).join('')}</ul></div>`;
  const pinta = () => { const m = notaSel, s = sopro(m); $('#uma').innerHTML = `<div>${grande(m)}</div><div><p class="big" style="margin:0">${dois(m)}</p><p>${reg(m) ? 'Região ' + (reg(m) === 'grave' ? 'grave' : 'aguda') + '. ' : ''}${cobrir(m)}</p><div class="row" style="margin-bottom:1rem"><span class="breath" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= s ? 'on' : ''}" style="height:${.5 + i * .3}rem"></i>`).join('')}</span><span>Sopro ${SOPRO[s]}</span></div>${VARIANTE_B[m] ? '<p>Esta nota varia entre fabricantes. Troque a versão em Ajustes se ela sair desafinada.</p>' : ''}<div class="row"><button type="button" class="pri" id="ouv">Ouvir</button><a class="btn" href="#afinador" id="tr">Treinar no afinador</a></div></div>`; $('#ouv').onclick = () => Som.tocar(m + pref('tom'), 1.8); $('#tr').onclick = () => { alvoAf = m; }; };
  $$('.notes button', main).forEach(b => b.onclick = () => { notaSel = +b.dataset.m; $$('.notes button', main).forEach(q => q.setAttribute('aria-pressed', q === b)); pinta(); Som.tocar(notaSel + pref('tom'), 1.4); dizer(cheio(notaSel) + '. ' + cobrir(notaSel)); }); pinta();
}
const FL = { g: '', d: '', q: '', o: '' }, DIF = { 1: 'Fácil', 2: 'Médio', 3: 'Difícil' }, ORDENAR = { sobe: 'Mais fáceis primeiro', desce: 'Mais difíceis primeiro' };
function telaLinks() {
  main.innerHTML = cab('Jogos, animes e filmes', 'Uma versão por música, com a melodia inteira e o desenho dos furos. Veja por origem ou por dificuldade.') + `<div class="wrap sec"><form class="filt" role="search"><label>Buscar<input type="search" id="lq" value="${esc(FL.q)}" autocomplete="off"></label><label>De onde<select id="lg">${opcoes(GRUPOS, FL.g, 'Todos')}</select></label><label>Dificuldade<select id="ld">${opcoes(DIF, FL.d, 'Todas')}</select></label><label>Ordem<select id="lo">${opcoes(ORDENAR, FL.o, 'Por origem')}</select></label></form><p class="soft" id="lt" role="status"></p><div id="ll"></div>
  <section class="note-box" style="margin-top:2rem"><h2>Como usar esta lista</h2><p>Essas músicas têm direitos autorais, então as notas ficam nos sites de quem fez os arranjos. A maioria é do canal OCWALK, que mostra a digitação de 12 furos enquanto toca. A dificuldade é a que o canal informa. Quando ele não informa, usei a que outro site dá à mesma música.</p><p>No site Ocarina Folio, deixe marcado “C 12-hole” e toque em Play: a música toca e a página acompanha. No botão 100% você diminui a velocidade.</p><p>Quando aparece “semitons abaixo” ou “acima”, o arranjo mudou de tom para caber na ocarina. Só importa se você tocar junto com a gravação original.</p><p>Escolhi os vídeos pelos títulos e descrições, em dezembro de 2026, sem conseguir assistir a eles. No Ocarina Folio, conferi a tablatura. Se um vídeo sair do ar, busque o mesmo nome no <a ${ext('https://www.youtube.com/@OcarinaWalk')}>canal OCWALK</a>.</p><p>Quer treinar no seu ritmo? Anote as notas em <a href="#minhas">Minhas músicas</a> e use o player daqui.</p></section>
  <section style="margin-top:2rem"><h2>Já estão no app, livres para tocar</h2><p>Clássicos em domínio público que você conhece de jogos, animes e filmes.</p><ul class="pieces two">${MUSICAS.filter(p => /pop/.test(p.g) && p.c).map(p => `<li><a href="#musica-${p.id}"><b>${esc(p.t)}</b><span>${esc(p.c)}</span></a></li>`).join('')}</ul></section></div>`;
  const url = v => /^https/.test(v) ? v : 'https://www.youtube.com/watch?v=' + v;
  const linha = x => `<li><div><a ${ext(url(x[3]))}>${esc(x[1])}</a><p class="soft">${esc(x[2])}${x[7] ? (/^https/.test(x[3]) ? '. Site: ' : '. Canal: ') + esc(x[7]) : ''}${x[5] ? `. Arranjo ${Math.abs(x[5])} ${Math.abs(x[5]) > 1 ? 'semitons' : 'semitom'} ${x[5] > 0 ? 'acima' : 'abaixo'}` : ''}</p></div><div class="ld">${x[6] ? `<a ${ext(x[6])}>Só a tablatura<span class="vh"> de ${esc(x[1])}</span></a>` : ''}${FL.o && FL.g ? '' : `<span class="nvl n${x[4]}">${FL.o ? GRUPOS[x[0]] : DIF[x[4]] || 'Sem nível'}</span>`}</div></li>`;
  const pinta = () => {
    const q = chato(FL.q.trim()), l = LINKS.filter(x => (!FL.g || x[0] === FL.g) && (!FL.d || x[4] === +FL.d) && (!q || chato(`${x[1]} ${x[2]} ${GRUPOS[x[0]]}`).includes(q)));
    $('#lt').textContent = l.length ? `${l.length} ${l.length === 1 ? 'música' : 'músicas'}. Os links abrem em outra aba.` : 'Nada com esses filtros.';
    /* por origem: uma seção por jogo ou anime; por dificuldade: uma seção por nível, e cada linha diz de onde veio */
    const secoes = FL.o ? [...(FL.o === 'sobe' ? [1, 2, 3] : [3, 2, 1]), 0].map(n => [DIF[n] || 'Sem nível informado', l.filter(x => x[4] === n)]) : Object.entries(GRUPOS).map(([k, t]) => [t, l.filter(x => x[0] === k).sort((a, b) => (a[4] || 4) - (b[4] || 4))]);
    $('#ll').innerHTML = secoes.map(([t, g]) => g.length ? `<section><h2 class="gr">${t}</h2><ul class="links">${g.map(linha).join('')}</ul></section>` : '').join('');
  };
  $('#lq').oninput = e => { FL.q = e.target.value; pinta(); }; $('#lg').onchange = e => { FL.g = e.target.value; pinta(); }; $('#ld').onchange = e => { FL.d = e.target.value; pinta(); }; $('#lo').onchange = e => { FL.o = e.target.value; pinta(); }; pinta();
}
/* ---------- Revisão ilustrada ---------- */
const REV = Revisao({ CORPO, circ, furos, nome }), rv = id => REV.T.find(x => x.id === id), GRUPO_REV = [...NIVEIS, 'A ocarina'], INTERVALO = [1, 3, 7, 21, 60];
const figura = ([k, leg]) => `<figure>${REV.FIG[k]()}<figcaption>${leg}</figcaption></figure>`;
/* volta em 1, 3, 7, 21 e 60 dias; um assunto entra na fila quando a aula dele é concluída */
const vence = x => { const q = estado.revisoes[x.id]; return q?.v ? q.t + INTERVALO[q.v - 1] * 864e5 : x.a.some(feita) ? 0 : Infinity; };
const paraRever = () => REV.T.filter(x => vence(x) <= Date.now() + 36e5 * 4).sort((a, b) => vence(a) - vence(b));
const quando = x => { const q = estado.revisoes[x.id]; if (!q?.v) return x.a.some(feita) ? 'Para rever' : 'Novo'; const d = Math.ceil((vence(x) - Date.now()) / 864e5); return d <= 0 ? 'Para rever' : d === 1 ? 'Volta amanhã' : `Volta em ${d} dias`; };
function telaRevisao() {
  const f = paraRever();
  main.innerHTML = cab('Revisão', 'Cada assunto do curso em uma página: ilustração, explicação curta e perguntas para conferir se você lembra.') + `<div class="wrap sec"><div class="note-box rvh"><p><b>${f.length ? `Para rever hoje: ${f.length} ${f.length === 1 ? 'assunto' : 'assuntos'}.` : 'Nada para rever hoje.'}</b> ${f.length ? '' : 'Os assuntos entram na fila quando você conclui a aula deles. '}Depois de cada revisão o assunto volta em 1, 3, 7, 21 e 60 dias.</p><p class="row">${f.length ? `<a class="btn pri" href="#revisao-${f[0].id}">Começar: ${f[0].t}</a>` : ''}<a class="btn" href="#notas">Tabela das 21 notas</a></p></div>
  ${GRUPO_REV.map((g, i) => `<h2 class="gr">${g}</h2><ul class="rv">${REV.T.filter(x => x.nv === i + 1).map(x => `<li><a href="#revisao-${x.id}"><span class="cap" aria-hidden="true">${REV.FIG[x.fig[0][0]]().replace(/ role="img" aria-label="[^"]*"/, '')}</span><b>${x.t}</b><span class="soft">${x.d}</span><span class="qd${quando(x) === 'Para rever' ? ' on' : ''}">${quando(x)}</span></a></li>`).join('')}</ul>`).join('')}
  <h2 class="gr">Aulas em vídeo</h2><p>Não achei videoaulas de ocarina em domínio público. Estas são grátis no YouTube e cobrem o caminho inteiro.</p><ul class="pieces two vids">${[['99vir6XCOcU', 'Todas as posições em Dó, 12 furos', 'pt'], ['IjYnRY8HeDg', 'Aula 3: Sol, Lá e Si', 'pt'], ['0G9Wz9udYuY', 'Curso em 14 partes, com David Erick Ramos', 'en'], ['PLplaylist-octalk', 'OcTalk: tutoriais de técnica', 'en'], ['1yy3aDzxZQ4', 'Três aulas com músicas do Zelda', 'en'], ['PLplaylist-es', 'Lições para ocarina de 12 furos', 'es']].map(v => `<li>${video(v)}</li>`).join('')}</ul>
  <p class="soft src">Por que perguntas e intervalos: tentar lembrar fixa mais do que reler, no teste feito dias depois (${`<a ${ext(FONTES.teste[1])}>${FONTES.teste[0]}</a>`}), e em músicos a precisão cresceu quando havia um dia entre os treinos (${`<a ${ext(FONTES.simmons[1])}>${FONTES.simmons[0]}</a>`}). Os intervalos exatos são uma escolha prática deste app.</p></div>`;
}
function telaAssunto(id) {
  const i = REV.T.findIndex(x => x.id === id), g = REV.T[i], ant = REV.T[i - 1], seg = REV.T[i + 1];
  main.innerHTML = cab(g.t, g.d, `<p style="margin:0 0 .3rem"><a href="#revisao">Revisão</a>, ${GRUPO_REV[g.nv - 1].toLowerCase()}</p>`) + `<div class="wrap sec assunto"><div class="figs">${g.fig.map(figura).join('')}</div><div class="art">${g.p.map(t => `<p>${t}</p>`).join('')}
   <h2>Para guardar</h2><ul>${g.g.map(t => `<li>${t}</li>`).join('')}</ul>
   <h2>Você lembra?</h2><p class="soft">Responda em voz alta antes de abrir.</p>${g.q.map(([q, a]) => `<details class="perg"><summary>${q}</summary><p>${a}</p></details>`).join('')}
   <div class="row" style="margin:1.4rem 0 .6rem"><button type="button" class="pri" data-r="1">Lembrei de tudo</button><button type="button" data-r="0">Rever amanhã</button></div><p id="rq" class="soft" role="status">${estado.revisoes[id]?.v ? quando(g) + '.' : ''}</p>
   ${g.l || g.a.length ? `<h2>Praticar</h2><ul class="pieces">${g.l ? `<li><a href="${g.l[0]}">${g.l[1]}</a></li>` : ''}${g.a.map(n => `<li><a href="#aula-${n}">Aula ${n}: ${AULAS[n - 1].t}</a></li>`).join('')}</ul>` : ''}${fontes(g.f)}</div>
   <nav class="row pn" aria-label="Outros assuntos">${ant ? `<a class="btn" href="#revisao-${ant.id}">Anterior: ${ant.t}</a>` : ''}${seg ? `<a class="btn" href="#revisao-${seg.id}">Próximo: ${seg.t}</a>` : ''}</nav></div>`;
  $$('[data-r]', main).forEach(b => b.onclick = () => { const q = estado.revisoes[id]?.v || 0; estado.revisoes[id] = { v: +b.dataset.r ? Math.min(5, q + 1) : 1, t: Date.now() }; marcaDia(); salvar(); const f = paraRever().filter(x => x.id !== id)[0]; $('#rq').innerHTML = `${quando(g)}.${f ? ` <a href="#revisao-${f.id}">Próximo da fila: ${f.t}</a>` : ' Fila de hoje vazia.'}`; dizer($('#rq').textContent); $$('[data-r]', main).forEach(x => x.disabled = true); $('#rq a')?.focus(); });
}
const NO_CLAUDE = self !== top;
const semMic = e => e?.name === 'AbortError' ? '' : e?.name === 'NotFoundError' ? 'Não encontrei um microfone neste aparelho.' : !NO_CLAUDE ? 'O microfone não foi liberado. Toque de novo e escolha Permitir. Se a pergunta não aparecer, feche o app e abra outra vez.' : 'O microfone não foi liberado. No app do Claude ele não funciona: abra esta página no navegador do celular ou do computador. Se você acabou de permitir e a página recarregou, toque no botão de novo.';

/* ---------- Afinador ---------- */
let alvoAf = null;
const rotTom = o => ({ 0: 'Dó, alto (a mais comum)', 12: 'Dó, soprano', 5: 'Fá, alto', 17: 'Fá, soprano', [-12]: 'Dó, baixo', [-7]: 'Fá, baixo', 7: 'Sol, soprano', [-5]: 'Sol, alto' }[o] || `${PT[((o % 12) + 12) % 12]}, ${Math.abs(o)} semitons ${o > 0 ? 'acima' : 'abaixo'}`);
function telaAfinador() {
  main.innerHTML = cab('Afinador', 'Mostra a nota que você toca e se falta ou sobra ar. O som fica no seu aparelho: nada é gravado nem enviado.') + `<div class="wrap sec tuner"><div class="meter"><div class="row" style="justify-content:space-between"><button type="button" class="pri" id="lig">Ligar o microfone</button><label class="row" for="alvo" style="font-weight:600">Nota<select id="alvo"><option value="">Qualquer uma</option>${[...Array(21)].map((_, i) => `<option value="${69 + i}"${alvoAf === 69 + i ? ' selected' : ''}>${cheio(69 + i)}</option>`).join('')}</select></label></div>
   <p id="an" class="big${alvoAf ? '' : ' idle'}" style="margin:1.2rem 0 0">${alvoAf ? cheio(alvoAf) : 'Toque uma nota'}</p><p id="am" style="min-height:1.6em;font-weight:700">Microfone desligado.</p>
   <div class="scale" aria-hidden="true"><span class="zone"></span><span class="mid"></span><span class="nd" id="nd"></span></div><div class="ends" aria-hidden="true"><span>baixo, falta ar</span><span>afinado</span><span>alto, sobra ar</span></div>
   <h2 class="h3" style="margin-top:1.4rem">Linha do sopro</h2><canvas id="cv" role="img" aria-label="Gráfico da afinação nos últimos seis segundos"></canvas>
   <h2 class="h3" style="margin-top:1rem">Nota longa: 4 segundos dentro da faixa</h2><div class="hold" role="progressbar" aria-label="Tempo afinado" aria-valuemin="0" aria-valuemax="4" aria-valuenow="0" id="hd"><i></i></div><p id="hc" class="soft" style="margin:.5rem 0 0">Escolha uma nota ou toque qualquer uma.</p></div>
   <div><h2>Digitação</h2><div id="af">${grande(alvoAf ?? 79, false)}</div><p id="at" style="margin-top:.6rem">${cobrir(alvoAf ?? 79)}</p><button type="button" id="ref">Ouvir ${cheio(alvoAf ?? 79)}</button>
   <h2 style="margin-top:2.4rem">Em que afinação está a minha ocarina?</h2><p>Cubra os dez furos principais, deixe abertos os dois pequenos e sopre de leve, bem estável. É a digitação do Dó.</p><button type="button" id="desc">Descobrir com um sopro</button><p id="dr" role="status" style="margin-top:.9rem"></p></div></div>`;
  const nd = $('#nd'), an = $('#an'), am = $('#am'), cv = $('#cv'), hd = $('#hd'), hist = []; let med = [], figura = alvoAf ?? 79, seg = 0, fora = 0, ant = 0, vezes = 0, fala = 0, ultimo = '', cal = null, cor = {};
  const fig = m => { if (m === figura) return; figura = m; $('#af').innerHTML = grande(m, false); $('#at').textContent = cobrir(m); $('#ref').textContent = 'Ouvir ' + cheio(m); };
  const cores = () => { const s = getComputedStyle(document.documentElement), t = document.createElement('i'); main.append(t); const c = v => { t.style.color = `var(${v})`; return getComputedStyle(t).color; }; cor = { hot: c('--hot'), ink: c('--ink'), cob: c('--cob') }; t.remove(); };
  const traco = () => {
    const r = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    const x = cv.getContext('2d'); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); const Y = c => h / 2 - limita(c, -60, 60) / 60 * (h / 2 - 4);
    x.fillStyle = cor.hot; x.fillRect(0, Y(15), w, Y(-15) - Y(15)); x.strokeStyle = cor.ink; x.lineWidth = 1; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
    x.strokeStyle = cor.cob; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); let p = false; const t = performance.now();
    for (const q of hist) { const px = w - (t - q.t) / 6000 * w; if (q.c == null) { p = false; continue; } p ? x.lineTo(px, Y(q.c)) : x.moveTo(px, Y(q.c)); p = true; } x.stroke();
  };
  const ouve = r => {
    const dt = ant ? Math.min(.1, (r.t - ant) / 1000) : 0; ant = r.t; while (hist.length && r.t - hist[0].t > 6000) hist.shift();
    let msg;
    if (r.midi && r.c > .8) {
      med.push(r.midi); if (med.length > 5) med.shift(); const abs = [...med].sort((a, b) => a - b)[med.length >> 1], m = abs - pref('tom'), perto = Math.round(m), alvo = alvoAf ?? perto, c = (m - alvo) * 100;
      if (cal) { cal.push({ t: r.t, m: abs }); while (r.t - cal[0].t > 1200) cal.shift(); const v = cal.map(q => q.m), d = Math.max(...v) - Math.min(...v); if (r.t - cal[0].t > 1000 && v.length > 20 && d < .5) acha(v.reduce((a, b) => a + b) / v.length); }
      const longe = Math.abs(c) > 60; an.classList.remove('idle'); an.textContent = perto >= 69 && perto <= 89 ? cheio(perto) : nome(perto); if (alvoAf == null && DIGITACAO[perto]) fig(perto);
      nd.classList.add('on'); nd.style.left = 50 + limita(c, -50, 50) + '%'; hist.push({ t: r.t, c: longe ? null : c });
      const dentro = Math.abs(c) <= 15; msg = longe ? `Você está em ${cheio(perto)}. Procure ${cheio(alvo)}.` : dentro ? 'Afinado. Segure assim.' : c < 0 ? 'Um pouco baixo: sopre um pouco mais firme.' : 'Um pouco alto: alivie o sopro.';
      if (dentro) { seg += dt; fora = 0; } else { fora += dt; if (fora > .25) seg = 0; }
      if (seg >= 4) { vezes++; seg = 0; aviso(`${cheio(alvo)} firme por 4 segundos.`); $('#hc').textContent = `Notas longas completas agora: ${vezes}.`; }
    } else { med = []; hist.push({ t: r.t, c: null }); fora += dt; if (fora > .25) seg = 0; nd.classList.remove('on'); msg = 'Ouvindo. Toque uma nota.'; }
    if (am.textContent !== msg && r.t - ultT > 180) { am.textContent = msg; ultT = r.t; }
    if (r.t - fala > 2500 && msg !== ultimo && r.midi) { fala = r.t; ultimo = msg; dizer(an.textContent + '. ' + msg); }
    $('i', hd).style.width = seg / 4 * 100 + '%'; hd.setAttribute('aria-valuenow', seg.toFixed(1)); traco();
  };
  let ultT = 0;
  const acha = m => {
    cal = null; const o = Math.round(m) - 72, dr = $('#dr'); $('#desc').textContent = 'Testar de novo';
    if (Math.abs(o) > 24) { dr.textContent = 'O som ficou fora do esperado. Confira os furos e tente de novo.'; return; }
    dr.textContent = `Parece uma ocarina em ${rotTom(o)}. ` + (o === pref('tom') ? 'O app já está nessa afinação.' : '');
    if (o !== pref('tom')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pri'; b.textContent = 'Usar essa afinação'; b.onclick = () => { setPref('tom', o); dr.textContent = `Pronto. O app agora usa ${rotTom(o)}. As digitações continuam com os mesmos nomes.`; }; dr.append(b); if (Math.abs(o) <= 2) dr.append(' Se o sopro saiu forte ou fraco demais, repita o teste antes de trocar.'); }
  };
  const ligar = async () => { try { await Som.mic.ligar(); marcaDia(); cores(); ant = 0; Som.mic.ouvinte = ouve; $('#lig').textContent = 'Desligar o microfone'; $('#lig').classList.remove('pri'); am.textContent = 'Ouvindo. Toque uma nota.'; return true; } catch (e) { if (am.isConnected) { am.textContent = semMic(e); dizer(am.textContent); } return false; } };
  const desligar = () => { Som.mic.desligar(); cal = null; $('#lig').textContent = 'Ligar o microfone'; $('#lig').classList.add('pri'); am.textContent = 'Microfone desligado.'; nd.classList.remove('on'); };
  $('#lig').onclick = () => Som.mic.ligado ? desligar() : ligar();
  $('#alvo').onchange = e => { alvoAf = e.target.value ? +e.target.value : null; seg = 0; hist.length = 0; if (alvoAf) { fig(alvoAf); if (!Som.mic.ligado) { an.classList.remove('idle'); an.textContent = cheio(alvoAf); } } };
  $('#ref').onclick = () => Som.tocar(figura + pref('tom'), 2);
  $('#desc').onclick = async () => { if (!Som.mic.ligado && !await ligar()) { $('#dr').textContent = 'Sem microfone não dá para testar. Você também pode escolher a afinação em Ajustes.'; return; } cal = []; $('#dr').textContent = 'Ouvindo. Segure o Dó por um segundo.'; };
  cores(); traco(); limpar = () => Som.mic.desligar();
}

/* ---------- Player ---------- */
function telaPeca(id) {
  const p = ler(peca(id)), N = p.notas, B = p.compassos, est = musica(id), PT = p.partes || [], nb = b => p.ana ? b : b + 1, partes = {}; for (const q of PT) partes[q.t] = (partes[q.t] || 0) + 1;
  const ptNome = q => q.t.length === 1 ? 'Parte ' + q.t : q.t, ptVez = q => partes[q.t] > 1 ? `, ${q.v}ª vez` : '', ptFim = k => (PT[k + 1]?.i ?? B.length) - 1, ptDe = b => { let k = PT.length - 1; while (k > 0 && PT[k].i > b) k--; return k; };
  const S = { i: 0, modo: 'ouvir', vel: est.v, rep: false, sobe: false, voz: !!p.cn, avalia: false, de: 0, ate: B.length - 1 }; const volta = p.ex ? [`#aula-${p.ex}`, `Aula ${p.ex}`] : p.gerada ? ['#escalas', 'Escalas'] : p.minha ? ['#minhas', 'Minhas músicas'] : ['#musicas', 'Músicas'], temAc = p.pulsos.length > 0;
  while (N[S.i].m == null) S.i++;
  document.body.classList.add('playing-view');
  const compOp = f => B.map((_, i) => `<option value="${i}"${i === f ? ' selected' : ''}>${nb(i) || 'entrada'}</option>`).join('');
  main.innerHTML = `<div class="field"><div class="wrap head ph"><div class="row"><a class="vta" href="${volta[0]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>${volta[1]}</a>${p.a || p.minha ? `<label class="row" for="st">Como está<select id="st"><option value="">Não comecei</option><option value="aprendendo">Aprendendo</option><option value="bem">Toco bem</option></select></label>` : ''}</div><h1 tabindex="-1">${esc(p.t)}</h1>${p.o ? `<p>${esc(p.o)}</p>` : ''}</div></div>
  <div class="wrap play${pref('dig') ? '' : ' nodig'}" id="play"><div class="ctl"><section class="now" aria-label="Nota atual"><a class="sai" href="${volta[0]}" aria-label="Voltar para ${volta[1]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a><div id="fig">${grande(N[S.i].m, false)}</div><div class="nx"><p class="nm"><span class="big" id="nn"></span><span id="nd2"></span></p><ol id="fl" aria-hidden="true"></ol></div>
    <div class="bt" aria-hidden="true"><span id="cp"></span><span id="ts">${[...Array(Math.round(p.comp / p.k))].map((_, i) => `<i>${i + 1}</i>`).join('')}</span></div><div class="dz"><p class="fb" id="fb"></p><p id="pr"></p></div></section>
   <section class="trans" aria-label="Controles"><fieldset class="chips"><legend class="vh">Modo</legend>${[['ouvir', 'Ouvir'], ['junto', 'Tocar junto'], ['tempo', 'No meu tempo']].map(([v, t]) => `<label class="chip"><input type="radio" name="modo" id="m-${v}" value="${v}"${v === 'ouvir' ? ' checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
    <label class="ck" id="lav" for="av" hidden><input type="checkbox" id="av">Avaliar pelo microfone</label>
    <div class="keys"><button type="button" id="an1" aria-label="Nota anterior">◀</button><button type="button" class="pri" id="go">Tocar</button><button type="button" id="pr1" aria-label="Próxima nota">▶</button></div>
    <details id="op"><summary><span id="su"></span></summary><div class="opts"><div class="speed"><button type="button" id="v-" aria-label="Mais devagar">−</button><output id="vo" for="v- v+"></output><button type="button" id="v+" aria-label="Mais rápido">+</button></div><label for="rp"><input type="checkbox" id="rp">Repetir</label><div class="row"><label for="de">do compasso <select id="de">${compOp(0)}</select></label><label for="ate">ao <select id="ate">${compOp(B.length - 1)}</select></label></div><label for="sb"><input type="checkbox" id="sb">Subir 5% a cada volta</label>${temAc ? `<label for="ac"><input type="checkbox" id="ac"${pref('acordes') ? ' checked' : ''}>Acordes de acompanhamento</label>` : ''}${p.cn ? '<label for="vz"><input type="checkbox" id="vz" checked>Segunda voz do cânone</label>' : ''}<label for="gu"><input type="checkbox" id="gu"${pref('guia') ? ' checked' : ''}>Ouvir a melodia no Tocar junto</label><label for="mt"><input type="checkbox" id="mt"${pref('met') ? ' checked' : ''}>Metrônomo no modo Ouvir</label><label class="vt" for="vt">Partitura<select id="vt">${[['auto', 'Ajuste automático'], ['comp', 'Mais compassos por linha'], ['dig', 'Digitação em cada nota']].map(([v, t]) => `<option value="${v}"${pref('vista') === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label><label for="ct"><input type="checkbox" id="ct"${pref('conta') ? ' checked' : ''}>Contar os tempos embaixo</label><label for="dg"><input type="checkbox" id="dg"${pref('dig') ? ' checked' : ''}>Mostrar a digitação</label></div></details></section></div>
   <div class="folha"><h2 class="vh">Partitura</h2>${PT.length > 1 ? `<nav class="mapa" aria-label="Partes da música, na ordem em que se toca"><ol>${PT.map((q, k) => `<li><button type="button" data-pt="${k}" aria-label="${esc(ptNome(q) + ptVez(q))}, do compasso ${nb(q.i) || 1} ao ${nb(ptFim(k))}">${esc(q.t)}</button></li>`).join('')}</ol></nav>` : ''}<div id="res" class="note-box" hidden></div><div class="tabs" id="tb" role="group" aria-label="Partitura. Use as setas para andar entre as notas."></div>
   <div class="leg"><p>Compasso ${p.m}, ${extensao(p)}.${p.c ? ' ' + esc(p.c) : ''}</p><p class="soft">A faixa azul mostra quanto dura cada nota, e os números embaixo dela contam os tempos. A seta ↑ marca as notas agudas e a ↓, as graves.${temAc ? ' As letras acima da pauta são a cifra, para violão ou teclado.' : ''}${PT.length > 1 ? ' As repetições já estão escritas na ordem: é só ler de cima para baixo.' : ''} No desenho grande, o contorno laranja marca os dedos que mudam na nota seguinte.${pref('atalhos') ? ' Atalhos: espaço toca e pausa, setas mudam a nota, + e − mudam a velocidade.' : ''}</p><p class="soft">Enquanto a música toca, a página não rola. Quando você chega à metade de baixo, as próximas linhas já apareceram no alto: termine a de baixo e continue lá em cima. O tracejado marca o próximo compasso.</p><p class="soft" id="semdig" hidden>Para ver a digitação embaixo de cada nota, abra as opções do player e, em Partitura, escolha “Digitação em cada nota”. Cabem menos compassos por linha.</p></div></div></div>`;
  const /* compassos em branco antes da música: dois no ternário */ VAZIOS = /^3\//.test(p.m) ? 2 : 1, CONTA = `${VAZIOS > 1 ? 'Dois compassos' : 'Um compasso'} de contagem e você entra.`, AVD = CONTA + ' Só o metrônomo toca: use fone, se puder.', fb = $('#fb'), figS = $('#fig svg'), tb = $('#tb'), cur = document.createElement('i'), tsI = $$('#ts i'); cur.className = 'cur'; cur.hidden = true; if (matchMedia('(min-width:1001px)').matches) $('#op').open = true;
  let bts = [], sis = [], cps = [], M = null, larg = 0, tIni = 0, tempoVisto = -1;
  let pal = null, canal = null, tq = 0, raf = 0, fila = [], prox = 0, quando = 0, linha = -1;
  const faixa = () => S.rep ? [B[S.de], (B[S.ate + 1] ?? N.length) - 1] : [0, N.length - 1], bpm = () => p.bpm * S.vel / 100;
  /* partitura: refeita quando a largura ou uma opção muda */
  function desenhar() {
    larg = tb.clientWidth; const K = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; M = Folha(p, larg, K, { mini: pref('dig'), vista: pref('vista'), pauta: pref('pauta') || !pref('dig'), conta: pref('conta'), letra: !!p.l });
    const err = bts.map((b, i) => b.classList.contains('er') ? i : -1).filter(i => i >= 0), foco = tb.contains(document.activeElement); tb.innerHTML = M.html; bts = $$('.n[data-i]', tb); sis = $$('.sis', tb); cps = B.map(() => []); for (const c of $$('.cp', tb)) cps[+c.dataset.b].push(c); err.forEach(i => bts[i].classList.add('er')); $('#semdig').hidden = M.dig || !pref('dig'); linha = -1; margem(); pal = null; mostrar(S.i, false); pintaFaixa(); if (foco) bts[S.i].focus({ preventScroll: true });
  }
  /* com a música parada, o menu continua embaixo */
  const menu = () => { const n = $('nav.main'); return getComputedStyle(n).position === 'fixed' ? n.offsetHeight : 0; };
  const margem = () => { const n = $('.now'), cs = getComputedStyle(n); document.body.style.setProperty('--nav', menu() + 'px'); tb.style.setProperty('--sm', (cs.position === 'sticky' ? n.offsetHeight + 12 : $('header.top').offsetHeight + Math.max(16, innerHeight * .1)) + 'px'); };
  const conta = q => { if (q === tempoVisto) return; tempoVisto = q; tsI.forEach((x, i) => x.classList.toggle('on', i === q)); };
  const pulso = s => { const n = N[S.i], z = p.ana && !n.bar ? -p.comp : p.ini[n.bar]; return Math.floor((s - z) / p.k + 1e-3); };
  function mostrar(i, rolar = true) {
    const ant = N[S.i].bar; bts[S.i].removeAttribute('aria-current'); bts[S.i].tabIndex = -1; S.i = i; const n = N[i], b = bts[i]; b.setAttribute('aria-current', 'true'); b.tabIndex = 0; if (ant !== n.bar) cps[ant].forEach(c => c.classList.remove('on')); cps[n.bar].forEach(c => c.classList.add('on'));
    let q = i - 1; while (q >= 0 && N[q].m == null) q--; let z = i + 1; while (z < N.length && (N[z].m == null || N[z].lig)) z++;
    const m = n.m ?? N[z]?.m ?? N[q].m, c = furos(m), a = z < N.length ? furos(N[z].m) : c;
    $$('.h', figS).forEach(h => { const on = c.includes(h.dataset.h); h.classList.toggle('on', on); h.classList.toggle('ch', on !== a.includes(h.dataset.h)); }); figS.setAttribute('aria-label', cheio(m, n.b) + '. ' + cobrir(m));
    $('#nn').textContent = n.m == null ? 'Pausa' : nome(n.m, n.b); $('#nd2').textContent = n.m == null ? '' : reg(n.m);
    let f = '', w = z; for (let k = 0; k < 3 && w < N.length; w++) if (N[w].m != null && !N[w].lig) { f += `<li>${mini(N[w].m)}<b>${nome(N[w].m, N[w].b)}</b>${N[w].m >= 84 ? '↑' : N[w].m < 72 ? '↓' : ''}</li>`; k++; } $('#fl').innerHTML = f || '<li class="uf">Última nota</li>';
    $('#pr').textContent = z < N.length ? `Depois, ${cheio(N[z].m, N[z].b)}: ${troca(m, N[z].m).toLowerCase()}` : 'Última nota.';
    const k = PT.length > 1 ? ptDe(n.bar) : -1; $('#cp').innerHTML = `${k >= 0 ? esc(ptNome(PT[k])) + (nb(n.bar) ? ',<span class="tt"> compasso</span>' : ',') : 'Compasso'} ${nb(n.bar) ? `${nb(n.bar)} de ${nb(B.length - 1)}` : k >= 0 ? 'entrada' : 'de entrada'}`; if (k >= 0) $$('[data-pt]', main).forEach((x, j) => j === k ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current'));
    conta(pulso(n.s));
    const l = M.cel[i].l; if (ant !== n.bar || l !== linha) { $$('.cp.px', tb).forEach(c => c.classList.remove('px')); const b2 = repete() && n.bar === S.ate ? S.de : n.bar + 1; if (tocandoAgora && cps[b2] && M.cel[B[b2]].l !== l) cps[b2][0].classList.add('px'); }
    if (l !== linha) { linha = l; sis[l].append(cur); if (pal) virar(l); else if (rolar) irPara(l); }
  }
  const repete = () => S.rep && !(S.modo === 'junto' && S.avalia), titulo = l => { const t = sis[l].previousElementSibling; return t?.classList.contains('pt') ? t : null; };
  const barra = () => innerWidth > 1000 ? 0 : (getComputedStyle($('.trans')).display === 'contents' ? $('.keys') : $('.trans')).offsetHeight;
  function irPara(l) { const e = sis[l], t = titulo(l), cabe = innerHeight - parseFloat(tb.style.getPropertyValue('--sm')) - barra() - menu(); (t && t.offsetHeight + e.offsetHeight + 24 < cabe ? t : e).scrollIntoView({ block: 'start', behavior: calmo.matches || tocandoAgora ? 'auto' : 'smooth' }); }

  /* Palco: enquanto toca, nada rola. A partitura fica parada em duas metades; quando a música entra numa,
     a outra troca as linhas já tocadas pelas próximas. A linha que está soando nunca sai do lugar. */
  const depois = l => { const [a, z] = faixa(); return l === M.cel[z].l ? repete() ? M.cel[a].l : -1 : l + 1 < sis.length ? l + 1 : -1; };
  /* primeiro as linhas; os títulos das partes e uma folga entram se sobrar espaço */
  function encher(l, cap, fora) {
    const ls = []; let y = 0; while (l >= 0 && !fora.includes(l) && !ls.includes(l) && (!ls.length || y + pal.alt[l] <= cap + .5)) { ls.push(l); y += Math.min(cap, pal.alt[l]); l = depois(l); }
    let resto = cap - y; const com = ls.filter(x => titulo(x) && (resto -= pal.ht) >= 0); resto = Math.max(0, cap - y - com.length * pal.ht); const folga = Math.min(pal.ht * .7, resto / ls.length); y = 0; for (const x of ls) { const c = com.includes(x); pal.pos[x] = [y, c, Math.min(1, cap / pal.alt[x])]; y += pal.alt[x] + (c ? pal.ht : 0) + folga; } return { ls, prox: l };
  }
  function pintar(g, y0, nova) { for (const l of g.ls) { const [y, t, z] = pal.pos[l], e = sis[l], c = titulo(l); e.style.transform = z < 1 ? `scale(${z.toFixed(3)})` : ''; if (t) { c.style.top = y0 + y + 'px'; c.classList.add('vis'); c.classList.toggle('nova', nova); } e.style.top = y0 + y + (t ? pal.ht : 0) + 'px'; e.classList.add('vis'); e.classList.toggle('nova', nova); } }
  const apagar = g => { for (const l of g.ls) { sis[l].classList.remove('vis', 'ja', 'nova'); titulo(l)?.classList.remove('vis', 'nova'); } };
  const jaTocadas = l => { if (!pal.fixo) { const g = pal.G[pal.m].ls, k = g.indexOf(l); g.forEach((x, i) => sis[x].classList.toggle('ja', i < k)); } };
  const alinhar = () => { const d = tb.getBoundingClientRect().top - pal.topo; if (Math.abs(d) > 2) scrollBy({ top: d, behavior: 'instant' }); };
  function virar(l) {
    if (pal.fixo) return pal.fixo.includes(l) ? undefined : montar();
    if (!pal.G[pal.m].ls.includes(l)) { const o = 1 - pal.m; if (!pal.G[o].ls.includes(l)) return montar(); apagar(pal.G[pal.m]); pal.G[pal.m] = encher(pal.G[o].prox, pal.cap[pal.m], pal.G[o].ls); pintar(pal.G[pal.m], pal.m ? pal.cap[0] : 0, true); pal.m = o; alinhar(); }
    jaTocadas(l);
  }
  function montar() {
    if (!tocandoAgora) return; const l0 = linha, K = M.K, play = $('#play'); limparPalco(); tb.classList.add('palco'); pal = { ht: 24 * K, pos: {}, m: 0, fixo: null };
    const mede = () => { const v = (play.classList.contains('estreito') ? 2 : 4) * K; pal.alt = sis.map(e => e.offsetHeight + v); const n = $('.now'); pal.topo = innerWidth <= 1000 ? n.offsetHeight + 5 : $('header.top').offsetHeight + 14; pal.H = innerHeight - barra() - pal.topo - 2; }; mede();
    const [a, z] = faixa(), la = repete() ? M.cel[a].l : l0, lz = M.cel[z].l, todas = sis.map((_, l) => l).slice(la, lz + 1), maior = () => Math.max(...todas.map(l => pal.alt[l])), soma = todas.reduce((q, l) => q + pal.alt[l] + (titulo(l) ? pal.ht : 0), 0);
    if (soma > pal.H && pal.H < 1.72 * maior() && innerWidth <= 1000) { play.classList.add('estreito'); mede(); } const hl = maior() * .86;
    if (soma <= pal.H) { pal.fixo = todas; pintar(encher(la, 1e9, []), 0, false); }
    else {
      if (pal.H < 2 * hl) { limparPalco(); margem(); irPara(l0); return; }
      /* onde dividir a página: o corte com menos trocas até o fim */
      let melhor = null; for (let f = .5; f < .82; f += .02) { const c = pal.H * f; if (c < hl - .5 || pal.H - c < hl - .5) continue; let l = l0, q = 0, ant = []; while (l >= 0 && q < 200) { const g = encher(l, q % 2 ? pal.H - c : c, ant); if (!g.ls.length) break; ant = g.ls; l = g.prox; q++; if (repete() && l === la) break; } if (!melhor || q < melhor[0]) melhor = [q, c]; }
      const c = melhor ? melhor[1] : pal.H / 2; pal.cap = [c, pal.H - c]; const g = encher(l0, c, []); pal.G = [g, encher(g.prox, pal.cap[1], g.ls)]; pintar(pal.G[0], 0, false); pintar(pal.G[1], c, false); jaTocadas(l0);
    }
    if (innerWidth <= 1000) $('.now').style.height = $('.now').offsetHeight + 'px'; tb.style.height = pal.H + 'px'; alinhar();
  }
  function limparPalco() { pal = null; $('#play').classList.remove('estreito'); $('.now').style.height = ''; if (!tb.classList.contains('palco')) return; tb.classList.remove('palco'); tb.style.height = ''; for (const e of tb.children) { e.classList.remove('vis', 'ja', 'nova'); e.style.top = e.style.transform = ''; } }
  /* cursor: atravessa a nota atual junto com a faixa de duração, no relógio do áudio */
  function deslizar(t) {
    const n = N[S.i], f = limita((t - tIni) / (n.d * 60 / bpm()), 0, 1), c = M.cel[S.i]; conta(pulso(n.s + f * n.d * .999)); if (calmo.matches) return; cur.hidden = false; cur.style.transform = `translateX(${(c.x + (c.w - 3) * f).toFixed(1)}px)`;
  }
  const rotulo = () => { document.body.classList.toggle('tocando', tocandoAgora); document.body.classList.toggle('som', tocandoAgora && S.modo !== 'tempo' && !(S.modo === 'junto' && S.avalia)); $('#go').textContent = tocandoAgora ? 'Pausar' : S.modo === 'tempo' ? 'Ligar o microfone' : S.modo === 'junto' ? 'Começar' : 'Tocar'; $('#vo').textContent = `${S.vel}% (${Math.round(bpm() / p.k)} por minuto)`; $('#su').textContent = `Velocidade ${S.vel}% e outras opções`; $('#lav').hidden = S.modo !== 'junto'; };
  let av = null, ouvido = [];
  const pintaFaixa = () => { const [a, z] = faixa(); bts.forEach((b, i) => b.classList.toggle('out', i < a || i > z)); cps.forEach((v, b) => v.forEach(c => c.classList.toggle('out', S.rep && (b < S.de || b > S.ate)))); $$('[data-rp]', tb).forEach(x => { const [d, f] = trechoDe(+x.dataset.rp); x.setAttribute('aria-pressed', S.rep && S.de === d && S.ate === f); }); montar(); };
  /* a entrada só volta no laço quando o último compasso da parte deixa espaço para ela */
  const trechoDe = k => { const f = ptFim(k), d = p.ana && !k && N.filter(n => n.bar === f).reduce((s, n) => s + n.d, 0) + p.ana > p.comp + .01 ? 1 : PT[k].i; return [d, f]; }, trecho = (a, z) => { S.de = a; S.ate = z; $('#de').value = a; $('#ate').value = z; $('#rp').checked = S.rep = true; pintaFaixa(); };
  function parar(txt) { const y = pal ? sis[linha].getBoundingClientRect().top : null; clearInterval(tq); cancelAnimationFrame(raf); Som.fechar(canal); canal = null; fila = []; av = null; if (Som.mic.ligado || Som.mic.pedido) Som.mic.desligar(); tocandoAgora = false; cur.hidden = true; rotulo(); $$('.cp.px', tb).forEach(c => c.classList.remove('px')); margem(); if (y != null) { limparPalco(); margem(); const r = sis[linha].getBoundingClientRect(), alto = parseFloat(tb.style.getPropertyValue('--sm')); scrollBy({ top: r.top - Math.max(alto, Math.min(y, innerHeight - barra() - menu() - r.height - 8)), behavior: 'instant' }); } if (txt != null) fb.textContent = txt; }
  function agendar() {
    const c = Som.ctx, mudo = S.modo === 'junto' && S.avalia;
    while (canal && prox >= 0 && quando < c.currentTime + .18) {
      const n = N[prox], u = 60 / bpm(), fim = n.s + n.d - 1e-6, toca = n.m != null && !n.lig;
      if (toca && (S.modo === 'ouvir' || pref('guia') && !mudo)) Som.nota(canal, n.m + pref('tom'), quando, n.som * u, S.modo === 'ouvir' ? 1 : .5);
      if (toca && p.cn && S.voz && !mudo) Som.nota(canal, n.m + pref('tom'), quando + p.cn * u, n.som * u, .5);
      if (temAc && pref('acordes') && !mudo) for (const q of p.pulsos) if (q.t >= n.s - 1e-6 && q.t < fim) Som.acorde(canal, q.nm, quando + (q.t - n.s) * u, q.d * u, pref('tom'), q.forte);
      if (S.modo === 'junto' || pref('met')) for (let b = Math.ceil(n.s / p.k - 1e-6) * p.k; b < fim; b += p.k) Som.clique(canal, quando + (b - n.s) * u, Math.abs(b / p.comp - Math.round(b / p.comp)) < 1e-6);
      fila.push([quando, prox]); if (av) av.push({ i: prox, a: quando, z: quando + n.d * u }); quando += n.d * u; const [a, z] = faixa();
      if (prox < z) prox++; else if (S.rep && !mudo) { prox = a; if (S.sobe && S.vel < 100) { S.vel = Math.min(100, S.vel + 5); fila.push([quando, () => { rotulo(); dizer(`Velocidade ${S.vel} por cento`); }]); } } else prox = -1;
      if (prox < 0) fila.push([quando + (p.cn && S.voz && !mudo ? p.cn * u : mudo ? .25 : 0), -1]);
    }
  }
  /* avaliação: compara o que o microfone ouviu com cada nota, no tempo */
  function avaliar() {
    const atraso = (Som.ctx.outputLatency || 0) + .03, porNota = [], ent = []; let ant = null;
    for (const q of av) { const n = N[q.i]; if (n.m == null) { ant = null; continue; } if (n.lig) continue; let z = q.z; for (let k = q.i + 1; N[k]?.lig; k++) z += N[k].d * 60 / bpm();
      let bom = 0, tot = 0, pri = null; const des = []; for (const f of ouvido) { const t = f.t - atraso; if (t < q.a - .12 || t > z + .08) continue; const d = f.m - n.m, ok = Math.abs(d) < .5; if (t >= q.a) tot += f.dt; if (ok) { bom += f.dt; des.push(d * 100); if (pri == null) pri = t - q.a; } }
      const certa = bom >= Math.max(.05, Math.min(.25, (z - q.a) * .3)); des.sort((x, y) => x - y); porNota.push({ i: q.i, bar: n.bar, certa, c: des[des.length >> 1] }); if (certa && ant !== n.m && pri != null) ent.push(pri); ant = n.m; }
    const T = porNota.length, C = porNota.filter(x => x.certa).length, pct = Math.round(C / T * 100), ruins = [...new Set(porNota.filter(x => !x.certa).map(x => x.bar))], des = porNota.filter(x => x.certa).map(x => x.c).sort((a, b) => a - b), m = des[des.length >> 1] || 0; ent.sort((a, b) => a - b); const e = ent[ent.length >> 1] || 0;
    bts.forEach(b => b.classList.remove('er')); porNota.filter(x => !x.certa).forEach(x => bts[x.i].classList.add('er'));
    const txt = !ouvido.length ? 'Não ouvi nada. Aproxime a ocarina do microfone e tente de novo.' : `${pct}% das notas certas (${C} de ${T}), a ${S.vel}% da velocidade.` + (C && Math.abs(m) > 15 ? ` No geral você soou ${m < 0 ? 'baixo: sopre um pouco mais firme' : 'alto: alivie o sopro'}.` : C ? ' Afinação centrada.' : '') + (ent.length > 4 && e > .11 ? ' Você entrou um pouco depois do tempo.' : '') + (ruins.length ? ` ${ruins.length === 1 ? 'Compasso para rever' : 'Compassos para rever'}: ${lista(ruins.slice(0, 8).map(x => String(nb(x) || 'entrada')))}${ruins.length > 8 ? ' e outros' : ''}.` : ' Nenhum compasso para rever.');
    const R = $('#res'), inteira = !S.rep && av[0].i <= B[1]; R.hidden = false; R.innerHTML = `<p><b>${esc(txt)}</b></p><div class="row"></div>`;
    if (ruins.length && ouvido.length) { let a = ruins[0], z = a; for (const x of ruins) if (x <= z + 1) z = x; const b = document.createElement('button'); b.type = 'button'; b.className = 'pri'; const nm = b => nb(b) || 'compasso de entrada'; b.textContent = a === z ? `Repetir só o ${nb(a) ? 'compasso ' : ''}${nm(a)}` : `Repetir do ${nm(a)} ao ${nm(z)}`; b.onclick = () => { trecho(a, z); mostrar(B[a]); $('#go').focus({ preventScroll: true }); dizer('Trecho escolhido. Toque em Começar.'); }; $('.row', R).append(b); }
    if (inteira && ouvido.length && (p.a || p.minha)) { const v = musica(id); if (!v.p || pct > v.p || pct >= 90 && S.vel > (v.pv || 0)) setMusica(id, { p: pct, pv: S.vel }); }
    dizer(txt); fb.textContent = `${pct}% das notas certas.`; R.scrollIntoView({ block: 'center', behavior: calmo.matches ? 'auto' : 'smooth' });
  }
  function ver() { const t = Som.ctx.currentTime; while (fila.length && fila[0][0] <= t) { const [q, i] = fila.shift(); if (i < 0) { const nota = av; parar(S.modo === 'junto' ? 'Fim. Saiu inteira? Suba 10%.' : ''); mostrar(faixa()[0]); if (nota) { av = nota; avaliar(); av = null; } return; } if (typeof i === 'function') { i(); continue; } if (typeof i === 'string') { fb.textContent = i; conta(i - 1); } else { if (/^\d$/.test(fb.textContent)) fb.textContent = ''; tIni = q; mostrar(i); } } if (tIni) deslizar(t); raf = requestAnimationFrame(ver); }
  async function tocar() {
    const [a, z] = faixa(); if (S.i < a || S.i >= z) mostrar(a); marcaDia(); if (p.a && !musica(id).s) { setMusica(id, { s: 'aprendendo' }); $('#st').value = 'aprendendo'; }
    if (S.modo === 'tempo') return escutar(); av = null; $('#res').hidden = true;
    if (S.modo === 'junto' && S.avalia) {
      tocandoAgora = true; rotulo(); fb.textContent = 'Ligando o microfone.'; try { await Som.mic.ligar(); } catch (e) { if (paraPeca !== parar) return; parar(semMic(e)); dizer(fb.textContent); return; }
      if (!tocandoAgora) { Som.mic.desligar(); return; } av = []; ouvido = []; let t0 = 0; Som.mic.ouvinte = q => { const t = Som.ctx.currentTime, dt = t0 ? Math.min(.05, t - t0) : .016; t0 = t; if (q.midi && q.c > .75) ouvido.push({ t, dt, m: q.midi - pref('tom') }); };
    }
    tIni = 0; Som.ligar(); Som.confere(); canal = Som.canal(); prox = S.i; quando = Som.ctx.currentTime + .12; fb.textContent = ''; tocandoAgora = true; rotulo(); margem(); montar(); linha = -1; mostrar(S.i, !pal);
    { const u = 60 / bpm(), q = Math.round(p.comp / p.k); for (let j = 0; j < q * VAZIOS; j++) { Som.clique(canal, quando, j % q === 0); fila.push([quando, String(j % q + 1)]); quando += p.k * u; } const f = ((N[prox].s % p.comp) + p.comp) % p.comp; for (let b = 0; b < f - 1e-6; b += p.k) Som.clique(canal, quando + b * u, b === 0); quando += f * u; }
    agendar(); tq = setInterval(agendar, 30); raf = requestAnimationFrame(ver);
  }
  /* "No meu tempo": só avança quando ouve a nota certa */
  async function escutar() {
    tocandoAgora = true; rotulo(); fb.textContent = 'Ligando o microfone.'; margem(); montar();
    try { await Som.mic.ligar(); } catch (e) { if (paraPeca !== parar) return; parar(semMic(e) + ' Enquanto isso, avance com as setas.'); dizer(fb.textContent); return; }
    let certos = 0, errados = 0, errada = 0, armado = true, desde = performance.now(), aceita = 0, total = 0; const inicio = desde, demora = {};
    const pula = () => { while (N[S.i].m == null || N[S.i].lig) { if (S.i >= faixa()[1]) return; mostrar(S.i + 1); } }; pula(); fb.textContent = `Toque ${cheio(N[S.i].m, N[S.i].b)}.`; dizer(fb.textContent);
    Som.mic.ouvinte = r => {
      const n = N[S.i], ok = r.midi && r.c > .8, m = ok ? r.midi - pref('tom') : 0; if (!ok || r.queda) armado = true;
      if (!armado && r.t - aceita > Math.max(500, n.d * 60000 / bpm() * 1.3)) armado = true;
      if (ok && Math.abs(m - n.m) < .5) { errados = 0; if (armado && ++certos >= 4) {
        total++; const gasto = (r.t - desde) / 1000; (demora[n.m] ||= []).push(gasto); desde = aceita = r.t; certos = 0; const [a, z] = faixa(); let k = S.i + 1; while (k <= z && (N[k].m == null || N[k].lig)) k++;
        if (k > z) { if (S.rep) k = a; else { const pior = Object.entries(demora).map(([x, v]) => [+x, v.reduce((s, y) => s + y) / v.length]).sort((x, y) => y[1] - x[1])[0]; const s = Math.round((r.t - inicio) / 1000); parar(`Completa: ${total} notas em ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. A mais demorada foi ${cheio(pior[0])}.`); dizer(fb.textContent); mostrar(a); return; } }
        const igual = N[k].m === n.m; mostrar(k); pula(); armado = !igual; fb.textContent = igual ? `De novo, ${cheio(N[S.i].m, N[S.i].b)}.` : `Isso. Agora ${cheio(N[S.i].m, N[S.i].b)}.`; } }
      else { certos = 0; const w = Math.round(m); if (ok && Math.abs(m - w) < .4) { errados = w === errada ? errados + 1 : 1; errada = w; if (errados === 18 && r.t - aceita > 350) { fb.textContent = Math.abs(m - n.m) < 1 ? `Quase ${cheio(n.m, n.b)}: ${m < n.m ? 'sopre mais firme' : 'alivie o sopro'}.` : `Ouvi ${w >= 69 && w <= 89 ? cheio(w) : nome(w)}. Procure ${cheio(n.m, n.b)}.`; dizer(fb.textContent); } } else errados = 0; }
    };
  }
  const alterna = () => { if (tocandoAgora) parar(''); else { Som.ligar(); tocar(); } };
  const anda = d => { const i = limita(S.i + d, 0, N.length - 1), mic = S.modo === 'tempo' && Som.mic.ligado; if (tocandoAgora && !mic) parar(''); if (i === S.i) return; mostrar(i); if (mic) fb.textContent = `Toque ${cheio(N[i].m ?? N[S.i].m ?? 79)}.`; else if (N[i].m != null) { if (!N[i].lig) Som.tocar(N[i].m + pref('tom'), Math.min(1.2, N[i].d * 60 / bpm())); dizer(`${cheio(N[i].m, N[i].b)}. ${cobrir(N[i].m)}`); } };
  const vel = d => { S.vel = limita(S.vel + d, 40, 120); setMusica(id, { v: S.vel }); rotulo(); dizer(`Velocidade ${S.vel} por cento`); };
  $('#go').onclick = alterna; $('#an1').onclick = () => anda(-1); $('#pr1').onclick = () => anda(1); document.getElementById('v-').onclick = () => vel(-10); document.getElementById('v+').onclick = () => vel(10);
  $$('[name=modo]', main).forEach(r => r.onchange = () => { parar(''); S.modo = r.value; rotulo(); fb.textContent = { ouvir: '', junto: S.avalia ? AVD : CONTA, tempo: 'A tablatura espera você acertar cada nota.' }[S.modo]; });
  $('#rp').onchange = e => { S.rep = e.target.checked; pintaFaixa(); }; $('#de').onchange = e => { S.de = +e.target.value; if (S.ate < S.de) $('#ate').value = S.ate = S.de; $('#rp').checked = S.rep = true; pintaFaixa(); }; $('#ate').onchange = e => { S.ate = +e.target.value; if (S.de > S.ate) $('#de').value = S.de = S.ate; $('#rp').checked = S.rep = true; pintaFaixa(); };
  $('#av').onchange = e => { parar(''); S.avalia = e.target.checked; fb.textContent = S.avalia ? AVD : ''; };
  $('#sb').onchange = e => { S.sobe = e.target.checked; if (S.sobe) { $('#rp').checked = S.rep = true; pintaFaixa(); } }; if ($('#ac')) $('#ac').onchange = e => setPref('acordes', e.target.checked); if ($('#vz')) $('#vz').onchange = e => S.voz = e.target.checked;
  $('#gu').onchange = e => setPref('guia', e.target.checked); $('#dg').onchange = e => { setPref('dig', e.target.checked); $('#play').classList.toggle('nodig', !pref('dig')); desenhar(); }; $('#vt').onchange = e => { setPref('vista', e.target.value); desenhar(); }; $('#ct').onchange = e => { setPref('conta', e.target.checked); desenhar(); };
  $('#mt').onchange = e => setPref('met', e.target.checked); if ($('#st')) { $('#st').value = est.s; $('#st').onchange = e => { setMusica(id, { s: e.target.value }); aviso(e.target.value === 'bem' ? 'Marcada como “Toco bem”.' : 'Anotado.'); }; }
  if ($('.mapa')) $('.mapa').onclick = e => { const b = e.target.closest('[data-pt]'); if (!b) return; if (tocandoAgora) parar(''); const k = +b.dataset.pt; if (S.rep) trecho(...trechoDe(k)); linha = -1; mostrar(B[PT[k].i]); dizer(`${ptNome(PT[k])}${ptVez(PT[k])}.`); };
  $('#tb').onclick = e => { const r = e.target.closest('[data-rp]'); if (r) { const k = +r.dataset.rp, liga = r.getAttribute('aria-pressed') !== 'true'; if (tocandoAgora) parar(''); if (liga) { trecho(...trechoDe(k)); mostrar(B[S.de], false); dizer(`Repetindo ${ptNome(PT[k])}. Toque em ${$('#go').textContent}.`); } else { $('#rp').checked = S.rep = false; pintaFaixa(); dizer('Repetição desligada.'); } return; } const b = e.target.closest('[data-i]'); if (!b) return; if (tocandoAgora) parar(''); mostrar(+b.dataset.i, false); const n = N[S.i]; if (n.m != null) Som.tocar(n.m + pref('tom'), 1); };
  const tecla = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('#set').open) return; const el = e.target, naTab = el.closest?.('#tb');
    if (naTab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) { e.preventDefault(); e.key === 'Home' ? anda(-S.i) : e.key === 'End' ? anda(N.length) : anda(e.key === 'ArrowLeft' ? -1 : 1); bts[S.i].focus({ preventScroll: true }); return; }
    if (!pref('atalhos') || el.matches?.('input,select,textarea')) return;
    if (e.key === ' ' && !el.matches?.('button,a,summary')) { e.preventDefault(); alterna(); } else if (e.key === 'ArrowLeft') { e.preventDefault(); anda(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); anda(1); } else if (e.key === '+' || e.key === '=') vel(10); else if (e.key === '-') vel(-10);
  };
  const some = () => { if (document.hidden && tocandoAgora) parar(''); }; paraPeca = parar;
  let tam = 0; const mudou = () => { clearTimeout(tam); tam = setTimeout(() => { margem(); if (tocandoAgora && linha >= 0) montar(); }, 120); }; addEventListener('resize', mudou);
  document.addEventListener('keydown', tecla); document.addEventListener('visibilitychange', some);
  desenhar(); rotulo(); margem(); document.fonts?.ready.then(() => { if (tb.isConnected) desenhar(); }); const obs = new ResizeObserver(() => { if (Math.abs(tb.clientWidth - larg) > 1) { desenhar(); if (tocandoAgora ? !pal : S.i) { linha = -1; mostrar(S.i); } } else { margem(); if (pal && Math.abs(innerHeight - barra() - $('.now').offsetHeight - 7 - pal.H) > 10 && innerWidth <= 1000) montar(); } }); obs.observe(tb); obs.observe($('.now'));
  limpar = () => { paraPeca = null; obs.disconnect(); removeEventListener('resize', mudou); clearTimeout(tam); parar(); document.removeEventListener('keydown', tecla); document.removeEventListener('visibilitychange', some); document.body.classList.remove('playing-view', 'tocando', 'som'); };
}

/* ---------- Navegação ---------- */
const api = { $, $$, main, esc, limita, dizer, aviso, pref, nome, cheio, reg, cobrir, furos, grande, mini, pauta, cab, circ, semMic, marca, setMarca, marcaDia, geradas, COMP, LET, GRAU, BEM, ler, terco, salvar, musica, ir, get estado() { return estado; }, sair(f) { limpar = f; }, ocupa(v) { tocandoAgora = v; } };
const Folha = Partitura({ GLIFOS, mini, esc, nome, cheio }), TREINO = Treino(api), TELAS = { curso: telaCurso, musicas: telaMusicas, afinador: telaAfinador, notas: telaNotas, revisao: telaRevisao, 'jogos-e-filmes': telaLinks, ...TREINO.telas };
const SECAO = { afinador: 'treino', bordao: 'treino', eco: 'treino', leitura: 'treino', ritmo: 'treino', escalas: 'treino', gravador: 'treino', minhas: 'musicas', notas: 'revisao' };
/* Tela acesa: as mãos estão na ocarina, não na tela. Vale nas telas de dentro, até dez minutos depois do último toque. */
const ACESA = (() => {
  if (!navigator.wakeLock) return { toca() {}, larga() {} };
  let s = null, pedindo = false, ate = 0, t = 0;
  const larga = () => { ate = 0; clearTimeout(t); const x = s; s = null; x?.release().catch(() => {}); };
  const olha = () => { clearTimeout(t); if (!ate) return; if (!ocupado() && Date.now() > ate) return larga(); t = setTimeout(olha, 3e4); };
  const pede = async () => { if (s || pedindo || !ate || document.hidden) return; pedindo = true; try { const x = await navigator.wakeLock.request('screen'); if (ate) { s = x; x.addEventListener('release', () => { if (s === x) s = null; }); } else x.release().catch(() => {}); } catch {} pedindo = false; };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) pede(); });
  return { toca() { ate = Date.now() + 6e5; olha(); pede(); }, larga };
})();
/* Som interrompido (ligação, alarme, outro app) ou motor travado: para tudo em vez de ficar mudo */
Som.aoCair = () => { if (!tocandoAgora && !Som.mic.ligado) return; const t = 'O som foi interrompido. Toque de novo para continuar.'; if (paraPeca) { paraPeca(t); dizer(t); } else { rota(false); aviso(t); } };
/* no iPhone, sair do app corta o microfone e os sons contínuos: a tela volta desligada, e não travada */
if (Som.IOS) document.addEventListener('visibilitychange', () => { if (document.hidden && !paraPeca && !$('#set').open && (tocandoAgora || Som.mic.ligado)) rota(false); });
document.addEventListener('submit', e => e.preventDefault());
/* Voltar: o histórico tem só dois degraus, o menu e a tela atual. De qualquer tela, voltar leva ao menu; do menu, sai. */
const ehMenu = h => !h || h === 'curso', ondeEstou = () => location.hash.slice(1), ende = h => location.href.split('#')[0] + '#' + h; let degrau = 0, vigia = null, indoMenu = 0;
/* O X do app do Claude fecha a página sem avisar. Quem reabre em até meia hora volta para a tela em que estava. */
const TELA = 'doze-furos-tela', guardaTela = () => { try { localStorage.setItem(TELA, JSON.stringify({ h: ondeEstou(), t: Date.now() })); } catch {} };
document.addEventListener('visibilitychange', () => { if (document.hidden) guardaTela(); }); addEventListener('pagehide', guardaTela);
const anota = () => { degrau = ehMenu(ondeEstou()) ? 0 : 1; document.body.classList.toggle('dentro', !!degrau); guardaTela(); try { history.replaceState({ df: degrau }, ''); } catch {} vigiar(); if (degrau) ACESA.toca(); else ACESA.larga(); };
function ir(h) {
  if (h === ondeEstou()) return rota(); if (!ehMenu(h)) return degrau ? location.replace(ende(h)) : void (location.hash = h);
  if (!degrau) return void (location.hash = 'curso'); clearTimeout(indoMenu); indoMenu = setTimeout(() => { indoMenu = 0; if (!ehMenu(ondeEstou())) location.replace(ende('curso')); }, 250); history.back();
}
/* No Android, o botão e o gesto de voltar também avisam por aqui. No computador, não: seria a tecla Esc. */
function vigiar() { vigia?.destroy(); vigia = null; if (!degrau || !window.CloseWatcher || !matchMedia('(pointer:coarse)').matches) return; try { vigia = new CloseWatcher(); vigia.onclose = () => { vigia = null; if (degrau) ir('curso'); }; } catch {} }
document.addEventListener('click', e => { if (degrau) ACESA.toca(); if (navigator.onLine === false && e.target.closest?.('a[target=_blank]')) { e.preventDefault(); return void aviso('Este link abre um site de fora e precisa de internet.'); }
  const a = e.target.closest?.('a[href^="#"]'); if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); ir(a.getAttribute('href').slice(1)); });
/* Tela cheia: no celular, esconde a barra do app do Claude (e o X dela) em todas as telas de dentro.
   O X daqui só aparece no menu e pergunta antes. Voltar, em tela cheia, sai dela: por isso também leva ao menu. */
const raiz = document.documentElement, cheia = () => !!document.fullscreenElement, temCheia = () => !!(document.fullscreenEnabled && raiz.requestFullscreen) && NO_CLAUDE && matchMedia('(pointer:coarse)').matches;
let travada = false, saindo = false, negada = 0, micOk = false;
const entraCheia = () => { if (cheia() || travada || negada > 2 || !temCheia() || !pref('cheia')) return; raiz.requestFullscreen({ navigationUI: 'hide' }).then(() => negada = 0, () => negada++); };
const saiCheia = async () => { if (!cheia()) return; saindo = true; try { await document.exitFullscreen(); } catch { saindo = false; } };
document.addEventListener('fullscreenchange', () => {
  document.body.classList.toggle('cheia', cheia()); if (cheia()) return; if (saindo) { saindo = false; return; }
  setTimeout(() => { if (cheia() || document.hidden) return; const d = $('dialog[open]'); if (d) d.close(); else if (degrau) ir('curso'); }, 200);
});
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]'); if (a && !a.getAttribute('href').startsWith('#') || e.target.closest?.('claude-comment,claude-share')) return void saiCheia();
  if (a && a.id !== 'skip' ? !ehMenu(a.getAttribute('href').slice(1)) : degrau && !e.target.closest?.('dialog')) entraCheia();
});
/* o pedido de permissão do microfone aparece fora da página: não pode ficar atrás da tela cheia */
const ligarMic = Som.mic.ligar; Som.mic.ligar = async function () { travada = !micOk; if (travada) await saiCheia(); try { const r = await ligarMic.call(this); micOk = true; return r; } finally { travada = false; } };
$('#sair').onclick = () => $('#dsair').showModal(); $('#ds-n').onclick = () => $('#dsair').close(); $('#dsair').addEventListener('close', () => $('#sair').focus());
$('#ds-s').onclick = async () => { $('#dsair').close(); await saiCheia(); try { window.close(); } catch {} aviso('Agora toque no X do Claude, no alto da tela, para fechar.'); };
$('#p-cheia').onchange = e => { setPref('cheia', e.target.checked); if (!e.target.checked) saiCheia(); };
function rota(foco = true) {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch {} limpar?.(); limpar = null; tocandoAgora = false; let v = 'curso', m;
  if ((m = h.match(/^aula-(\d+)$/)) && AULAS[m[1] - 1]) telaAula(+m[1]);
  else if ((m = h.match(/^revisao-(.+)$/)) && rv(m[1])) { telaAssunto(m[1]); v = 'revisao'; }
  else if ((m = h.match(/^musica-(.+)$/)) && (peca(m[1]) || TREINO.gerar(m[1]))) { telaPeca(m[1]); const p = peca(m[1]); v = p.ex ? 'curso' : p.gerada ? 'treino' : 'musicas'; }
  else { v = TELAS[h] ? h : 'curso'; TELAS[v](); v = SECAO[v] || v; }
  $$('nav.main a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (foco) { scrollTo(0, 0); $('h1', main)?.focus({ preventScroll: true }); }
}
addEventListener('hashchange', () => { if (indoMenu && !ehMenu(ondeEstou())) { clearTimeout(indoMenu); indoMenu = 0; location.replace(ende('curso')); return; } clearTimeout(indoMenu); indoMenu = 0; anota(); rota(); });
$('#skip').onclick = e => { e.preventDefault(); $('h1', main).focus(); };

/* ---------- Ajustes ---------- */
$('#p-tom').innerHTML = [...Array(30)].map((_, i) => i - 12).map(o => `<option value="${o}">${rotTom(o)}</option>`).join('');
$('#open-set').onclick = () => { for (const [i, k] of [['nomes', 'nomes'], ['tam', 'tam'], ['tom', 'tom'], ['var', 'vari'], ['vol', 'vol']]) $('#p-' + i).value = pref(k); $('#p-pauta').checked = pref('pauta'); $('#p-atalhos').checked = pref('atalhos'); $('#p-cheia').checked = pref('cheia'); $('#l-cheia').hidden = !temCheia(); mostraSincro(sincro); limpar && tocandoAgora && $('#go')?.click(); $('#set').showModal(); };
$('#close-set').onclick = () => $('#set').close(); $('#set').addEventListener('close', () => { rota(false); $('#open-set').focus(); });
$('#p-nomes').onchange = e => setPref('nomes', e.target.value); $('#p-tam').onchange = e => setPref('tam', e.target.value); $('#p-tom').onchange = e => setPref('tom', +e.target.value); $('#p-var').onchange = e => setPref('vari', e.target.value);
$('#p-vol').onchange = e => { setPref('vol', +e.target.value); Som.tocar(79 + pref('tom'), .6); }; $('#p-pauta').onchange = e => setPref('pauta', e.target.checked); $('#p-atalhos').onchange = e => setPref('atalhos', e.target.checked);
let certeza = 0;
$('#reset').onclick = e => { const b = e.currentTarget; if (!certeza) { b.textContent = 'Toque de novo para apagar'; certeza = setTimeout(() => { certeza = 0; b.textContent = 'Apagar meu progresso'; }, 5000); return; } clearTimeout(certeza); certeza = 0; b.textContent = 'Apagar meu progresso'; const t = Date.now(); for (let n = 1; n <= NA; n++) estado.aulas[n] = { v: false, t }; for (const k in estado.musicas) estado.musicas[k] = { s: '', v: 70, t }; for (const g of ['marcas', 'revisoes']) for (const k in estado[g]) estado[g][k] = { v: 0, t }; nivelVisto = 0; salvar(); $('#set').close(); aviso('Progresso apagado.'); };

/* Levar o progresso: um código para copiar aqui e colar no outro aparelho. Nada passa pela internet. */
const paraCodigo = () => 'DF1.' + btoa(Array.from(new TextEncoder().encode(JSON.stringify(estado)), b => String.fromCharCode(b)).join(''));
const doCodigo = x => { const m = x.replace(/\s+/g, '').match(/^DF1\.([A-Za-z0-9+/]+={0,2})$/); if (!m || m[1].length > 8e5) throw 0; const d = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0)))); if (!d || typeof d !== 'object' || !d.aulas) throw 0; return limpa(d); };
$('#lv-c').onclick = async () => {
  const c = paraCodigo(), t = $('#lv-t'), diz = x => { $('#lv-s').textContent = x; }; let ok = false; try { await navigator.clipboard.writeText(c); ok = true; } catch {}
  if (!ok) { t.value = c; t.focus(); t.select(); try { ok = document.execCommand('copy'); } catch {} }
  if (ok) t.value = ''; diz(ok ? 'Código copiado. Agora cole nos Ajustes do outro aparelho.' : 'O código está no campo abaixo, já selecionado. Copie e cole nos Ajustes do outro aparelho.');
};
$('#lv-j').onclick = () => {
  const t = $('#lv-t'), diz = x => { $('#lv-s').textContent = x; }; if (!t.value.trim()) { diz('Cole o código no campo antes.'); return t.focus(); }
  try { estado = junta(estado, doCodigo(t.value)); } catch { diz('Este código não está completo. Copie de novo no outro aparelho.'); return t.focus(); }
  salvar(); aplicaPrefs(); t.value = ''; const n = AULAS.filter((_, i) => feita(i + 1)).length; diz(`Pronto. ${n === 1 ? '1 aula concluída' : n + ' aulas concluídas'} neste aparelho.`);
};

window.__app = { livre: () => !ocupado() && !TREINO.pendente, ler, PECAS, AULAS, furos, peca, get estado() { return estado; } };
/* aberta direto numa tela, ou de volta à última: põe o menu embaixo dela */
let ultima = ''; try { const u = JSON.parse(localStorage.getItem(TELA)); if (!ondeEstou() && u && Date.now() - u.t < 18e5 && /^[a-z0-9-]{1,60}$/.test(u.h)) ultima = u.h; } catch {}
try { if (!ehMenu(ondeEstou() || ultima) && history.state?.df !== 1) { const h = ondeEstou() || ultima; history.replaceState({ df: 0 }, '', ende('curso')); history.pushState({ df: 1 }, '', ende(h)); } } catch {}
anota(); aplicaPrefs(); rota(false); conectar();
}
