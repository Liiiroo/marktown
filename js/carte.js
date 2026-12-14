/* MARKTOWN — carte interactive, fidèle au plan du jeu (carte.mjs, étapes 16b, 16c et 20a).
   Carré de 480 m (de −240 à 240), nord en haut. Place ronde de 68 m avec le casino (40 × 30 m) au centre,
   quatre axes, quatre bassins (de 10 à 160 m des axes), quatre quartiers en L avec leur rue à 200 m,
   leurs commerces, leur armurerie et leur planque. */
(function () {
  'use strict';
  const MT = window.MT;
  const NS = 'http://www.w3.org/2000/svg';

  const QUARTIERS = [
    { nom: 'Nord-Ouest', sx: -1, sz: -1, teinte: '#4a8cff' },
    { nom: 'Nord-Est', sx: 1, sz: -1, teinte: '#ff9a2e' },
    { nom: 'Sud-Ouest', sx: -1, sz: 1, teinte: '#3ee07f' },
    { nom: 'Sud-Est', sx: 1, sz: 1, teinte: '#b48cff' }
  ];
  const COMMERCES = [
    { id: 'superette', nom: 'Supérette', couleur: '#e0523f', bande: 'EO', position: 80, l: 12, butin: 1000,
      texte: 'La cible idéale pour débuter : peu de monde, un coffre vite vidé. Entre, maintiens E devant le coffre et file.' },
    { id: 'bijouterie', nom: 'Bijouterie', couleur: '#a874ff', bande: 'EO', position: 140, l: 12, butin: 2500,
      texte: 'La boutique la plus juteuse du quartier. Le coffre est lourd… et l\'alarme ne pardonne pas.' },
    { id: 'boulangerie', nom: 'Boulangerie', couleur: '#ffa53a', bande: 'NS', position: 140, l: 12, butin: 1500,
      texte: 'Une caisse bien garnie dès le matin. Un coffre de taille moyenne, à deux pas de la rue.' }
  ];

  function el(nom, attrs, parent) {
    const e = document.createElementNS(NS, nom);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  /** Rectangle décrit en (u, v) = distances aux axes, reporté dans le quart (sx, sz). */
  function rectUV(q, u0, u1, v0, v1) {
    const xa = q.sx * u0, xb = q.sx * u1, ya = q.sz * v0, yb = q.sz * v1;
    return { x: Math.min(xa, xb), y: Math.min(ya, yb), width: Math.abs(xb - xa), height: Math.abs(yb - ya) };
  }

  MT.initCarte = function () {
    const svg = document.querySelector('.carte-svg');
    if (!svg) return;
    const cadre = document.querySelector('.carte-cadre');
    const plateau = document.querySelector('.carte-plateau');
    const fiche = document.querySelector('.carte-fiche');
    const lieux = [];

    // ---------- définitions ----------
    const defs = el('defs', {}, svg);
    defs.innerHTML = `
      <linearGradient id="cEau" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0e3c5c"/><stop offset="1" stop-color="#071d30"/></linearGradient>
      <radialGradient id="cHaloCasino"><stop offset="0" stop-color="#ff4f9a" stop-opacity=".55"/><stop offset="1" stop-color="#ff4f9a" stop-opacity="0"/></radialGradient>
      <radialGradient id="cHaloPlanque"><stop offset="0" stop-color="#3ee07f" stop-opacity=".7"/><stop offset="1" stop-color="#3ee07f" stop-opacity="0"/></radialGradient>
      <pattern id="cHerbe" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#0e1c14"/><circle cx="2" cy="3" r=".6" fill="#16301f"/><circle cx="6" cy="6.5" r=".5" fill="#15291c"/></pattern>
      <filter id="cNeon" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="f"/><feMerge><feMergeNode in="f"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <clipPath id="cCarre"><rect x="-240" y="-240" width="480" height="480"/></clipPath>`;

    const fond = el('g', {}, svg);
    el('rect', { x: -262, y: -262, width: 524, height: 524, fill: '#06080c' }, fond);
    el('rect', { x: -240, y: -240, width: 480, height: 480, fill: 'url(#cHerbe)' }, fond);

    // ---------- bassins ----------
    const rPlace = 68, pres = 10, loin = 160;
    const coin = Math.sqrt(rPlace * rPlace - pres * pres);
    QUARTIERS.forEach((q, iq) => {
      const P = (u, v) => `${q.sx * u} ${q.sz * v}`;
      const balayage = q.sx * q.sz > 0 ? 1 : 0;
      const d = `M ${P(pres, loin)} L ${P(loin, loin)} L ${P(loin, pres)} L ${P(coin, pres)} A ${rPlace} ${rPlace} 0 0 ${balayage} ${P(pres, coin)} Z`;
      el('path', { d, fill: 'url(#cEau)', stroke: 'rgba(255,90,100,.55)', 'stroke-width': 1.2 }, fond);
      const clip = el('clipPath', { id: 'cBassin' + iq }, defs);
      el('path', { d }, clip);
      const vagues = el('g', { 'clip-path': `url(#cBassin${iq})` }, fond);
      for (let i = 0; i < 9; i++) {
        const v = pres + 12 + i * 16;
        el('line', { x1: q.sx * pres, y1: q.sz * v, x2: q.sx * loin, y2: q.sz * v, stroke: 'rgba(120,210,255,.18)', 'stroke-width': 0.8,
          'stroke-dasharray': '14 16', class: 'eau-reflet', style: `animation-delay:${-i * 0.7}s` }, vagues);
      }
    });

    // ---------- axes ----------
    const routes = el('g', {}, fond);
    const trottoir = '#1d2029', chaussee = '#10121a';
    el('rect', { x: -8, y: -240, width: 16, height: 480, fill: trottoir }, routes);
    el('rect', { x: -240, y: -8, width: 480, height: 16, fill: trottoir }, routes);
    el('rect', { x: -5, y: -252, width: 10, height: 504, fill: chaussee }, routes);
    el('rect', { x: -252, y: -5, width: 504, height: 10, fill: chaussee }, routes);
    el('line', { x1: 0, y1: -252, x2: 0, y2: 252, stroke: 'rgba(255,214,90,.35)', 'stroke-width': 0.6, 'stroke-dasharray': '5 5' }, routes);
    el('line', { x1: -252, y1: 0, x2: 252, y2: 0, stroke: 'rgba(255,214,90,.35)', 'stroke-width': 0.6, 'stroke-dasharray': '5 5' }, routes);
    for (const [x, y, w, h] of [[-5, -241.5, 10, 3], [-5, 238.5, 10, 3], [-241.5, -5, 3, 10], [238.5, -5, 3, 10]]) {
      el('rect', { x, y, width: w, height: h, fill: '#ff3b4e' }, routes);
    }

    // ---------- quartiers ----------
    for (const q of QUARTIERS) {
      const g = el('g', {}, fond);
      const R = (u0, u1, v0, v1, attrs) => el('rect', Object.assign(rectUV(q, u0, u1, v0, v1), attrs), g);
      // rue en L (chaussée de 8 m, trottoirs de 2,5 m)
      R(0, 206.5, 193.5, 206.5, { fill: trottoir });
      R(193.5, 206.5, 0, 206.5, { fill: trottoir });
      R(0, 204, 196, 204, { fill: chaussee });
      R(196, 204, 0, 204, { fill: chaussee });
      el('line', { x1: 0, y1: q.sz * 200, x2: q.sx * 200, y2: q.sz * 200, stroke: 'rgba(255,214,90,.25)', 'stroke-width': 0.5, 'stroke-dasharray': '4 4' }, g);
      el('line', { x1: q.sx * 200, y1: 0, x2: q.sx * 200, y2: q.sz * 200, stroke: 'rgba(255,214,90,.25)', 'stroke-width': 0.5, 'stroke-dasharray': '4 4' }, g);
      // arches au nom du quartier
      R(15, 17, 192, 208, { fill: q.teinte, opacity: 0.85 });
      R(192, 208, 15, 17, { fill: q.teinte, opacity: 0.85 });
      // arbres côté bassin
      for (const p of [24, 48, 72, 96, 120, 144]) {
        el('circle', { cx: q.sx * p, cy: q.sz * 189, r: 2.6, fill: '#1d5a33' }, g);
        el('circle', { cx: q.sx * 189, cy: q.sz * p, r: 2.6, fill: '#1d5a33' }, g);
      }
      // conteneurs dans la ruelle
      for (const p of [110, 170]) {
        R(p - 3, p + 3, 228, 230.5, { fill: p === 110 ? '#a2522a' : '#33688c' });
        R(228, 230.5, p - 3, p + 3, { fill: p === 110 ? '#33688c' : '#a2522a' });
      }
      // place du quartier : dalles, haies, établi, panneau
      R(168, 193.5, 168, 193.5, { fill: '#2a2631' });
      R(168, 169.5, 168, 193.5, { fill: '#1f5a31' });
      R(168, 193.5, 168, 169.5, { fill: '#1f5a31' });
      R(173, 177, 186, 188, { fill: '#8a6a3a' });
      R(172.5, 175.5, 172.5, 175.5, { fill: q.teinte });
      // bâtiments
      for (const c of COMMERCES) {
        const a = c.position - c.l / 2, b = c.position + c.l / 2;
        if (c.bande === 'EO') R(a, b, 208, 218, { fill: c.couleur, stroke: 'rgba(255,255,255,.5)', 'stroke-width': 0.6, filter: 'url(#cNeon)' });
        else R(208, 218, a, b, { fill: c.couleur, stroke: 'rgba(255,255,255,.5)', 'stroke-width': 0.6, filter: 'url(#cNeon)' });
      }
      R(208, 216, 75, 85, { fill: '#2b2b30', stroke: '#ff3b4e', 'stroke-width': 1, filter: 'url(#cNeon)' });
      // nom du quartier
      // nom du quartier, le long de sa rue (entre le bassin et la rangée d'arbres)
      const t = el('text', { x: q.sx * 104, y: q.sz * 176 + 4, 'text-anchor': 'middle', fill: q.teinte, 'font-family': 'Impact, "Arial Black", sans-serif',
        'font-size': 11, 'letter-spacing': 1.5, opacity: 0.95 }, g);
      t.textContent = q.nom.toUpperCase();
    }

    // ---------- place centrale et casino ----------
    const place = el('g', {}, fond);
    el('circle', { cx: 0, cy: 0, r: 68, fill: '#24212c' }, place);
    el('circle', { cx: 0, cy: 0, r: 50, fill: chaussee }, place);
    el('circle', { cx: 0, cy: 0, r: 43, fill: 'none', stroke: 'rgba(255,214,90,.3)', 'stroke-width': 0.5, 'stroke-dasharray': '4 4' }, place);
    el('circle', { cx: 0, cy: 0, r: 36, fill: '#2d2935' }, place);
    el('circle', { cx: 0, cy: 0, r: 33, fill: '#123a22' }, place);
    el('circle', { cx: 0, cy: 0, r: 60, fill: 'url(#cHaloCasino)', class: 'halo-casino' }, place);
    el('rect', { x: -2, y: -36, width: 4, height: 18, fill: '#3a3542' }, place);
    el('rect', { x: -36, y: -2, width: 16, height: 4, fill: '#3a3542' }, place);
    el('rect', { x: 20, y: -2, width: 16, height: 4, fill: '#3a3542' }, place);
    el('rect', { x: -12, y: 12, width: 24, height: 21.5, fill: '#3a3240' }, place);
    el('rect', { x: -3, y: 12, width: 6, height: 17, fill: '#b0101e' }, place);
    el('rect', { x: -20, y: -18, width: 40, height: 30, fill: '#5c0f1c', stroke: '#ffd65a', 'stroke-width': 1.4, filter: 'url(#cNeon)' }, place);
    el('rect', { x: -19, y: -16.5, width: 10, height: 19.5, fill: '#42195c', opacity: 0.9 }, place);
    el('circle', { cx: 0, cy: -7.5, r: 4.7, fill: '#0f5733', stroke: '#ffd65a', 'stroke-width': 0.5 }, place);
    el('rect', { x: 9, y: -16.5, width: 10, height: 19.5, fill: '#14285c', opacity: 0.9 }, place);
    const enseigne = el('text', { x: 0, y: 8.5, 'text-anchor': 'middle', fill: '#ffd65a', 'font-family': 'Georgia, serif', 'font-weight': 700, 'font-size': 6.5, 'letter-spacing': 0.8 }, place);
    enseigne.textContent = 'CASINO';
    el('rect', { x: -240, y: -240, width: 480, height: 480, fill: 'none', stroke: '#4a5060', 'stroke-width': 2.5 }, fond);

    // ---------- patrouilles (décor) ----------
    const patrouilles = el('g', {}, fond);
    const patrouille = (chemin, duree, delai) => {
      const c = el('circle', { r: 2.6, fill: '#ff3b4e' }, patrouilles);
      el('animate', { attributeName: 'fill', values: '#ff3b4e;#3b7bff;#ff3b4e', dur: '0.7s', repeatCount: 'indefinite' }, c);
      el('animateMotion', { path: chemin, dur: duree + 's', begin: delai + 's', repeatCount: 'indefinite', rotate: 'auto' }, c);
    };
    patrouille('M 2.5 -250 L 2.5 250', 26, 0);
    patrouille('M 250 2.5 L -250 2.5', 30, -8);
    patrouille('M 43 0 A 43 43 0 1 1 -43 0 A 43 43 0 1 1 43 0', 14, 0);

    // ---------- lieux interactifs ----------
    const couche = el('g', { class: 'lieux' }, svg);
    const ajouter = (l) => {
      const g = el('g', { class: 'lieu', 'data-type': l.type, tabindex: 0, role: 'button', 'aria-label': l.titre }, couche);
      el('circle', { cx: l.x, cy: l.y, r: l.r || 5, fill: 'none', stroke: l.couleur, 'stroke-width': 1.4, class: 'halo', style: `animation-delay:${-Math.random() * 2.4}s` }, g);
      // zone de clic plus large que le repère (confortable au doigt sur téléphone)
      el('circle', { cx: l.x, cy: l.y, r: Math.max((l.r || 5) * 2.2, 11), fill: 'transparent' }, g);
      el('circle', { cx: l.x, cy: l.y, r: (l.r || 5) * 0.55, fill: l.couleur, stroke: '#05060d', 'stroke-width': 1, class: 'coeur', filter: 'url(#cNeon)' }, g);
      l.g = g;
      lieux.push(l);
    };
    ajouter({ type: 'casino', x: 0, y: -3, r: 7.5, couleur: '#ffd65a', titre: 'Le casino', kicker: 'Centre-ville',
      texte: 'Le cœur illuminé de MARKTOWN, au milieu de la place ronde. Machines à sous, roulette européenne et blackjack : l\'argent de ta planque y change de mains. Entrée au sud, par le tapis rouge.',
      stat: '40 × 30 m · 3 jeux' });
    for (const q of QUARTIERS) {
      const N = q.nom;
      ajouter({ type: 'quartier', x: q.sx * 46, y: q.sz * 176, r: 5.5, couleur: q.teinte, titre: `Quartier ${N}`, kicker: 'Quartier',
        texte: 'Une rue en L qui relie deux grands axes, trois commerces, une armurerie et une petite place avec sa planque. Les arches à l\'entrée de la rue portent le nom du quartier.',
        stat: '3 commerces · 1 armurerie · 1 planque' });
      ajouter({ type: 'bassin', x: q.sx * 92, y: q.sz * 74, r: 5, couleur: '#40ebff', titre: `Bassin ${N}`, kicker: 'Bassin',
        texte: 'Eau profonde et barrière tout autour : impossible de passer. Les bassins obligent à fuir par les grands axes ou par les rues des quartiers.',
        stat: '150 × 150 m d\'eau' });
      for (const c of COMMERCES) {
        const u = c.bande === 'EO' ? c.position : 213, v = c.bande === 'EO' ? 213 : c.position;
        ajouter({ type: 'commerce', x: q.sx * u, y: q.sz * v, r: 5, couleur: c.couleur, titre: `${c.nom} · ${N}`, kicker: 'Commerce à braquer',
          texte: c.texte, stat: `Coffre : ${MT.formater(c.butin)} $` });
      }
      ajouter({ type: 'armurerie', x: q.sx * 212, y: q.sz * 80, r: 5, couleur: '#ff3b4e', titre: `Armurerie · ${N}`, kicker: 'Armurerie',
        texte: 'Glock ou AK : chaque arme s\'achète une seule fois, avec l\'argent de la planque, et reste à toi dans tous les quartiers.',
        stat: 'Glock 1 500 $ · AK 4 000 $' });
      ajouter({ type: 'planque', x: q.sx * 185, y: q.sz * 185, r: 5.5, couleur: '#3ee07f', titre: `Planque · ${N}`, kicker: 'Planque',
        texte: 'Dépose ton butin ici pour le mettre à l\'abri : l\'argent en planque est partagé par les quatre quartiers. L\'établi voisin vend le sac amélioré et les baskets.',
        stat: 'Sac 1 000 $ · Baskets 2 000 $' });
    }

    // ---------- fiche descriptive ----------
    let actif = null;
    function montrer(l) {
      if (actif && actif !== l) actif.g.classList.remove('actif');
      actif = l;
      l.g.classList.add('actif');
      fiche.style.setProperty('--c', l.couleur);
      fiche.querySelector('.fiche-type').textContent = l.kicker;
      fiche.querySelector('.fiche-titre').textContent = l.titre;
      fiche.querySelector('.fiche-texte').textContent = l.texte;
      fiche.querySelector('.fiche-stat').textContent = l.stat || '';
      fiche.classList.remove('visible');
      void fiche.offsetWidth;
      const bc = cadre.getBoundingClientRect(), bl = l.g.querySelector('.coeur').getBoundingClientRect();
      const fw = fiche.offsetWidth, fh = fiche.offsetHeight;
      const cx = bl.left + bl.width / 2 - bc.left, cy = bl.top + bl.height / 2 - bc.top;
      let x = MT.borne(cx - fw / 2, 6, bc.width - fw - 6);
      let y = cy - fh - 16;
      if (y < 6) y = cy + 18;
      fiche.style.left = x + 'px'; fiche.style.top = y + 'px';
      fiche.classList.add('visible');
      fiche.setAttribute('aria-hidden', 'false');
      MT.son.jouer('survol');
    }
    function cacher(l) {
      if (l && actif !== l) return;
      if (actif) actif.g.classList.remove('actif');
      actif = null;
      fiche.classList.remove('visible');
      fiche.setAttribute('aria-hidden', 'true');
    }
    for (const l of lieux) {
      l.g.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') montrer(l); });
      l.g.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') cacher(l); });
      l.g.addEventListener('focus', () => montrer(l));
      l.g.addEventListener('blur', () => cacher(l));
      l.g.addEventListener('click', (e) => { e.stopPropagation(); actif === l && e.pointerType !== 'mouse' ? cacher() : montrer(l); });
      l.g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); montrer(l); } if (e.key === 'Escape') cacher(); });
    }
    document.addEventListener('click', (e) => { if (!cadre.contains(e.target)) cacher(); });
    svg.addEventListener('click', () => cacher());

    // ---------- filtres ----------
    const filtres = document.querySelectorAll('.filtre');
    filtres.forEach((b) => b.addEventListener('click', () => {
      filtres.forEach((x) => x.classList.toggle('actif', x === b));
      svg.setAttribute('data-filtre', b.dataset.filtre);
      cacher();
      MT.son.jouer('clic');
    }));

    // ---------- inclinaison au survol ----------
    if (!MT.tactile) {
      cadre.addEventListener('pointermove', (e) => {
        const b = cadre.getBoundingClientRect();
        const x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5;
        plateau.style.setProperty('--cry', (x * 6).toFixed(2) + 'deg');
        plateau.style.setProperty('--crx', (-y * 6).toFixed(2) + 'deg');
      });
      cadre.addEventListener('pointerleave', () => { plateau.style.removeProperty('--cry'); plateau.style.removeProperty('--crx'); });
    }
    MT.carteLieux = lieux;
  };
})();
