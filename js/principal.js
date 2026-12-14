/* MARKTOWN — script principal : écran de chargement, accueil animé, navigation, révélations au défilement,
   effets de survol, musique, maquette du launcher, et démarrage de toutes les sections. */
(function () {
  'use strict';
  const MT = window.MT;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const body = document.body;
  const bMusique = $('.bouton-musique');

  // ---------- Son : un seul interrupteur pour la musique et les effets ----------
  function reglerSon(actif) {
    MT.son.actif = actif;
    if (actif) {
      MT.son.contexte();
      MT.musique.demarrer();
    } else if (MT.musique.joue) {
      MT.musique.arreter();
    }
    bMusique.setAttribute('aria-pressed', String(actif));
    bMusique.title = actif ? 'Couper la musique et les sons' : 'Activer la musique et les sons';
    bMusique.querySelector('.bouton-musique-texte').textContent = actif ? 'Musique on' : 'Musique';
    MT.ecrire('son', actif);
  }
  bMusique.addEventListener('click', () => reglerSon(!MT.son.actif));
  document.addEventListener('visibilitychange', () => {
    const ctx = MT.son.ctx;
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (MT.son.actif) ctx.resume();
  });

  // ---------- Écran de chargement (coffre-fort) ----------
  function chargeur() {
    const ecran = $('#chargeur');
    const progres = $('.cadran-progres', ecran);
    const pourcent = $('.cadran-pourcent', ecran);
    const molette = $('.cadran-molette', ecran);
    const logo = $('.chargeur-logo-plein', ecran);
    const etat = $('.chargeur-etat', ecran);
    const graduations = $('.cadran-graduations', ecran);
    const NS = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      const long = i % 5 === 0;
      const l = document.createElementNS(NS, 'line');
      const r0 = long ? 56 : 61, r1 = 68;
      l.setAttribute('x1', 100 + r0 * Math.sin(a)); l.setAttribute('y1', 100 - r0 * Math.cos(a));
      l.setAttribute('x2', 100 + r1 * Math.sin(a)); l.setAttribute('y2', 100 - r1 * Math.cos(a));
      l.setAttribute('stroke', long ? '#ffd65a' : 'rgba(255,255,255,.35)');
      l.setAttribute('stroke-width', long ? 2.4 : 1.2);
      l.setAttribute('stroke-linecap', 'round');
      graduations.appendChild(l);
    }
    const MESSAGES = [[0, 'Allumage des néons…'], [26, 'Remplissage des coffres…'], [52, 'Briefing de la police…'], [78, 'Mélange des cartes…']];
    const DUREE_MIN = MT.reduit ? 0.6 : 2.1;
    const t0 = performance.now();
    let charge = document.readyState === 'complete', affiche = 0, fini = false;
    window.addEventListener('load', () => { charge = true; });
    setTimeout(() => { charge = true; }, 6000); // ne jamais bloquer l'entrée

    const boucle = () => {
      const s = (performance.now() - t0) / 1000;
      // progression simulée qui attend la fin du chargement réel pour atteindre 100 %
      let cible = Math.min(1, s / DUREE_MIN);
      cible = MT.sortie3(cible) * (charge ? 100 : 92);
      affiche += (cible - affiche) * 0.18;
      if (charge && s >= DUREE_MIN && affiche > 99.4) affiche = 100;
      const p = Math.round(affiche);
      progres.setAttribute('stroke-dasharray', `${affiche.toFixed(1)} 100`);
      pourcent.textContent = p;
      logo.style.setProperty('--p', affiche.toFixed(1) + '%');
      molette.style.transform = `rotate(${(affiche * 5.4 - Math.sin(s * 3) * 4).toFixed(1)}deg)`;
      const msg = MESSAGES.filter(([seuil]) => p >= seuil).pop();
      if (msg && etat.textContent !== msg[1] && p < 100) etat.textContent = msg[1];
      if (p >= 100 && !fini) {
        fini = true;
        etat.textContent = 'Coffre ouvert. Bienvenue à MARKTOWN.';
        ecran.classList.add('pret');
        const prefere = MT.lire('son', true);
        setTimeout(() => $(`[data-entrer="${prefere ? 'son' : 'muet'}"]`, ecran).focus({ preventScroll: true }), 300);
        return;
      }
      requestAnimationFrame(boucle);
    };
    requestAnimationFrame(boucle);

    function entrer(avecSon) {
      if (ecran.classList.contains('ouvert')) return;
      reglerSon(avecSon);
      MT.son.jouer('entree');
      ecran.classList.add('ouvert');
      window.scrollTo(0, 0);
      setTimeout(() => {
        body.classList.remove('en-chargement');
        body.classList.add('demarre');
        if (MT.heroVille) MT.heroVille.redimensionner();
      }, 380);
      setTimeout(() => { ecran.classList.add('fini'); ecran.setAttribute('aria-hidden', 'true'); }, 1500);
    }
    $$('[data-entrer]', ecran).forEach((b) => b.addEventListener('click', () => entrer(b.dataset.entrer === 'son')));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && ecran.classList.contains('pret')) entrer(false);
    });
  }

  // ---------- Accueil : la ville animée ----------
  function accueil() {
    const hero = $('.hero');
    const canvas = $('.hero-ville', hero);
    const boutons = $('.hero-boutons', hero);
    const contenu = $('.hero-contenu', hero);
    // hauteur occupée par le logo, le slogan et les boutons (le casino se place en dessous)
    const limite = () => {
      let y = boutons.offsetHeight, el = boutons;
      while (el && el !== hero) { y += el.offsetTop; el = el.offsetParent; }
      return y + 18;
    };
    const ville = new MT.Ville(canvas, { limite });
    MT.heroVille = ville;
    MT.animer((dt) => ville.dessiner(dt), hero);
    let lW = canvas.clientWidth, lH = canvas.clientHeight, minuteur = 0;
    window.addEventListener('resize', () => {
      clearTimeout(minuteur);
      minuteur = setTimeout(() => {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (w !== lW || Math.abs(h - lH) > 80) { lW = w; lH = h; ville.redimensionner(); }
      }, 180);
    });
    if (!MT.tactile) {
      window.addEventListener('pointermove', (e) => {
        if (window.scrollY > hero.offsetHeight) return;
        ville.viser(e.clientX / window.innerWidth * 2 - 1, e.clientY / window.innerHeight * 2 - 1);
      }, { passive: true });
    }
    return (y) => {
      const h = hero.offsetHeight;
      if (y > h * 1.1) return;
      const s = MT.borne(y / h, 0, 1);
      ville.defiler(s);
      if (!MT.reduit) {
        contenu.style.transform = `translateY(${(y * 0.32).toFixed(1)}px)`;
        contenu.style.opacity = String(MT.borne(1 - s * 1.5, 0, 1));
      }
    };
  }

  // ---------- Navigation ----------
  function navigation() {
    const nav = $('.nav');
    const burger = $('.nav-burger');
    const menu = $('.menu-mobile');
    const liens = $$('.nav-liens a[data-section]');
    function basculerMenu(ouvrir) {
      menu.classList.toggle('ouvert', ouvrir);
      menu.setAttribute('aria-hidden', String(!ouvrir));
      burger.setAttribute('aria-expanded', String(ouvrir));
      burger.setAttribute('aria-label', ouvrir ? 'Fermer le menu' : 'Ouvrir le menu');
      body.style.overflow = ouvrir ? 'hidden' : '';
    }
    burger.addEventListener('click', () => basculerMenu(!menu.classList.contains('ouvert')));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('ouvert')) basculerMenu(false); });

    // défilement doux vers les ancres, en tenant compte de la barre de navigation
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      const cible = id ? document.getElementById(id) : null;
      if (!cible) return;
      e.preventDefault();
      if (menu.classList.contains('ouvert')) basculerMenu(false);
      const y = id === 'accueil' ? 0 : cible.getBoundingClientRect().top + window.scrollY - 58;
      window.scrollTo({ top: y, behavior: MT.reduit ? 'auto' : 'smooth' });
      MT.son.jouer('whoosh');
      if (history.replaceState) history.replaceState(null, '', '#' + id);
    });

    // lien actif selon la section visible
    if ('IntersectionObserver' in window) {
      const obs = new IntersectionObserver((entrees) => {
        for (const e of entrees) {
          if (!e.isIntersecting) continue;
          liens.forEach((l) => l.classList.toggle('actif', l.dataset.section === e.target.id));
        }
      }, { rootMargin: '-45% 0px -50% 0px' });
      $$('main > section').forEach((s) => obs.observe(s));
    }
    return (y) => {
      nav.classList.toggle('compacte', y > 40);
      if (y < window.innerHeight * 0.5) liens.forEach((l) => l.classList.remove('actif'));
    };
  }

  // ---------- Titres découpés en lettres ----------
  function decouper() {
    $$('[data-decoupe]').forEach((titre) => {
      const texte = titre.textContent.trim();
      titre.setAttribute('aria-label', texte);
      titre.textContent = '';
      let i = 0;
      texte.split(/\s+/).forEach((mot, k, mots) => {
        const m = document.createElement('span');
        m.className = 'mot';
        m.setAttribute('aria-hidden', 'true');
        for (const c of mot) {
          const l = document.createElement('span');
          l.className = 'l';
          l.style.setProperty('--i', i++);
          l.textContent = c;
          m.appendChild(l);
        }
        titre.appendChild(m);
        if (k < mots.length - 1) titre.appendChild(document.createTextNode(' '));
      });
    });
  }

  // ---------- Révélations au défilement et compteurs ----------
  function revelations() {
    const elements = $$('.revele');
    elements.forEach((el) => {
      const freres = Array.from(el.parentElement.children).filter((x) => x.classList.contains('revele'));
      if (freres.length > 1) el.style.setProperty('--delai', (freres.indexOf(el) * 0.09).toFixed(2) + 's');
    });
    const compter = (b) => {
      const cible = Number(b.dataset.compteur);
      const t0 = performance.now(), duree = MT.reduit ? 1 : 1700;
      const pas = () => {
        const t = Math.min(1, (performance.now() - t0) / duree);
        b.textContent = MT.formater(cible * MT.sortie3(t));
        if (t < 1) requestAnimationFrame(pas);
      };
      pas();
    };
    if (!('IntersectionObserver' in window)) { elements.forEach((el) => el.classList.add('visible')); return; }
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('visible');
        $$('[data-compteur]', e.target).forEach(compter);
        obs.unobserve(e.target);
      }
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    elements.forEach((el) => obs.observe(el));
  }

  // ---------- Parallaxe ----------
  function parallaxe() {
    const elements = $$('[data-parallaxe]');
    return () => {
      if (MT.reduit) return;
      const vh = window.innerHeight;
      for (const el of elements) {
        const b = el.parentElement.getBoundingClientRect();
        if (b.bottom < -200 || b.top > vh + 200) continue;
        const k = Number(el.dataset.parallaxe) || 0.1;
        el.style.transform = `translate3d(0, ${((b.top + b.height / 2 - vh / 2) * -k).toFixed(1)}px, 0)`;
      }
    };
  }

  // ---------- Effets de survol : inclinaison, boutons magnétiques, curseur, éclats ----------
  function effets() {
    if (!MT.tactile) {
      $$('[data-inclinaison]').forEach((c) => {
        c.addEventListener('pointermove', (e) => {
          const b = c.getBoundingClientRect();
          const x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
          c.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
          c.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
          c.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
          c.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
        });
        c.addEventListener('pointerleave', () => { ['--rx', '--ry', '--gx', '--gy'].forEach((p) => c.style.removeProperty(p)); });
      });
      $$('.magnetique').forEach((b) => {
        b.addEventListener('pointermove', (e) => {
          const r = b.getBoundingClientRect();
          b.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
          b.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px');
        });
        b.addEventListener('pointerleave', () => { b.style.removeProperty('--mx'); b.style.removeProperty('--my'); });
      });
    }

    // curseur personnalisé (souris uniquement)
    const curseur = $('.curseur');
    if (window.matchMedia('(pointer: fine)').matches && curseur) {
      const point = $('.curseur-point', curseur), anneau = $('.curseur-anneau', curseur);
      let x = -100, y = -100, ax = -100, ay = -100;
      const CIBLES = 'a, button, [data-inclinaison], .lieu, .levier, .filtre';
      window.addEventListener('pointermove', (e) => {
        x = e.clientX; y = e.clientY;
        point.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
        curseur.classList.toggle('survol', !!(e.target.closest && e.target.closest(CIBLES)));
      }, { passive: true });
      window.addEventListener('pointerdown', () => curseur.classList.add('appui'));
      window.addEventListener('pointerup', () => curseur.classList.remove('appui'));
      document.addEventListener('mouseleave', () => { x = y = ax = ay = -100; });
      MT.animer((dt) => {
        const k = 1 - Math.pow(0.0001, dt);
        ax += (x - ax) * k; ay += (y - ay) * k;
        anneau.style.transform = `translate(${ax.toFixed(1)}px, ${ay.toFixed(1)}px) translate(-50%, -50%)`;
      });
    }

    // éclats de jetons au clic sur les boutons
    const COULEURS = ['#ffd65a', '#ff38b8', '#40ebff', '#ff3b4e', '#3ee07f'];
    document.addEventListener('click', (e) => {
      const b = e.target.closest('.bouton, .m-bouton, .filtre, .levier');
      if (!b || b.disabled) return;
      MT.son.jouer('clic');
      if (MT.reduit || !e.clientX) return;
      for (let i = 0; i < 9; i++) {
        const el = document.createElement('i');
        el.className = 'eclat';
        const a = Math.random() * Math.PI * 2, d = MT.alea(40, 90);
        el.style.left = e.clientX + 'px';
        el.style.top = e.clientY + 'px';
        el.style.setProperty('--dx', (Math.cos(a) * d).toFixed(0) + 'px');
        el.style.setProperty('--dy', (Math.sin(a) * d - 20).toFixed(0) + 'px');
        el.style.setProperty('--rot', MT.aleaEntier(-360, 360) + 'deg');
        el.style.background = COULEURS[i % COULEURS.length];
        body.appendChild(el);
        setTimeout(() => el.remove(), 850);
      }
    });

    // boutons « Bientôt disponible »
    $$('[data-bientot]').forEach((b) => b.addEventListener('click', () => MT.toast(b.dataset.bientot)));
  }

  // ---------- GameBall : galerie de captures et informations de téléchargement ----------
  function gameball() {
    const galerie = $('[data-gb-galerie]');
    if (galerie) {
      const grand = $('[data-gb-grand]', galerie), legende = $('[data-gb-legende]', galerie);
      const boutons = $$('[data-gb-src]', galerie);
      let index = 0, auto = true;
      const montrer = (i) => {
        index = (i + boutons.length) % boutons.length;
        const b = boutons[index];
        boutons.forEach((x) => x.classList.toggle('actif', x === b));
        grand.classList.add('change');
        setTimeout(() => { grand.src = b.dataset.gbSrc; legende.textContent = b.dataset.gbTexte; grand.alt = b.dataset.gbTexte; grand.classList.remove('change'); }, 180);
      };
      boutons.forEach((b, i) => b.addEventListener('click', () => { auto = false; montrer(i); }));
      setInterval(() => { if (auto && !document.hidden && galerie.getBoundingClientRect().top < innerHeight) montrer(index + 1); }, 6000);
    }
    const info = () => {
      const t = window.GAMEBALL_TELECHARGEMENT;
      if (!t) return;
      const mo = (t.taille / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
      $$('[data-gb-info]').forEach((p) => { p.textContent = 'Version ' + t.version + ' · ' + mo + ' Mo · Windows 10 et 11'; });
    };
    info();
    window.addEventListener('gameball-telechargement', info);
    window.addEventListener('load', info); // telecharger/version.js est chargé avant l'évènement « load »
  }

  // ---------- Ancienne maquette du launcher (conservée si elle revient dans la page) ----------
  function launcher() {
    const canvas = $('.maquette-ville');
    if (!canvas) return;
    let ville = null;
    // sur téléphone, le texte passe sous l'image : le casino peut alors être centré
    const centreCasino = () => (canvas.clientWidth < 520 ? 0.5 : canvas.clientWidth < 700 ? 0.77 : 0.72);
    const creer = () => {
      if (canvas.clientWidth < 10) return;
      if (!ville) ville = new MT.Ville(canvas, { mini: true, casinoX: centreCasino(), pluie: false, parallaxe: false });
      else { ville.o.casinoX = centreCasino(); ville.redimensionner(); }
    };
    creer();
    let minuteur = 0;
    window.addEventListener('resize', () => { clearTimeout(minuteur); minuteur = setTimeout(creer, 200); });
    const barre = $('.maquette-progres i'), texte = $('.maquette-pourcent'), bouton = $('.maquette-jouer');
    let p = 0, pause = 0;
    MT.animer((dt) => {
      if (!ville) creer();
      if (ville) ville.dessiner(dt);
      if (pause > 0) {
        pause -= dt;
        if (pause <= 0) { p = 0; bouton.textContent = 'Installer'; }
        return;
      }
      p = Math.min(100, p + dt * (8 + 10 * Math.abs(Math.sin(p * 0.07))));
      barre.style.setProperty('--p', p.toFixed(1) + '%');
      texte.textContent = Math.floor(p) + ' %';
      if (p > 0 && bouton.textContent === 'Installer') bouton.textContent = 'Installation';
      if (p >= 100) { bouton.textContent = 'Jouer'; texte.textContent = 'Prêt'; pause = 2.6; }
    }, canvas);
  }

  // ---------- Démarrage ----------
  function essayer(nom, fn) {
    try { fn(); } catch (err) { console.error(`[MARKTOWN] ${nom} :`, err); }
  }
  let surDefilement = [];
  essayer('chargeur', chargeur);
  essayer('titres', decouper);
  essayer('accueil', () => surDefilement.push(accueil()));
  essayer('navigation', () => surDefilement.push(navigation()));
  essayer('parallaxe', () => surDefilement.push(parallaxe()));
  essayer('révélations', revelations);
  essayer('effets', effets);
  essayer('coffre', MT.initCoffre);
  essayer('poursuite', MT.initPoursuite);
  essayer('machine à sous', MT.initMachine);
  essayer('roulette', MT.initRoulette);
  essayer('blackjack', MT.initBlackjack);
  essayer('décor du casino', MT.initDecorCasino);
  essayer('carte', MT.initCarte);
  essayer('launcher', launcher);
  essayer('gameball', gameball);

  // barre de progression et effets liés au défilement (une fois par image)
  surDefilement = surDefilement.filter(Boolean);
  const barre = $('.progression-page');
  let attente = false;
  const majDefilement = () => {
    attente = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    barre.style.setProperty('--p', max > 0 ? (y / max).toFixed(4) : '0');
    for (const f of surDefilement) f(y);
  };
  window.addEventListener('scroll', () => { if (!attente) { attente = true; requestAnimationFrame(majDefilement); } }, { passive: true });
  window.addEventListener('resize', majDefilement);
  majDefilement();
})();
