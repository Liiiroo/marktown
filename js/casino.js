/* MARKTOWN — section casino : machine à sous jouable (rouleaux 3D en CSS), roulette européenne en 3D (canvas),
   blackjack jouable, enseignes à ampoules, jetons et cartes qui flottent, pluie de jackpot.
   Tout est fictif : les jetons du site n'ont aucune valeur. */
(function () {
  'use strict';
  const MT = window.MT;
  const TAU = Math.PI * 2;

  // ---------- Sprites : jetons et cartes ----------
  const COULEURS_JETONS = { 10: ['#1f5bd6', '#fff'], 50: ['#c8102e', '#fff'], 100: ['#1b1b20', '#ffd65a'], 500: ['#6a2bb8', '#fff'], 1000: ['#e0aa1e', '#5a3a00'] };
  const jetons = {};
  MT.spriteJeton = function (valeur) {
    if (jetons[valeur]) return jetons[valeur];
    const [fond, bord] = COULEURS_JETONS[valeur] || COULEURS_JETONS[10];
    const t = 64, c = MT.toile(t, t), g = c.getContext('2d');
    g.fillStyle = fond; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill();
    g.strokeStyle = bord; g.lineWidth = 7;
    for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(32, 32, 26.5, i * TAU / 8, i * TAU / 8 + 0.32); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; g.beginPath(); g.arc(32, 32, 19, 0, TAU); g.stroke();
    g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.arc(32, 32, 18, 0, TAU); g.fill();
    g.fillStyle = bord; g.font = '400 15px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(valeur >= 1000 ? '1K' : String(valeur), 32, 33);
    const reflet = g.createLinearGradient(0, 0, 64, 64);
    reflet.addColorStop(0, 'rgba(255,255,255,.35)'); reflet.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.fillStyle = reflet; g.beginPath(); g.arc(32, 32, 30, 0, TAU); g.fill();
    jetons[valeur] = c;
    return c;
  };
  let dosCarte = null;
  function spriteDos() {
    if (dosCarte) return dosCarte;
    const c = MT.toile(56, 80), g = c.getContext('2d');
    g.fillStyle = '#f6efe0'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 56, 80, 6) : g.rect(0, 0, 56, 80); g.fill();
    g.fillStyle = '#7a1422'; g.fillRect(4, 4, 48, 72);
    g.strokeStyle = 'rgba(255,214,90,.4)'; g.lineWidth = 1;
    for (let i = -80; i < 80; i += 7) { g.beginPath(); g.moveTo(4 + i, 4); g.lineTo(4 + i + 72, 76); g.stroke(); g.beginPath(); g.moveTo(52 - i, 4); g.lineTo(52 - i - 72, 76); g.stroke(); }
    g.fillStyle = '#ffd65a'; g.font = '400 22px Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 28, 41);
    dosCarte = c;
    return c;
  }
  const facesCartes = {};
  function spriteFace(rang, couleur) {
    const cle = rang + couleur;
    if (facesCartes[cle]) return facesCartes[cle];
    const c = MT.toile(56, 80), g = c.getContext('2d');
    g.fillStyle = '#fbf8f1'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 56, 80, 6) : g.rect(0, 0, 56, 80); g.fill();
    g.fillStyle = (couleur === '♥' || couleur === '♦') ? '#d0142c' : '#111';
    g.font = '700 13px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(rang, 10, 11); g.fillText(couleur, 10, 24);
    g.font = '30px Georgia, serif'; g.fillText(couleur, 28, 44);
    facesCartes[cle] = c;
    return c;
  }

  // ---------- Pluie de pièces, jetons et billets (jackpot, gains) ----------
  function Pluie(canvas) {
    this.canvas = canvas; this.g = canvas.getContext('2d'); this.p = []; this.taille();
  }
  Pluie.prototype.taille = function () { const t = MT.ajusterCanvas(this.canvas, 2); this.W = t.w; this.H = t.h; this.r = t.r; };
  Pluie.prototype.jaillir = function (n, ox, oy, force) {
    const valeurs = [10, 50, 100, 500, 1000];
    for (let i = 0; i < n; i++) {
      const sorte = Math.random();
      this.p.push({
        sorte: sorte < 0.5 ? 'piece' : sorte < 0.82 ? 'jeton' : 'billet', valeur: MT.choisir(valeurs),
        x: ox * this.W + MT.alea(-20, 20), y: oy * this.H, vx: MT.alea(-320, 320) * force, vy: MT.alea(-820, -380) * force,
        f: Math.random() * TAU, vf: MT.alea(6, 16), rot: Math.random() * TAU, vr: MT.alea(-5, 5), s: MT.alea(0.7, 1.2), vie: MT.alea(2.2, 3.4), retard: i * 0.01
      });
    }
  };
  Pluie.prototype.dessiner = function (dt) {
    const g = this.g;
    g.setTransform(this.r, 0, 0, this.r, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    const billet = MT.spriteBillet();
    for (let i = this.p.length - 1; i >= 0; i--) {
      const q = this.p[i];
      if (q.retard > 0) { q.retard -= dt; continue; }
      q.vie -= dt; q.vy += 980 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.f += q.vf * dt; q.rot += q.vr * dt;
      if (q.sorte === 'billet') { q.vx *= 1 - dt * 2; if (q.vy > 160) q.vy = 160; }
      if (q.vie <= 0 || q.y > this.H + 60) { this.p.splice(i, 1); continue; }
      g.save();
      g.globalAlpha = Math.min(1, q.vie * 2);
      g.translate(q.x, q.y); g.rotate(q.rot);
      const c = Math.cos(q.f);
      if (q.sorte === 'piece') {
        const w = 13 * q.s;
        g.scale(Math.max(0.12, Math.abs(c)), 1);
        g.fillStyle = c > 0 ? '#ffd24a' : '#c88a14'; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill();
        g.strokeStyle = '#8a5a00'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#fff3b0'; g.beginPath(); g.arc(-w * 0.3, -w * 0.3, w * 0.3, 0, TAU); g.fill();
      } else if (q.sorte === 'jeton') {
        const w = 30 * q.s;
        g.scale(1, Math.max(0.12, Math.abs(c)));
        g.drawImage(MT.spriteJeton(q.valeur), -w / 2, -w / 2, w, w);
      } else {
        const w = 52 * q.s, h = 24 * q.s;
        g.scale(1, Math.max(0.08, Math.abs(c)));
        g.drawImage(billet, -w / 2, -h / 2, w, h);
      }
      g.restore();
    }
  };
  Pluie.prototype.actif = function () { return this.p.length > 0; };

  // ---------- Ampoules à chenillard ----------
  function ampoulesArc(conteneur, n) {
    const liste = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i + 0.5) / n * Math.PI;
      const el = document.createElement('i');
      el.style.left = (50 + 46 * Math.cos(a)) + '%';
      el.style.top = (96 + 84 * Math.sin(a)) + '%';
      conteneur.appendChild(el); liste.push(el);
    }
    return liste;
  }
  function ampoulesCadre(conteneur, pasPx) {
    const b = conteneur.getBoundingClientRect();
    conteneur.innerHTML = '';
    const w = b.width || 600, h = b.height || 240;
    const nx = Math.max(4, Math.round(w / pasPx)), ny = Math.max(2, Math.round(h / pasPx));
    const liste = [];
    const ajoute = (x, y) => { const el = document.createElement('i'); el.style.left = x + '%'; el.style.top = y + '%'; conteneur.appendChild(el); liste.push(el); };
    for (let i = 0; i < nx; i++) ajoute(i / nx * 100, 0);
    for (let i = 0; i < ny; i++) ajoute(100, i / ny * 100);
    for (let i = 0; i < nx; i++) ajoute(100 - i / nx * 100, 100);
    for (let i = 0; i < ny; i++) ajoute(0, 100 - i / ny * 100);
    return liste;
  }

  // =====================================================================
  //  Machine à sous
  // =====================================================================
  const BANDE = ['sept', 'cerise', 'citron', 'cloche', 'lingot', 'cerise', 'diamant', 'citron', 'cloche', 'cerise', 'lingot', 'citron'];
  const GAINS = [
    { trois: 'sept', x: 300, nom: 'Trois 7', jackpot: true, p: 0.012 },
    { trois: 'diamant', x: 100, nom: 'Trois diamants', p: 0.02 },
    { trois: 'lingot', x: 50, nom: 'Trois lingots', p: 0.03 },
    { trois: 'cloche', x: 15, nom: 'Trois cloches', p: 0.05 },
    { trois: 'cerise', x: 10, nom: 'Trois cerises', p: 0.06 },
    { trois: 'citron', x: 8, nom: 'Trois citrons', p: 0.07 },
    { deux: 'cerise', x: 2, nom: 'Deux cerises', p: 0.09 }
  ];
  const MISES = [10, 50, 100];
  const DECALAGES = [0, 4, 8];

  function evaluer(s) {
    for (const l of GAINS) {
      if (l.trois && s[0] === l.trois && s[1] === l.trois && s[2] === l.trois) return l;
      if (l.deux && s[0] === l.deux && s[1] === l.deux) return l;
    }
    return null;
  }
  function tirage(forcerJackpot) {
    if (forcerJackpot) return ['sept', 'sept', 'sept'];
    let u = Math.random();
    for (const l of GAINS) {
      if (u < l.p) {
        if (l.trois) return [l.trois, l.trois, l.trois];
        let troisieme; do { troisieme = MT.choisir(BANDE); } while (troisieme === 'cerise');
        return ['cerise', 'cerise', troisieme];
      }
      u -= l.p;
    }
    // perdu : parfois « presque » (deux 7), sinon au hasard
    for (;;) {
      const s = Math.random() < 0.18 ? ['sept', 'sept', MT.choisir(BANDE)] : [MT.choisir(BANDE), MT.choisir(BANDE), MT.choisir(BANDE)];
      if (!evaluer(s)) return s;
    }
  }

  MT.initMachine = function () {
    const machine = document.getElementById('machine');
    if (!machine) return;
    const zone = machine.parentElement;
    const rouleaux = [...machine.querySelectorAll('.rouleau-bande')];
    const ecranCredits = machine.querySelector('.m-credits');
    const ecranMise = machine.querySelector('.m-mise');
    const ecranGain = machine.querySelector('.m-gain');
    const message = machine.querySelector('.machine-message');
    const btnJouer = machine.querySelector('.m-jouer');
    const btnMiser = machine.querySelector('.m-miser');
    const levier = machine.querySelector('.levier');
    const pluie = new Pluie(zone.querySelector('.machine-pluie'));
    const ampoules = ampoulesArc(machine.querySelector('.machine-ampoules'), 17);
    let credits = 1000, iMise = 0, tourne = false, nTours = 0, jackpotVu = false, vitesseAmpoules = 8, gainActif = 0;
    const angles = [0, 0, 0];
    let rayon = 100, hFace = 54;

    // faces des rouleaux
    rouleaux.forEach((bande, r) => {
      for (let i = 0; i < 12; i++) {
        const sym = BANDE[(i + DECALAGES[r]) % 12];
        const f = document.createElement('div');
        f.className = 'face'; f.dataset.symbole = sym; f.dataset.index = i;
        f.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#sym-${sym}"/></svg>`;
        bande.appendChild(f);
      }
      angles[r] = 30 * MT.aleaEntier(0, 11);
    });
    function placer() {
      const f = rouleaux[0].querySelector('.face');
      hFace = f ? f.offsetHeight || 54 : 54;
      rayon = hFace / (2 * Math.tan(Math.PI / 12)) + 1;
      rouleaux.forEach((bande) => {
        bande.querySelectorAll('.face').forEach((el, i) => { el.style.transform = `rotateX(${i * 30}deg) translateZ(${rayon}px)`; });
      });
      appliquer();
    }
    function appliquer() {
      rouleaux.forEach((bande, r) => { bande.style.transform = `translateZ(${-rayon}px) rotateX(${-angles[r]}deg)`; });
    }
    function afficher() {
      ecranCredits.textContent = MT.formater(credits);
      ecranMise.textContent = MISES[iMise];
      ecranGain.textContent = MT.formater(gainActif);
      btnJouer.disabled = tourne;
      btnMiser.disabled = tourne;
    }
    function dire(texte, classe) {
      message.textContent = texte;
      message.className = 'machine-message' + (classe ? ' ' + classe : '');
    }
    function indexPour(r, sym) {
      const possibles = [];
      for (let i = 0; i < 12; i++) if (BANDE[(i + DECALAGES[r]) % 12] === sym) possibles.push(i);
      return MT.choisir(possibles);
    }
    function faceDevant(r) {
      const i = Math.round(angles[r] / 30) % 12;
      return rouleaux[r].querySelector(`.face[data-index="${(i + 12) % 12}"]`);
    }

    function jouer() {
      if (tourne) return;
      const mise = MISES[iMise];
      if (credits < mise) {
        if (credits <= 0) {
          credits = 1000; afficher();
          dire('Jetons fictifs rechargés : 1 000');
          MT.son.jouer('piece', 5);
        } else {
          iMise = 0; afficher(); dire('Mise ramenée à 10');
        }
        return;
      }
      tourne = true; nTours++;
      credits -= mise; gainActif = 0;
      machine.querySelectorAll('.face.gagnante').forEach((f) => f.classList.remove('gagnante'));
      machine.classList.remove('jackpot');
      afficher();
      dire('Les rouleaux tournent…');
      levier.classList.add('tire'); setTimeout(() => levier.classList.remove('tire'), 380);
      btnJouer.classList.add('appuye'); setTimeout(() => btnJouer.classList.remove('appuye'), 160);
      MT.son.jouer('levier'); MT.son.jouer('rouleau');
      vitesseAmpoules = 22;
      const forcer = !jackpotVu && nTours === 3;
      const resultat = tirage(forcer);
      const cibles = resultat.map((sym, r) => {
        const idx = indexPour(r, sym);
        const tours = 3 + r * 1.2;
        let cible = idx * 30;
        while (cible < angles[r] + 360 * tours) cible += 360;
        return cible;
      });
      const durees = MT.reduit ? [0.4, 0.5, 0.6] : [1.5, 2.0, 2.6];
      const departs = angles.slice();
      const t0 = performance.now();
      const arretes = [false, false, false];
      const anim = () => {
        const s = (performance.now() - t0) / 1000;
        let fini = true;
        for (let r = 0; r < 3; r++) {
          const u = Math.min(1, s / durees[r]);
          const c1 = 0.7, c3 = c1 + 1;
          const e = u >= 1 ? 1 : 1 + c3 * Math.pow(u - 1, 3) + c1 * Math.pow(u - 1, 2);
          angles[r] = departs[r] + (cibles[r] - departs[r]) * e;
          if (u < 1) fini = false;
          else if (!arretes[r]) { arretes[r] = true; MT.son.jouer('arret', r); if (r < 2) MT.son.jouer('rouleau'); }
        }
        appliquer();
        if (!fini) requestAnimationFrame(anim);
        else {
          for (let r = 0; r < 3; r++) angles[r] = cibles[r] % 360;
          appliquer();
          terminer(resultat, mise);
        }
      };
      requestAnimationFrame(anim);
    }

    function terminer(resultat, mise) {
      tourne = false;
      const ligne = evaluer(resultat);
      vitesseAmpoules = 8;
      if (ligne) {
        const gain = mise * ligne.x;
        gainActif = gain;
        credits += gain;
        const faces = [0, 1, 2].map(faceDevant);
        (ligne.deux ? faces.slice(0, 2) : faces).forEach((f) => f && f.classList.add('gagnante'));
        if (ligne.jackpot) {
          jackpotVu = true;
          dire(`JACKPOT ! ${ligne.nom} · +${MT.formater(gain)}`, 'jackpot');
          machine.classList.add('jackpot');
          vitesseAmpoules = 30;
          setTimeout(() => { vitesseAmpoules = 8; }, 4200);
          const flash = document.createElement('div'); flash.className = 'flash-jackpot'; document.body.appendChild(flash);
          setTimeout(() => flash.remove(), 1000);
          pluie.taille();
          pluie.jaillir(MT.petitEcran() ? 70 : 130, 0.5, 0.72, 1.15);
          setTimeout(() => pluie.jaillir(MT.petitEcran() ? 30 : 60, 0.5, 0.72, 1), 600);
          MT.son.jouer('jackpot');
          machine.style.setProperty('--lueur', '1');
          setTimeout(() => machine.style.setProperty('--lueur', '0'), 4200);
        } else {
          dire(`${ligne.nom} ! +${MT.formater(gain)}`, 'gagne');
          pluie.taille();
          pluie.jaillir(Math.min(40, 6 + ligne.x / 2), 0.5, 0.72, 0.7);
          MT.son.jouer('gain');
        }
      } else {
        const presque = resultat[0] === 'sept' && resultat[1] === 'sept';
        dire(presque ? 'Presque ! Deux 7…' : (credits < MISES[iMise] ? 'Plus assez de jetons : rejoue pour recharger' : 'Pas de chance… retente !'));
        MT.son.jouer('perdu');
      }
      afficher();
    }

    btnJouer.addEventListener('click', jouer);
    levier.addEventListener('click', jouer);
    btnMiser.addEventListener('click', () => { if (tourne) return; iMise = (iMise + 1) % MISES.length; afficher(); MT.son.jouer('jeton'); dire(`Mise : ${MISES[iMise]} jetons`); });
    window.addEventListener('resize', () => { placer(); pluie.taille(); });
    placer(); afficher();

    // chenillard des ampoules
    let acc = 0, etape = 0;
    MT.animer((dt) => {
      acc += dt * vitesseAmpoules;
      if (acc >= 1) {
        acc = 0; etape++;
        ampoules.forEach((a, i) => a.classList.toggle('on', (i + etape) % 3 !== 0));
      }
      if (pluie.actif() || pluie._sale) { pluie.dessiner(dt); pluie._sale = pluie.actif(); }
    }, zone);
  };

  // =====================================================================
  //  Roulette européenne en 3D
  // =====================================================================
  const ORDRE = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
  const ROUGES = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
  const PAS_CASE = TAU / 37;
  const couleurDe = (n) => (n === 0 ? 'vert' : ROUGES.has(n) ? 'rouge' : 'noir');
  MT.rouletteOrdre = ORDRE;

  function Roulette(canvas, resultat, historique, bouton) {
    this.canvas = canvas; this.g = canvas.getContext('2d');
    this.eResultat = resultat; this.eHistorique = historique; this.bouton = bouton;
    this.rotor = Math.random() * TAU;
    this.omega = 0.35;
    this.relBille = MT.aleaEntier(0, 36) * PAS_CASE;
    this.rhoBille = 0.665; this.hBille = -0.045;
    this.lancer_ = null;
    this.hist = [];
    this.taille();
  }
  Roulette.prototype.taille = function () {
    const t = MT.ajusterCanvas(this.canvas, 2);
    this.W = t.w; this.H = t.h; this.r = t.r;
    this.phi = 0.92;                       // inclinaison de la caméra (environ 53°)
    this.D = 3.4;
    // la roue projetée occupe environ 0,8 F en largeur et 0,65 F en hauteur (de cy − 0,26 F à cy + 0,39 F)
    this.F = Math.min(this.W * 1.2, this.H * 1.3);
    this.cx = this.W / 2; this.cy = this.H * 0.47;
    this._fond();
  };
  Roulette.prototype.proj = function (x, y, z) {
    const s = Math.sin(this.phi), c = Math.cos(this.phi);
    const yc = y * c - z * s;
    const prof = this.D - y * s - z * c;
    return [this.cx + this.F * x / prof, this.cy - this.F * yc / prof, prof];
  };
  Roulette.prototype.anneau = function (g, r0, h0, r1, h1, a0, a1, n) {
    g.beginPath();
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; const p = this.proj(r0 * Math.cos(a), h0, r0 * Math.sin(a)); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; const p = this.proj(r1 * Math.cos(a), h1, r1 * Math.sin(a)); g.lineTo(p[0], p[1]); }
    g.closePath();
  };
  /** Parties fixes (cuvette en bois, piste, losanges), pré-dessinées. */
  Roulette.prototype._fond = function () {
    const { W, H, r } = this;
    const c = MT.toile(W * r, H * r), g = c.getContext('2d');
    g.setTransform(r, 0, 0, r, 0, 0);
    const [ox, oy] = this.proj(0, 0, 0);
    // ombre portée
    const ombre = g.createRadialGradient(ox, oy + 20, 10, ox, oy + 20, this.F * 0.5);
    ombre.addColorStop(0, 'rgba(0,0,0,.6)'); ombre.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = ombre; g.fillRect(0, 0, W, H);
    // flanc extérieur (avant)
    this.anneau(g, 1.24, 0.1, 1.24, -0.16, 0, Math.PI, 48);
    const flanc = g.createLinearGradient(0, oy, 0, oy + this.F * 0.3);
    flanc.addColorStop(0, '#5a2c14'); flanc.addColorStop(1, '#1e0c05');
    g.fillStyle = flanc; g.fill();
    // bord en bois (dessus)
    this.anneau(g, 1.24, 0.1, 1.06, 0.1, 0, TAU, 96);
    const bois = g.createLinearGradient(0, oy - this.F * 0.35, 0, oy + this.F * 0.35);
    bois.addColorStop(0, '#8a4a22'); bois.addColorStop(0.5, '#5e2e14'); bois.addColorStop(1, '#3a1a0a');
    g.fillStyle = bois; g.fill();
    // filet doré
    g.strokeStyle = '#e2ac3a'; g.lineWidth = 2;
    g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU; const p = this.proj(1.235 * Math.cos(a), 0.1, 1.235 * Math.sin(a)); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
    // piste de la bille
    this.anneau(g, 1.06, 0.07, 0.95, 0.02, 0, TAU, 96);
    const piste = g.createLinearGradient(0, oy - this.F * 0.3, 0, oy + this.F * 0.3);
    piste.addColorStop(0, '#2a1a12'); piste.addColorStop(0.5, '#4a2c1c'); piste.addColorStop(1, '#1c100a');
    g.fillStyle = piste; g.fill();
    g.strokeStyle = 'rgba(255,214,90,.35)'; g.lineWidth = 1;
    g.beginPath(); for (let i = 0; i <= 96; i++) { const a = i / 96 * TAU; const p = this.proj(0.95 * Math.cos(a), 0.02, 0.95 * Math.sin(a)); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
    // cuvette (pente intérieure)
    this.anneau(g, 0.95, 0.02, 0.86, -0.025, 0, TAU, 96);
    g.fillStyle = '#24140c'; g.fill();
    // losanges déflecteurs
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU + 0.2;
      const pts = [[0.935, a, 0.03], [0.905, a - 0.035, 0.022], [0.875, a, 0.03], [0.905, a + 0.035, 0.022]].map(([rr, aa, hh]) => this.proj(rr * Math.cos(aa), hh, rr * Math.sin(aa)));
      g.fillStyle = '#ffd65a'; g.beginPath(); pts.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
      g.strokeStyle = '#8a5a10'; g.lineWidth = 1; g.stroke();
    }
    this.fond = c;
  };

  Roulette.prototype.lancer = function () {
    if (this.lancer_) return false;
    const n = MT.aleaEntier(0, 36);
    const iCase = ORDRE.indexOf(n);
    const duree = MT.reduit ? 2.5 : 7.5;
    const depart = this.relBille;
    let fin = iCase * PAS_CASE;
    // la bille tourne à l'envers de la roue : au moins 5 tours de retard relatifs
    const minimum = depart - 5 * TAU;
    while (fin > minimum) fin -= TAU;
    this.lancer_ = { t: 0, duree, depart, fin, n, tic: 0 };
    this.omega = 1.5;
    this.eResultat.classList.remove('visible');
    MT.son.jouer('roue');
    return true;
  };

  Roulette.prototype.maj = function (dt) {
    // la roue ralentit doucement vers sa vitesse de repos
    this.omega += (0.35 - this.omega) * Math.min(1, dt * 0.22);
    this.rotor = (this.rotor + this.omega * dt) % TAU;
    const L = this.lancer_;
    if (!L) return;
    L.t += dt;
    const u = Math.min(1, L.t / L.duree);
    const e = 1 - Math.pow(1 - u, 2.6);
    let rel = L.depart + (L.fin - L.depart) * e;
    // rayon : la bille roule sur la piste puis descend, rebondit sur les losanges et tombe dans la case
    const uChute = 0.66;
    if (u < uChute) { this.rhoBille = 1.0; this.hBille = 0.05; }
    else {
      const s = Math.min(1, (u - uChute) / (1 - uChute - 0.08));
      const rebond = Math.abs(Math.sin(s * Math.PI * 3.2)) * 0.07 * (1 - s);
      this.rhoBille = 0.665 + (1.0 - 0.665) * Math.pow(1 - s, 2) + rebond;
      this.hBille = MT.melange(-0.045, 0.05, MT.borne((this.rhoBille - 0.665) / 0.335, 0, 1));
      rel += Math.sin(s * 11) * 0.16 * Math.pow(1 - s, 2);
      L.tic -= dt;
      if (s < 1 && L.tic <= 0 && rebond > 0.01) { MT.son.jouer('bille'); L.tic = 0.09; }
    }
    this.relBille = rel;
    if (u >= 1) {
      this.relBille = L.fin % TAU;
      this.rhoBille = 0.665; this.hBille = -0.045;
      this.lancer_ = null;
      this._resultat(L.n);
    }
  };

  Roulette.prototype._resultat = function (n) {
    const c = couleurDe(n);
    const nom = { rouge: 'ROUGE', noir: 'NOIR', vert: 'ZÉRO' }[c];
    const details = n === 0 ? '' : ` · ${n % 2 ? 'IMPAIR' : 'PAIR'} · ${n <= 18 ? 'MANQUE' : 'PASSE'}`;
    this.eResultat.textContent = n === 0 ? '0 · ZÉRO' : `${n} · ${nom}${details}`;
    this.eResultat.className = 'roulette-resultat visible ' + c;
    this.hist.unshift(n);
    this.hist = this.hist.slice(0, 8);
    this.eHistorique.innerHTML = this.hist.map((k) => `<i class="${couleurDe(k)}">${k}</i>`).join('');
    MT.son.jouer('jeton');
    if (this.bouton) this.bouton.disabled = false;
  };

  Roulette.prototype.dessiner = function (dt) {
    this.maj(dt);
    const g = this.g, r = this.r;
    g.setTransform(r, 0, 0, r, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    g.drawImage(this.fond, 0, 0, this.W, this.H);
    const rot = this.rotor;
    // anneau des numéros
    for (let i = 0; i < 37; i++) {
      const a0 = rot + (i - 0.5) * PAS_CASE, a1 = rot + (i + 0.5) * PAS_CASE;
      const n = ORDRE[i], c = couleurDe(n);
      this.anneau(g, 0.86, -0.025, 0.735, -0.03, a0, a1, 3);
      g.fillStyle = c === 'rouge' ? '#c0141c' : c === 'noir' ? '#141418' : '#0f8a4a'; g.fill();
      // cases (plus bas, plus sombres)
      this.anneau(g, 0.735, -0.05, 0.585, -0.05, a0, a1, 3);
      g.fillStyle = c === 'rouge' ? '#6e0a10' : c === 'noir' ? '#0a0a0d' : '#075a2e'; g.fill();
    }
    // séparations dorées
    g.strokeStyle = '#e2ac3a'; g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i < 37; i++) {
      const a = rot + (i - 0.5) * PAS_CASE;
      const p0 = this.proj(0.86 * Math.cos(a), -0.025, 0.86 * Math.sin(a)), p1 = this.proj(0.735 * Math.cos(a), -0.03, 0.735 * Math.sin(a));
      g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]);
    }
    g.stroke();
    // frettes argentées entre les cases
    g.strokeStyle = '#d8dde8'; g.lineWidth = 1.6;
    g.beginPath();
    for (let i = 0; i < 37; i++) {
      const a = rot + (i - 0.5) * PAS_CASE;
      const p0 = this.proj(0.735 * Math.cos(a), -0.02, 0.735 * Math.sin(a)), p1 = this.proj(0.59 * Math.cos(a), -0.02, 0.59 * Math.sin(a));
      g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]);
    }
    g.stroke();
    // numéros, couchés sur l'anneau (le haut vers l'extérieur)
    const k = 0.075 / 11;
    g.fillStyle = '#fff'; g.font = '700 11px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 37; i++) {
      const a = rot + i * PAS_CASE;
      const rr = 0.8, h = -0.027, e = 0.01;
      const p = this.proj(rr * Math.cos(a), h, rr * Math.sin(a));
      const pt = this.proj(rr * Math.cos(a) - Math.sin(a) * e, h, rr * Math.sin(a) + Math.cos(a) * e);
      const pn = this.proj((rr - e) * Math.cos(a), h, (rr - e) * Math.sin(a));
      const ax = (pt[0] - p[0]) / e * k, ay = (pt[1] - p[1]) / e * k, bx = (pn[0] - p[0]) / e * k, by = (pn[1] - p[1]) / e * k;
      g.setTransform(r * ax, r * ay, r * bx, r * by, r * p[0], r * p[1]);
      g.fillText(String(ORDRE[i]), 0, 0);
    }
    g.setTransform(r, 0, 0, r, 0, 0);
    // cône central en bois
    const [ccx, ccy] = this.proj(0, 0.06, 0);
    this.anneau(g, 0.585, -0.04, 0.2, 0.05, 0, TAU, 72);
    const cone = g.createRadialGradient(ccx - this.F * 0.04, ccy - this.F * 0.04, 2, ccx, ccy, this.F * 0.2);
    cone.addColorStop(0, '#b06a34'); cone.addColorStop(0.6, '#6a3418'); cone.addColorStop(1, '#3a1a0a');
    g.fillStyle = cone; g.fill();
    g.strokeStyle = '#e2ac3a'; g.lineWidth = 1.4;
    g.beginPath();
    for (let q = 0; q < 4; q++) {
      const a = rot + q * Math.PI / 2 + 0.3;
      const p0 = this.proj(0.21 * Math.cos(a), 0.048, 0.21 * Math.sin(a)), p1 = this.proj(0.56 * Math.cos(a), -0.035, 0.56 * Math.sin(a));
      g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]);
    }
    g.stroke();
    this.anneau(g, 0.2, 0.05, 0.0, 0.07, 0, TAU, 48);
    g.fillStyle = '#c9902e'; g.fill();
    // bille : derrière ou devant la tourelle
    const ab = rot + this.relBille;
    const bille = this.proj(this.rhoBille * Math.cos(ab), this.hBille + 0.028, this.rhoBille * Math.sin(ab));
    const devant = Math.sin(ab) > 0;
    if (!devant) this._bille(g, bille, ab);
    this._tourelle(g, rot);
    if (devant) this._bille(g, bille, ab);
  };
  Roulette.prototype._bille = function (g, p, a) {
    const rayon = Math.max(2.5, this.F * 0.028 / p[2]);
    const sol = this.proj(this.rhoBille * Math.cos(a), this.hBille, this.rhoBille * Math.sin(a));
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(sol[0], sol[1] + 1, rayon * 1.1, rayon * 0.5, 0, 0, TAU); g.fill();
    const d = g.createRadialGradient(p[0] - rayon * 0.35, p[1] - rayon * 0.4, rayon * 0.1, p[0], p[1], rayon);
    d.addColorStop(0, '#ffffff'); d.addColorStop(0.6, '#e4e6ee'); d.addColorStop(1, '#8a8e9c');
    g.fillStyle = d; g.beginPath(); g.arc(p[0], p[1], rayon, 0, TAU); g.fill();
  };
  Roulette.prototype._tourelle = function (g, rot) {
    const base = this.proj(0, 0.07, 0), haut = this.proj(0, 0.2, 0);
    const or = g.createLinearGradient(base[0] - 6, 0, base[0] + 6, 0);
    or.addColorStop(0, '#a86c10'); or.addColorStop(0.5, '#ffe9a6'); or.addColorStop(1, '#a86c10');
    g.strokeStyle = or; g.lineWidth = Math.max(3, this.F * 0.035 / 3.4); g.lineCap = 'round';
    g.beginPath(); g.moveTo(base[0], base[1]); g.lineTo(haut[0], haut[1]); g.stroke();
    const bras = [0, 1, 2, 3].map((q) => {
      const a = rot + q * Math.PI / 2;
      return { a, p: this.proj(0.28 * Math.cos(a), 0.19, 0.28 * Math.sin(a)), z: Math.sin(a) };
    }).sort((u, v) => u.z - v.z);
    for (const b of bras) {
      g.strokeStyle = '#e8b84a'; g.lineWidth = Math.max(2, this.F * 0.018 / 3.4);
      g.beginPath(); g.moveTo(haut[0], haut[1]); g.lineTo(b.p[0], b.p[1]); g.stroke();
      const rb = Math.max(2.5, this.F * 0.022 / b.p[2]);
      const d = g.createRadialGradient(b.p[0] - rb * 0.3, b.p[1] - rb * 0.3, 0.5, b.p[0], b.p[1], rb);
      d.addColorStop(0, '#fff3c4'); d.addColorStop(1, '#b8740e');
      g.fillStyle = d; g.beginPath(); g.arc(b.p[0], b.p[1], rb, 0, TAU); g.fill();
    }
    const rc = Math.max(4, this.F * 0.04 / haut[2]);
    const d = g.createRadialGradient(haut[0] - rc * 0.3, haut[1] - rc * 0.3, 1, haut[0], haut[1], rc);
    d.addColorStop(0, '#fff3c4'); d.addColorStop(1, '#a86c10');
    g.fillStyle = d; g.beginPath(); g.arc(haut[0], haut[1], rc, 0, TAU); g.fill();
  };

  MT.initRoulette = function () {
    const canvas = document.querySelector('.roulette-canvas');
    if (!canvas) return;
    const bouton = document.querySelector('.roulette-lancer');
    const rl = new Roulette(canvas, document.querySelector('.roulette-resultat'), document.querySelector('.roulette-historique'), bouton);
    bouton.addEventListener('click', () => { if (rl.lancer()) bouton.disabled = true; });
    let attente = 0;
    window.addEventListener('resize', () => { clearTimeout(attente); attente = setTimeout(() => rl.taille(), 150); });
    MT.animer((dt) => rl.dessiner(dt), canvas);
    MT.roulette = rl;
  };

  // =====================================================================
  //  Blackjack
  // =====================================================================
  const RANGS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const ENSEIGNES = ['♠', '♥', '♦', '♣'];
  const valeur = (c) => (c.rang === 'A' ? 11 : ['J', 'Q', 'K', '10'].includes(c.rang) ? 10 : Number(c.rang));
  function total(main) {
    let t = 0, as = 0;
    for (const c of main) { t += valeur(c); if (c.rang === 'A') as++; }
    while (t > 21 && as) { t -= 10; as--; }
    return t;
  }
  const estBlackjack = (main) => main.length === 2 && total(main) === 21;

  MT.initBlackjack = function () {
    const zone = document.querySelector('.table-blackjack');
    if (!zone) return;
    const tapis = zone.querySelector('.bj-tapis');
    const couche = zone.querySelector('.bj-cartes');
    const pile = zone.querySelector('.bj-jetons');
    const sCroupier = zone.querySelector('.bj-score-croupier');
    const sJoueur = zone.querySelector('.bj-score-joueur');
    const message = zone.querySelector('.bj-message');
    const bDist = zone.querySelector('.bj-distribuer');
    const bTirer = zone.querySelector('.bj-tirer');
    const bRester = zone.querySelector('.bj-rester');
    const eSolde = zone.querySelector('.bj-jetons-solde b');
    const MISE = 50;
    let solde = 500, joueur = [], croupier = [], elems = [], phase = 'attente', auto = true, minuteurAuto = 0, occupe = false;

    const attendre = (ms) => new Promise((ok) => setTimeout(ok, MT.reduit ? Math.min(ms, 120) : ms));
    const piocher = () => ({ rang: MT.choisir(RANGS), enseigne: MT.choisir(ENSEIGNES) });
    function dims() { return { w: tapis.clientWidth, h: tapis.clientHeight, cw: MT.petitEcran() ? 48 : 56 }; }
    function poser(el, x, y, rot) { el.style.setProperty('--x', x + 'px'); el.style.setProperty('--y', y + 'px'); el.style.setProperty('--r', rot + 'deg'); }
    function positions() {
      const { w, h, cw } = dims();
      const ch = cw * 80 / 56;
      // le score s'affiche à gauche de la main, à mi-hauteur des cartes
      const placer = (main, yFrac, qui, score) => {
        const n = main.length, ecart = cw * 0.62;
        const y = h * yFrac;
        main.forEach((c, i) => {
          if (!c.el) return;
          const x = w / 2 - cw / 2 + (i - (n - 1) / 2) * ecart;
          poser(c.el, x, y, (i - (n - 1) / 2) * (qui === 'j' ? 4 : 2));
          c.el.style.setProperty('--z', (i * 1) + 'px');
        });
        const gauche = w / 2 - cw / 2 - Math.max(0, n - 1) / 2 * ecart;
        score.style.left = Math.max(70, gauche - 12) + 'px';
        score.style.top = (y + ch / 2) + 'px';
      };
      placer(croupier, 0.07, 'c', sCroupier);
      placer(joueur, 0.6, 'j', sJoueur);
    }
    function creerCarte(c, visible) {
      const { w, cw } = dims();
      const el = document.createElement('div');
      el.className = 'bj-carte';
      const rouge = c.enseigne === '♥' || c.enseigne === '♦';
      el.innerHTML = `<div class="bj-carte-int"><div class="bj-carte-dos"></div><div class="bj-carte-face${rouge ? ' rouge' : ''}">
        <span class="bj-coin">${c.rang}<small>${c.enseigne}</small></span><span class="bj-centre">${c.enseigne}</span><span class="bj-coin bas">${c.rang}<small>${c.enseigne}</small></span></div></div>`;
      poser(el, w * 0.86 - cw / 2, 4, -12);
      couche.appendChild(el);
      c.el = el; c.visible = false;
      elems.push(el);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        positions();
        if (visible) setTimeout(() => retourner(c), 330);
      }));
      MT.son.jouer('carte');
    }
    function retourner(c) { if (!c.el || c.visible) return; c.visible = true; c.el.classList.add('retournee'); MT.son.jouer('retourne'); }
    function scores(final) {
      const tj = total(joueur);
      sJoueur.textContent = estBlackjack(joueur) ? 'BLACKJACK' : String(tj);
      sJoueur.classList.toggle('visible', joueur.length > 0);
      const visibles = croupier.filter((c) => c.visible);
      sCroupier.textContent = final && estBlackjack(croupier) ? 'BLACKJACK' : visibles.length ? String(total(visibles)) : '';
      sCroupier.classList.toggle('visible', visibles.length > 0);
    }
    function boutons() {
      bDist.disabled = !auto && (phase === 'joueur' || occupe);
      bTirer.disabled = phase !== 'joueur' || occupe;
      bRester.disabled = phase !== 'joueur' || occupe;
      eSolde.textContent = MT.formater(solde);
    }
    function dire(t, c) { message.textContent = t; message.className = 'bj-message' + (c ? ' ' + c : ''); }
    function jetonsMise(n) {
      pile.innerHTML = '';
      for (let i = 0; i < n; i++) {
        const j = document.createElement('i');
        j.className = 'jeton-pile';
        j.style.background = i % 2 ? '#c8102e' : '#1f5bd6';
        j.style.transform = `translateY(${-i * 4}px)`;
        pile.appendChild(j);
      }
    }
    async function vider() {
      for (const el of elems) { el.style.setProperty('--x', '-90px'); el.style.setProperty('--y', '10px'); el.style.setProperty('--r', '-30deg'); el.style.opacity = '0'; el.style.transition = 'transform .5s ease, opacity .5s ease'; }
      const anciens = elems; elems = [];
      setTimeout(() => anciens.forEach((el) => el.remove()), 520);
      joueur = []; croupier = [];
      sJoueur.className = 'bj-score bj-score-joueur'; sCroupier.className = 'bj-score bj-score-croupier';
      sJoueur.textContent = ''; sCroupier.textContent = '';
      if (anciens.length) await attendre(380);
    }

    // un clic sur « Distribuer » pendant une animation est mis en attente, puis servi dès que la table est libre
    let demande = false;
    function demandeEnAttente() {
      if (!demande) return false;
      demande = false;
      setTimeout(() => distribuer(false), 60);
      return true;
    }
    async function distribuer(estAuto) {
      if (!estAuto) { auto = false; clearTimeout(minuteurAuto); }
      if (occupe) {
        if (!estAuto) { demande = true; dire('Nouvelle main dans un instant…'); boutons(); }
        return;
      }
      if (estAuto && phase === 'joueur') return;
      if (solde < MISE) { solde = 500; dire('Jetons fictifs rechargés : 500'); }
      occupe = true; boutons();
      await vider();
      solde -= MISE; jetonsMise(estAuto ? 2 : 3); MT.son.jouer('jeton');
      phase = 'distribution'; boutons();
      dire(estAuto ? 'Démonstration… à toi de jouer avec « Distribuer » !' : 'Cartes en jeu…');
      const ordre = [[joueur, true], [croupier, true], [joueur, true], [croupier, false]];
      for (const [main, visible] of ordre) {
        const c = piocher(); main.push(c); creerCarte(c, visible);
        await attendre(560); scores(false);
      }
      await attendre(300);
      if (estBlackjack(joueur) || estBlackjack(croupier)) { await fin(); return; }
      phase = 'joueur'; occupe = false; boutons();
      if (demandeEnAttente()) return;
      dire(estAuto ? 'Démonstration : le joueur réfléchit… (ou prends la main !)' : 'Tirer ou rester ?');
      if (estAuto) jouerAuto();
    }
    async function tirer() {
      if (phase !== 'joueur' || occupe) return;
      occupe = true; boutons();
      const c = piocher(); joueur.push(c); creerCarte(c, true);
      await attendre(650); scores(false);
      occupe = false;
      if (demandeEnAttente()) return;
      if (total(joueur) > 21) { await fin(); return; }
      if (total(joueur) === 21) { await rester(); return; }
      boutons();
    }
    async function rester() {
      if (phase !== 'joueur') return;
      phase = 'croupier'; occupe = true; boutons();
      await fin();
    }
    async function fin() {
      phase = 'croupier'; occupe = true; boutons();
      dire('Le croupier retourne sa carte…');
      retourner(croupier[1]); await attendre(500); scores(true);
      const tj = total(joueur);
      if (tj <= 21 && !estBlackjack(joueur)) {
        while (total(croupier) < 17) {
          const c = piocher(); croupier.push(c); creerCarte(c, true);
          await attendre(700); scores(true);
        }
      }
      const tc = total(croupier);
      let gain = 0, texte, classe;
      const bjJ = estBlackjack(joueur), bjC = estBlackjack(croupier);
      if (tj > 21) { texte = `Tu dépasses 21 (${tj}) : perdu`; classe = 'perdu'; }
      else if (bjJ && !bjC) { gain = MISE + MISE * 1.5; texte = `Blackjack ! Payé 3 pour 2 : +${MISE * 1.5}`; classe = 'gagne'; }
      else if (bjC && !bjJ) { texte = 'Blackjack du croupier : perdu'; classe = 'perdu'; }
      else if (tc > 21) { gain = MISE * 2; texte = `Le croupier dépasse 21 (${tc}) : gagné +${MISE}`; classe = 'gagne'; }
      else if (tj > tc) { gain = MISE * 2; texte = `${tj} contre ${tc} : gagné +${MISE}`; classe = 'gagne'; }
      else if (tj < tc) { texte = `${tj} contre ${tc} : perdu`; classe = 'perdu'; }
      else { gain = MISE; texte = `Égalité à ${tj} : mise rendue`; classe = ''; }
      solde += gain;
      sJoueur.classList.toggle('gagne', classe === 'gagne'); sJoueur.classList.toggle('perdu', classe === 'perdu');
      dire(texte, classe);
      MT.son.jouer(classe === 'gagne' ? 'gain' : classe === 'perdu' ? 'perdu' : 'jeton');
      [...pile.children].forEach((j, i) => {
        j.style.transform = classe === 'perdu' ? `translate(0, -150px) scale(.6)` : `translateY(${-i * 4}px)`;
        if (classe === 'perdu') j.style.opacity = '0';
      });
      if (classe === 'gagne') {
        const n = pile.children.length;
        for (let i = 0; i < n + (bjJ ? 2 : 1); i++) {
          const j = document.createElement('i'); j.className = 'jeton-pile';
          j.style.background = '#e0aa1e'; j.style.transform = 'translate(0,-160px) scale(.6)'; j.style.opacity = '0';
          pile.appendChild(j);
          setTimeout(() => { j.style.opacity = '1'; j.style.transform = `translateY(${-(n + i) * 4}px)`; }, 80 + i * 90);
        }
      }
      phase = 'fin'; occupe = false; boutons();
      if (demandeEnAttente()) return;
      if (auto) minuteurAuto = setTimeout(() => { if (auto && visible) distribuer(true); }, 4200);
    }
    async function jouerAuto() {
      await attendre(1100);
      while (phase === 'joueur' && auto) {
        const tj = total(joueur), carteC = valeur(croupier[0]);
        if (tj <= 11 || (tj <= 16 && carteC >= 7) || tj <= 12 && carteC <= 3) { await tirer(); await attendre(700); } else { await rester(); break; }
      }
    }

    bDist.addEventListener('click', () => distribuer(false));
    // Tirer / Rester pendant la démonstration : le visiteur prend la main
    bTirer.addEventListener('click', () => { auto = false; clearTimeout(minuteurAuto); tirer(); });
    bRester.addEventListener('click', () => { auto = false; clearTimeout(minuteurAuto); rester(); });
    window.addEventListener('resize', positions);
    boutons();

    // démonstration automatique quand la table devient visible
    let visible = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((e) => {
        visible = e[0].isIntersecting;
        if (visible && auto && phase === 'attente') minuteurAuto = setTimeout(() => { if (auto && phase === 'attente') distribuer(true); }, 900);
      }, { threshold: 0.4 }).observe(zone);
    }
  };

  // =====================================================================
  //  Décor du casino : enseigne à ampoules, jetons et cartes qui flottent
  // =====================================================================
  MT.initDecorCasino = function () {
    const section = document.querySelector('.casino');
    if (!section) return;
    const cadre = section.querySelector('.enseigne-ampoules');
    let ampoules = cadre ? ampoulesCadre(cadre, 22) : [];
    window.addEventListener('resize', () => { if (cadre) ampoules = ampoulesCadre(cadre, 22); });
    let acc = 0, etape = 0;
    const canvas = section.querySelector('.casino-particules');
    const g = canvas.getContext('2d');
    let W = 0, H = 0, r = 1;
    const objets = [];
    function taille() {
      const t = MT.ajusterCanvas(canvas, 1.5);
      W = t.w; H = t.h; r = t.r;
    }
    canvas.style.height = '100vh';
    canvas.style.bottom = 'auto';
    taille();
    const n = MT.petitEcran() ? 10 : 22;
    const valeurs = [10, 50, 100, 500, 1000];
    const cartes = [['A', '♠'], ['K', '♥'], ['7', '♦'], ['Q', '♣'], ['J', '♥'], ['10', '♠']];
    for (let i = 0; i < n; i++) {
      const sorte = i % 3 === 0 ? 'carte' : 'jeton';
      objets.push({
        sorte, valeur: MT.choisir(valeurs), carte: MT.choisir(cartes),
        x: Math.random(), y: Math.random(), z: MT.alea(0.3, 1), vy: MT.alea(0.012, 0.03), rot: Math.random() * TAU, vr: MT.alea(-0.6, 0.6),
        f: Math.random() * TAU, vf: MT.alea(0.6, 1.6)
      });
    }
    objets.sort((a, b) => a.z - b.z);
    window.addEventListener('resize', taille);
    MT.animer((dt) => {
      // chenillard de l'enseigne
      acc += dt * 9;
      if (acc >= 1) { acc = 0; etape++; ampoules.forEach((a, i) => a.classList.toggle('on', (i + etape) % 4 !== 0)); }
      // la toile suit l'écran à l'intérieur de la section
      const b = section.getBoundingClientRect();
      const vh = window.innerHeight;
      const decal = MT.borne(-b.top, 0, Math.max(0, b.height - vh));
      canvas.style.transform = `translateY(${decal}px)`;
      g.setTransform(r, 0, 0, r, 0, 0);
      g.clearRect(0, 0, W, H);
      const dos = spriteDos();
      for (const o of objets) {
        o.y -= o.vy * dt * o.z; o.rot += o.vr * dt; o.f += o.vf * dt;
        if (o.y < -0.1) { o.y = 1.1; o.x = Math.random(); }
        const parallaxe = (b.top / vh) * 0.15 * o.z;
        const x = o.x * W, y = ((o.y + parallaxe) % 1.2 + 1.2) % 1.2 * H - 0.1 * H;
        const c = Math.cos(o.f);
        g.save();
        g.globalAlpha = 0.25 + o.z * 0.45;
        g.translate(x, y); g.rotate(o.rot);
        if (o.sorte === 'jeton') {
          const s = 26 + o.z * 30;
          g.scale(1, Math.max(0.15, Math.abs(c)));
          g.drawImage(MT.spriteJeton(o.valeur), -s / 2, -s / 2, s, s);
        } else {
          const s = 0.55 + o.z * 0.6;
          g.scale(Math.max(0.1, Math.abs(c)) * s, s);
          g.drawImage(c > 0 ? spriteFace(o.carte[0], o.carte[1]) : dos, -28, -40, 56, 80);
        }
        g.restore();
      }
    }, section);
  };
})();
