/* MARKTOWN — la ville de nuit animée de l'accueil (canvas 2D, calques pré-dessinés + acteurs animés).
   Ciel, deux rangées d'immeubles, casino illuminé, rue mouillée, voleurs en fuite avec leurs sacs,
   voiture de police et gyrophares, billets qui volent, pluie fine et brume. */
(function () {
  'use strict';
  const MT = window.MT;
  const TAU = Math.PI * 2;

  function hasard(s) {
    return function () {
      s |= 0; s = s + 0x6D2B79F5 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function rectArrondi(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function degradeOr(g, y0, y1) {
    const d = g.createLinearGradient(0, y0, 0, y1);
    d.addColorStop(0, '#fff3c0'); d.addColorStop(0.45, '#ffcf4a'); d.addColorStop(1, '#a8650c');
    return d;
  }

  // ---------- Sprite de billet (partagé par toute la page) ----------
  let billet = null;
  MT.spriteBillet = function () {
    if (billet) return billet;
    const w = 120, h = 56;
    const c = MT.toile(w, h);
    const g = c.getContext('2d');
    const fond = g.createLinearGradient(0, 0, w, h);
    fond.addColorStop(0, '#bfe6b0'); fond.addColorStop(0.5, '#8fcf86'); fond.addColorStop(1, '#5fa865');
    g.fillStyle = fond; rectArrondi(g, 1, 1, w - 2, h - 2, 4); g.fill();
    g.strokeStyle = '#2f6b3a'; g.lineWidth = 2; rectArrondi(g, 5, 5, w - 10, h - 10, 3); g.stroke();
    g.strokeStyle = 'rgba(47,107,58,.35)'; g.lineWidth = 1;
    for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(w / 2, h / 2, 14 + i * 4, 9 + i * 2.2, 0, 0, TAU); g.stroke(); }
    g.fillStyle = '#e8f6df'; g.beginPath(); g.ellipse(w / 2, h / 2, 15, 17, 0, 0, TAU); g.fill();
    g.strokeStyle = '#2f6b3a'; g.lineWidth = 2; g.stroke();
    g.fillStyle = '#245a30'; g.font = '700 24px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('$', w / 2, h / 2 + 1);
    g.font = '700 12px Georgia, serif';
    g.fillText('100', 17, 15); g.fillText('100', w - 17, h - 14);
    g.font = '700 7px Arial, sans-serif'; g.fillText('MARKTOWN', w / 2, h - 9);
    billet = c;
    return c;
  };

  // ---------- Personnages et véhicules ----------
  /** Voleur qui court (vers +x si sens = 1). Pieds en (x, y). */
  function dessinerVoleur(g, x, y, k, sens, phase, couleur, t) {
    g.save();
    g.translate(x, y);
    g.scale(sens * k, k);
    // ombre
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.beginPath(); g.ellipse(0, 2, 26, 5, 0, 0, TAU); g.fill();
    const hanche = { x: 0, y: -54 };
    const epaule = { x: 9, y: -92 };
    const jambe = (p, teinte) => {
      const cuisse = Math.sin(p) * 0.85;
      const genou = { x: hanche.x + Math.sin(cuisse) * 28, y: hanche.y + Math.cos(cuisse) * 28 };
      const pli = 0.25 + Math.max(0, -Math.cos(p)) * 1.25;
      const a = cuisse - pli;
      const pied = { x: genou.x + Math.sin(a) * 28, y: genou.y + Math.cos(a) * 28 };
      g.strokeStyle = teinte; g.lineWidth = 11; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(hanche.x, hanche.y); g.lineTo(genou.x, genou.y); g.lineTo(pied.x, pied.y); g.stroke();
      g.fillStyle = '#0a0910'; g.beginPath(); g.ellipse(pied.x + 5, pied.y + 1, 9, 4.5, 0, 0, TAU); g.fill();
    };
    const bras = (p, teinte, large) => {
      const haut = Math.sin(p) * 1.0;
      const coude = { x: epaule.x + Math.sin(haut) * 22, y: epaule.y + Math.cos(haut) * 22 };
      const b = haut + 1.4;
      const main = { x: coude.x + Math.sin(b) * 20, y: coude.y + Math.cos(b) * 20 };
      g.strokeStyle = teinte; g.lineWidth = large; g.lineCap = 'round';
      g.beginPath(); g.moveTo(epaule.x, epaule.y); g.lineTo(coude.x, coude.y); g.lineTo(main.x, main.y); g.stroke();
    };
    // jambe et bras arrière, plus sombres
    jambe(phase + Math.PI, '#0c0a14');
    // sac sur l'épaule, tenu par le bras arrière
    const rebond = Math.abs(Math.sin(phase)) * 3;
    g.save();
    g.translate(-8, -104 - rebond);
    g.rotate(-0.25 + Math.sin(phase) * 0.08);
    const sac = g.createRadialGradient(-6, -6, 2, 0, 0, 30);
    sac.addColorStop(0, '#d9c08a'); sac.addColorStop(0.55, '#a8874e'); sac.addColorStop(1, '#5a4422');
    g.fillStyle = sac;
    g.beginPath(); g.ellipse(-10, 6, 24, 27, 0.2, 0, TAU); g.fill();
    g.fillStyle = '#5a4422'; g.beginPath(); g.moveTo(4, -16); g.lineTo(14, -22); g.lineTo(12, -12); g.fill();
    g.fillStyle = '#ffd24a'; g.font = '700 22px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('$', -10, 8);
    g.restore();
    g.strokeStyle = '#120e1c'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(epaule.x - 2, epaule.y + 2); g.lineTo(epaule.x - 10, epaule.y - 14); g.lineTo(epaule.x + 2, epaule.y - 22); g.stroke();
    // corps (sweat à capuche)
    g.save();
    g.translate(hanche.x, hanche.y);
    g.rotate(0.22);
    const corps = g.createLinearGradient(-12, 0, 12, 0);
    corps.addColorStop(0, couleur[0]); corps.addColorStop(1, couleur[1]);
    g.fillStyle = corps;
    rectArrondi(g, -12, -44, 26, 48, 10); g.fill();
    g.strokeStyle = 'rgba(255,90,190,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(14, -38); g.lineTo(14, 0); g.stroke();
    g.restore();
    jambe(phase, '#17131f');
    // tête : cagoule et fente des yeux
    g.fillStyle = '#0d0b12';
    g.beginPath(); g.arc(19, -110, 11.5, 0, TAU); g.fill();
    g.fillStyle = '#0d0b12'; g.beginPath(); g.arc(17, -118, 7, 0, TAU); g.fill();
    g.fillStyle = '#e9d7c4'; g.fillRect(20, -114, 10, 4);
    g.fillStyle = '#111'; g.fillRect(25, -113.5, 2.2, 3);
    g.strokeStyle = 'rgba(64,235,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.arc(19, -110, 12, -1.2, 0.6); g.stroke();
    // bras avant
    bras(phase + Math.PI, '#1d1830', 9);
    g.restore();
    void t;
  }

  /** Voiture de police vue de côté (avant vers +x si sens = 1). Bas des roues en (x, y). */
  function dessinerPolice(g, x, y, k, sens, t, roue) {
    const flash = Math.floor(t * 7) % 2;
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    // faisceau des phares sur la route
    g.save();
    g.globalCompositeOperation = 'lighter';
    const fx = sens * 120;
    const faisceau = g.createLinearGradient(fx, 0, fx + sens * 330, 0);
    faisceau.addColorStop(0, 'rgba(255,240,200,.38)'); faisceau.addColorStop(1, 'rgba(255,240,200,0)');
    g.fillStyle = faisceau;
    g.beginPath(); g.moveTo(fx, -48); g.lineTo(fx + sens * 330, -10); g.lineTo(fx + sens * 330, 26); g.lineTo(fx, -34); g.closePath(); g.fill();
    g.restore();
    // ombre
    g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.ellipse(0, 2, 140, 10, 0, 0, TAU); g.fill();
    g.save();
    g.scale(sens, 1);
    // carrosserie basse
    g.fillStyle = '#0d1430';
    g.beginPath();
    g.moveTo(-128, -22); g.lineTo(-130, -54); g.quadraticCurveTo(-128, -66, -112, -68); g.lineTo(118, -66);
    g.quadraticCurveTo(132, -62, 134, -48); g.lineTo(134, -24); g.quadraticCurveTo(130, -16, 120, -16); g.lineTo(-120, -16); g.closePath(); g.fill();
    // portières blanches
    const blanc = g.createLinearGradient(0, -66, 0, -20);
    blanc.addColorStop(0, '#ffffff'); blanc.addColorStop(1, '#b9c2d8');
    g.fillStyle = blanc;
    g.beginPath(); g.moveTo(-62, -64); g.lineTo(70, -64); g.lineTo(72, -24); g.lineTo(-64, -24); g.closePath(); g.fill();
    // bandes rouge et bleue
    g.fillStyle = '#2b5cff'; g.fillRect(-128, -44, 262, 5);
    g.fillStyle = '#e8203a'; g.fillRect(-128, -39, 262, 3);
    // habitacle
    g.fillStyle = '#0d1430';
    g.beginPath(); g.moveTo(-66, -66); g.lineTo(-40, -104); g.lineTo(46, -104); g.lineTo(84, -66); g.closePath(); g.fill();
    const vitre = g.createLinearGradient(0, -100, 0, -68);
    vitre.addColorStop(0, '#5e7bc4'); vitre.addColorStop(1, '#141c3c');
    g.fillStyle = vitre;
    g.beginPath(); g.moveTo(-56, -69); g.lineTo(-36, -99); g.lineTo(4, -99); g.lineTo(4, -69); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(10, -69); g.lineTo(10, -99); g.lineTo(42, -99); g.lineTo(72, -69); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(-40, -93); g.lineTo(-24, -96); g.stroke();
    // poignées, rétroviseur
    g.fillStyle = '#7a86a8'; g.fillRect(-20, -54, 12, 3); g.fillRect(46, -54, 12, 3);
    // phare avant et feu arrière
    g.fillStyle = '#fff6d0'; rectArrondi(g, 124, -56, 10, 9, 3); g.fill();
    g.fillStyle = '#ff2338'; g.fillRect(-131, -56, 6, 10);
    // rampe de gyrophares
    g.fillStyle = '#1a1f33'; g.fillRect(-26, -112, 52, 8);
    g.fillStyle = flash ? '#ff2b44' : '#5a1018'; rectArrondi(g, -26, -118, 24, 9, 3); g.fill();
    g.fillStyle = flash ? '#1a2b55' : '#3d7bff'; rectArrondi(g, 2, -118, 24, 9, 3); g.fill();
    // roues
    for (const rx of [-80, 84]) {
      g.fillStyle = '#07070b'; g.beginPath(); g.arc(rx, -16, 24, 0, TAU); g.fill();
      g.fillStyle = '#9aa3b8'; g.beginPath(); g.arc(rx, -16, 13, 0, TAU); g.fill();
      g.strokeStyle = '#3a4054'; g.lineWidth = 3;
      for (let i = 0; i < 5; i++) {
        const a = roue + i * TAU / 5;
        g.beginPath(); g.moveTo(rx, -16); g.lineTo(rx + Math.cos(a) * 12, -16 + Math.sin(a) * 12); g.stroke();
      }
    }
    g.restore();
    // texte POLICE (jamais en miroir)
    g.fillStyle = '#1c3aa8'; g.font = '400 22px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('POLICE', sens * 4, -50);
    g.restore();
    // halos des gyrophares
    g.save();
    g.globalCompositeOperation = 'lighter';
    const hr = MT.halo('255,43,68', 128), hb = MT.halo('61,123,255', 128);
    const cy = y - 114 * k;
    const tR = 150 * k * (flash ? 1.25 : 0.5), tB = 150 * k * (flash ? 0.5 : 1.25);
    g.drawImage(hr, x - 14 * k * sens - tR / 2, cy - tR / 2, tR, tR);
    g.drawImage(hb, x + 14 * k * sens - tB / 2, cy - tB / 2, tB, tB);
    g.restore();
    return flash;
  }

  // ---------- La scène ----------
  function Ville(canvas, options) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.o = Object.assign({ mini: false, casinoX: 0.5, pluie: true, parallaxe: true }, options || {});
    this.souris = { x: 0, y: 0, cx: 0, cy: 0 };
    this.defile = 0;
    this.temps = 0;
    this.billets = [];
    this.chute = [];
    this.gouttes = [];
    this.etincelles = [];
    this.cycle = { t: 0, sens: 1, n: 0 };
    this.pret = false;
    this.redimensionner();
  }

  Ville.prototype.redimensionner = function () {
    const b = this.canvas.getBoundingClientRect();
    const W = Math.max(200, Math.round(b.width));
    const H = Math.max(160, Math.round(b.height));
    let r = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H)));
    if (this.o.mini) r = Math.min(r, 1.5);
    this.W = W; this.H = H; this.r = r;
    this.canvas.width = Math.round(W * r);
    this.canvas.height = Math.round(H * r);
    const portrait = H > W * 1.1;
    this.yG = Math.round(H * (this.o.mini ? 0.8 : 0.8));
    // place libre au-dessus du sol : sous les boutons de l'accueil (option « limite »), sinon 36 % de la hauteur
    const limite = this.o.limite ? this.o.limite() : 0;
    const libre = limite > 0 ? this.yG - limite : H * 0.36;
    this.kc = this.o.mini
      ? Math.min(H * 0.62 / 510, W * 0.46 / 800)
      : Math.max(0.26, Math.min(libre / 510, W * 0.92 / 800, 1.25));
    this.ka = Math.max(this.kc, Math.min(W / 1500, H / 900) * 0.62) * (portrait ? 1.15 : 1);
    this.xc = Math.round(W * this.o.casinoX);
    this.M = 44;
    this._calques();
    this._initParticules();
    this.pret = true;
  };

  Ville.prototype._calques = function () {
    const { W, H, r, yG } = this;
    const graine = hasard(20261214);
    const prepare = (w, h) => { const c = MT.toile(w * r, h * r); const g = c.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); return [c, g]; };

    // --- Ciel ---
    const [ciel, gc] = prepare(W, H);
    const d = gc.createLinearGradient(0, 0, 0, yG);
    d.addColorStop(0, '#030209'); d.addColorStop(0.45, '#0a0620'); d.addColorStop(0.78, '#25093a'); d.addColorStop(0.93, '#4c1150'); d.addColorStop(1, '#6a1a55');
    gc.fillStyle = d; gc.fillRect(0, 0, W, H);
    for (let i = 0; i < (this.o.mini ? 60 : 170); i++) {
      const x = graine() * W, y = graine() * yG * 0.62;
      gc.fillStyle = `rgba(255,255,255,${0.15 + graine() * 0.6})`;
      const s = graine() < 0.1 ? 1.6 : 0.9;
      gc.fillRect(x, y, s, s);
    }
    // lune
    const lx = W * (this.o.mini ? 0.82 : 0.14), ly = H * (this.o.mini ? 0.2 : 0.2), lr = Math.max(18, H * 0.05);
    const halo = gc.createRadialGradient(lx, ly, lr * 0.6, lx, ly, lr * 5);
    halo.addColorStop(0, 'rgba(210,170,255,.28)'); halo.addColorStop(1, 'rgba(210,170,255,0)');
    gc.fillStyle = halo; gc.fillRect(lx - lr * 5, ly - lr * 5, lr * 10, lr * 10);
    const lune = gc.createRadialGradient(lx - lr * 0.3, ly - lr * 0.3, lr * 0.1, lx, ly, lr);
    lune.addColorStop(0, '#fff8ff'); lune.addColorStop(0.7, '#e3d2f5'); lune.addColorStop(1, '#b89ad8');
    gc.fillStyle = lune; gc.beginPath(); gc.arc(lx, ly, lr, 0, TAU); gc.fill();
    gc.fillStyle = 'rgba(150,120,190,.25)';
    for (const [a, b, c] of [[0.3, -0.2, 0.18], [-0.35, 0.25, 0.12], [0.1, 0.45, 0.1]]) { gc.beginPath(); gc.arc(lx + a * lr, ly + b * lr, c * lr, 0, TAU); gc.fill(); }
    // nuages éclairés par la ville
    for (let i = 0; i < 7; i++) {
      const cx = graine() * W, cy = yG * (0.25 + graine() * 0.4), rw = W * (0.12 + graine() * 0.18), rh = H * (0.012 + graine() * 0.02);
      const n = gc.createRadialGradient(cx, cy, 0, cx, cy, rw);
      n.addColorStop(0, 'rgba(120,40,130,.22)'); n.addColorStop(1, 'rgba(120,40,130,0)');
      gc.save(); gc.translate(cx, cy); gc.scale(1, rh / rw); gc.translate(-cx, -cy);
      gc.fillStyle = n; gc.beginPath(); gc.arc(cx, cy, rw, 0, TAU); gc.fill(); gc.restore();
    }
    this.ciel = ciel;

    // --- Immeubles lointains ---
    const Wl = W + this.M * 2;
    const echelle = Math.max(0.55, Math.min(1.3, H / 900));
    const [loin, gl] = prepare(Wl, yG + 2);
    this.avions = [];
    let x = -10;
    while (x < Wl) {
      const w = (30 + graine() * 70) * echelle;
      const h = H * (0.12 + graine() * 0.26) * (this.o.mini ? 0.9 : 1);
      const d2 = gl.createLinearGradient(0, yG - h, 0, yG);
      d2.addColorStop(0, '#24133f'); d2.addColorStop(1, '#170c2c');
      gl.fillStyle = d2; gl.fillRect(x, yG - h, w, h + 2);
      if (graine() < 0.3) {
        gl.fillRect(x + w * 0.35, yG - h - 10 * echelle, w * 0.3, 10 * echelle);
        if (graine() < 0.6) {
          gl.strokeStyle = '#24133f'; gl.lineWidth = 2;
          gl.beginPath(); gl.moveTo(x + w / 2, yG - h - 10 * echelle); gl.lineTo(x + w / 2, yG - h - 36 * echelle); gl.stroke();
          this.avions.push({ x: x + w / 2, y: yG - h - 36 * echelle, p: graine() * TAU });
        }
      }
      for (let wy = yG - h + 8; wy < yG - 6; wy += 8 * echelle) {
        for (let wx = x + 4; wx < x + w - 4; wx += 6 * echelle) {
          if (graine() < 0.22) {
            const c = graine();
            gl.fillStyle = c < 0.7 ? `rgba(255,205,120,${0.18 + graine() * 0.4})` : c < 0.85 ? `rgba(255,90,200,${0.25 + graine() * 0.3})` : `rgba(90,230,255,${0.25 + graine() * 0.3})`;
            gl.fillRect(wx, wy, 1.8 * echelle, 2.6 * echelle);
          }
        }
      }
      x += w + graine() * 6;
    }
    gl.globalCompositeOperation = 'source-atop';
    const brume = gl.createLinearGradient(0, yG - H * 0.35, 0, yG);
    brume.addColorStop(0, 'rgba(255,60,170,0)'); brume.addColorStop(1, 'rgba(255,60,170,.28)');
    gl.fillStyle = brume; gl.fillRect(0, 0, Wl, yG + 2);
    this.loin = loin; this.Wl = Wl;

    // --- Immeubles proches (fenêtres, toits, enseignes) ---
    const [milieu, gm] = prepare(Wl, yG + 2);
    this.enseignes = [];
    const textes = ['BIJOUTERIE', 'SUPÉRETTE 24/7', 'BOULANGERIE', 'ARMURERIE', 'HÔTEL', 'BAR', 'MOTEL', 'PRÊTS'];
    const couleurs = ['255,56,184', '64,235,255', '255,214,90', '160,90,255', '62,224,127', '255,80,80'];
    x = -20;
    let ie = 0;
    while (x < Wl) {
      const w = (60 + graine() * 110) * echelle;
      const bord = Math.abs((x + w / 2 - this.M) - this.xc) / W;
      const h = H * (0.06 + graine() * 0.18 + bord * 0.12) * (this.o.mini ? 0.8 : 1);
      const dm = gm.createLinearGradient(0, yG - h, 0, yG);
      dm.addColorStop(0, '#140c26'); dm.addColorStop(1, '#0b0716');
      gm.fillStyle = dm; gm.fillRect(x, yG - h, w, h + 2);
      gm.fillStyle = 'rgba(255,90,200,.22)'; gm.fillRect(x + w - 1.5, yG - h, 1.5, h);
      gm.fillStyle = '#1b1130'; gm.fillRect(x - 2, yG - h - 4, w + 4, 5);
      // toit
      const toit = graine();
      if (toit < 0.3) {
        const tx = x + w * (0.2 + graine() * 0.5), ts = 16 * echelle;
        gm.fillStyle = '#100a1d';
        gm.fillRect(tx - 1, yG - h - 4 - ts * 0.6, 2, ts * 0.6); gm.fillRect(tx + ts - 1, yG - h - 4 - ts * 0.6, 2, ts * 0.6);
        gm.fillRect(tx - 3, yG - h - 4 - ts * 1.7, ts + 6, ts * 1.1);
        gm.beginPath(); gm.moveTo(tx - 4, yG - h - 4 - ts * 1.7); gm.lineTo(tx + ts / 2, yG - h - 4 - ts * 2.3); gm.lineTo(tx + ts + 4, yG - h - 4 - ts * 1.7); gm.fill();
      } else if (toit < 0.6) {
        gm.fillStyle = '#120b20';
        gm.fillRect(x + w * 0.15, yG - h - 10 * echelle, 14 * echelle, 10 * echelle);
        gm.fillRect(x + w * 0.55, yG - h - 7 * echelle, 22 * echelle, 7 * echelle);
      }
      // fenêtres
      const fw = 4 * echelle, fh = 6 * echelle, ex = 10 * echelle, ey = 14 * echelle;
      for (let wy = yG - h + 10 * echelle; wy < yG - 10; wy += ey) {
        const rangee = graine() < 0.12;
        for (let wx = x + 7 * echelle; wx < x + w - 8 * echelle; wx += ex) {
          if (rangee || graine() < 0.32) {
            const c = graine();
            gm.fillStyle = c < 0.72 ? `rgba(255,200,110,${0.45 + graine() * 0.5})` : c < 0.86 ? `rgba(120,240,255,${0.4 + graine() * 0.4})` : `rgba(255,110,210,${0.4 + graine() * 0.4})`;
            gm.fillRect(wx, wy, fw, fh);
          } else {
            gm.fillStyle = 'rgba(40,30,70,.6)'; gm.fillRect(wx, wy, fw, fh);
          }
        }
      }
      // enseigne lumineuse
      if (graine() < 0.42 && w > 70 * echelle && h > H * 0.1) {
        const texte = textes[ie % textes.length]; const coul = couleurs[ie % couleurs.length]; ie++;
        const taille = Math.max(9, 12 * echelle);
        gm.font = `400 ${taille}px Impact, "Arial Black", sans-serif`;
        const tw = gm.measureText(texte).width;
        if (tw + 14 < w) {
          const sx = x + (w - tw) / 2 - 7, sy = yG - h + h * (0.12 + graine() * 0.25), sw = tw + 14, sh = taille + 10;
          gm.fillStyle = 'rgba(5,3,12,.9)'; gm.fillRect(sx, sy, sw, sh);
          gm.strokeStyle = `rgba(${coul},.9)`; gm.lineWidth = 1.5; gm.shadowColor = `rgba(${coul},1)`; gm.shadowBlur = 10;
          gm.strokeRect(sx + 1, sy + 1, sw - 2, sh - 2);
          gm.fillStyle = `rgb(${coul})`; gm.textAlign = 'center'; gm.textBaseline = 'middle';
          gm.fillText(texte, sx + sw / 2, sy + sh / 2 + 1);
          gm.shadowBlur = 0;
          this.enseignes.push({ x: sx + sw / 2, y: sy + sh / 2, w: sw, h: sh, c: coul, p: graine() * 10, panne: graine() < 0.35 });
        }
      }
      x += w + (graine() < 0.2 ? graine() * 20 : 0);
    }
    this.milieu = milieu;

    // --- Casino ---
    this._casino(prepare);

    // --- Rue ---
    const yT = yG + Math.max(10, H * 0.035);
    this.yT = yT;
    const [rue, gr] = prepare(W, H - yG + 2);
    gr.translate(0, -yG);
    const trottoir = gr.createLinearGradient(0, yG, 0, yT);
    trottoir.addColorStop(0, '#2a2236'); trottoir.addColorStop(1, '#16121f');
    gr.fillStyle = trottoir; gr.fillRect(0, yG, W, yT - yG);
    gr.fillStyle = 'rgba(255,214,90,.25)'; gr.fillRect(0, yG, W, 1);
    gr.fillStyle = '#3a3346'; gr.fillRect(0, yT - 3, W, 3);
    const route = gr.createLinearGradient(0, yT, 0, H);
    route.addColorStop(0, '#0d0a16'); route.addColorStop(1, '#05040a');
    gr.fillStyle = route; gr.fillRect(0, yT, W, H - yT);
    for (let i = 0; i < 1400; i++) { gr.fillStyle = `rgba(255,255,255,${graine() * 0.035})`; gr.fillRect(graine() * W, yT + graine() * (H - yT), 1.5, 1.5); }
    const yLigne = yT + (H - yT) * 0.55;
    gr.fillStyle = 'rgba(240,230,210,.28)';
    for (let lx2 = -20; lx2 < W; lx2 += 70 * this.ka + 30) gr.fillRect(lx2, yLigne, 40 * this.ka + 10, Math.max(2, 3 * this.ka));
    // reflets colorés des enseignes sur la chaussée mouillée
    gr.globalCompositeOperation = 'lighter';
    for (const e of this.enseignes) {
      const ex2 = e.x - this.M;
      const ref = gr.createLinearGradient(0, yT, 0, H);
      ref.addColorStop(0, `rgba(${e.c},.16)`); ref.addColorStop(1, `rgba(${e.c},0)`);
      gr.fillStyle = ref; gr.fillRect(ex2 - e.w * 0.25, yT, e.w * 0.5, H - yT);
    }
    gr.globalCompositeOperation = 'source-over';
    // lampadaires
    this.lampes = [];
    const positions = W > 900 ? [0.05, 0.25, 0.75, 0.95] : [0.06, 0.94];
    for (const p of positions) {
      const px = W * p, haut = Math.min(H * 0.28, 230 * this.ka + 40);
      gr.fillStyle = '#16131d'; gr.fillRect(px - 2.5, yT - haut, 5, haut);
      gr.fillRect(px - 6, yT - 8, 12, 8);
      gr.strokeStyle = '#16131d'; gr.lineWidth = 4;
      const sensBras = p < 0.5 ? 1 : -1;
      gr.beginPath(); gr.moveTo(px, yT - haut); gr.quadraticCurveTo(px, yT - haut - 18, px + sensBras * 28, yT - haut - 14); gr.stroke();
      gr.fillStyle = '#1d1926'; gr.beginPath(); gr.moveTo(px + sensBras * 18, yT - haut - 16); gr.lineTo(px + sensBras * 40, yT - haut - 16); gr.lineTo(px + sensBras * 36, yT - haut - 8); gr.lineTo(px + sensBras * 22, yT - haut - 8); gr.fill();
      const lxx = px + sensBras * 29, lyy = yT - haut - 6;
      this.lampes.push({ x: lxx, y: lyy });
      const cone = gr.createLinearGradient(0, lyy, 0, yT + 20);
      cone.addColorStop(0, 'rgba(255,210,140,.22)'); cone.addColorStop(1, 'rgba(255,210,140,.02)');
      gr.fillStyle = cone;
      gr.beginPath(); gr.moveTo(lxx - 8, lyy); gr.lineTo(lxx + 8, lyy); gr.lineTo(lxx + 70, yT + 12); gr.lineTo(lxx - 70, yT + 12); gr.closePath(); gr.fill();
      const flaque = gr.createRadialGradient(lxx, yT + 8, 0, lxx, yT + 8, 90);
      flaque.addColorStop(0, 'rgba(255,210,140,.25)'); flaque.addColorStop(1, 'rgba(255,210,140,0)');
      gr.save(); gr.translate(lxx, yT + 8); gr.scale(1, 0.25); gr.translate(-lxx, -(yT + 8));
      gr.fillStyle = flaque; gr.beginPath(); gr.arc(lxx, yT + 8, 90, 0, TAU); gr.fill(); gr.restore();
    }
    this.rue = rue;

    // --- Brume ---
    const [brumeC, gb] = prepare(W, H * 0.22);
    for (let i = 0; i < 9; i++) {
      const cx = (i + 0.5) / 9 * W, cy = H * 0.11, rw = W * 0.16;
      const nb = gb.createRadialGradient(cx, cy, 0, cx, cy, rw);
      nb.addColorStop(0, 'rgba(190,80,200,.16)'); nb.addColorStop(1, 'rgba(190,80,200,0)');
      gb.save(); gb.translate(cx, cy); gb.scale(1, 0.28); gb.translate(-cx, -cy);
      gb.fillStyle = nb; gb.beginPath(); gb.arc(cx, cy, rw, 0, TAU); gb.fill(); gb.restore();
    }
    this.brume = brumeC;
  };

  /** Le casino, pré-dessiné à l'échelle kc (repère local : x de −410 à 410, y de −480 à 60). */
  Ville.prototype._casino = function (prepare) {
    const k = this.kc;
    const CW = 820, CH = 580, OX = 410, OY = 520;
    const [c, g] = prepare(CW * k, CH * k);
    g.scale(k, k);
    g.translate(OX, OY);
    // fronton à gradins, avec rayons Art déco
    g.fillStyle = '#120a12';
    g.fillRect(-238, -412, 476, 170);
    g.fillRect(-150, -444, 300, 40);
    g.fillRect(-64, -470, 128, 30);
    g.save();
    g.beginPath(); g.rect(-238, -412, 476, 170); g.clip();
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + (i / 25) * Math.PI;
      g.fillStyle = i % 2 ? 'rgba(255,214,90,.06)' : 'rgba(255,56,184,.05)';
      g.beginPath(); g.moveTo(0, -250); g.lineTo(Math.cos(a) * 600, -250 + Math.sin(a) * 600); g.lineTo(Math.cos(a + 0.06) * 600, -250 + Math.sin(a + 0.06) * 600); g.fill();
    }
    g.restore();
    g.strokeStyle = degradeOr(g, -470, -240); g.lineWidth = 5;
    g.strokeRect(-238, -412, 476, 170); g.strokeRect(-150, -444, 300, 32); g.strokeRect(-64, -470, 128, 26);
    // couronne : losange doré
    g.fillStyle = degradeOr(g, -500, -470);
    g.beginPath(); g.moveTo(0, -506); g.lineTo(16, -486); g.lineTo(0, -466); g.lineTo(-16, -486); g.closePath(); g.fill();
    // ailes
    const mur = g.createLinearGradient(0, -256, 0, 0);
    mur.addColorStop(0, '#530b18'); mur.addColorStop(0.55, '#64101f'); mur.addColorStop(1, '#2c050d');
    g.fillStyle = mur; g.fillRect(-392, -256, 784, 256);
    for (let x = -392; x < 392; x += 34) { g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, -256, 2, 256); }
    // corniche et parapet
    g.fillStyle = '#1b0c12'; g.fillRect(-400, -286, 800, 28);
    g.fillStyle = degradeOr(g, -262, -250); g.fillRect(-404, -262, 808, 9);
    g.fillStyle = degradeOr(g, -290, -284); g.fillRect(-400, -290, 800, 5);
    // socle
    g.fillStyle = '#170d14'; g.fillRect(-396, -24, 792, 24);
    g.fillStyle = 'rgba(255,214,90,.6)'; g.fillRect(-396, -25, 792, 2);
    // fenêtres en arc, salle de jeux éclairée
    for (const fx of [-322, -214, 214, 322]) {
      const fw = 64, fy = -214, fh = 112;
      g.save();
      g.beginPath(); g.moveTo(fx - fw / 2, fy + fh); g.lineTo(fx - fw / 2, fy + fw / 2); g.arc(fx, fy + fw / 2, fw / 2, Math.PI, 0); g.lineTo(fx + fw / 2, fy + fh); g.closePath();
      const int = g.createLinearGradient(0, fy, 0, fy + fh);
      int.addColorStop(0, '#ffd98a'); int.addColorStop(0.5, '#ff9a48'); int.addColorStop(1, '#8a2a20');
      g.fillStyle = int; g.fill(); g.clip();
      g.fillStyle = 'rgba(70,20,90,.85)';
      for (let i = 0; i < 3; i++) { rectArrondi(g, fx - 28 + i * 20, fy + fh - 40, 15, 40, 3); g.fill(); }
      g.fillStyle = 'rgba(255,56,184,.7)'; for (let i = 0; i < 3; i++) g.fillRect(fx - 26 + i * 20, fy + fh - 34, 11, 8);
      g.fillStyle = 'rgba(30,10,20,.9)'; g.beginPath(); g.arc(fx + 16, fy + fh - 30, 7, 0, TAU); g.fill(); g.fillRect(fx + 10, fy + fh - 24, 12, 24);
      g.restore();
      g.strokeStyle = degradeOr(g, fy, fy + fh); g.lineWidth = 4;
      g.beginPath(); g.moveTo(fx - fw / 2, fy + fh); g.lineTo(fx - fw / 2, fy + fw / 2); g.arc(fx, fy + fw / 2, fw / 2, Math.PI, 0); g.lineTo(fx + fw / 2, fy + fh); g.stroke();
      g.lineWidth = 2; g.beginPath(); g.moveTo(fx, fy); g.lineTo(fx, fy + fh); g.moveTo(fx - fw / 2, fy + fh * 0.55); g.lineTo(fx + fw / 2, fy + fh * 0.55); g.stroke();
      g.fillStyle = degradeOr(g, fy + fh, fy + fh + 8); g.fillRect(fx - fw / 2 - 6, fy + fh, fw + 12, 7);
    }
    // pilastres dorés
    for (const px of [-388, -268, -160, 160, 268, 388]) {
      g.fillStyle = degradeOr(g, -256, 0);
      g.fillRect(px - 8, -252, 16, 230);
      g.fillRect(px - 12, -256, 24, 10); g.fillRect(px - 12, -30, 24, 8);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(px + 3, -246, 2, 216);
    }
    // néon cyan horizontal
    g.save();
    g.shadowColor = '#40ebff'; g.shadowBlur = 14; g.strokeStyle = '#c9fbff'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-384, -232); g.lineTo(-246, -232); g.moveTo(246, -232); g.lineTo(384, -232); g.stroke();
    g.restore();
    // enseigne CASINO
    const panneau = g.createLinearGradient(0, -394, 0, -272);
    panneau.addColorStop(0, '#7e1022'); panneau.addColorStop(1, '#3e050f');
    g.fillStyle = panneau; g.fillRect(-206, -394, 412, 122);
    g.strokeStyle = degradeOr(g, -394, -272); g.lineWidth = 4; g.strokeRect(-206, -394, 412, 122);
    g.lineWidth = 1.5; g.strokeRect(-194, -382, 388, 98);
    g.font = '700 92px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40,0,6,.7)'; g.fillText('CASINO', 3, -328);
    g.fillStyle = degradeOr(g, -370, -290); g.fillText('CASINO', 0, -332);
    // entrée
    const entree = g.createLinearGradient(0, -158, 0, 0);
    entree.addColorStop(0, '#ffe7b0'); entree.addColorStop(0.45, '#ffad55'); entree.addColorStop(1, '#7a2416');
    g.fillStyle = entree; g.fillRect(-80, -158, 160, 158);
    g.fillStyle = 'rgba(15,87,51,.9)'; g.beginPath(); g.ellipse(0, -52, 44, 10, 0, 0, TAU); g.fill();
    g.strokeStyle = '#ffd65a'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(40,10,20,.85)';
    for (const sx of [-52, 46]) { g.beginPath(); g.arc(sx, -86, 9, 0, TAU); g.fill(); rectArrondi(g, sx - 9, -78, 18, 46, 6); g.fill(); }
    g.fillStyle = 'rgba(255,240,200,.5)'; g.fillRect(-80, -158, 160, 6);
    for (const px of [-94, 94]) { g.fillStyle = degradeOr(g, -170, 0); g.fillRect(px - 9, -170, 18, 170); }
    // marquise
    g.fillStyle = '#1a0b10'; g.fillRect(-128, -194, 256, 30);
    g.fillStyle = degradeOr(g, -194, -164); g.fillRect(-132, -198, 264, 6); g.fillRect(-132, -166, 264, 5);
    g.fillStyle = '#ffd65a'; g.font = '400 16px Impact, "Arial Black", sans-serif'; g.fillText('E N T R É E', 0, -179);
    // tapis rouge et poteaux
    const tapis = g.createLinearGradient(0, 0, 0, 48);
    tapis.addColorStop(0, '#b0101e'); tapis.addColorStop(1, '#6a0812');
    g.fillStyle = tapis; g.beginPath(); g.moveTo(-54, 0); g.lineTo(54, 0); g.lineTo(84, 48); g.lineTo(-84, 48); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,214,90,.7)'; g.fillRect(-54, 0, 108, 2);
    for (const s of [-1, 1]) {
      for (const p of [0, 1]) {
        const px = s * (66 + p * 22), py = 8 + p * 36;
        g.fillStyle = degradeOr(g, py - 30, py); g.fillRect(px - 2.5, py - 30, 5, 30);
        g.beginPath(); g.arc(px, py - 32, 4.5, 0, TAU); g.fill();
      }
      g.strokeStyle = '#a0101e'; g.lineWidth = 4; g.beginPath(); g.moveTo(s * 66, -20); g.quadraticCurveTo(s * 78, -2, s * 88, 14); g.stroke();
    }
    // palmiers en pot
    for (const s of [-1, 1]) this._palmier(g, s * 168, 10, 240, s);
    // néons roses verticaux
    g.save();
    g.shadowColor = '#ff38b8'; g.shadowBlur = 18; g.strokeStyle = '#ffc6ec'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(-358, -244); g.lineTo(-358, -36); g.moveTo(358, -244); g.lineTo(358, -36); g.stroke();
    g.restore();

    this.casinoImg = c;
    this.casinoDim = { CW, CH, OX, OY };
    // ampoules (coordonnées locales)
    const amp = [];
    const tour = (x0, y0, x1, y1, pas) => {
      const L = 2 * ((x1 - x0) + (y1 - y0));
      const n = Math.round(L / pas);
      for (let i = 0; i < n; i++) {
        let d = i / n * L;
        if (d < x1 - x0) { amp.push([x0 + d, y0]); continue; } d -= x1 - x0;
        if (d < y1 - y0) { amp.push([x1, y0 + d]); continue; } d -= y1 - y0;
        if (d < x1 - x0) { amp.push([x1 - d, y1]); continue; } d -= x1 - x0;
        amp.push([x0, y1 - d]);
      }
    };
    tour(-218, -404, 218, -262, 19);
    this.ampoulesEnseigne = amp.slice();
    const marquise = [];
    for (let x = -120; x <= 120; x += 20) marquise.push([x, -160]);
    const toit = [];
    for (let x = -392; x <= -250; x += 18) toit.push([x, -296]);
    for (let x = 250; x <= 392; x += 18) toit.push([x, -296]);
    this.ampoulesMarquise = marquise;
    this.ampoulesToit = toit;

    // halo du mot CASINO
    const [lueur, gl2] = prepare(460 * k, 160 * k);
    gl2.scale(k, k);
    gl2.font = '700 92px Georgia, "Times New Roman", serif'; gl2.textAlign = 'center'; gl2.textBaseline = 'middle';
    gl2.shadowColor = '#ffb52e'; gl2.shadowBlur = 34; gl2.fillStyle = 'rgba(255,220,130,.9)';
    gl2.fillText('CASINO', 230, 80); gl2.fillText('CASINO', 230, 80);
    this.casinoLueur = lueur;

    // reflet du casino dans la rue mouillée (retourné, flou, estompé)
    const [reflet, gR] = prepare(CW * k, OY * k * 0.75);
    gR.save();
    gR.scale(1, -1);
    try { gR.filter = 'blur(5px)'; } catch (e) { /* pas de flou : reflet net */ }
    gR.drawImage(c, 0, 0, CW * k * this.r, OY * k * this.r, 0, -OY * k, CW * k, OY * k);
    gR.restore();
    gR.filter = 'none';
    gR.globalCompositeOperation = 'destination-in';
    const fondu = gR.createLinearGradient(0, 0, 0, OY * k * 0.75);
    fondu.addColorStop(0, 'rgba(0,0,0,.55)'); fondu.addColorStop(1, 'rgba(0,0,0,0)');
    gR.fillStyle = fondu; gR.fillRect(0, 0, CW * k, OY * k);
    this.casinoReflet = reflet;
  };

  Ville.prototype._palmier = function (g, x, y, h, s) {
    g.fillStyle = '#2b1810'; rectArrondi(g, x - 20, y - 26, 40, 30, 5); g.fill();
    g.fillStyle = degradeOr(g, y - 28, y - 22); g.fillRect(x - 22, y - 28, 44, 5);
    const sommet = { x: x + s * 26, y: y - h };
    for (let i = 0; i < 14; i++) {
      const t0 = i / 14, t1 = (i + 1) / 14;
      const p = (t) => ({ x: x + s * 26 * t * t, y: y - 24 - (h - 24) * t });
      const a = p(t0), b = p(t1), l0 = 9 - t0 * 3, l1 = 9 - t1 * 3;
      g.fillStyle = i % 2 ? '#3a2416' : '#4a2e1a';
      g.beginPath(); g.moveTo(a.x - l0, a.y); g.lineTo(a.x + l0, a.y); g.lineTo(b.x + l1, b.y - 1); g.lineTo(b.x - l1, b.y - 1); g.fill();
    }
    const feuilles = [[-2.6, 1], [-2.1, 0.95], [-1.5, 1.05], [-0.9, 0.9], [-0.35, 0.95], [0.25, 1], [0.8, 0.85], [-1.2, 0.7], [-1.9, 0.75]];
    for (const [a, l] of feuilles) {
      const L = 110 * l;
      const ex = sommet.x + Math.cos(a) * L, ey = sommet.y + Math.sin(a) * L * 0.6 + 30;
      const cx = sommet.x + Math.cos(a) * L * 0.55, cy = sommet.y + Math.sin(a) * L * 0.6 - 24;
      const fe = g.createLinearGradient(sommet.x, sommet.y, ex, ey);
      fe.addColorStop(0, '#1f6a3a'); fe.addColorStop(1, '#0c3220');
      g.fillStyle = fe;
      g.beginPath(); g.moveTo(sommet.x, sommet.y); g.quadraticCurveTo(cx, cy - 10, ex, ey); g.quadraticCurveTo(cx, cy + 12, sommet.x, sommet.y + 6); g.fill();
      g.strokeStyle = 'rgba(255,110,200,.35)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(sommet.x, sommet.y); g.quadraticCurveTo(cx, cy - 10, ex, ey); g.stroke();
    }
    g.fillStyle = '#4a2e14';
    for (const [dx, dy] of [[-6, 6], [5, 8], [0, 12]]) { g.beginPath(); g.arc(sommet.x + dx, sommet.y + dy, 6, 0, TAU); g.fill(); }
  };

  Ville.prototype._initParticules = function () {
    const n = this.o.mini ? 6 : MT.petitEcran() ? 9 : 16;
    this.billets = [];
    for (let i = 0; i < n; i++) this.billets.push(this._nouveauBillet(true));
    this.gouttes = [];
    const ng = this.o.pluie && !this.o.mini ? (MT.petitEcran() ? 50 : 110) : 0;
    for (let i = 0; i < ng; i++) this.gouttes.push({ x: Math.random() * this.W, y: Math.random() * this.H, v: MT.alea(700, 1000), l: MT.alea(8, 18) });
    this.chute = [];
    this.etincelles = [];
  };

  Ville.prototype._nouveauBillet = function (partout) {
    return {
      x: Math.random() * this.W,
      y: partout ? Math.random() * this.H * 0.7 : -40,
      vx: MT.alea(-18, 18), vy: MT.alea(18, 42),
      rot: Math.random() * TAU, vr: MT.alea(-1.2, 1.2),
      flip: Math.random() * TAU, vf: MT.alea(2, 5),
      s: MT.alea(0.55, 1.05) * Math.max(0.6, this.ka) * (this.o.mini ? 0.6 : 1),
      p: Math.random() * TAU
    };
  };

  /** Mouvement de la souris (−1 à 1) et défilement (0 à 1). */
  Ville.prototype.viser = function (x, y) { this.souris.x = x; this.souris.y = y; };
  Ville.prototype.defiler = function (s) { this.defile = s; };

  Ville.prototype.dessiner = function (dt) {
    if (!this.pret) return;
    const g = this.g, W = this.W, H = this.H, yG = this.yG, r = this.r;
    this.temps += dt;
    const t = this.temps;
    const so = this.souris;
    so.cx += (so.x - so.cx) * Math.min(1, dt * 3);
    so.cy += (so.y - so.cy) * Math.min(1, dt * 3);
    const px = (f) => -so.cx * f * 34;
    const py = (f) => this.defile * H * (1 - f) * 0.35 - so.cy * f * 10;
    g.setTransform(r, 0, 0, r, 0, 0);

    // ciel
    g.drawImage(this.ciel, 0, py(0) * 0.5 - 2, W, H + 4);
    // étoiles scintillantes
    g.fillStyle = '#fff';
    for (let i = 0; i < 14; i++) {
      const a = 0.5 + 0.5 * Math.sin(t * (1.3 + i * 0.37) + i * 2.1);
      g.globalAlpha = a * 0.9;
      const sx = ((i * 197.3) % 1) * W + ((i * 0.618) % 1) * W * 0.9, sy = ((i * 0.377) % 1) * yG * 0.5;
      g.fillRect(sx % W, sy + py(0) * 0.5, 1.8, 1.8);
    }
    g.globalAlpha = 1;

    // projecteurs du casino
    const xc = this.xc + px(0.55), yCasino = yG + py(0.55) * 0.6;
    const k = this.kc;
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const s of [-1, 1]) {
      const bx = xc + s * 200 * k, by = yCasino - 300 * k;
      const a = -Math.PI / 2 + s * (0.35 + Math.sin(t * 0.5 + (s > 0 ? 1.7 : 0)) * 0.45);
      const L = H * 1.1;
      const faisceau = g.createLinearGradient(bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L);
      faisceau.addColorStop(0, s < 0 ? 'rgba(255,120,220,.22)' : 'rgba(120,230,255,.2)'); faisceau.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = faisceau;
      const ouv = 0.06;
      g.beginPath(); g.moveTo(bx, by);
      g.lineTo(bx + Math.cos(a - ouv) * L, by + Math.sin(a - ouv) * L);
      g.lineTo(bx + Math.cos(a + ouv) * L, by + Math.sin(a + ouv) * L); g.closePath(); g.fill();
    }
    g.restore();

    // immeubles
    g.drawImage(this.loin, -this.M + px(0.12), py(0.12), this.Wl, yG + 2);
    g.save();
    g.globalCompositeOperation = 'lighter';
    const halo = MT.halo('255,40,60', 32);
    for (const a of this.avions) {
      const on = (Math.sin(t * 2.2 + a.p) > 0.6) ? 1 : 0.15;
      g.globalAlpha = on;
      g.drawImage(halo, a.x - this.M + px(0.12) - 8, a.y + py(0.12) - 8, 16, 16);
    }
    g.restore();
    g.drawImage(this.milieu, -this.M + px(0.3), py(0.3), this.Wl, yG + 2);
    // néons des enseignes qui grésillent
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const e of this.enseignes) {
      let a = 0.55 + 0.2 * Math.sin(t * 3 + e.p);
      if (e.panne && Math.sin(t * 1.7 + e.p * 3) > 0.93) a = Math.random() < 0.5 ? 0 : 0.2;
      g.globalAlpha = a;
      const sp = MT.halo(e.c, 64);
      g.drawImage(sp, e.x - this.M + px(0.3) - e.w * 0.8, e.y + py(0.3) - e.h * 1.6, e.w * 1.6, e.h * 3.2);
    }
    g.restore();

    // brume rose au pied des immeubles
    const decal = (t * 12) % W;
    g.globalAlpha = 0.9;
    g.drawImage(this.brume, -decal, yG - H * 0.15 + py(0.4), W, H * 0.22);
    g.drawImage(this.brume, W - decal, yG - H * 0.15 + py(0.4), W, H * 0.22);
    g.globalAlpha = 1;

    // halo du casino
    g.save();
    g.globalCompositeOperation = 'lighter';
    const pulse = 0.75 + 0.25 * Math.sin(t * 1.6);
    const hc = MT.halo('255,70,150', 128);
    const tH = 900 * k * pulse;
    g.globalAlpha = 0.55;
    g.drawImage(hc, xc - tH / 2, yCasino - 330 * k - tH * 0.35, tH, tH * 0.7);
    const ho = MT.halo('255,190,60', 128);
    g.globalAlpha = 0.45;
    g.drawImage(ho, xc - 300 * k, yCasino - 470 * k, 600 * k, 300 * k);
    g.restore();

    // casino
    const D = this.casinoDim;
    const cx0 = xc - D.OX * k, cy0 = yCasino - D.OY * k;
    g.drawImage(this.casinoImg, cx0, cy0, D.CW * k, D.CH * k);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.55 + 0.3 * Math.sin(t * 2.3) + (Math.random() < 0.02 ? -0.4 : 0);
    g.drawImage(this.casinoLueur, xc - 230 * k, yCasino - 412 * k, 460 * k, 160 * k);
    g.globalAlpha = 1;
    // ampoules : chenillard
    const etape = Math.floor(t * 9);
    const bulbe = MT.halo('255,214,120', 32);
    const dessinerAmpoules = (liste, decalage, taille) => {
      for (let i = 0; i < liste.length; i++) {
        const on = (i + decalage) % 3 !== 0;
        const [lx, ly] = liste[i];
        const ax = xc + lx * k, ay = yCasino + ly * k;
        if (on) {
          g.globalAlpha = 1;
          g.drawImage(bulbe, ax - taille * 2, ay - taille * 2, taille * 4, taille * 4);
        } else {
          g.globalAlpha = 0.25;
          g.drawImage(bulbe, ax - taille, ay - taille, taille * 2, taille * 2);
        }
      }
    };
    dessinerAmpoules(this.ampoulesEnseigne, etape, Math.max(3, 7 * k));
    dessinerAmpoules(this.ampoulesMarquise, -etape, Math.max(3, 7 * k));
    dessinerAmpoules(this.ampoulesToit, etape, Math.max(2.5, 6 * k));
    // tubes roses
    g.globalAlpha = 0.5 + 0.25 * Math.sin(t * 5) * (Math.random() < 0.97 ? 1 : 0);
    const rose = MT.halo('255,56,184', 64);
    for (const s of [-1, 1]) g.drawImage(rose, xc + s * 358 * k - 30 * k, yCasino - 250 * k, 60 * k, 220 * k);
    g.restore();

    // rue
    g.drawImage(this.rue, 0, yG, W, H - yG + 2);
    g.save();
    g.globalAlpha = 0.85 + 0.15 * Math.sin(t * 1.6);
    g.drawImage(this.casinoReflet, cx0, this.yT, D.CW * k, D.OY * k * 0.75);
    g.restore();
    // lampadaires
    g.save();
    g.globalCompositeOperation = 'lighter';
    const lampe = MT.halo('255,210,140', 64);
    for (const l of this.lampes) g.drawImage(lampe, l.x - 30, l.y - 30, 60, 60);
    g.restore();

    // ----- poursuite -----
    this._acteurs(g, dt, t);

    // billets qui volent
    const spr = MT.spriteBillet();
    for (const b of this.billets) {
      b.p += dt;
      b.x += (b.vx + Math.sin(b.p * 1.3) * 22) * dt;
      b.y += b.vy * dt;
      b.rot += b.vr * dt; b.flip += b.vf * dt;
      if (b.y > H + 40 || b.x < -80 || b.x > W + 80) Object.assign(b, this._nouveauBillet(false));
      this._billet(g, spr, b.x, b.y, b.s, b.rot, b.flip, 1);
    }
    for (let i = this.chute.length - 1; i >= 0; i--) {
      const b = this.chute[i];
      b.vie -= dt;
      if (b.sol) { b.vie -= dt; } else {
        b.vy += 260 * dt; b.vx *= 1 - dt * 1.5; b.vy = Math.min(b.vy, 90);
        b.x += (b.vx + Math.sin(b.vie * 6) * 30) * dt; b.y += b.vy * dt; b.rot += b.vr * dt; b.flip += b.vf * dt;
        if (b.y >= b.sy) { b.y = b.sy; b.sol = true; b.flip = Math.PI / 2 - 0.25; b.vf = 0; }
      }
      if (b.vie <= 0) { this.chute.splice(i, 1); continue; }
      this._billet(g, spr, b.x, b.y, b.s, b.rot, b.flip, Math.min(1, b.vie));
    }
    // pluie fine
    if (this.gouttes.length) {
      g.strokeStyle = 'rgba(190,200,255,.16)'; g.lineWidth = 1;
      g.beginPath();
      for (const d of this.gouttes) {
        d.y += d.v * dt; d.x -= d.v * 0.12 * dt;
        if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 100); }
        g.moveTo(d.x, d.y); g.lineTo(d.x + d.l * 0.12, d.y - d.l);
      }
      g.stroke();
    }
  };

  Ville.prototype._billet = function (g, spr, x, y, s, rot, flip, alpha) {
    const w = 34 * s, h = 16 * s;
    const f = Math.cos(flip);
    g.save();
    g.globalAlpha = alpha * (0.75 + 0.25 * Math.abs(f));
    g.translate(x, y); g.rotate(rot); g.scale(1, Math.max(0.08, Math.abs(f)));
    g.drawImage(spr, -w / 2, -h / 2, w, h);
    if (f < 0) { g.fillStyle = 'rgba(20,60,30,.35)'; g.fillRect(-w / 2, -h / 2, w, h); }
    g.restore();
  };

  /** Deux voleurs avec leurs sacs, poursuivis par une voiture de police ; la direction change à chaque passage. */
  Ville.prototype._acteurs = function (g, dt, t) {
    const W = this.W, k = this.ka, c = this.cycle;
    c.t += dt;
    const vVoleur = Math.max(120, W * 0.15);
    const vPolice = vVoleur * 1.32;
    const departP = 1.6;
    const finVoleurs = (W + 260 * k) / vVoleur;
    const finPolice = departP + (W + 700 * k) / vPolice;
    const periode = Math.max(finVoleurs, finPolice) + 2.5;
    if (c.t > periode) { c.t = 0; c.sens = -c.sens; c.n++; }
    const s = c.sens;
    const dep = (v, t0, retard) => {
      const d = (c.t - t0) * v - retard;
      return s > 0 ? -120 * k + d : W + 120 * k - d;
    };
    const yPied = this.yT - Math.max(3, 6 * k);
    const couleurs = [['#2b1d44', '#1a1230'], ['#3a1424', '#220a16']];
    let policeSurEcran = false;
    // voleurs
    for (let i = 0; i < 2; i++) {
      const x = dep(vVoleur, 0, i * 95 * k);
      if (x < -150 * k || x > W + 150 * k) continue;
      const phase = c.t * 11 + i * 1.7;
      dessinerVoleur(g, x, yPied + i * 4 * k, 0.78 * k, s, phase, couleurs[i], t);
      if (Math.random() < dt * 3.2 && this.chute.length < 40) {
        this.chute.push({ x: x - s * 10 * k, y: yPied - 100 * k, vx: -s * MT.alea(30, 90), vy: MT.alea(-90, -20), rot: Math.random() * TAU, vr: MT.alea(-4, 4),
          flip: Math.random() * TAU, vf: MT.alea(6, 12), s: 0.7 * k, vie: 3.2, sy: this.yT + MT.alea(-6, 14) * k, sol: false });
      }
    }
    // voiture de police
    if (c.t > departP) {
      const x = dep(vPolice, departP, 0);
      if (x > -320 * k && x < W + 320 * k) {
        policeSurEcran = true;
        const yRoue = this.yT + (this.H - this.yT) * 0.56;
        const flash = dessinerPolice(g, x, yRoue, 0.95 * k, s, t, c.t * 14 * s);
        // reflet des gyrophares sur la chaussée
        g.save();
        g.globalCompositeOperation = 'lighter';
        const ref = MT.halo(flash ? '255,43,68' : '61,123,255', 128);
        g.globalAlpha = 0.5;
        g.drawImage(ref, x - 160 * k, yRoue - 10 * k, 320 * k, 70 * k);
        g.restore();
        this._lavis = flash;
      }
    }
    // la ville s'éclaire en rouge et bleu quand la police passe
    if (policeSurEcran) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = this._lavis ? 'rgba(255,30,60,.05)' : 'rgba(40,90,255,.06)';
      g.fillRect(0, 0, W, this.H);
      g.restore();
    }
  };

  MT.Ville = Ville;
})();
