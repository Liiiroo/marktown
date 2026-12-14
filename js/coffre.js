/* MARKTOWN — section « Pille la ville » : coffre-fort en 3D qui s'ouvre et billets qui s'envolent. */
(function () {
  'use strict';
  const MT = window.MT;
  const TAU = Math.PI * 2;

  /** Gerbe de billets en 3D (perspective simple) dans un canvas. */
  function Gerbe(canvas) {
    this.canvas = canvas;
    this.g = canvas.getContext('2d');
    this.billets = [];
    this.taille();
  }
  Gerbe.prototype.taille = function () {
    const t = MT.ajusterCanvas(this.canvas, 2);
    this.W = t.w; this.H = t.h; this.r = t.r;
  };
  /** Lance n billets depuis (ox, oy) (fractions du canvas), vers l'avant et vers le haut. */
  Gerbe.prototype.lancer = function (n, ox, oy, force) {
    const f = force || 1;
    for (let i = 0; i < n; i++) {
      this.billets.push({
        x: (ox - 0.5) * this.W + MT.alea(-20, 20), y: (oy - 0.5) * this.H + MT.alea(-20, 20), z: MT.alea(-40, 40),
        vx: MT.alea(-260, 260) * f, vy: MT.alea(-620, -260) * f, vz: MT.alea(80, 520) * f,
        rx: Math.random() * TAU, rz: Math.random() * TAU, vrx: MT.alea(-9, 9), vrz: MT.alea(-5, 5),
        retard: i * 0.012, vie: MT.alea(3.4, 5)
      });
    }
  };
  Gerbe.prototype.actif = function () { return this.billets.length > 0; };
  Gerbe.prototype.dessiner = function (dt) {
    const g = this.g;
    g.setTransform(this.r, 0, 0, this.r, 0, 0);
    g.clearRect(0, 0, this.W, this.H);
    if (!this.billets.length) return;
    const spr = MT.spriteBillet();
    const focale = 700;
    this.billets.sort((a, b) => a.z - b.z);
    for (let i = this.billets.length - 1; i >= 0; i--) {
      const b = this.billets[i];
      if (b.retard > 0) { b.retard -= dt; continue; }
      b.vie -= dt;
      b.vy += 520 * dt;
      const frein = 1 - Math.min(1, dt * 1.6);
      b.vx *= frein; b.vz *= frein;
      if (b.vy > 140) b.vy = 140 + (b.vy - 140) * frein;
      b.x += (b.vx + Math.sin(b.rx * 0.7) * 40) * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      b.rx += b.vrx * dt; b.rz += b.vrz * dt;
      const p = focale / (focale - b.z);
      const sx = this.W / 2 + b.x * p, sy = this.H / 2 + b.y * p;
      if (b.vie <= 0 || sy > this.H + 80) { this.billets.splice(i, 1); continue; }
      const w = 64 * p, h = 30 * p, f = Math.cos(b.rx);
      g.save();
      g.globalAlpha = Math.min(1, b.vie) * (0.8 + 0.2 * Math.abs(f)) * MT.borne((this.H - 20 - sy) / (this.H * 0.22), 0, 1);
      g.translate(sx, sy); g.rotate(b.rz); g.scale(1, Math.max(0.06, Math.abs(f)));
      g.drawImage(spr, -w / 2, -h / 2, w, h);
      if (f < 0) { g.fillStyle = 'rgba(15,50,25,.4)'; g.fillRect(-w / 2, -h / 2, w, h); }
      g.restore();
    }
  };
  MT.Gerbe = Gerbe;

  MT.initCoffre = function () {
    const zone = document.querySelector('.coffre-zone');
    if (!zone) return;
    const scene = zone.querySelector('.coffre-scene');
    const coffre = zone.querySelector('.coffre');
    const bouton = zone.querySelector('.coffre-bouton');
    const texteBouton = bouton.querySelector('.bouton-texte');
    const gain = zone.querySelector('.coffre-gain');
    const gainValeur = gain.querySelector('b');
    const gerbe = new Gerbe(zone.querySelector('.coffre-billets'));
    const BUTINS = [2500, 1500, 1000];
    let ouvert = false, occupe = false, minuteurs = [], nCasse = 0;

    const plus = (fn, ms) => minuteurs.push(setTimeout(fn, ms));
    function compter(cible) {
      const debut = performance.now();
      const pas = () => {
        const t = Math.min(1, (performance.now() - debut) / 1300);
        gainValeur.textContent = '+' + MT.formater(cible * MT.sortie3(t)) + ' $';
        if (t < 1) requestAnimationFrame(pas);
      };
      pas();
    }
    function ouvrir() {
      if (occupe) return;
      occupe = true;
      const butin = BUTINS[nCasse % BUTINS.length];
      nCasse++;
      coffre.classList.remove('ferme-vite');
      coffre.classList.add('ouvert');
      MT.son.jouer('coffre');
      plus(() => {
        gerbe.taille();
        gerbe.lancer(MT.petitEcran() ? 34 : 60, 0.5, 0.56, 1);
        MT.son.jouer('piece', 10);
        gain.classList.add('visible');
        compter(butin);
      }, 2350);
      plus(() => gerbe.lancer(MT.petitEcran() ? 14 : 24, 0.5, 0.56, 0.8), 2900);
      plus(() => { ouvert = true; occupe = false; texteBouton.textContent = 'Refermer le coffre'; }, 3300);
    }
    function fermer() {
      if (occupe) return;
      coffre.classList.add('ferme-vite');
      coffre.classList.remove('ouvert');
      gain.classList.remove('visible');
      ouvert = false;
      texteBouton.textContent = 'Braquer un autre coffre';
    }
    bouton.addEventListener('click', () => { ouvert ? fermer() : ouvrir(); });

    // ouverture automatique la première fois que le coffre est bien visible
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((e) => {
        if (e[0].isIntersecting && e[0].intersectionRatio > 0.55) { obs.disconnect(); setTimeout(ouvrir, 400); }
      }, { threshold: [0.55] });
      obs.observe(scene);
    }

    // inclinaison du coffre selon la souris
    if (!MT.tactile) {
      scene.addEventListener('pointermove', (e) => {
        const b = scene.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        scene.style.setProperty('--ry', (-24 + x * 22).toFixed(1) + 'deg');
        scene.style.setProperty('--rx', (-9 - y * 14).toFixed(1) + 'deg');
      });
      scene.addEventListener('pointerleave', () => { scene.style.removeProperty('--ry'); scene.style.removeProperty('--rx'); });
    }
    window.addEventListener('resize', () => gerbe.taille());
    MT.animer((dt) => { if (gerbe.actif() || gerbe._sale) { gerbe.dessiner(dt); gerbe._sale = gerbe.actif(); } }, scene);
  };
})();
