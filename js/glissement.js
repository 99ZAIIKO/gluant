/*
=====================================================================
  JS/GLISSEMENT.JS : LA SUITE DE L'EXPLOSION
=====================================================================
  Quand on arrive sur une page depuis l'accueil, les taches gluantes
  qui recouvraient l'écran glissent vers le bas comme un rideau de
  matière visqueuse, avec des filaments qui pendent, et dévoilent la page.

  La page d'accueil transmet les taches au moment de l'explosion
  (dans la mémoire de l'onglet : sessionStorage). Si on arrive sur la
  page autrement (lien direct, menu...), il ne se passe rien.

  Réglages dans musique.js, rubrique "accueil" :
    glissement (true/false) et dureeGlissement (en secondes).
=====================================================================
*/

(function () {
  let etat;
  try {
    etat = JSON.parse(sessionStorage.getItem("gluant-transition"));
    sessionStorage.removeItem("gluant-transition");
  } catch (e) { etat = null; }
  const montrerPage = () => document.documentElement.classList.remove("gluant-arrivee");
  if (!etat || !etat.taches) { montrerPage(); return; }

  const R = etat.reglages;
  const canvas = document.createElement("canvas");
  canvas.id = "glissement";
  document.body.appendChild(canvas);
  const ctx = canvas.getContext("2d");

  const W = window.innerWidth, H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const taille = R.tailleCaracteres || 11;
  ctx.font = `bold ${taille}px Consolas, Menlo, "DejaVu Sans Mono", "Liberation Mono", monospace`;
  ctx.textBaseline = "top";
  const cw = ctx.measureText("M").width, ch = taille * 1.15;
  const cols = Math.ceil(W / cw), rows = Math.ceil(H / ch);

  // Si la fenêtre a changé de taille entre les deux pages, on adapte
  const fx = W / (etat.W || W), fy = H / (etat.H || H);
  // les taches glissent avec le rideau, certaines un peu moins vite (elles "collent")
  const taches = etat.taches.map((t) => ({ ...t, x: t.x * fx, y: t.y * fy, vitesse: 0.82 + Math.random() * 0.18 }));

  // Couleurs (dégradé ombre → lumière)
  const rgb = (hex) => {
    const n = parseInt(String(hex).replace("#", ""), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const NIVEAUX = 10, a = rgb(R.ombre), b = rgb(R.lumiere);
  const couleurs = [];
  for (let i = 0; i < NIVEAUX; i++) {
    const k = i / (NIVEAUX - 1);
    couleurs.push(`rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * k)).join(",")})`);
  }
  if (R.halo > 0) canvas.style.filter = `drop-shadow(0 0 ${Math.round(2 + R.halo * 3)}px rgba(${b.join(",")},${Math.min(1, R.halo)}))`;
  const mot = R.mot || " ";
  const degrade = R.degrade && R.degrade.length > 1 ? R.degrade : " .:;=+*xo%#&@";
  const seuilMot = 1 - (R.quantiteMot ?? 0.35);
  const duree = Math.max(0.4, R.dureeGlissement || 1.3);

  // Filaments : des endroits où la matière "accroche" et reste en arrière
  const filaments = Array.from({ length: 6 + Math.floor(W / 120) }, () => ({
    x: Math.random() * W, largeur: 3 + Math.random() * 9, retard: 0.12 + Math.random() * 0.4,
  }));
  const ph = Math.random() * 10;
  const retardMax = Math.max(...filaments.map((f) => f.retard));

  // Bord haut du rideau à la position x (le rideau descend, les filaments traînent)
  function bord(x, descente) {
    let retard = 0;
    for (const f of filaments) {
      const d = (x - f.x) / f.largeur;
      retard = Math.max(retard, f.retard * Math.exp(-d * d));
    }
    const vague = 14 * Math.sin(x * 0.013 + ph) + 8 * Math.sin(x * 0.041 + ph * 2);
    return descente * (1 - retard) + vague * Math.min(1, descente / 60) - 30;
  }

  const debut = performance.now();
  function image() {
    const e = (performance.now() - debut) / 1000;
    const p = Math.min(1, e / duree);
    // chute qui accélère (comme la gravité), assez loin pour que les filaments sortent aussi
    const descente = p * p * (H + 80) / (1 - retardMax);

    ctx.clearRect(0, 0, W, H);

    // 1. Le rideau sombre, avec son bord irrégulier
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, H + 10);
    for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, bord(x, descente));
    ctx.lineTo(W, H + 10);
    ctx.closePath();
    ctx.fillStyle = R.fond || "#000";
    ctx.fill();
    ctx.clip();

    // 2. Les taches, qui glissent et s'étirent vers le bas
    const tampons = new Array(NIVEAUX);
    const vide = " ".repeat(cols);
    for (let r = 0; r < rows; r++) {
      tampons.fill(null);
      const py = r * ch + ch / 2;
      for (const tc of taches) {
        const glisse = descente * tc.vitesse;
        const etire = 1 + (descente / H) * 0.8;          // la tache s'allonge en tombant
        const cy = tc.y + glisse;
        const dy = (py - cy) / etire;
        const coulure = tc.coulure + glisse * 0.3;
        if (dy < -tc.r * 1.4 || dy > tc.r * 1.4 + coulure) continue;
        const c0 = Math.max(0, Math.floor((tc.x - tc.r * 1.4) / cw));
        const c1 = Math.min(cols - 1, Math.ceil((tc.x + tc.r * 1.4) / cw));
        for (let c = c0; c <= c1; c++) {
          const px = c * cw + cw / 2, dx = px - tc.x;
          const ang = Math.atan2(dy, dx);
          const bordT = tc.r * (1 + 0.22 * Math.sin(5 * ang + tc.ph) + 0.12 * Math.sin(11 * ang + tc.ph * 2));
          let dist = Math.hypot(dx, dy) / Math.max(1, bordT);
          if (dist > 1) {
            let dedans = false;
            for (const g of tc.coulures || []) {
              const gx = tc.x + g.x * tc.r;
              if (Math.abs(px - gx) < cw * g.l && dy > 0 && dy < tc.r * 0.8 + coulure * g.v) { dedans = true; dist = 0.85; }
            }
            if (!dedans) continue;
          }
          const lum = Math.min(1, 0.15 + 0.75 * (1 - dist) + 0.25 * (-(dx + dy) / Math.max(1, bordT * 2)));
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
    ctx.restore();

    // 3. Le bord du rideau, souligné de caractères brillants (comme un ménisque de liquide)
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw / 2, y = bord(x, descente);
      if (y > H || y < -ch * 2) continue;
      for (let k = 0; k < 2; k++) {
        ctx.fillStyle = couleurs[NIVEAUX - 1 - k * 3];
        ctx.fillText(k === 0 ? mot[c % mot.length] : degrade[Math.max(1, degrade.length - 4)], c * cw, y + k * ch);
      }
    }

    if (e === 0 || p > 0) montrerPage();
    if (p < 1) requestAnimationFrame(image);
    else canvas.remove();
  }
  image();
})();
