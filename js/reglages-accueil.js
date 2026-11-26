/*
=====================================================================
  JS/REGLAGES-ACCUEIL.JS : LE PANNEAU DE RÉGLAGES EN DIRECT
=====================================================================
  S'affiche seulement si l'adresse se termine par ?reglages :
      http://localhost:8000/index.html?reglages
  Tu bouges les curseurs, l'animation change en direct. Quand ça te
  plaît, clique "Copier les réglages" et colle le résultat dans
  musique.js à la place de la rubrique "accueil" (de  accueil: {
  jusqu'à  },  inclus).
  Les visiteurs ne voient jamais ce panneau.
=====================================================================
*/

const CHAMPS_REGLAGES = [
  { titre: "Texte" },
  { cle: "mot", nom: "Mot dans la matière", type: "texte" },
  { cle: "legende", nom: "Texte sous l'animation", type: "texte" },
  { cle: "degrade", nom: "Caractères (sombre → clair)", type: "texte" },
  { cle: "quantiteMot", nom: "Quantité du mot", type: "curseur", min: 0, max: 0.9, pas: 0.01 },

  { titre: "Couleurs" },
  { cle: "fond", nom: "Fond", type: "couleur" },
  { cle: "ombre", nom: "Ombres", type: "couleur" },
  { cle: "lumiere", nom: "Lumière (et liens)", type: "couleur" },
  { cle: "reflet", nom: "Reflets", type: "couleur" },
  { cle: "halo", nom: "Halo lumineux", type: "curseur", min: 0, max: 1, pas: 0.05 },
  { cle: "brillance", nom: "Quantité de reflets", type: "curseur", min: 0, max: 2, pas: 0.05 },

  { titre: "Taille et position" },
  { cle: "tailleCaracteres", nom: "Taille des caractères (px)", type: "curseur", min: 6, max: 24, pas: 1 },
  { cle: "tailleMasse", nom: "Taille de la masse", type: "curseur", min: 0.4, max: 2, pas: 0.05 },
  { cle: "hauteur", nom: "Position verticale", type: "curseur", min: 0.2, max: 0.7, pas: 0.01 },

  { titre: "Mouvement" },
  { cle: "vitesse", nom: "Vitesse", type: "curseur", min: 0, max: 3, pas: 0.05 },
  { cle: "rotation", nom: "Rotation", type: "curseur", min: -1.5, max: 1.5, pas: 0.05 },
  { cle: "ondulation", nom: "Force des ondulations", type: "curseur", min: 0, max: 3, pas: 0.05 },
  { cle: "detail", nom: "Finesse des ondulations", type: "curseur", min: 0.3, max: 3, pas: 0.05 },
  { cle: "affaissement", nom: "Affaissement (mou)", type: "curseur", min: 0, max: 3, pas: 0.1 },

  { titre: "Gouttes et interaction" },
  { cle: "gouttes", nom: "Gouttes", type: "case" },
  { cle: "frequenceGouttes", nom: "Fréquence des gouttes", type: "curseur", min: 0.2, max: 4, pas: 0.1 },
  { cle: "gravite", nom: "Gravité", type: "curseur", min: 100, max: 1500, pas: 50 },
  { cle: "attraction", nom: "Attirance vers la souris", type: "curseur", min: 0, max: 2, pas: 0.05 },
  { cle: "eclaboussure", nom: "Lettres au clic", type: "curseur", min: 0, max: 100, pas: 1 },

  { titre: "Explosion (clic sur un lien)" },
  { cle: "explosion", nom: "Explosion avant de changer de page", type: "case" },
  { cle: "dureeExplosion", nom: "Durée (secondes)", type: "curseur", min: 0.6, max: 4, pas: 0.1 },
  { cle: "taches", nom: "Nombre de taches", type: "curseur", min: 0, max: 40, pas: 1 },
  { cle: "glissement", nom: "Taches qui glissent sur la page suivante", type: "case" },
  { cle: "dureeGlissement", nom: "Durée du glissement (s)", type: "curseur", min: 0.4, max: 4, pas: 0.1 },
];

function ouvrirReglages(anim, majLegende) {
  const P = anim.P;
  const panneau = document.createElement("aside");
  panneau.id = "reglages";

  let html = `<div class="reglages-haut"><b>Réglages de l'accueil</b>
    <button type="button" id="reglages-replier">–</button></div><div id="reglages-corps">`;
  for (const f of CHAMPS_REGLAGES) {
    if (f.titre) { html += `<h4>${f.titre}</h4>`; continue; }
    const id = "r-" + f.cle;
    if (f.type === "texte")
      html += `<label>${f.nom}<input type="text" id="${id}"></label>`;
    else if (f.type === "couleur")
      html += `<label class="ligne">${f.nom}<input type="color" id="${id}"></label>`;
    else if (f.type === "case")
      html += `<label class="ligne">${f.nom}<input type="checkbox" id="${id}"></label>`;
    else
      html += `<label>${f.nom} <span id="${id}-val"></span>
        <input type="range" id="${id}" min="${f.min}" max="${f.max}" step="${f.pas}"></label>`;
  }
  html += `<button type="button" id="reglages-tester">Tester l'explosion</button>
    <button type="button" id="reglages-copier">Copier les réglages</button>
    <button type="button" id="reglages-defaut">Valeurs par défaut</button>
    <textarea id="reglages-texte" readonly rows="8"></textarea>
    <p class="aide">Colle ce texte dans musique.js à la place de toute la rubrique <code>accueil: { ... },</code></p></div>`;
  panneau.innerHTML = html;
  document.body.appendChild(panneau);

  // Remplit les champs avec les valeurs actuelles et branche les changements
  function remplir() {
    for (const f of CHAMPS_REGLAGES) {
      if (!f.cle) continue;
      const el = document.getElementById("r-" + f.cle);
      if (f.type === "case") el.checked = !!P[f.cle];
      else el.value = P[f.cle];
      const val = document.getElementById("r-" + f.cle + "-val");
      if (val) val.textContent = P[f.cle];
    }
    texteExport();
  }
  for (const f of CHAMPS_REGLAGES) {
    if (!f.cle) continue;
    const el = document.getElementById("r-" + f.cle);
    el.addEventListener("input", () => {
      if (f.type === "case") P[f.cle] = el.checked;
      else if (f.type === "curseur") P[f.cle] = parseFloat(el.value);
      else P[f.cle] = el.value;
      const val = document.getElementById("r-" + f.cle + "-val");
      if (val) val.textContent = P[f.cle];
      anim.appliquer();
      majLegende();
      texteExport();
    });
  }

  // Le texte à coller dans musique.js
  function texteExport() {
    const lignes = CHAMPS_REGLAGES.filter((f) => f.cle).map((f) => {
      const v = P[f.cle];
      const valeur = typeof v === "string" ? JSON.stringify(v) : v;
      return `    ${f.cle}: ${valeur},`;
    });
    document.getElementById("reglages-texte").value = `  accueil: {\n${lignes.join("\n")}\n  },`;
  }

  document.getElementById("reglages-copier").addEventListener("click", async () => {
    const zone = document.getElementById("reglages-texte");
    try { await navigator.clipboard.writeText(zone.value); }
    catch { zone.select(); document.execCommand("copy"); }
    document.getElementById("reglages-copier").textContent = "Copié ✓";
    setTimeout(() => (document.getElementById("reglages-copier").textContent = "Copier les réglages"), 1500);
  });
  // Tester l'explosion sans changer de page : elle se rejoue puis tout revient
  document.getElementById("reglages-tester").addEventListener("click", () => {
    anim.exploser(() => setTimeout(anim.reinitialiser, 1200));
  });
  document.getElementById("reglages-defaut").addEventListener("click", () => {
    Object.assign(P, GLUANT_DEFAUT);
    anim.appliquer(); majLegende(); remplir();
  });
  document.getElementById("reglages-replier").addEventListener("click", (e) => {
    const corps = document.getElementById("reglages-corps");
    corps.classList.toggle("cache");
    e.target.textContent = corps.classList.contains("cache") ? "+" : "–";
  });

  remplir();
}
