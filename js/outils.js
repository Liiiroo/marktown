/* MARKTOWN — outils communs : boucle d'animation, canvas, stockage, toast, effets sonores. */
(function () {
  'use strict';
  const MT = window.MT = window.MT || {};

  MT.reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  MT.tactile = window.matchMedia('(pointer: coarse)').matches;
  MT.petitEcran = () => window.innerWidth < 760;
  MT.alea = (a, b) => a + Math.random() * (b - a);
  MT.aleaEntier = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  MT.choisir = (liste) => liste[Math.floor(Math.random() * liste.length)];
  MT.borne = (v, a, b) => Math.min(b, Math.max(a, v));
  MT.melange = (a, b, t) => a + (b - a) * t;
  MT.lisse = (t) => t * t * (3 - 2 * t);
  MT.sortie3 = (t) => 1 - Math.pow(1 - t, 3);
  MT.formater = (n) => Math.round(n).toLocaleString('fr-FR').replace(/[\s\u202f]/g, '\u00a0');

  /** Taille du canvas = sa boîte CSS × densité de pixels (plafonnée). Renvoie { w, h, r } en pixels CSS. */
  MT.ajusterCanvas = function (canvas, maxDpr) {
    const r = Math.min(window.devicePixelRatio || 1, maxDpr || 2);
    const b = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(b.width));
    const h = Math.max(1, Math.round(b.height));
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
      canvas.width = Math.round(w * r);
      canvas.height = Math.round(h * r);
    }
    return { w, h, r };
  };

  /** Canvas hors écran. */
  MT.toile = function (w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };

  /** Halo lumineux pré-calculé (sprite) pour une couleur « r,g,b ». */
  const halos = new Map();
  MT.halo = function (rgb, taille) {
    const cle = rgb + '|' + (taille || 64);
    if (halos.has(cle)) return halos.get(cle);
    const t = taille || 64;
    const c = MT.toile(t, t);
    const g = c.getContext('2d');
    const d = g.createRadialGradient(t / 2, t / 2, 0, t / 2, t / 2, t / 2);
    d.addColorStop(0, `rgba(${rgb},1)`);
    d.addColorStop(0.18, `rgba(${rgb},.55)`);
    d.addColorStop(0.5, `rgba(${rgb},.14)`);
    d.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = d;
    g.fillRect(0, 0, t, t);
    halos.set(cle, c);
    return c;
  };

  // ---------- Boucle d'animation unique (s'arrête pour les éléments hors écran) ----------
  const taches = new Set();
  const observateur = 'IntersectionObserver' in window
    ? new IntersectionObserver((entrees) => {
      for (const e of entrees) for (const t of taches) if (t.element === e.target) t.visible = e.isIntersecting;
    }, { rootMargin: '120px 0px' })
    : null;
  MT.animer = function (fn, element) {
    const t = { fn, element: element || null, visible: !element || !observateur };
    taches.add(t);
    if (element && observateur) observateur.observe(element);
    return () => { taches.delete(t); if (element && observateur) observateur.unobserve(element); };
  };
  let precedent = performance.now();
  function tick(maintenant) {
    const dt = Math.min(0.05, Math.max(0, (maintenant - precedent) / 1000));
    precedent = maintenant;
    const s = maintenant / 1000;
    for (const t of taches) {
      if (!t.visible) continue;
      try { t.fn(dt, s); } catch (err) { console.error('[MARKTOWN] animation :', err); taches.delete(t); }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ---------- Stockage (clé propre au site : n'utilise jamais les clés du jeu) ----------
  const CLE = 'marktown-site-v1';
  MT.lire = function (nom, defaut) {
    try { const d = JSON.parse(localStorage.getItem(CLE) || '{}'); return nom in d ? d[nom] : defaut; } catch (e) { return defaut; }
  };
  MT.ecrire = function (nom, valeur) {
    try { const d = JSON.parse(localStorage.getItem(CLE) || '{}'); d[nom] = valeur; localStorage.setItem(CLE, JSON.stringify(d)); } catch (e) { /* navigation privée */ }
  };

  // ---------- Toast ----------
  let minuteurToast = 0;
  MT.toast = function (texte, duree) {
    const el = document.querySelector('.toast');
    if (!el) return;
    el.textContent = texte;
    el.classList.add('visible');
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(() => el.classList.remove('visible'), duree || 3400);
  };

  // ---------- Son : contexte partagé et effets synthétisés ----------
  const son = MT.son = {
    actif: false,
    ctx: null,
    maitre: null,
    bus: null,
    _bruit: null,
    contexte() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.2;
        comp.connect(this.ctx.destination);
        this.maitre = this.ctx.createGain();
        this.maitre.gain.value = 0.9;
        this.maitre.connect(comp);
        this.bus = this.ctx.createGain();
        this.bus.gain.value = 0.55;
        this.bus.connect(this.maitre);
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    bruit() {
      if (!this._bruit) {
        const ctx = this.ctx;
        const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        this._bruit = b;
      }
      return this._bruit;
    },
    /** Note simple : fréquence, durée, forme, volume, départ (s), glissé vers une fréquence. */
    note(f, duree, type, volume, depart, versF, sortie) {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (depart || 0);
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(f, t0);
      if (versF) o.frequency.exponentialRampToValueAtTime(versF, t0 + duree);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(volume || 0.2, t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
      o.connect(g).connect(sortie || this.bus);
      o.start(t0);
      o.stop(t0 + duree + 0.05);
    },
    /** Souffle de bruit filtré. */
    souffle(duree, freq, q, volume, depart, type, sortie) {
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (depart || 0);
      const s = ctx.createBufferSource();
      s.buffer = this.bruit();
      s.playbackRate.value = MT.alea(0.8, 1.2);
      const f = ctx.createBiquadFilter();
      f.type = type || 'bandpass';
      f.frequency.value = freq;
      f.Q.value = q || 1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(volume || 0.2, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
      s.connect(f).connect(g).connect(sortie || this.bus);
      s.start(t0, Math.random() * 0.5);
      s.stop(t0 + duree + 0.05);
    },
    jouer(nom, option) {
      if (!this.actif || !this.contexte()) return;
      try { EFFETS[nom] && EFFETS[nom](this, option); } catch (e) { /* le son ne doit jamais bloquer la page */ }
    }
  };

  const EFFETS = {
    clic(s) { s.note(1800, 0.05, 'square', 0.05); s.souffle(0.03, 4000, 2, 0.06); },
    survol(s) { s.note(2400, 0.04, 'sine', 0.025); },
    levier(s) { s.souffle(0.25, 600, 0.8, 0.12); s.note(140, 0.25, 'triangle', 0.18, 0, 70); },
    rouleau(s) { for (let i = 0; i < 14; i++) s.souffle(0.03, 2600 + (i % 3) * 300, 6, 0.05, i * 0.07); },
    arret(s, i) { s.note(220 - (i || 0) * 30, 0.12, 'square', 0.08, 0, 90); s.souffle(0.08, 900, 1.5, 0.12); },
    piece(s, n) {
      const k = n || 6;
      for (let i = 0; i < k; i++) {
        const t = i * MT.alea(0.05, 0.09);
        const f = MT.alea(2600, 3600);
        s.note(f, 0.18, 'sine', 0.06, t);
        s.note(f * 1.5, 0.12, 'sine', 0.03, t);
      }
    },
    gain(s) { [523, 659, 784, 1047].forEach((f, i) => s.note(f, 0.28, 'triangle', 0.12, i * 0.09)); EFFETS.piece(s, 8); },
    jackpot(s) {
      const gamme = [523, 659, 784, 1047, 1319, 1568, 2093];
      for (let r = 0; r < 3; r++) gamme.forEach((f, i) => s.note(f, 0.22, 'square', 0.05, r * 0.62 + i * 0.07));
      [1047, 1319, 1568].forEach((f) => s.note(f, 1.4, 'triangle', 0.08, 1.9));
      EFFETS.piece(s, 30);
    },
    perdu(s) { s.note(330, 0.18, 'triangle', 0.08); s.note(247, 0.3, 'triangle', 0.08, 0.14); },
    carte(s) { s.souffle(0.12, 3200, 0.7, 0.14); },
    retourne(s) { s.souffle(0.06, 2400, 1.2, 0.1); s.note(900, 0.03, 'sine', 0.03); },
    jeton(s) { s.note(2900, 0.06, 'square', 0.04); s.note(2100, 0.05, 'square', 0.035, 0.03); s.souffle(0.05, 5000, 3, 0.08); },
    bille(s) { s.souffle(0.03, 5200, 5, 0.06); s.note(3200, 0.025, 'sine', 0.025); },
    roue(s) { s.souffle(1.6, 1200, 0.6, 0.05); },
    coffre(s) {
      s.note(90, 0.5, 'sawtooth', 0.08, 0, 50);
      for (let i = 0; i < 6; i++) s.souffle(0.04, 3000, 8, 0.07, i * 0.09);
      s.souffle(1.2, 400, 0.7, 0.08, 1.2);
      s.note(70, 0.6, 'triangle', 0.15, 2.5, 40);
    },
    whoosh(s) { s.souffle(0.45, 900, 0.5, 0.12, 0, 'lowpass'); },
    entree(s) { s.note(110, 1.6, 'sawtooth', 0.06, 0, 55); s.souffle(1.4, 500, 0.5, 0.12, 0, 'lowpass'); [392, 523, 659].forEach((f, i) => s.note(f, 1.2, 'triangle', 0.06, 0.5 + i * 0.12)); }
  };
})();
