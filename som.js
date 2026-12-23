/* Som: sintetizador de ocarina, metrônomo e detecção de altura pelo microfone. */
const Som = (() => {
  let ctx = null, saida = null, ruido = null, volume = .8, velho = false, aoCair = null;
  /* iPhone e iPad: a chave de silencioso não pode calar o app, e o som tem de voltar depois de uma ligação ou de trocar de app.
     "velho" marca um motor de som que ficou para trás: o próximo toque na tela cria outro. */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const sessao = t => { const a = navigator.audioSession; try { if (a && a.type !== t) a.type = t; } catch {} }, espera = ms => new Promise(r => setTimeout(r, ms));
  const caiu = () => { velho = true; aoCair?.(); };
  if (IOS) document.addEventListener('visibilitychange', () => { if (document.hidden && ctx) velho = true; });
  function vigia(c) {
    const parou = () => c === ctx && c.state !== 'running' && c.state !== 'closed';
    c.onstatechange = async () => { if (!parou() || document.hidden) return; await espera(300); if (!parou()) return; c.resume().catch(() => {}); await espera(900); if (parou() && !document.hidden) caiu(); };
  }
  /* depois de mandar tocar: se o relógio do som não andou, o motor travou */
  async function confere() { const c = ctx, t = c?.currentTime; await espera(1500); if (c && c === ctx && !document.hidden && c.currentTime === t) caiu(); }
  const freq = midi => 440 * 2 ** ((midi - 69) / 12);

  function ligar() {
    if (velho && !mic.fluxo) { velho = false; if (ctx) { const c = ctx; ctx = null; c.onstatechange = null; c.close().catch(() => {}); } }
    if (!mic.fluxo && !mic.pedido) sessao('playback');
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      saida = ctx.createGain(); saida.gain.value = 1; saida.connect(ctx.destination);
      ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      vigia(ctx);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  /* um "canal" por execução: parar é só desligar o canal */
  function canal() { ligar(); const g = ctx.createGain(); g.connect(saida); return g; }
  function fechar(g) { if (!g) return; const t = ctx.currentTime; g.gain.setTargetAtTime(0, t, .02); setTimeout(() => g.disconnect(), 200); }

  /* ocarina: quase um seno puro, um pouco de 2º e 3º harmônicos e sopro */
  function nota(g, midi, t, dur, forca = 1) {
    const f = freq(midi), env = ctx.createGain(), fim = t + Math.max(.08, dur - .035), pico = .3 * volume * forca;
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(pico, t + .035);
    env.gain.setValueAtTime(pico, Math.max(t + .036, fim - .045)); env.gain.linearRampToValueAtTime(0, fim); env.connect(g);
    [[1, 1], [2, .09], [3, .035]].forEach(([h, a]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.setValueAtTime(f * h * .985, t); o.frequency.exponentialRampToValueAtTime(f * h, t + .05);
      if (dur > .9) { const v = ctx.createOscillator(), vg = ctx.createGain(); v.frequency.value = 4.6; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(f * h * .003, t + .7); v.connect(vg).connect(o.frequency); v.start(t); v.stop(fim + .02); }
      og.gain.value = a; o.connect(og).connect(env); o.start(t); o.stop(fim + .02);
    });
    const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
    n.buffer = ruido; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = f * 2; nf.Q.value = 1.2;
    ng.gain.setValueAtTime(.12, t); ng.gain.exponentialRampToValueAtTime(.025, t + .07);
    n.connect(nf).connect(ng).connect(env); n.start(t); n.stop(fim + .02);
  }
  function clique(g, t, forte) {
    const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle'; o.frequency.value = forte ? 2100 : 1500;
    e.gain.setValueAtTime(forte ? .35 : .2, t); e.gain.exponentialRampToValueAtTime(.001, t + .05); o.connect(e).connect(g); o.start(t); o.stop(t + .06);
  }
  /* acompanhamento: cordas dedilhadas, graves e discretas, abaixo da ocarina */
  const TIPOS = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], dim: [0, 3, 6], 6: [0, 4, 7, 9], 9: [0, 4, 10, 14], m7b5: [0, 3, 6, 10], 5: [0, 7] };
  const PCS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pc = s => (PCS[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
  function cifra(c) { const m = c.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/); if (!m || !TIPOS[m[2]]) return null; const r = pc(m[1]), b = m[3] ? pc(m[3]) : r; return { baixo: 40 + (b - 40 % 12 + 12) % 12, notas: [...new Set(TIPOS[m[2]].map(i => 53 + (r + i - 53 % 12 + 24) % 12))].sort((x, y) => x - y) }; }
  function corda(g, midi, t, dur, v) {
    const o = ctx.createOscillator(), h = ctx.createOscillator(), hg = ctx.createGain(), e = ctx.createGain(), f = freq(midi); o.type = 'triangle'; h.type = 'sine'; o.frequency.value = f; h.frequency.value = f * 2; hg.gain.value = .25;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * volume, t + .012); e.gain.setTargetAtTime(0, t + .02, Math.max(.18, dur * .55)); o.connect(e); h.connect(hg).connect(e); e.connect(g); const fim = t + Math.max(.5, dur * 1.6); e.gain.setTargetAtTime(0, fim - .1, .03); o.start(t); h.start(t); o.stop(fim); h.stop(fim);
  }
  function acorde(g, nome, t, dur, tom = 0, forte = true) { const c = cifra(nome); if (!c) return; const d = ((tom % 12) + 18) % 12 - 6; if (forte) corda(g, c.baixo + d, t, dur * 1.4, .2); c.notas.forEach((n, i) => corda(g, n + d, t + i * .008, dur, forte ? .06 : .05)); }
  /* bordão: som contínuo de referência. Devolve a função que desliga. */
  function bordao(midi, quinta) {
    ligar(); const g = canal(), v = ctx.createGain(); v.gain.setValueAtTime(0, ctx.currentTime); v.gain.linearRampToValueAtTime(.16 * volume, ctx.currentTime + .5); v.connect(g);
    for (const [m, a] of [[midi - 12, 1], [midi, .55], ...(quinta ? [[midi - 5, .4]] : [])]) { const o = ctx.createOscillator(), h = ctx.createOscillator(), og = ctx.createGain(), hg = ctx.createGain(); o.frequency.value = freq(m); h.frequency.value = freq(m) * 2; og.gain.value = a; hg.gain.value = a * .18; o.connect(og).connect(v); h.connect(hg).connect(v); o.start(); h.start(); }
    return () => fechar(g);
  }
  let avulso = null;
  function tocar(midi, dur = 1) { fechar(avulso); avulso = canal(); nota(avulso, midi, ctx.currentTime + .03, dur); }

  /* ---------- Microfone (algoritmo YIN, com refino por vários períodos) ---------- */
  const N = 2048;
  function altura(x, sr) {
    let e = 0; for (let i = 0; i < N; i++) e += x[i] * x[i];
    const rms = Math.sqrt(e / N); if (rms < .006) return { rms, f: 0, c: 0 };
    const W = 1024, max = Math.min(W - 1, Math.floor(sr / 170)), min = Math.max(2, Math.floor(sr / 4000)), d = new Float32Array(max + 2);
    let soma = 0; d[0] = 1;
    for (let k = 1; k <= max + 1; k++) { let s = 0; for (let i = 0; i < W; i++) { const q = x[i] - x[i + k]; s += q * q; } soma += s; d[k] = soma ? s * k / soma : 1; }
    let k = min; while (k <= max && d[k] > .15) k++;
    if (k > max) return { rms, f: 0, c: 0 };
    while (k < max && d[k + 1] < d[k]) k++;
    const topo = (h, j) => { const a = h(j - 1), b = h(j), c = h(j + 1), q = a - 2 * b + c; return j + (q ? .5 * (a - c) / q : 0); };
    let tau = topo(i => d[i], k); const dif = j => { let s = 0; for (let i = 0; i < W; i++) { const q = x[i] - x[i + j]; s += q * q; } return s; };
    for (const m of [4, 12]) { const alvo = tau * m; if (alvo > W - 3) break; let j = Math.round(alvo), melhor = j; for (let i = j - 1; i <= j + 1; i++) if (dif(i) < dif(melhor)) melhor = i; tau = topo(dif, melhor) / m; }
    return { rms, f: sr / tau, c: 1 - d[k] };
  }
  const mic = {
    fluxo: null, pedido: null, vez: 0, an: null, buf: new Float32Array(N), raf: 0, ouvinte: null, pico: 0,
    get ligado() { return !!this.fluxo; },
    /* um pedido por vez: dois toques seguidos não abrem dois microfones */
    ligar() { if (this.fluxo) return Promise.resolve(); return this.pedido ||= this.abrir().finally(() => { this.pedido = null; }); },
    async abrir() {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotAllowedError');
      const vez = ++this.vez; ligar(); sessao('play-and-record'); let f;
      try { f = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { sessao('playback'); throw e; }
      /* saiu da tela enquanto a pergunta estava aberta: fecha o microfone na hora */
      if (vez !== this.vez) { f.getTracks().forEach(t => t.stop()); sessao('playback'); throw new DOMException('', 'AbortError'); }
      this.fluxo = f; f.getTracks().forEach(t => t.onended = () => { if (this.fluxo === f) { aoCair?.(); this.desligar(); } }); ligar();
      this.no = ctx.createMediaStreamSource(this.fluxo); this.an = ctx.createAnalyser(); this.an.fftSize = N; this.no.connect(this.an);
      const passo = () => {
        if (!this.fluxo) return;
        this.an.getFloatTimeDomainData(this.buf); const r = altura(this.buf, ctx.sampleRate);
        let c = 0; for (let i = N - 480; i < N; i++) c += this.buf[i] ** 2; c = Math.sqrt(c / 480);
        this.pico = Math.max(c, this.pico * .97);
        this.ouvinte?.({ ...r, midi: r.f ? 69 + 12 * Math.log2(r.f / 440) : null, queda: c < this.pico * .4, t: performance.now() });
        this.raf = requestAnimationFrame(passo);
      };
      passo();
    },
    desligar() { this.vez++; cancelAnimationFrame(this.raf); if (this.fluxo) sessao('playback'); this.fluxo?.getTracks().forEach(t => t.stop()); this.no?.disconnect(); this.fluxo = null; this.ouvinte = null; this.pico = 0; }
  };
  return { IOS, confere, set aoCair(f) { aoCair = f; }, ligar, canal, fechar, nota, clique, acorde, cifra, bordao, tocar, mic, freq, get ctx() { return ctx; }, set volume(v) { volume = v; }, altura };
})();
