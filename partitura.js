/* Partitura: compassos inteiros por linha, espaço conforme a duração, colcheias ligadas por tempo.
   Cada nota é um botão (nome, digitação, letra) por baixo do desenho. Medidas em px, vezes K (tamanho do texto / 16). */
const Partitura = ({ GLIFOS, mini, esc, nome, cheio }) => {
  const UN = { '6/8': 1.5, '3/8': 1.5 }, niv = d => d < .1875 ? 3 : d < .4375 ? 2 : d < .99 ? 1 : 0, r1 = x => Math.round(x * 10) / 10;

  const tinta = document.createElement('canvas').getContext('2d'), larguraTxt = (t, f) => { tinta.font = f; return tinta.measureText(t).width; };
  /* reparte A px entre as notas: w = max(f, u × escala) */
  const escala = (v, A) => { let livre = v, sobra = A, e = 0; for (;;) { e = sobra / livre.reduce((s, x) => s + x.u, 0); const r = livre.filter(x => x.f <= x.u * e); if (r.length === livre.length) return e; if (!r.length) return Math.min(e, A / v.reduce((s, x) => s + x.u, 0)); sobra = A - v.filter(x => !r.includes(x)).reduce((s, x) => s + x.f, 0); livre = r; } };

  /* ---------- Distribuição: quantos compassos por linha e que largura tem cada nota ---------- */
  function mede(p, W, K, o) {
    const N = p.notas, B = p.compassos, ord = N.map(n => n.d).sort((a, b) => a - b), dm = ord[Math.floor(ord.length * .08)], u = d => Math.max(1, .62 + .38 * d / dm), pe = 5 * K, pad = 9 * K;
    /* nomes e sílabas vizinhos nunca se encostam: f é o mínimo de cada nota */
    const txt = N.map(n => n.m == null || n.lig ? 0 : Math.max(larguraTxt(nome(n.m, n.b), `600 ${15.2 * K}px Lexend, sans-serif`), o.letra && n.l ? larguraTxt(n.l.replace(/_/g, ' ').trim(), `${15.2 * K}px "Atkinson Hyperlegible Next", Verdana, sans-serif`) : 0)), V = N.map((n, i) => ({ u: u(n.d), f: txt[i] ? (txt[i] + (txt[i + 1] || 0)) / 2 + 4 * K : 0 }));
    const vs = g => g.flatMap(x => V.slice(x.a, x.z + 1)), bar = B.map((a, b) => ({ b, a, z: (B[b + 1] ?? N.length) - 1, ini: true, fim: true }));
    const larga = W >= 560 * Math.min(K, 1.2), clave = (l, prim) => (prim ? 55 : larga ? 30 : 0) * K;
    /* frases de quatro compassos contadas do começo de cada parte */
    const partes = p.partes || [{ i: 0 }], ent = p.ana ? 1 : 0, grupos = n => partes.flatMap((q, k) => { const R = [], f = partes[k + 1]?.i ?? B.length; let i = q.i, ex = k === 0 ? ent : 0; while (i < f) { let z = Math.min(f, i + n + ex); if (f - z === 1 && n > 1) z = f; R.push(bar.slice(i, z)); i = z; ex = 0; } return R; });
    const cabe = (g, prim) => escala(vs(g), W - clave(g, prim) - pad * g.length), faixa = n => { const c = grupos(n).map((g, i) => cabe(g, !i)).sort((a, b) => a - b); return c; }, serve = (c, m) => c[0] >= m * .95 ? c[0] : c[Math.floor(c.length * .12)];
    const F = { 4: faixa(4), 2: faixa(2), 1: faixa(1) }, acha = m => [4, 2, 1].find(n => serve(F[n], m * K) >= m * K * .95);
    const mc = o.letra ? 33 : 25.5, md = o.vista === 'dig' ? 46 : 52; let dig = false, n;
    if (o.mini) { const a = acha(md); if (o.vista === 'dig' || o.vista !== 'comp' && a >= 2) { dig = true; n = a || 1; } }
    if (!dig) n = acha(mc) || 1;
    const min = (dig ? md : mc) * K, C = Math.max(min, Math.min(serve(F[n], min), (dig ? 70 : 42) * K));
    /* linha que não cabe divide-se ao meio; compasso que não cabe também */
    const parte = (g, prim) => {
      if (cabe(g, prim) >= Math.max(C * .9, min * .95)) return [g]; if (g.length > 1) { const m = Math.ceil(g.length / 2), a = g.slice(0, m), b = g.slice(m); a.cheia = b.cheia = true; return [...parte(a, prim), ...parte(b, false)]; }
      const x = g[0]; if (x.z <= x.a) return [g]; let t = 0, tot = 0, c = -1, e = 1e9; for (let i = x.a; i <= x.z; i++) tot += N[i].d; for (let i = x.a; i < x.z; i++) { t += N[i].d; const f = Math.abs(t - tot / 2) + (Math.abs(t / p.k - Math.round(t / p.k)) > .01 ? tot / 4 : 0); if (f < e) { e = f; c = i; } }
      return [...parte([{ ...x, z: c, fim: false }], prim), ...parte([{ ...x, a: c + 1, ini: false }], false)];
    };
    const linhas = grupos(n).flatMap((g, i) => parte(g, !i));
    const L = linhas.map((g, li) => {
      const cl = clave(g, !li), CC = Math.min(C, cabe(g, !li)), need = x => vs([x]).reduce((s, v) => s + Math.max(v.f, v.u * CC), 0) + pad, eh = x => ent && x.b === 0 && g.length > 1, ex = g.filter(eh).reduce((s, x) => s + need(x), 0), q = g.filter(x => !eh(x)), larg = W - cl - ex, inteiros = q.every(x => x.ini && x.fim), dn = Math.max(q.length, inteiros && !g.cheia && q.length < n ? n : 1);
      const w = new Map(); let falta = larg, abertos = [...q], den = dn;
      for (;;) { const e = falta / den, g2 = abertos.filter(x => need(x) > e + .01); if (!g2.length) { for (const x of abertos) w.set(x, e); break; } for (const x of g2) { w.set(x, need(x)); falta -= need(x); den--; } abertos = abertos.filter(x => !g2.includes(x)); if (!abertos.length) break; }
      let x0 = cl; const cel = []; for (const x of g) { const lw = eh(x) ? need(x) : w.get(x), k = escala(vs([x]), lw - pad); x.x = x0; x.w = lw; for (let i = x.a; i <= x.z; i++) { const p0 = i === x.a ? pe : 0, p1 = i === x.z ? pad - pe : 0, cw = Math.max(V[i].f, V[i].u * k) + p0 + p1; cel.push({ i, x: x0, w: cw, p: p0, u: cw - p0 - p1 }); x0 += cw; } }
      return { g, cel, cl, w: x0, prim: !li, C: Math.min(dig ? C : Math.max(C, 38 * K), ...cel.map(c => c.u)) };
    });
    return { L, C, n, dig, larga };
  }

  /* ---------- Desenho de uma linha ---------- */
  function desenha(p, l, K, o, ult, T = 20 * K) {
    const C = l.C, N = p.notas, e = 8 * K, y = g => T + 8 * K + (8 - g) * e / 2, X = new Map(l.cel.map(c => [c.i, c.x + c.p + C / 2])), rx = .64 * e, ry = .46 * e, s = [], sem = T + 4 * K; let alto = 1e9, baixo = 0; const vai = v => { alto = Math.min(alto, v); baixo = Math.max(baixo, v); };
    const li = (x1, y1, x2, y2, w, x = '') => `<path d="M${r1(x1)} ${r1(y1)}L${r1(x2)} ${r1(y2)}" stroke="currentColor" stroke-width="${r1(w * 10) / 10}" ${x}/>`, gl = (k, x, yy, f = 1) => `<path fill="currentColor" d="${GLIFOS[k]}" transform="translate(${r1(x)} ${r1(yy)}) scale(${(e / 10 * f).toFixed(3)})"/>`, tx = (x, yy, t, cl = '', f = 12) => `<text x="${r1(x)}" y="${r1(yy)}" font-size="${r1(f * K)}"${cl ? ` class="${cl}"` : ''}>${esc(t)}</text>`;
    const yT = o.pauta ? y(8) : 2 * K, yB = o.pauta ? y(0) : sem;
    /* número do compasso e cifras */
    let fimTx = -9; for (const b of l.g) if (b.ini) { const t = p.ana && !b.b ? '' : String(b.b + (p.ana ? 0 : 1)); if (t) { s.push(tx(b.x + 3 * K, 13 * K, t, 'nu')); b.nx = b.x + (5 + 7.2 * t.length) * K; } }
    if (p.ac) { let ant = null; const t0 = N[l.g[0].a].s, t1 = N[l.g.at(-1).z].s + N[l.g.at(-1).z].d; for (const a of p.ac) { if (a.t + a.d <= t0 + .01 || a.t >= t1 - .01) continue; if (a.nm === ant) continue; ant = a.nm; const t = Math.max(a.t, t0), c = l.cel.find(c => N[c.i].s + N[c.i].d > t + .001), b = l.g.find(b => c.i >= b.a && c.i <= b.z), x = Math.max(c.x + c.p + (t - N[c.i].s) / N[c.i].d * c.u, b.nx && b.a === c.i ? b.nx + 3 * K : 0, fimTx + 5 * K); if (x + 8.2 * K * a.nm.length > l.w + 14 * K) continue; s.push(tx(x, 13 * K, a.nm, 'cf', 14)); fimTx = x + 8.2 * K * a.nm.length; } }
    if (o.pauta) {
      for (const g of [0, 2, 4, 6, 8]) s.push(li(0, y(g), l.w, y(g), .9 * K, 'stroke-opacity=".5"'));
      if (l.cl) { s.push(gl('gClef', 3 * K, y(2), .98), tx(11.5 * K, T - 9 * K, '8', '', 11)); if (l.prim) { const [a, b] = p.m.split('/'); s.push(`<text x="${41 * K}" y="${r1(y(4) - .4 * K)}" font-size="${r1(20 * K)}" class="fc">${a}</text><text x="${41 * K}" y="${r1(y(0) - .4 * K)}" font-size="${r1(20 * K)}" class="fc">${b}</text>`); } }
    }
    for (const b of l.g) if (b.fim) { const x = b.x + b.w, fp = ult === 'fim' && b === l.g.at(-1), pp = ult === 'parte' && b === l.g.at(-1); if (fp) s.push(li(x - 1.8 * K, yT, x - 1.8 * K, yB, 3.6 * K), li(x - 6.5 * K, yT, x - 6.5 * K, yB, 1.2 * K)); else { s.push(li(x - .6 * K, yT, x - .6 * K, yB, 1.2 * K)); if (pp) s.push(li(x - 4.2 * K, yT, x - 4.2 * K, yB, 1.2 * K)); } }
    if (!o.pauta) return { s: s.join(''), h: sem };
    /* grupos de colcheias dentro do mesmo tempo */
    const U = UN[p.m] || 1, haste = new Map(), grupos = []; let G = null, chave;
    for (const b of l.g) { G = null; const z0 = p.ana && !b.b ? 0 : p.ini[b.b]; for (let i = b.a; i <= b.z; i++) { const n = N[i], c = Math.floor((n.s - z0 + 1e-3) / U); if (n.m == null || !niv(n.v)) { G = null; continue; } if (G && chave === c) G.push(i); else { G = [i]; chave = c; grupos.push(G); } } }
    for (const g of grupos) if (g.length > 1) {
      const gs = g.map(i => N[i].g), cima = 4 - Math.min(...gs) > Math.max(...gs) - 4, q = cima ? -1 : 1, px = i => X.get(i) - q * rx * .9, a = g[0], z = g.at(-1), dx = px(z) - px(a); let inc = (y(N[z].g) - y(N[a].g)) * .5 / dx; inc = Math.max(-.16, Math.min(.16, inc)); if (Math.abs(inc * dx) > e) inc = Math.sign(inc) * e / dx;
      let y0 = null; for (const i of g) { const v = y(N[i].g) + q * 2.9 * e - inc * (px(i) - px(a)); y0 = y0 == null ? v : cima ? Math.min(y0, v) : Math.max(y0, v); }
      const yb = x => y0 + inc * (x - px(a)), viga = (x1, x2, k) => { const d = -q * k * .72 * e, h = -q * .46 * e; s.push(`<path fill="currentColor" d="M${r1(x1)} ${r1(yb(x1) + d)}L${r1(x2)} ${r1(yb(x2) + d)}V${r1(yb(x2) + d + h)}L${r1(x1)} ${r1(yb(x1) + d + h)}Z"/>`); }, m = .6 * K;
      for (const i of g) { haste.set(i, [cima, yb(px(i))]); vai(yb(px(i))); } viga(px(a) - m, px(z) + m, 0);
      for (let k = 2; k <= 3; k++) for (let i = 0; i < g.length; i++) if (niv(N[g[i]].v) >= k) { let j = i; while (j + 1 < g.length && niv(N[g[j + 1]].v) >= k) j++; if (j > i) viga(px(g[i]) - m, px(g[j]) + m, k - 1); else if (i) viga(px(g[i]) - e, px(g[i]) + m, k - 1); else viga(px(g[i]) - m, px(g[i]) + e, k - 1); i = j; }
    }
    const usados = {};
    for (const c of l.cel) {
      const n = N[c.i], x = X.get(c.i), b = p.compassos.includes(c.i); if (b) for (const k in usados) delete usados[k];
      if (n.m == null) {
        if (n.d >= p.comp - .01 || n.d >= 4) s.push(`<rect x="${r1(x - 5.5 * K)}" y="${r1(y(6))}" width="${r1(11 * K)}" height="${r1(e / 2)}" fill="currentColor"/>`);
        else if (n.v >= 2) s.push(`<rect x="${r1(x - 5.5 * K)}" y="${r1(y(4) - e / 2)}" width="${r1(11 * K)}" height="${r1(e / 2)}" fill="currentColor"/>`, li(x - 7.5 * K, y(4), x + 7.5 * K, y(4), 1.2 * K));
        else if (n.v >= 1) s.push(gl('restQuarter', x - 5 * K, y(4))); else if (niv(n.v) > 1) s.push(gl('rest8th', x - 3 * K, y(4)), gl('rest8th', x - 5.4 * K, y(4) + e)); else s.push(gl('rest8th', x - 5 * K, y(4)));
        if ([1.5, .75, 3].includes(n.d) && n.d < p.comp) s.push(`<circle cx="${r1(x + 8 * K)}" cy="${r1(y(5))}" r="${r1(1.6 * K)}" fill="currentColor"/>`); continue;
      }
      const yy = y(n.g), h = haste.get(c.i), cima = h ? h[0] : n.g < 4, xs = x + (cima ? 1 : -1) * rx * .9, yf = h ? h[1] : yy + (cima ? -1 : 1) * 3.2 * e;
      vai(yy + ry); if (n.d < 4) vai(yf);
      for (let q = -2; q >= n.g; q -= 2) s.push(li(x - 9.5 * K, y(q), x + 9.5 * K, y(q), 1.3 * K));
      s.push(`<ellipse cx="${r1(x)}" cy="${r1(yy)}" rx="${r1(rx)}" ry="${r1(ry)}" transform="rotate(-20 ${r1(x)} ${r1(yy)})" ${n.v >= 2 ? `fill="none" stroke="currentColor" stroke-width="${r1(1.9 * K)}"` : 'fill="currentColor"'}/>`);
      if (n.d < 4) s.push(li(xs, yy + (cima ? -1 : 1) * .8 * K, xs, yf, 1.3 * K)); if (!h && niv(n.v)) s.push(gl((niv(n.v) > 1 ? 'flag16th' : 'flag8th') + (cima ? 'Up' : 'Down'), xs - .6 * K, yf, .92));
      if ([6, 3, 1.5, .75, .375].includes(n.d)) s.push(`<circle cx="${r1(x + 9.6 * K)}" cy="${r1(yy - (n.g % 2 ? 0 : e / 2))}" r="${r1(1.6 * K)}" fill="currentColor"/>`);
      if (n.ac && !n.lig) { s.push(gl(n.ac === '#' ? 'accidentalSharp' : 'accidentalFlat', x - 16.5 * K, yy, .9)); usados[n.g] = 1; }
      else if (!n.lig && usados[n.g]) { delete usados[n.g]; const v = (a, b, c, d, w) => li(x - 12.5 * K + a * e, yy + b * e, x - 12.5 * K + c * e, yy + d * e, w * K); s.push(v(-.28, -1.25, -.28, .62, 1.2), v(.28, -.62, .28, 1.25, 1.2), v(-.28, -.38, .28, -.58, 2.6), v(-.28, .58, .28, .38, 2.6)); }
      if (n.lig || N[c.i + 1]?.lig) { const v = cima ? 1 : -1, arco = (x1, x2) => s.push(`<path d="M${r1(x1)} ${r1(yy + v * 6 * K)}Q${r1((x1 + x2) / 2)} ${r1(yy + v * 12.5 * K)} ${r1(x2)} ${r1(yy + v * 6 * K)}" fill="none" stroke="currentColor" stroke-width="${r1(1.6 * K)}"/>`);
        if (n.lig) arco(X.has(c.i - 1) ? X.get(c.i - 1) + 5 * K : l.cel[0].x - (l.cl ? 0 : 0) + 1 * K, x - 5 * K); if (N[c.i + 1]?.lig && !X.has(c.i + 1)) arco(x + 5 * K, l.w - 2 * K); }
    }
    /* tercinas: o 3 por cima do grupo, com colchete quando não há barra ligando */
    let R = [], soma = 0; for (const c of l.cel) { const n = N[c.i]; if (!n.ter || R.length && n.bar !== N[R[0]].bar) { R = []; soma = 0; if (!n.ter) continue; } R.push(c.i); soma += n.d; if (Math.abs(soma * 2 - Math.round(soma * 2)) > .01) continue;
      const topo = Math.min(y(8), ...R.map(i => N[i].m == null ? y(6) : Math.min(y(N[i].g) - ry, haste.has(i) ? haste.get(i)[1] : N[i].g < 4 ? y(N[i].g) - 3.2 * e : 1e9))) - 4 * K, a = X.get(R[0]) - 5 * K, z = X.get(R.at(-1)) + 5 * K, x = (a + z) / 2, ligada = grupos.some(g => R.every(i => g.includes(i)));
      s.push(`<text x="${r1(x)}" y="${r1(topo)}" font-size="${r1(13 * K)}" text-anchor="middle" class="tq">3</text>`); if (!ligada) { const yc = topo - 4.5 * K; s.push(li(a, yc, x - 7 * K, yc, 1.2 * K), li(x + 7 * K, yc, z, yc, 1.2 * K), li(a, yc, a, yc + 4 * K, 1.2 * K), li(z, yc, z, yc + 4 * K, 1.2 * K)); } vai(topo - 10 * K); R = []; soma = 0; }
    /* hastes que sobem demais empurram a pauta, para não tocar nas cifras */
    if (alto < T - 3 * K && T === 20 * K) return desenha(p, l, K, o, ult, 2 * T - 3 * K - alto);
    return { s: s.join(''), h: Math.max(T + 47 * K, baixo + 5 * K) };
  }

  /* faixa de duração e contagem dos tempos, embaixo de tudo */
  function faixa(p, l, K, o) {
    const N = p.notas, s = []; for (const c of l.cel) { const n = N[c.i], seg = N[c.i + 1]?.lig && l.cel.at(-1).i !== c.i, x = c.x + (n.lig && l.cel[0].i !== c.i ? 0 : 1.5 * K), w = c.x + c.w - x - (seg ? 0 : 1.5 * K); s.push(n.m == null ? `<rect x="${r1(x + .6 * K)}" y="${r1(2.6 * K)}" width="${r1(Math.max(1, w - 1.2 * K))}" height="${r1(3.8 * K)}" class="pz"/>` : `<rect x="${r1(x)}" y="${r1(1 * K)}" width="${r1(w)}" height="${r1(7 * K)}" class="fd"/>`); }
    if (o.conta) for (const c of l.cel) { const n = N[c.i], b = n.bar, z0 = p.ana && !b ? -p.comp : p.ini[b]; for (let t = Math.ceil((n.s - z0) / p.k - 1e-3); z0 + t * p.k < n.s + n.d - 1e-3; t++) { const f = (z0 + t * p.k - n.s) / n.d; s.push(`<text x="${r1(f < .01 ? c.x + c.p + l.C / 2 : c.x + c.p + l.C / 2 + f * c.u)}" y="${r1(21 * K)}" font-size="${r1(12 * K)}" text-anchor="middle" class="${t ? 'nu' : 'n1'}">${t + 1}</text>`); } }
    return `<svg class="rb" aria-hidden="true" width="${r1(l.w)}" height="${r1((o.conta ? 24 : 10) * K)}">${s.join('')}</svg>`;
  }

  return function monta(p, W, K, o) {
    const m = mede(p, W, K, o), N = p.notas, partes = p.partes || [{ i: 0 }], total = {}, de = [], lin = [], cel = []; for (const q of partes) total[q.t] = (total[q.t] || 0) + 1; let html = '';
    const frac = d => ({ [1 / 6]: '⅙', [1 / 3]: '⅓', [2 / 3]: '⅔', .25: '¼', .5: '½', .75: '¾', 1.5: '1½', 2.5: '2½' })[d] || String(+d.toFixed(2)), nb = b => p.ana ? b : b + 1;
    m.L.forEach((l, k) => {
      const b0 = l.g[0], q = b0.ini ? partes.findIndex(q => q.i === b0.b) : -1, px = m.L[k + 1]?.g[0], ult = k === m.L.length - 1 ? 'fim' : px.ini && partes.some(q => q.i === px.b) ? 'parte' : '';
      if (q >= 0 && partes[q].t) { const r = partes[q]; html += `<div class="pt" id="parte-${q}"><h3>${esc(r.t.length === 1 ? 'Parte ' + r.t : r.t)}${total[r.t] > 1 ? ` <span>${r.v}ª vez</span>` : ''}</h3><button type="button" data-rp="${q}" aria-pressed="false">Repetir<span class="vh"> ${esc(r.t)}${total[r.t] > 1 ? `, ${r.v}ª vez` : ''}</span></button></div>`; }
      const setas = l.cel.some(c => N[c.i].m >= 84 || N[c.i].m < 72 && N[c.i].m != null), d = desenha(p, l, K, o, ult); lin.push({ a: l.cel[0].i, z: l.cel.at(-1).i });
      html += `<div class="sis" data-l="${k}" style="grid-template-columns:${l.cl ? r1(l.cl) + 'px ' : ''}${l.cel.map(c => c.w.toFixed(2) + 'px').join(' ')};--hp:${r1(d.h)}px;--hr:${r1((o.conta ? 24 : 10) * K)}px;--c:${r1(l.C)}px">${l.g.map(b => `<i class="cp" data-b="${b.b}" style="left:${r1(b.x)}px;width:${r1(b.w)}px"></i>`).join('')}<svg class="st" aria-hidden="true" width="${r1(l.w)}" height="${r1(d.h)}">${d.s}</svg>${l.cl ? '<span></span>' : ''}${l.cel.map(c => {
        const n = N[c.i], i = c.i; cel[i] = { l: k, x: c.x, w: c.w };
        return `<button type="button" class="n${n.lig ? ' lg' : ''}" data-i="${i}" tabindex="-1" aria-label="Compasso ${nb(n.bar)}, ${n.m == null ? 'pausa' : (n.lig ? 'segure ' : '') + cheio(n.m, n.b)}, ${frac(n.d)} ${n.d > 1 ? 'tempos' : 'tempo'}${n.l && n.l !== '_' ? ', letra ' + esc(n.l.replace(/_/g, ' ')) : ''}"><span class="k"${c.p ? ` style="margin-left:${r1(c.p)}px"` : ''}><strong>${n.m == null || n.lig ? '&nbsp;' : nome(n.m, n.b)}</strong>${setas ? `<small>${n.m == null || n.lig ? '&nbsp;' : n.m >= 84 ? '↑' : n.m < 72 ? '↓' : '&nbsp;'}</small>` : ''}${m.dig ? n.m == null || n.lig ? '<svg class="mini" viewBox="19 17 186 77" aria-hidden="true"></svg>' : mini(n.m) : ''}${p.l ? `<span class="ly">${esc((n.l || '').replace(/_/g, ' ')).trim() || '&nbsp;'}</span>` : ''}</span></button>`; }).join('')}${faixa(p, l, K, o)}</div>`;
    });
    return { html, lin, cel, dig: m.dig, porLinha: m.n, C: m.C, K };
  };
};
