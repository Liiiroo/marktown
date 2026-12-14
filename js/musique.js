/* MARKTOWN — musique d'ambiance originale, jouée en direct par le navigateur (Web Audio).
   Composition : « Néons sur MARKTOWN », ré mineur, 96 BPM.
   Basse pulsée, nappes, charleston, batterie feutrée et arpège avec écho. Aucun fichier audio. */
(function () {
  'use strict';
  const MT = window.MT;
  const BPM = 96;
  const PAS = 60 / BPM / 4;          // durée d'une double croche
  const AVANCE = 0.14;               // on programme les notes 140 ms à l'avance
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // Accords sur 4 mesures : Rém9 – Si♭maj7 – Solm7 – La7sus4/La7
  const ACCORDS = [
    { basse: 38, nappe: [62, 65, 69, 72, 76], arpege: [74, 77, 81, 84, 81, 77] },
    { basse: 34, nappe: [58, 62, 65, 69, 74], arpege: [70, 74, 77, 81, 77, 74] },
    { basse: 31, nappe: [55, 58, 62, 65, 70], arpege: [67, 70, 74, 77, 74, 70] },
    { basse: 33, nappe: [57, 61, 64, 67, 69], arpege: [69, 73, 76, 79, 76, 73] }
  ];
  // Rythmes (16 doubles croches par mesure)
  const BASSE = [1, 0, 0, 1, 0, 0, 2, 0, 1, 0, 0, 3, 0, 0, 2, 0];   // 1 = fondamentale, 2 = octave, 3 = quinte
  const GROSSE = [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0];
  const CAISSE = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1];
  const CHARLES = [1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 1];
  // Petit motif de mélodie (une phrase sur deux), en notes MIDI (0 = silence)
  const MELODIE = [
    [81, 0, 0, 0, 0, 0, 79, 0, 77, 0, 0, 0, 76, 0, 77, 0],
    [74, 0, 0, 0, 0, 0, 0, 0, 0, 0, 77, 0, 79, 0, 81, 0],
    [82, 0, 0, 0, 81, 0, 79, 0, 77, 0, 0, 0, 79, 0, 0, 0],
    [76, 0, 0, 0, 0, 0, 0, 0, 73, 0, 0, 0, 0, 0, 0, 0]
  ];

  const musique = MT.musique = {
    joue: false,
    _sortie: null, _nappes: null, _echo: null, _minuteur: 0, _prochain: 0, _pas: 0,

    _construire() {
      const ctx = MT.son.contexte();
      if (!ctx || this._sortie) return ctx;
      this._sortie = ctx.createGain();
      this._sortie.gain.value = 0;
      this._sortie.connect(MT.son.maitre);
      // Bus des nappes (baisse rythmée à chaque grosse caisse)
      this._nappes = ctx.createGain();
      this._nappes.gain.value = 1;
      const filtre = ctx.createBiquadFilter();
      filtre.type = 'lowpass'; filtre.frequency.value = 1100; filtre.Q.value = 0.7;
      const lfo = ctx.createOscillator(); const lfoG = ctx.createGain();
      lfo.frequency.value = 0.06; lfoG.gain.value = 500;
      lfo.connect(lfoG).connect(filtre.frequency); lfo.start();
      this._nappes.connect(filtre).connect(this._sortie);
      // Écho (croche pointée) pour l'arpège et la mélodie
      this._echo = ctx.createGain();
      const delai = ctx.createDelay(1); delai.delayTime.value = PAS * 3;
      const retour = ctx.createGain(); retour.gain.value = 0.38;
      const filtreEcho = ctx.createBiquadFilter(); filtreEcho.type = 'lowpass'; filtreEcho.frequency.value = 2600;
      const humide = ctx.createGain(); humide.gain.value = 0.45;
      this._echo.connect(this._sortie);
      this._echo.connect(delai); delai.connect(filtreEcho).connect(retour).connect(delai);
      filtreEcho.connect(humide).connect(this._sortie);
      return ctx;
    },

    demarrer() {
      const ctx = this._construire();
      if (!ctx || this.joue) return;
      this.joue = true;
      const t = ctx.currentTime;
      this._sortie.gain.cancelScheduledValues(t);
      this._sortie.gain.setValueAtTime(this._sortie.gain.value, t);
      this._sortie.gain.linearRampToValueAtTime(0.34, t + 2.2);
      this._prochain = t + 0.08;
      this._pas = 0;
      clearInterval(this._minuteur);
      this._minuteur = setInterval(() => this._programmer(), 25);
    },

    arreter() {
      if (!this.joue || !MT.son.ctx) return;
      this.joue = false;
      const t = MT.son.ctx.currentTime;
      this._sortie.gain.cancelScheduledValues(t);
      this._sortie.gain.setValueAtTime(this._sortie.gain.value, t);
      this._sortie.gain.linearRampToValueAtTime(0, t + 0.7);
      setTimeout(() => { if (!this.joue) clearInterval(this._minuteur); }, 800);
    },

    _programmer() {
      const ctx = MT.son.ctx;
      while (this._prochain < ctx.currentTime + AVANCE) {
        this._jouerPas(this._pas, this._prochain);
        this._prochain += PAS;
        this._pas++;
      }
    },

    _jouerPas(n, t) {
      const pas = n % 16;
      const mesure = Math.floor(n / 16);
      const accord = ACCORDS[mesure % 4];
      const phrase = Math.floor(mesure / 4) % 4;      // 4 phrases de 4 mesures : intro, groove, groove + mélodie, pause
      const intro = mesure < 4;
      // Nappe : au début de chaque mesure
      if (pas === 0) this._nappe(accord.nappe, t, PAS * 16);
      // Basse
      const b = BASSE[pas];
      if (b && !intro) this._basse(midi(accord.basse + (b === 2 ? 12 : b === 3 ? 7 : 0)), t, PAS * (b === 1 ? 2.4 : 1.6));
      // Batterie
      if (!intro && GROSSE[pas] && !(phrase === 3 && mesure % 4 === 3)) this._grosse(t);
      if (!intro && CAISSE[pas] && phrase !== 0) this._caisse(t, pas === 15 ? 0.45 : 1);
      if (CHARLES[pas]) this._charleston(t, pas % 4 === 2 ? 1 : 0.55);
      // Arpège (à partir de la 2e phrase)
      if (phrase >= 1 && pas % 2 === 0) {
        const note = accord.arpege[(pas / 2 + mesure) % accord.arpege.length];
        this._pluck(midi(note), t, phrase === 3 ? 0.03 : 0.045);
      }
      // Mélodie (3e phrase)
      if (phrase === 2) {
        const m = MELODIE[mesure % 4][pas];
        if (m) this._melodie(midi(m), t, PAS * 5);
      }
    },

    _nappe(notes, t, duree) {
      const ctx = MT.son.ctx;
      for (const n of notes) {
        for (const desaccord of [-7, 7]) {
          const o = ctx.createOscillator(); const g = ctx.createGain();
          o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = desaccord;
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(0.011, t + 0.6);
          g.gain.setValueAtTime(0.011, t + duree - 0.2);
          g.gain.linearRampToValueAtTime(0.0001, t + duree + 0.5);
          o.connect(g).connect(this._nappes);
          o.start(t); o.stop(t + duree + 0.6);
        }
      }
    },

    _basse(f, t, duree) {
      const ctx = MT.son.ctx;
      const o = ctx.createOscillator(); const o2 = ctx.createOscillator();
      const filtre = ctx.createBiquadFilter(); const g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f / 2;
      filtre.type = 'lowpass'; filtre.Q.value = 6;
      filtre.frequency.setValueAtTime(900, t); filtre.frequency.exponentialRampToValueAtTime(160, t + duree);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(filtre); o2.connect(filtre); filtre.connect(g).connect(this._sortie);
      o.start(t); o2.start(t); o.stop(t + duree + 0.05); o2.stop(t + duree + 0.05);
    },

    _grosse(t) {
      const ctx = MT.son.ctx;
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.22);
      g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      o.connect(g).connect(this._sortie); o.start(t); o.stop(t + 0.4);
      // les nappes se creusent un instant (effet « pompe »)
      this._nappes.gain.setValueAtTime(0.35, t);
      this._nappes.gain.linearRampToValueAtTime(1, t + PAS * 3);
    },

    _caisse(t, force) {
      const ctx = MT.son.ctx;
      const s = ctx.createBufferSource(); s.buffer = MT.son.bruit();
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1700; f.Q.value = 0.8;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.16 * force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      s.connect(f).connect(g).connect(this._sortie);
      s.connect(f); s.start(t, Math.random() * 0.5); s.stop(t + 0.25);
      g.connect(this._echo);
      const o = ctx.createOscillator(); const go = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.1);
      go.gain.setValueAtTime(0.08 * force, t); go.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      o.connect(go).connect(this._sortie); o.start(t); o.stop(t + 0.15);
    },

    _charleston(t, force) {
      const ctx = MT.son.ctx;
      const s = ctx.createBufferSource(); s.buffer = MT.son.bruit();
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.045 * force, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      s.connect(f).connect(g).connect(this._sortie);
      s.start(t, Math.random() * 0.5); s.stop(t + 0.07);
    },

    _pluck(f, t, volume) {
      const ctx = MT.son.ctx;
      const o = ctx.createOscillator(); const filtre = ctx.createBiquadFilter(); const g = ctx.createGain();
      o.type = 'square'; o.frequency.value = f;
      filtre.type = 'lowpass'; filtre.frequency.setValueAtTime(3200, t); filtre.frequency.exponentialRampToValueAtTime(500, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(volume, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(filtre).connect(g); g.connect(this._echo);
      o.start(t); o.stop(t + 0.25);
    },

    _melodie(f, t, duree) {
      const ctx = MT.son.ctx;
      const o = ctx.createOscillator(); const vib = ctx.createOscillator(); const vibG = ctx.createGain(); const g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      vib.frequency.value = 5.2; vibG.gain.value = f * 0.006; vib.connect(vibG).connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.04); g.gain.setValueAtTime(0.07, t + duree * 0.6);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
      o.connect(g); g.connect(this._echo);
      o.start(t); vib.start(t); o.stop(t + duree + 0.05); vib.stop(t + duree + 0.05);
    }
  };
})();
