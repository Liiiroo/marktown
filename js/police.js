/* MARKTOWN — section « Sème la police » : course-poursuite vue du ciel.
   La ligne de vue du policier est réellement calculée (cône + bâtiments qui cachent).
   Deux scénarios en alternance : la police est semée (6 s hors de vue), puis une arrestation (butin perdu). */
(function () {
  'use strict';
  const MT = window.MT;
  const TAU = Math.PI * 2;
  const MONDE = { w: 1000, h: 700 };
  const RUES_X = [120, 380, 640, 900];
  const RUES_Y = [110, 350, 590];
  const DEMI_RUE = 26;
  const TROTTOIR = 12;
  const PORTEE = 440, ANGLE = 0.62, DUREE_SEMER = 6, BUTIN = 2500;

  // Pâtés de maisons (ils cachent la vue)
  const BORDS_X = [-200].concat(RUES_X, [1200]);
  const BORDS_Y = [-200].concat(RUES_Y, [900]);
  const PATES = [];
  for (let i = 0; i < BORDS_X.length - 1; i++) {
    for (let j = 0; j < BORDS_Y.length - 1; j++) {
      const m = DEMI_RUE + TROTTOIR;
      PATES.push({ x0: BORDS_X[i] + (i === 0 ? 0 : m), x1: BORDS_X[i + 1] - (i === BORDS_X.length - 2 ? 0 : m),
        y0: BORDS_Y[j] + (j === 0 ? 0 : m), y1: BORDS_Y[j + 1] - (j === BORDS_Y.length - 2 ? 0 : m), i, j });
    }
  }

  function chemin(points) {
    const seg = [];
    let total = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const [ax, ay] = points[i], [bx, by] = points[i + 1];
      const l = Math.hypot(bx - ax, by - ay);
      seg.push({ ax, ay, bx, by, l, d0: total, a: Math.atan2(by - ay, bx - ax) });
      total += l;
    }
    return { seg, total };
  }
  function surChemin(c, d) {
    const dd = MT.borne(d, 0, c.total);
    for (const s of c.seg) {
      if (dd <= s.d0 + s.l || s === c.seg[c.seg.length - 1]) {
        const t = s.l ? (dd - s.d0) / s.l : 0;
        return { x: s.ax + (s.bx - s.ax) * t, y: s.ay + (s.by - s.ay) * t, a: s.a };
      }
    }
    return { x: 0, y: 0, a: 0 };
  }
  /** Le segment (a → b) traverse-t-il le rectangle r ? (Liang–Barsky) */
  function coupe(ax, ay, bx, by, r) {
    let t0 = 0, t1 = 1;
    const dx = bx - ax, dy = by - ay;
    const p = [-dx, dx, -dy, dy], q = [ax - r.x0, r.x1 - ax, ay - r.y0, r.y1 - ay];
    for (let i = 0; i < 4; i++) {
      if (p[i] === 0) { if (q[i] < 0) return false; continue; }
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
    return t0 <= t1;
  }
  function voit(pol, cible) {
    const dx = cible.x - pol.x, dy = cible.y - pol.y, dist = Math.hypot(dx, dy);
    if (dist > PORTEE) return false;
    let da = Math.atan2(dy, dx) - pol.a;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    if (Math.abs(da) > ANGLE) return false;
    for (const r of PATES) if (coupe(pol.x, pol.y, cible.x, cible.y, r)) return false;
    return true;
  }

  const CHEMIN_FUYARD = chemin([[500, 324], [500, 350], [380, 350], [380, 590], [640, 590], [640, 790]]);
  const CHEMIN_SEME = chemin([[1060, 350], [150, 350]]);
  const CHEMIN_TRAQUE = chemin([[1060, 350], [380, 350], [380, 590], [640, 590], [640, 790]]);
  const DECALAGE_TRAQUE = (1060 - 380) - (24 + 120);   // distance police → distance fuyard, après le virage

  function Poursuite(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.scenario = 0;
    this.taille();
    this.recommencer();
  }

  Poursuite.prototype.taille = function () {
    const t = MT.ajusterCanvas(this.canvas, 2);
    this.W = t.w; this.H = t.h; this.r = t.r;
    this.s = Math.max(this.W / MONDE.w, this.H / MONDE.h);
    this.ox = (this.W - MONDE.w * this.s) / 2;
    this.oy = (this.H - MONDE.h * this.s) / 2;
    this._plan();
  };

  Poursuite.prototype.recommencer = function () {
    this.t = 0;
    this.dF = 0; this.dP = 0;
    this.vu = false; this.dejaVu = false;
    this.semer = 0; this.jauge = 0;
    this.issue = null; this.tIssue = 0;
    this.traces = []; this.billets = [];
    this.fondu = 1;
    this.recherche = 0;
  };

  /** Plan de la ville, pré-dessiné. */
  Poursuite.prototype._plan = function () {
    const { W, H, r, s, ox, oy } = this;
    const c = MT.toile(W * r, H * r);
    const g = c.getContext('2d');
    g.setTransform(r * s, 0, 0, r * s, r * ox, r * oy);
    let graine = 7;
    const hasard = () => { graine = (graine * 16807) % 2147483647; return graine / 2147483647; };
    g.fillStyle = '#0b0d16'; g.fillRect(-300, -300, MONDE.w + 600, MONDE.h + 600);
    // rues : marquages et passages piétons
    g.fillStyle = '#0f1220';
    for (const x of RUES_X) g.fillRect(x - DEMI_RUE, -300, DEMI_RUE * 2, MONDE.h + 600);
    for (const y of RUES_Y) g.fillRect(-300, y - DEMI_RUE, MONDE.w + 600, DEMI_RUE * 2);
    g.fillStyle = 'rgba(255,214,90,.22)';
    for (const x of RUES_X) for (let y = -300; y < MONDE.h + 300; y += 34) g.fillRect(x - 1, y, 2, 16);
    for (const y of RUES_Y) for (let x = -300; x < MONDE.w + 300; x += 34) g.fillRect(x, y - 1, 16, 2);
    g.fillStyle = 'rgba(230,230,240,.18)';
    for (const x of RUES_X) for (const y of RUES_Y) {
      for (let k = -20; k <= 20; k += 8) {
        g.fillRect(x + k - 2, y - DEMI_RUE - 12, 4, 10); g.fillRect(x + k - 2, y + DEMI_RUE + 2, 4, 10);
        g.fillRect(x - DEMI_RUE - 12, y + k - 2, 10, 4); g.fillRect(x + DEMI_RUE + 2, y + k - 2, 10, 4);
      }
    }
    // pâtés : trottoir puis bâtiments vus du toit
    const teintes = ['#171a2b', '#1a1631', '#131b28', '#1d1826', '#161e2e'];
    for (const p of PATES) {
      g.fillStyle = '#1c1f2c';
      g.fillRect(p.x0 - TROTTOIR, p.y0 - TROTTOIR, p.x1 - p.x0 + TROTTOIR * 2, p.y1 - p.y0 + TROTTOIR * 2);
      const parc = p.i === 1 && p.j === 3;
      if (parc) {
        g.fillStyle = '#0f2418'; g.fillRect(p.x0, p.y0, p.x1 - p.x0, p.y1 - p.y0);
        for (let k = 0; k < 26; k++) {
          const tx = p.x0 + 14 + hasard() * (p.x1 - p.x0 - 28), ty = p.y0 + 14 + hasard() * Math.min(200, p.y1 - p.y0 - 28), tr = 9 + hasard() * 9;
          const d = g.createRadialGradient(tx - tr * 0.3, ty - tr * 0.3, 1, tx, ty, tr);
          d.addColorStop(0, '#2f7a45'); d.addColorStop(1, '#123a22');
          g.fillStyle = d; g.beginPath(); g.arc(tx, ty, tr, 0, TAU); g.fill();
        }
        continue;
      }
      // découpage en bâtiments
      const lw = p.x1 - p.x0, lh = p.y1 - p.y0;
      const nx = Math.max(1, Math.round(lw / 110)), ny = Math.max(1, Math.round(lh / 100));
      for (let a = 0; a < nx; a++) {
        for (let b = 0; b < ny; b++) {
          const bx = p.x0 + a * lw / nx + 3, by = p.y0 + b * lh / ny + 3, bw = lw / nx - 6, bh = lh / ny - 6;
          g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(bx + 6, by + 6, bw, bh);
          g.fillStyle = teintes[Math.floor(hasard() * teintes.length)]; g.fillRect(bx, by, bw, bh);
          g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(bx, by, bw, 2); g.fillRect(bx, by, 2, bh);
          g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.strokeRect(bx + 6, by + 6, bw - 12, bh - 12);
          for (let k = 0; k < 3; k++) {
            if (hasard() < 0.7) {
              const cx = bx + 12 + hasard() * (bw - 34), cy = by + 12 + hasard() * (bh - 30);
              g.fillStyle = '#2a2f42'; g.fillRect(cx, cy, 14, 10);
              g.fillStyle = '#3a4058'; g.beginPath(); g.arc(cx + 7, cy + 5, 3.5, 0, TAU); g.fill();
            }
          }
          if (hasard() < 0.35) { g.fillStyle = 'rgba(120,200,255,.12)'; g.fillRect(bx + bw * 0.55, by + bh * 0.2, bw * 0.3, bh * 0.25); }
        }
      }
    }
    // la bijouterie braquée (en bas du pâté central)
    g.fillStyle = '#2a1238'; g.fillRect(430, 256, 140, 70);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(436, 262, 128, 58);
    g.save(); g.shadowColor = '#ff38b8'; g.shadowBlur = 14; g.fillStyle = '#ff7ad1';
    g.font = '400 15px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BIJOUTERIE', 500, 290); g.restore();
    g.fillStyle = '#ff7ad1'; g.fillRect(488, 322, 24, 3);
    // lampadaires
    g.globalCompositeOperation = 'lighter';
    for (const x of RUES_X) for (const y of RUES_Y) {
      for (const [dx, dy] of [[-1, -1], [1, 1]]) {
        const lx = x + dx * (DEMI_RUE + 6), ly = y + dy * (DEMI_RUE + 6);
        const d = g.createRadialGradient(lx, ly, 0, lx, ly, 70);
        d.addColorStop(0, 'rgba(255,200,130,.16)'); d.addColorStop(1, 'rgba(255,200,130,0)');
        g.fillStyle = d; g.beginPath(); g.arc(lx, ly, 70, 0, TAU); g.fill();
      }
    }
    g.globalCompositeOperation = 'source-over';
    this.plan = c;
  };

  Poursuite.prototype.maj = function (dt) {
    this.t += dt;
    const t = this.t, sc = this.scenario;
    // fuyard
    if (!this.issue || this.issue === 'seme') {
      if (t > 0.8) {
        let v = 132;
        if (this.jauge > 0) v *= 1 - this.jauge * 0.85;
        this.dF += v * dt;
      }
    }
    const f = surChemin(CHEMIN_FUYARD, this.dF);
    // policier
    let p;
    if (sc === 0) {
      if (t > 0.55) this.dP = Math.min(CHEMIN_SEME.total, this.dP + 240 * dt * (this.dP > CHEMIN_SEME.total - 60 ? 0.45 : 1));
      p = surChemin(CHEMIN_SEME, this.dP);
      if (this.dP >= CHEMIN_SEME.total) {
        this.recherche += dt;
        p.a = Math.PI + Math.sin(this.recherche * 1.3) * 1.05;
      }
    } else {
      if (t > 0.55 && !this.issue) {
        this.dP += 212 * dt;
        const equiv = this.dP - DECALAGE_TRAQUE;
        if (equiv > this.dF - 30) this.dP = this.dF - 30 + DECALAGE_TRAQUE;
      }
      p = surChemin(CHEMIN_TRAQUE, this.dP);
    }
    this.pol = p; this.fuy = f;
    // vue et états
    this.vu = t > 0.55 && voit(p, f);
    if (this.vu) this.dejaVu = true;
    if (!this.issue) {
      if (sc === 0 && this.dejaVu && !this.vu) {
        this.semer += dt;
        if (this.semer >= DUREE_SEMER) { this.issue = 'seme'; this.tIssue = t; MT.son.jouer('gain'); }
      } else if (this.vu) this.semer = 0;
      if (sc === 1) {
        const d = Math.hypot(p.x - f.x, p.y - f.y);
        if (this.vu && d < 62) this.jauge = Math.min(1, this.jauge + dt / 1.5);
        if (this.jauge >= 1) {
          this.issue = 'arrete'; this.tIssue = t;
          MT.son.jouer('perdu');
          for (let i = 0; i < 26; i++) this.billets.push({ x: f.x, y: f.y, vx: MT.alea(-90, 90), vy: MT.alea(-90, 90), r: Math.random() * TAU, vr: MT.alea(-6, 6), vie: MT.alea(1.5, 2.6) });
        }
      }
    }
    // traces de pas et billets qui tombent du sac
    if (!this.issue || this.issue === 'seme') {
      if (t > 0.8 && (this.traces.length === 0 || Math.hypot(this.traces[this.traces.length - 1].x - f.x, this.traces[this.traces.length - 1].y - f.y) > 14)) {
        this.traces.push({ x: f.x, y: f.y, vie: 1.6 });
      }
      if (t > 0.8 && Math.random() < dt * 2.2) this.billets.push({ x: f.x, y: f.y, vx: MT.alea(-20, 20), vy: MT.alea(-20, 20), r: Math.random() * TAU, vr: MT.alea(-3, 3), vie: 1.8 });
    }
    for (let i = this.traces.length - 1; i >= 0; i--) { this.traces[i].vie -= dt; if (this.traces[i].vie <= 0) this.traces.splice(i, 1); }
    for (let i = this.billets.length - 1; i >= 0; i--) {
      const b = this.billets[i];
      b.vie -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * 2; b.vy *= 1 - dt * 2; b.r += b.vr * dt;
      if (b.vie <= 0) this.billets.splice(i, 1);
    }
    // fin du scénario : fondu puis l'autre scénario
    if (this.issue && t - this.tIssue > 3.4) {
      this.fondu -= dt * 2;
      if (this.fondu <= 0) { this.scenario = 1 - this.scenario; this.recommencer(); this.fondu = 0.001; }
    } else if (this.fondu < 1) this.fondu = Math.min(1, this.fondu + dt * 2.5);
  };

  Poursuite.prototype.dessiner = function (dt, temps) {
    this.maj(dt);
    const g = this.g, { W, H, r, s, ox, oy } = this;
    const flash = Math.floor(temps * 7) % 2;
    g.setTransform(r, 0, 0, r, 0, 0);
    g.globalAlpha = 1;
    g.drawImage(this.plan, 0, 0, W, H);
    g.setTransform(r * s, 0, 0, r * s, r * ox, r * oy);
    const p = this.pol, f = this.fuy, t = this.t;

    // alarme de la bijouterie
    if (t < 7 && !this.issue) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const a = ((t * 1.2 + k / 3) % 1);
        g.strokeStyle = `rgba(255,59,78,${(1 - a) * 0.8})`; g.lineWidth = 3;
        g.beginPath(); g.arc(500, 300, 20 + a * 90, 0, TAU); g.stroke();
      }
      g.restore();
    }
    // cône de vision
    if (t > 0.55) {
      const couleur = this.issue === 'seme' ? '150,170,220' : this.vu ? '255,70,90' : '120,160,255';
      const d = g.createRadialGradient(p.x, p.y, 10, p.x, p.y, PORTEE);
      d.addColorStop(0, `rgba(${couleur},.38)`); d.addColorStop(1, `rgba(${couleur},0)`);
      g.fillStyle = d;
      g.beginPath(); g.moveTo(p.x, p.y); g.arc(p.x, p.y, PORTEE, p.a - ANGLE, p.a + ANGLE); g.closePath(); g.fill();
      if (this.vu) {
        g.strokeStyle = 'rgba(255,90,110,.55)'; g.setLineDash([6, 6]); g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(f.x, f.y); g.stroke(); g.setLineDash([]);
      }
    }
    // projecteur d'hélicoptère pendant l'arrestation
    if (this.scenario === 1 && t > 2.5) {
      g.save(); g.globalCompositeOperation = 'lighter';
      const hx = f.x + Math.sin(t * 1.3) * 14, hy = f.y + Math.cos(t * 1.1) * 14;
      const d = g.createRadialGradient(hx, hy, 0, hx, hy, 70);
      d.addColorStop(0, 'rgba(230,240,255,.32)'); d.addColorStop(0.7, 'rgba(230,240,255,.12)'); d.addColorStop(1, 'rgba(230,240,255,0)');
      g.fillStyle = d; g.beginPath(); g.arc(hx, hy, 70, 0, TAU); g.fill();
      g.restore();
    }
    // traces et billets
    for (const tr of this.traces) { g.fillStyle = `rgba(255,154,31,${tr.vie * 0.3})`; g.beginPath(); g.arc(tr.x, tr.y, 2.5, 0, TAU); g.fill(); }
    for (const b of this.billets) {
      g.save(); g.translate(b.x, b.y); g.rotate(b.r); g.globalAlpha = Math.min(1, b.vie);
      g.fillStyle = '#7fc77a'; g.fillRect(-6, -3, 12, 6); g.fillStyle = '#2f6b3a'; g.fillRect(-1.5, -2, 3, 4);
      g.restore();
    }
    g.globalAlpha = 1;
    // fuyard (vu du dessus) avec son sac
    if (t > 0.7) {
      g.save();
      g.translate(f.x, f.y); g.rotate(f.a);
      g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(3, 3, 11, 0, TAU); g.fill();
      g.fillStyle = '#a8874e'; g.beginPath(); g.arc(-10, 0, 8, 0, TAU); g.fill();
      g.fillStyle = '#ffd24a'; g.font = '700 9px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', -10, 0.5);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill();
      g.strokeStyle = '#ff9a1f'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#ff9a1f'; g.beginPath(); g.moveTo(12, 0); g.lineTo(6, -4); g.lineTo(6, 4); g.fill();
      g.restore();
      if (this.issue === 'arrete') {
        g.strokeStyle = `rgba(255,59,78,${0.6 + 0.4 * flash})`; g.lineWidth = 3;
        g.beginPath(); g.arc(f.x, f.y, 20, 0, TAU); g.stroke();
      }
    }
    // voiture de police (vue du dessus)
    if (t > 0.55) {
      g.save();
      g.translate(p.x, p.y); g.rotate(p.a);
      g.save(); g.globalCompositeOperation = 'lighter';
      const phares = g.createLinearGradient(20, 0, 150, 0);
      phares.addColorStop(0, 'rgba(255,240,200,.35)'); phares.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = phares; g.beginPath(); g.moveTo(22, -9); g.lineTo(150, -34); g.lineTo(150, 34); g.lineTo(22, 9); g.closePath(); g.fill();
      g.restore();
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(-21, -11, 48, 26);
      g.fillStyle = '#0d1430'; g.beginPath(); g.roundRect ? g.roundRect(-24, -12, 48, 24, 5) : g.rect(-24, -12, 48, 24); g.fill();
      g.fillStyle = '#f2f4fa'; g.fillRect(-14, -12, 26, 24);
      g.fillStyle = '#26304f'; g.fillRect(-9, -10, 6, 20); g.fillRect(9, -10, 5, 20);
      g.fillStyle = flash ? '#ff2b44' : '#4a0a14'; g.fillRect(0, -10, 6, 10);
      g.fillStyle = flash ? '#16264a' : '#3d7bff'; g.fillRect(0, 0, 6, 10);
      g.fillStyle = '#fff6d0'; g.fillRect(22, -10, 3, 5); g.fillRect(22, 5, 3, 5);
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter';
      const hr = MT.halo('255,43,68', 128), hb = MT.halo('61,123,255', 128);
      const tR = flash ? 120 : 50, tB = flash ? 50 : 120;
      g.drawImage(hr, p.x - tR / 2, p.y - tR / 2, tR, tR);
      g.drawImage(hb, p.x - tB / 2, p.y - tB / 2, tB, tB);
      g.restore();
      if (this.issue === 'seme' || (this.scenario === 0 && this.dejaVu && !this.vu)) {
        g.fillStyle = '#fff'; g.font = '400 22px Impact, "Arial Black", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText('?', p.x, p.y - 30);
      }
    }

    // ----- interface façon jeu -----
    g.setTransform(r, 0, 0, r, 0, 0);
    const u = MT.borne(W / 900, 0.62, 1.2);
    this._hud(g, u, flash, t);
    if (this.fondu < 1) { g.fillStyle = `rgba(7,9,16,${1 - this.fondu})`; g.fillRect(0, 0, W, H); }
  };

  function pastille(g, x, y, texte, fond, bord, u, couleurTexte) {
    g.font = `800 ${Math.round(12 * u)}px "Segoe UI", system-ui, sans-serif`;
    const w = g.measureText(texte).width + 24 * u, h = 26 * u;
    g.fillStyle = fond; g.strokeStyle = bord; g.lineWidth = 1.5;
    g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, 7 * u) : g.rect(x, y, w, h); g.fill(); g.stroke();
    g.fillStyle = couleurTexte || '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(texte, x + 12 * u, y + h / 2 + 0.5);
    return w;
  }

  Poursuite.prototype._hud = function (g, u, flash, t) {
    const { W, H } = this;
    const m = 18 * u;
    let etat, fond, bord;
    if (this.issue === 'seme') { etat = 'POLICE SEMÉE'; fond = 'rgba(10,40,22,.9)'; bord = '#3ee07f'; }
    else if (this.issue === 'arrete') { etat = 'ARRESTATION'; fond = 'rgba(60,8,16,.9)'; bord = '#ff3b4e'; }
    else if (this.vu) { etat = 'POURSUITE EN COURS'; fond = flash ? 'rgba(80,8,20,.9)' : 'rgba(10,20,70,.9)'; bord = flash ? '#ff3b4e' : '#3d7bff'; }
    else if (this.dejaVu) { etat = 'HORS DE VUE'; fond = 'rgba(50,30,6,.9)'; bord = '#ffb52e'; }
    else { etat = 'ALARME · BIJOUTERIE'; fond = flash ? 'rgba(80,8,20,.9)' : 'rgba(30,6,10,.9)'; bord = '#ff3b4e'; }
    pastille(g, m, m, etat, fond, bord, u);
    // butin
    const butin = this.issue === 'arrete' ? 'BUTIN : 0 $' : `BUTIN : ${MT.formater(BUTIN)} $`;
    g.font = `800 ${Math.round(12 * u)}px "Segoe UI", system-ui, sans-serif`;
    const wB = g.measureText(butin).width + 24 * u;
    pastille(g, W - m - wB, m, butin, 'rgba(10,12,22,.88)', this.issue === 'arrete' ? '#ff3b4e' : '#ffd65a', u, this.issue === 'arrete' ? '#ff8a8a' : '#ffd65a');
    // jauges
    const bw = Math.min(260 * u, W * 0.42), bh = 8 * u, bx = m, by = m + 36 * u;
    if (this.scenario === 0 && this.dejaVu && this.issue !== 'seme' && !this.vu) {
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(bx, by, bw, bh);
      g.fillStyle = '#ffb52e'; g.fillRect(bx, by, bw * Math.min(1, this.semer / DUREE_SEMER), bh);
      g.font = `700 ${Math.round(11 * u)}px "Segoe UI", system-ui, sans-serif`; g.fillStyle = '#ffd99a'; g.textBaseline = 'top'; g.textAlign = 'left';
      g.fillText(`Semer la police : ${(DUREE_SEMER - this.semer).toFixed(1).replace('.', ',')} s`, bx, by + bh + 5 * u);
    }
    if (this.scenario === 1 && this.jauge > 0) {
      g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(bx, by, bw, bh);
      g.fillStyle = '#ff3b4e'; g.fillRect(bx, by, bw * this.jauge, bh);
      g.font = `700 ${Math.round(11 * u)}px "Segoe UI", system-ui, sans-serif`; g.fillStyle = '#ff9a9a'; g.textBaseline = 'top'; g.textAlign = 'left';
      g.fillText(`Arrestation : ${Math.round(this.jauge * 100)} %`, bx, by + bh + 5 * u);
    }
    // grand message final
    if (this.issue) {
      const a = MT.borne((t - this.tIssue) * 3, 0, 1);
      const echelle = 1 + (1 - MT.sortie3(a)) * 1.2;
      g.save();
      g.globalAlpha = a;
      g.translate(W / 2, H / 2);
      g.scale(echelle, echelle);
      const seme = this.issue === 'seme';
      g.rotate(seme ? 0 : -0.08);
      const titre = seme ? 'POLICE SEMÉE !' : 'ARRÊTÉ !';
      const sous = seme ? 'Le butin est sauf. Direction la planque.' : `Butin perdu : ${MT.formater(BUTIN)} $`;
      g.font = `400 ${Math.round(56 * u)}px Impact, "Arial Black", sans-serif`;
      const tw = g.measureText(titre).width;
      g.fillStyle = 'rgba(5,6,13,.75)';
      g.fillRect(-tw / 2 - 30 * u, -48 * u, tw + 60 * u, 104 * u);
      g.strokeStyle = seme ? '#3ee07f' : '#ff3b4e'; g.lineWidth = 4 * u;
      g.strokeRect(-tw / 2 - 30 * u, -48 * u, tw + 60 * u, 104 * u);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.shadowColor = seme ? '#3ee07f' : '#ff3b4e'; g.shadowBlur = 20 * u;
      g.fillStyle = seme ? '#c8ffdc' : '#ffd0d4';
      g.fillText(titre, 0, -12 * u);
      g.shadowBlur = 0;
      g.font = `700 ${Math.round(14 * u)}px "Segoe UI", system-ui, sans-serif`;
      g.fillStyle = seme ? '#9af0bd' : '#ff9a9a';
      g.fillText(sous, 0, 34 * u);
      g.restore();
    }
  };

  MT.initPoursuite = function () {
    const canvas = document.querySelector('.poursuite-canvas');
    if (!canvas) return;
    const p = new Poursuite(canvas);
    let attente = 0;
    window.addEventListener('resize', () => { clearTimeout(attente); attente = setTimeout(() => p.taille(), 150); });
    MT.animer((dt, s) => p.dessiner(MT.reduit ? dt * 0.6 : dt, s), canvas);
    MT.poursuite = p;
  };
})();
