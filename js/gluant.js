/*
=====================================================================
  JS/GLUANT.JS : L'ANIMATION ASCII DE LA PAGE D'ACCUEIL
=====================================================================
  Une masse visqueuse en 3D, dessinée avec des caractères, qui ondule,
  laisse couler des gouttes et s'étire vers la souris (ou le doigt).
  Clic / toucher = éclaboussure de lettres.

  ➜ Les RÉGLAGES ne se changent pas ici mais dans musique.js,
    rubrique "accueil". Pour les régler en direct avec des curseurs,
    ouvre la page d'accueil avec ?reglages à la fin de l'adresse :
        http://localhost:8000/index.html?reglages

  Style inspiré de github.com/edwardjones7/ascii-art (licence MIT).
=====================================================================
*/

// Valeurs par défaut (utilisées si un réglage manque dans musique.js)
const GLUANT_DEFAUT = {
  mot: "gluant",
  legende: "> gluant",
  fond: "#000000",
  ombre: "#144610",
  lumiere: "#8cff5a",
  reflet: "#ebffdc",
  halo: 0.55,
  tailleCaracteres: 11,
  tailleMasse: 1,
  hauteur: 0.38,
  vitesse: 1,
  rotation: 0.25,
  ondulation: 1,
  detail: 1,
  affaissement: 1,
  quantiteMot: 0.35,
  brillance: 1,
  degrade: " .:;=+*xo%#&@",
  gouttes: true,
  frequenceGouttes: 1,
  attraction: 1,
  eclaboussure: 26,
  gravite: 600,
  explosion: true,
  dureeExplosion: 1.5,
  taches: 16,
  glissement: true,
  dureeGlissement: 1.3,
};

function lancerGluant(canvas, reglages) {
  // P = les réglages actuels (modifiables en direct par le panneau)
  const P = Object.assign({}, GLUANT_DEFAUT, reglages || {});
  const ctx = canvas.getContext("2d");
  let W, H, dpr, cw, ch, cols, rows, S, cx, cy, police;
  let couleurs = [], couleurReflet = "";
  const NIVEAUX = 10;

  // Couleur "#rrggbb" → [r, g, b]
  const rgb = (hex) => {
    const h = String(hex).replace("#", "");
    const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };

  // Recalcule tout ce qui dépend des réglages (couleurs, tailles...)
  function appliquer() {
    const a = rgb(P.ombre), b = rgb(P.lumiere);
    couleurs = [];
    for (let i = 0; i < NIVEAUX; i++) {
      const k = i / (NIVEAUX - 1);
      couleurs.push(`rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(",")})`);
    }
    couleurReflet = `rgb(${rgb(P.reflet).join(",")})`;
    const l = rgb(P.lumiere);
    canvas.style.filter = P.halo > 0
      ? `drop-shadow(0 0 ${Math.round(2 + P.halo * 3)}px rgba(${l.join(",")},${Math.min(1, P.halo)}))`
      : "none";
    document.body.style.background = P.fond;
    document.body.style.setProperty("--gluant-lumiere", P.lumiere);
    redimensionner();
  }

  function redimensionner() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    police = `bold ${P.tailleCaracteres}px Consolas, Menlo, "DejaVu Sans Mono", "Liberation Mono", monospace`;
    ctx.font = police;
    ctx.textBaseline = "top";
    cw = ctx.measureText("M").width;
    ch = P.tailleCaracteres * 1.15;
    cols = Math.ceil(W / cw); rows = Math.ceil(H / ch);
    S = Math.min(W, H) * (W < 600 ? 0.33 : 0.24) * P.tailleMasse;
    cx = W / 2; cy = H * P.hauteur;
  }
  window.addEventListener("resize", redimensionner);

  // ---- Souris / doigt ----
  const souris = { x: 0, y: 0, actif: false, force: 0 };
  const surPanneau = (e) => e.target.closest && e.target.closest("#reglages, a");
  function bouger(px, py) { souris.x = (px - cx) / S; souris.y = (py - cy) / S; souris.actif = true; }
  window.addEventListener("pointermove", (e) => { if (!surPanneau(e)) bouger(e.clientX, e.clientY); });
  window.addEventListener("pointerleave", () => (souris.actif = false));
  window.addEventListener("pointerdown", (e) => {
    if (surPanneau(e)) return;
    bouger(e.clientX, e.clientY);
    eclabousser(e.clientX, e.clientY);
  });
  window.addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") souris.actif = false; });

  // ---- La forme : une sphère déformée ----
  // Union "douce" : deux formes qui fusionnent comme du liquide
  function smin(a, b, k) {
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - h * h * k * 0.25;
  }

  let t = 0, rot = 0;
  // Explosion (quand on clique sur un lien) : gonflement puis éclatement
  let gonfle = 0;            // 0 = normal, 1 = gonflée au maximum
  let cachee = false;        // la masse a éclaté
  let explosion = null;      // { debut, suite, eclate }
  let taches = [];           // les taches projetées sur l'écran
  let cellules = [];         // les caractères dessinés à la dernière image
  const gouttes = [
    { phase: 0.0, x: -0.25, vitesse: 0.11 },
    { phase: 0.55, x: 0.3, vitesse: 0.09 },
  ];
  const lobe = { x: 0, y: 0, r: 0 };

  function distance(x, y, z) {
    const c = Math.cos(rot), s = Math.sin(rot);
    const qx = c * x + s * z, qz = -s * x + c * z;
    const f = P.detail;
    const ond = P.ondulation * (1 + 3 * gonfle) * (
        0.10 * Math.sin(3.1 * f * qx + t * 1.3) * Math.sin(2.7 * f * y + t * 1.1) * Math.sin(3.3 * f * qz + t * 0.9)
      + 0.05 * Math.sin(5.0 * f * y - t * 2.0 + 2.0 * f * qx)
      + 0.03 * Math.sin(7.0 * f * qz + t * 1.7));
    const yy = y * (y > 0 ? 1 - 0.08 * P.affaissement : 1 + 0.05 * P.affaissement);
    let d = Math.sqrt(x * x + yy * yy + z * z) - (1.0 + 0.35 * gonfle) - ond;

    if (P.gouttes) {
      for (const g of gouttes) {
        if (g.phase < 0.85) {
          const p = g.phase / 0.85;
          const gy = 0.75 + p * 0.95, r = 0.28 - p * 0.1;
          const dx = x - g.x, dy = y - gy;
          const dg = Math.sqrt(dx * dx + dy * dy * 0.8 + z * z) - r;
          d = smin(d, dg, 0.45 - p * 0.15);
        }
      }
    }
    if (lobe.r > 0.01) {
      const dx = x - lobe.x, dy = y - lobe.y;
      d = smin(d, Math.sqrt(dx * dx + dy * dy + z * z) - lobe.r, 0.6);
    }
    return d;
  }

  // ---- Particules (gouttes détachées, éclaboussures) ----
  const particules = [];
  function goutteTombe(xm, ym) {
    particules.push({ x: cx + xm * S, y: cy + ym * S, vx: 0, vy: 40, vie: 1, car: "o", trace: true });
  }
  function eclabousser(px, py) {
    const mot = P.mot || "*";
    for (let i = 0; i < P.eclaboussure; i++) {
      const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 260;
      particules.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, vie: 1, car: mot[i % mot.length], trace: false });
    }
  }

  // ---- Lumière ----
  let Lx = -0.45, Ly = -0.75, Lz = -0.9;
  { const n = Math.hypot(Lx, Ly, Lz); Lx /= n; Ly /= n; Lz /= n; }
  let Hx = Lx, Hy = Ly, Hz = Lz - 1;
  { const n = Math.hypot(Hx, Hy, Hz); Hx /= n; Hy /= n; Hz /= n; }

  // ---- Rendu ----
  function dessiner() {
    ctx.clearRect(0, 0, W, H);
    ctx.font = police;
    const mot = P.mot || " ";
    const degrade = P.degrade && P.degrade.length > 1 ? P.degrade : GLUANT_DEFAUT.degrade;
    const seuilMot = 1 - P.quantiteMot;
    const seuilReflet = 1 - 0.3 * P.brillance;
    const lignes = Array.from({ length: NIVEAUX + 1 }, () => new Array(rows));
    const vide = " ".repeat(cols);
    const tampons = new Array(NIVEAUX + 1);
    const borne = 2.3;
    cellules = [];
    const decalageMot = Math.floor(t * 3);

    for (let r = 0; r < rows && !cachee; r++) {
      const y = (r * ch + ch / 2 - cy) / S;
      if (Math.abs(y) > borne) continue;
      tampons.fill(null);
      for (let c = 0; c < cols; c++) {
        const x = (c * cw + cw / 2 - cx) / S;
        if (x * x + y * y > borne * borne) continue;

        // lancer de rayon jusqu'à la surface
        let z = -2.2, touche = false;
        for (let i = 0; i < 28; i++) {
          const d = distance(x, y, z);
          if (d < 0.004) { touche = true; break; }
          z += d * 0.75;
          if (z > 2.2) break;
        }
        if (!touche) continue;

        const e = 0.01, d0 = distance(x, y, z);
        let nx = distance(x + e, y, z) - d0, ny = distance(x, y + e, z) - d0, nz = distance(x, y, z + e) - d0;
        const nn = Math.hypot(nx, ny, nz) || 1; nx /= nn; ny /= nn; nz /= nn;

        const diffus = Math.max(0, nx * Lx + ny * Ly + nz * Lz);
        const reflet = Math.pow(Math.max(0, nx * Hx + ny * Hy + nz * Hz), 40);
        const b = Math.min(1, 0.12 + 0.8 * diffus);

        let car, niveau;
        if (P.brillance > 0 && reflet > seuilReflet) { car = "@"; niveau = NIVEAUX; }
        else {
          niveau = Math.min(NIVEAUX - 1, Math.floor(b * NIVEAUX));
          if (b > seuilMot) car = mot[(c + r * 3 + decalageMot) % mot.length];
          else car = degrade[1 + Math.min(degrade.length - 2, Math.floor(b * (degrade.length - 1)))];
        }
        if (!tampons[niveau]) tampons[niveau] = vide.split("");
        tampons[niveau][c] = car;
        cellules.push(c, r, niveau, car);
      }
      for (let n = 0; n <= NIVEAUX; n++) if (tampons[n]) lignes[n][r] = tampons[n].join("");
    }

    for (let n = 0; n <= NIVEAUX; n++) {
      ctx.fillStyle = n === NIVEAUX ? couleurReflet : couleurs[n];
      const L = lignes[n];
      for (let r = 0; r < rows; r++) if (L[r]) ctx.fillText(L[r], 0, r * ch);
    }

    if (taches.length) dessinerTaches(mot, degrade, seuilMot);

    ctx.fillStyle = couleurs[NIVEAUX - 2];
    for (const p of particules) {
      if (p.niveau !== undefined) ctx.fillStyle = couleurs[p.niveau];
      ctx.globalAlpha = Math.max(0, p.vie);
      if (p.trace) for (let k = 1; k <= 3; k++) ctx.fillText(k === 3 ? "." : ":", p.x, p.y - k * ch * 0.8);
      ctx.fillText(p.car, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- Taches projetées sur l'écran (explosion) ----
  // Chaque tache est une flaque aux bords irréguliers qui grandit vite,
  // avec des coulures qui descendent ensuite.
  function dessinerTaches(mot, degrade, seuilMot) {
    const maintenant = performance.now() / 1000;
    const tampons = Array.from({ length: NIVEAUX }, () => null);
    const vide = " ".repeat(cols);
    for (let r = 0; r < rows; r++) {
      tampons.fill(null);
      const py = r * ch + ch / 2;
      for (const tc of taches) {
        const age = maintenant - tc.debut;
        if (age < 0) continue;
        const k = Math.min(1, age / 0.28);
        const rayon = tc.rmax * (1 - Math.pow(1 - k, 3));
        const coulure = Math.max(0, age - 0.25) * tc.vCoulure;
        const dy = py - tc.y;
        if (dy < -rayon * 1.4 || dy > rayon * 1.4 + coulure) continue;
        const c0 = Math.max(0, Math.floor((tc.x - rayon * 1.4) / cw));
        const c1 = Math.min(cols - 1, Math.ceil((tc.x + rayon * 1.4) / cw));
        for (let c = c0; c <= c1; c++) {
          const px = c * cw + cw / 2, dx = px - tc.x;
          const a = Math.atan2(dy, dx);
          const bord = rayon * (1 + 0.22 * Math.sin(5 * a + tc.ph) + 0.12 * Math.sin(11 * a + tc.ph * 2));
          let dist = Math.hypot(dx, dy) / Math.max(1, bord);
          // coulures : fines traînées verticales sous la tache
          if (dist > 1) {
            let dedans = false;
            for (const g of tc.coulures) {
              const gx = tc.x + g.x * rayon;
              if (Math.abs(px - gx) < cw * g.l && dy > 0 && dy < rayon * 0.8 + coulure * g.v) { dedans = true; dist = 0.85; }
            }
            if (!dedans) continue;
          }
          // éclairage : plus clair au centre et en haut à gauche
          const lum = Math.min(1, 0.15 + 0.75 * (1 - dist) + 0.25 * (-(dx + dy) / Math.max(1, bord * 2)));
          const niveau = Math.max(0, Math.min(NIVEAUX - 1, Math.floor(lum * NIVEAUX)));
          const car = lum > seuilMot
            ? mot[(c + r * 3) % mot.length]
            : degrade[1 + Math.min(degrade.length - 2, Math.floor(Math.max(0, lum) * (degrade.length - 1)))];
          if (!tampons[niveau]) tampons[niveau] = vide.split("");
          tampons[niveau][c] = car;
        }
      }
      for (let n = 0; n < NIVEAUX; n++) {
        if (!tampons[n]) continue;
        ctx.fillStyle = couleurs[n];
        ctx.fillText(tampons[n].join(""), 0, r * ch);
      }
    }
  }

  // Fait éclater la masse : les caractères volent partout et laissent
  // des taches sur tout l'écran.
  function eclater() {
    cachee = true;
    const maintenant = performance.now() / 1000;
    // chaque caractère de la masse devient une particule projetée
    const n = cellules.length / 4;
    const pas = Math.max(1, Math.floor(n / 2500));
    for (let i = 0; i < n; i += pas) {
      const c = cellules[i * 4], r = cellules[i * 4 + 1];
      const px = c * cw, py = r * ch;
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1;
      const v = 500 + Math.random() * 1400;
      particules.push({
        x: px, y: py, vx: (dx / d) * v + (Math.random() - 0.5) * 300, vy: (dy / d) * v - 150 + (Math.random() - 0.5) * 300,
        vie: 1.6, car: cellules[i * 4 + 3], niveau: cellules[i * 4 + 2], trace: false, frein: 2 + Math.random() * 4,
      });
    }
    // les taches, réparties sur tout l'écran
    const nb = Math.max(1, Math.round(P.taches));
    const grand = Math.max(W, H);
    for (let i = 0; i < nb; i++) {
      // répartition en grille un peu aléatoire pour couvrir l'écran
      const gx = (i % 4 + Math.random()) / 4, gy = (Math.floor(i / 4) % 4 + Math.random()) / 4;
      const tache = {
        x: gx * W, y: gy * H,
        rmax: grand * (0.06 + Math.random() * 0.12),
        ph: Math.random() * 10,
        debut: maintenant + 0.04 + Math.random() * 0.35,
        vCoulure: 60 + Math.random() * 160,
        coulures: Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => ({
          x: (Math.random() - 0.5) * 1.4, l: 0.6 + Math.random() * 1.2, v: 0.5 + Math.random(),
        })),
      };
      taches.push(tache);
    }
    // une grosse tache au centre, là où était la masse
    taches.push({ x: cx, y: cy, rmax: S * 1.5, ph: 1, debut: maintenant, vCoulure: 120,
      coulures: [{ x: -0.4, l: 1.5, v: 1.2 }, { x: 0.2, l: 1, v: 0.8 }, { x: 0.5, l: 1.3, v: 1 }] });
  }

  // Déclenche l'explosion, puis appelle "suite" (par ex. changer de page)
  function exploser(suite) {
    if (explosion) return;
    explosion = { debut: performance.now() / 1000, suite, eclate: false, fini: false };
  }

  // État des taches, pour que la page suivante les fasse glisser (js/glissement.js)
  function etatTaches() {
    const maintenant = performance.now() / 1000;
    return {
      W, H,
      taches: taches.map((tc) => ({
        x: tc.x, y: tc.y, r: tc.rmax, ph: tc.ph, coulures: tc.coulures,
        coulure: Math.max(0, maintenant - tc.debut - 0.25) * tc.vCoulure,
      })),
      reglages: {
        mot: P.mot, degrade: P.degrade, quantiteMot: P.quantiteMot, fond: P.fond,
        ombre: P.ombre, lumiere: P.lumiere, halo: P.halo,
        tailleCaracteres: P.tailleCaracteres, glissement: P.glissement, dureeGlissement: P.dureeGlissement,
      },
    };
  }

  // Remet tout à zéro (retour en arrière dans le navigateur, test)
  function reinitialiser() {
    explosion = null; cachee = false; gonfle = 0; taches = []; particules.length = 0;
  }
  window.addEventListener("pageshow", (e) => { if (e.persisted) reinitialiser(); });

  // ---- Animation ----
  let avant = performance.now();
  function boucle(maintenant) {
    const dt = Math.min(0.05, (maintenant - avant) / 1000);
    avant = maintenant;
    t += dt * P.vitesse;
    rot += dt * P.rotation;

    for (const g of gouttes) {
      g.phase += dt * g.vitesse * P.vitesse * P.frequenceGouttes;
      if (g.phase >= 0.85 && !g.tombee) { if (P.gouttes) goutteTombe(g.x, 1.75); g.tombee = true; }
      if (g.phase >= 1) { g.phase = 0; g.tombee = false; g.x = (Math.random() - 0.5) * 0.9; }
    }

    const dist = Math.hypot(souris.x, souris.y);
    const cible = P.attraction > 0 && souris.actif && dist > 0.6 && dist < 3 ? 1 : 0;
    souris.force += (cible - souris.force) * Math.min(1, dt * 3);
    if (dist > 0.001) {
      const portee = Math.min(dist, 1.55);
      lobe.x += ((souris.x / dist) * portee * 0.85 - lobe.x) * Math.min(1, dt * 2.5);
      lobe.y += ((souris.y / dist) * portee * 0.85 - lobe.y) * Math.min(1, dt * 2.5);
    }
    lobe.r = 0.38 * souris.force * P.attraction;

    for (const p of particules) {
      p.vy += P.gravite * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vie -= dt * (p.trace ? 0.35 : 0.6);
    }
    for (let i = particules.length - 1; i >= 0; i--)
      if (particules[i].vie <= 0 || particules[i].y > H + 20) particules.splice(i, 1);

    // explosion en cours ?
    if (explosion) {
      const e = performance.now() / 1000 - explosion.debut;
      const D = Math.max(0.5, P.dureeExplosion);
      const tGonfle = D * 0.22;
      if (!explosion.eclate) {
        gonfle = Math.min(1, e / tGonfle);
        if (e >= tGonfle) { explosion.eclate = true; gonfle = 0; eclater(); }
      }
      if (e >= D && !explosion.fini) {
        explosion.fini = true;
        if (explosion.suite) explosion.suite();
      }
    }
    // les particules de l'explosion ralentissent puis collent à l'écran
    for (const p of particules) if (p.frein) { p.vx *= Math.exp(-p.frein * dt); p.vy *= Math.exp(-p.frein * dt); p.vy -= P.gravite * dt * 0.85; }

    dessiner();
    requestAnimationFrame(boucle);
  }

  appliquer();
  requestAnimationFrame(boucle);

  // Le panneau de réglages utilise ces deux fonctions
  return { P, appliquer, exploser, reinitialiser, etatTaches };
}
