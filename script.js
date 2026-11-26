/*
=====================================================================
  SCRIPT.JS : CONSTRUIT LES PAGES À PARTIR DE MUSIQUE.JS
=====================================================================
  Tu n'as normalement pas besoin de modifier ce fichier :
  pour changer le contenu du site, modifie musique.js.

  Ce fichier sert à toutes les pages. Il regarde la classe du <body>
  pour savoir quoi construire :
    - <body class="accueil">       index.html (animation ASCII)
    - <body class="page musique">  musique.html
    - <body class="page visuels">  visuels.html
    - <body class="page apropos">  apropos.html
    - <body class="album">         album.html (un album)

  Sommaire :
    1. Outils communs (couleurs, police, copier le lien, voile)
    2. Pages du site (menu, pied de page, accueil, musique...)
    3. Page d'album (tracklist, lecteur, nuage 3D, téléchargement)
    4. Création du .zip de téléchargement
=====================================================================
*/


// =================================================================
//  1. OUTILS COMMUNS
// =================================================================

// Raccourci pour trouver un élément par son id
const $ = (id) => document.getElementById(id);

// Applique les couleurs : elles remplacent les variables du CSS (--fond, etc.)
function appliquerCouleurs(couleurs) {
  for (const [nom, valeur] of Object.entries(couleurs || {})) {
    if (valeur) document.documentElement.style.setProperty("--" + nom, valeur);
  }
}

// Charge la police choisie dans musique.js
function appliquerPolice(fichier) {
  if (!fichier) return;
  const style = document.createElement("style");
  style.textContent = `@font-face { font-family: "police-site"; src: url("${fichier}"); }`;
  document.head.appendChild(style);
}

// Copie l'adresse de la page dans le presse-papiers
function copierLien() {
  const lien = window.location.href;
  const ok = () => alert("Adresse de la page copiée dans le presse-papiers !");
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(lien).then(ok, () => prompt("Copie ce lien :", lien));
  } else {
    // Ancienne méthode, pour les navigateurs qui ne permettent pas la précédente
    const champ = document.body.appendChild(document.createElement("input"));
    champ.value = lien;
    champ.select();
    document.execCommand("copy");
    champ.remove();
    ok();
  }
}

// Échappe un texte pour l'insérer sans risque dans le HTML
function texte(t) {
  const div = document.createElement("div");
  div.textContent = t == null ? "" : t;
  return div.innerHTML.replace(/"/g, "&quot;");
}

// Clic sur le voile = tout refermer
function brancherVoile(enPlus) {
  const voile = $("voile");
  if (!voile) return;
  voile.addEventListener("click", () => {
    voile.classList.add("cache");
    document.querySelectorAll(".popup").forEach((p) => p.classList.add("cache"));
    if (enPlus) enPlus();
  });
}

// Liste de liens (réseaux, soutien) : n'affiche que ceux qui ont un lien
function liensRemplis(liste) {
  return (liste || []).filter((l) => l.lien && l.lien.trim() !== "");
}


// =================================================================
//  2. PAGES DU SITE (accueil, musique, visuels, à propos)
// =================================================================

// Le menu en haut de page, avec la page actuelle mise en évidence
function construireMenu() {
  const actuelle = window.location.pathname.split("/").pop() || "index.html";
  $("menu-site").innerHTML =
    `<a href="index.html" class="menu-nom">${texte(SITE.artiste)}</a>` +
    `<div class="menu-liens">` +
    (SITE.menu || [])
      .map((m) => `<a href="${texte(m.page)}"${m.page === actuelle ? ' class="actif"' : ""}>${texte(m.nom)}</a>`)
      .join("") +
    `</div>`;
}

// Le pied de page : réseaux, soutien, partager
function construirePied() {
  const reseaux = liensRemplis(SITE.reseaux);
  const soutien = liensRemplis(SITE.soutien);
  const lien = (l) => `<a href="${texte(l.lien)}" target="_blank" rel="noopener">${texte(l.nom)}</a>`;
  $("pied").innerHTML =
    (reseaux.length ? `<p>${reseaux.map(lien).join(" · ")}</p>` : "") +
    (soutien.length ? `<p>Me soutenir : ${soutien.map(lien).join(" · ")}</p>` : "") +
    `<p><a href="#" id="partager">Partager cette page</a></p>`;
  $("partager").addEventListener("click", (e) => {
    e.preventDefault();
    copierLien();
  });
}

// Accueil : l'animation ASCII + les liens vers les autres pages
function construireAccueil() {
  document.title = SITE.artiste;
  const reglages = SITE.accueil || {};

  // Les liens vers les autres pages (tirés du menu)
  $("portes").innerHTML = (SITE.menu || [])
    .filter((m) => m.page !== "index.html")
    .map((m) => `<a href="${texte(m.page)}">${texte(m.nom.toLowerCase())}</a>`)
    .join("");

  // Lancement de l'animation (js/gluant.js)
  const anim = lancerGluant($("ascii"), reglages);
  const majLegende = () => ($("legende").textContent = anim.P.legende || "");
  majLegende();

  // Clic sur un lien : la masse explose et éclabousse l'écran, puis on change de page
  document.querySelectorAll("#portes a").forEach((lien) =>
    lien.addEventListener("click", (e) => {
      if (!anim.P.explosion || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      anim.exploser(() => {
        // on transmet les taches à la page suivante, qui les fera glisser vers le bas
        if (anim.P.glissement) {
          try { sessionStorage.setItem("gluant-transition", JSON.stringify(anim.etatTaches())); } catch (err) {}
        }
        window.location.href = lien.href;
      });
    })
  );

  // Panneau de réglages si l'adresse se termine par ?reglages
  if (new URLSearchParams(window.location.search).has("reglages")) ouvrirReglages(anim, majLegende);
}

// Musique : la liste des albums + les artistes amis
function construireMusique() {
  document.title = "Musique · " + SITE.artiste;
  $("albums").innerHTML = SITE.albums
    .map((a) => `
      <section class="album-vignette">
        <a href="album.html?id=${encodeURIComponent(a.id)}">
          <img src="${texte(a.dossier + a.pochette)}" class="pochette" alt="${texte(a.titre)}">
        </a>
        <div>
          <h3>${texte(a.titre)}</h3>
          ${texte(a.date)}
        </div>
      </section>`)
    .join("");

  if (SITE.amis && SITE.amis.length) {
    $("liste-amis").innerHTML = SITE.amis
      .map((a) => `<p><a href="${texte(a.lien)}" target="_blank" rel="noopener">${texte(a.nom)}</a><br>${texte(a.texte)}</p>`)
      .join("");
  } else {
    $("amis").remove();
  }
}

// Visuels et À propos : seulement le titre de l'onglet pour l'instant
function construireVisuels() {
  document.title = "Visuels · " + SITE.artiste;
}
function construireApropos() {
  document.title = "À propos · " + SITE.artiste;
}


// =================================================================
//  3. PAGE D'ALBUM
// =================================================================

function construireAlbum() {
  // Quel album ? On lit l'id dans l'adresse : album.html?id=pourquoi
  const id = new URLSearchParams(window.location.search).get("id");
  const album = SITE.albums.find((a) => a.id === id);
  if (!album) {
    // Album inconnu : retour à la page Musique
    window.location.replace("musique.html");
    return;
  }

  // Couleurs du site, puis celles de l'album par-dessus
  appliquerCouleurs(SITE.couleurs);
  appliquerCouleurs(album.couleurs);
  appliquerPolice(SITE.police);
  document.title = album.titre + " · " + SITE.artiste;

  // Pochette, titre, artiste, date, description
  const pochette = album.dossier + album.pochette;
  $("pochette").src = pochette;
  $("pochette-grande").src = pochette;
  $("titre").textContent = album.titre;
  $("artiste").textContent = SITE.artiste;
  $("date").textContent = album.date;
  if (album.description) $("description").textContent = album.description;

  // Tracklist : un bloc par morceau.
  // Les classes "amplitude-..." et data-amplitude-song-index sont lues
  // par la bibliothèque Amplitude (titre, bouton play, barre de progression).
  $("morceaux").innerHTML = album.morceaux
    .map((m, i) => `
      <div class="morceau">
        <div class="morceau-infos">
          <div class="morceau-ligne">
            <p class="morceau-titre">
              <span>${i + 1}. </span>
              <span data-amplitude-song-info="name" data-amplitude-song-index="${i}"></span>
            </p>
            <p class="morceau-duree">
              <span class="duree" data-index="${i}"></span>
            </p>
          </div>
          <progress class="amplitude-song-played-progress" data-amplitude-song-index="${i}"></progress>
        </div>
        <div class="bouton amplitude-play-pause" data-amplitude-song-index="${i}"></div>
      </div>`)
    .join("");

  // Images du nuage 3D : placées (cachées) dans la page,
  // puis récupérées par js/canvas.js grâce à la classe "to-place"
  $("images-nuage").innerHTML = (album.images || [])
    .map((img) => `<img src="${texte(album.dossier + "images/" + img)}" class="to-place" alt="">`)
    .join("");

  // Démarrage du lecteur audio
  Amplitude.init({
    // Raccourcis clavier : flèches gauche/droite = précédent/suivant, espace = play/pause
    bindings: { 37: "prev", 39: "next", 32: "play_pause" },
    songs: album.morceaux.map((m) => ({
      name: m.titre,
      artist: SITE.artiste,
      url: album.dossier + m.fichier,
    })),
  });

  // Durée de chaque morceau, lue directement dans les MP3
  album.morceaux.forEach((m, i) => {
    const audio = new Audio();
    audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", () => {
      const d = Math.round(audio.duration);
      const minutes = String(Math.floor(d / 60)).padStart(2, "0");
      const secondes = String(d % 60).padStart(2, "0");
      $("morceaux").querySelector(`.duree[data-index="${i}"]`).textContent = minutes + ":" + secondes;
    });
    audio.src = album.dossier + m.fichier;
  });

  // Barres de progression cliquables (pour avancer dans un morceau).
  // On les entoure d'une zone plus grande, plus facile à toucher sur téléphone.
  document.querySelectorAll("#morceaux .amplitude-song-played-progress").forEach((barre, i) => {
    const zone = document.createElement("div");
    zone.className = "zone-progression";
    barre.before(zone);
    zone.appendChild(barre);
    zone.addEventListener("click", (e) => {
      if (Amplitude.getActiveIndex() === i) {
        const r = zone.getBoundingClientRect();
        Amplitude.setSongPlayedPercentage(((e.clientX - r.left) / r.width) * 100);
      }
    });
  });
  $("progression-lecteur").addEventListener("click", function (e) {
    const r = this.getBoundingClientRect();
    Amplitude.setSongPlayedPercentage(((e.clientX - r.left) / r.width) * 100);
  });

  // Menu : partager, télécharger
  document.querySelectorAll(".bouton-partager").forEach((b) => b.addEventListener("click", copierLien));
  document.querySelectorAll(".bouton-telecharger").forEach((b) =>
    b.addEventListener("click", () => telechargerAlbum(album, b))
  );

  // Zoom sur la pochette
  $("pochette").addEventListener("click", () => {
    $("pochette-grande").classList.remove("cache");
    $("voile").classList.remove("cache");
  });
  brancherVoile(() => $("pochette-grande").classList.add("cache"));

  // Téléphone : flèche pour dérouler/replier la tracklist
  $("derouler").addEventListener("click", () => {
    $("morceaux").classList.toggle("deroule");
    $("derouler").classList.toggle("retourne");
  });

  // Téléphone : quand on lance un morceau, on descend vers le nuage 3D,
  // et la flèche en bas à droite permet de remonter
  document.querySelectorAll("#morceaux .amplitude-play-pause").forEach((b) =>
    b.addEventListener("click", () => $("canvas").scrollIntoView({ behavior: "smooth", block: "start" }))
  );
  $("remonter").addEventListener("click", () =>
    $("page").scrollIntoView({ behavior: "smooth", block: "start" })
  );
}


// =================================================================
//  4. TÉLÉCHARGEMENT DE L'ALBUM EN .ZIP
//  Le zip est fabriqué directement dans le navigateur à partir des MP3,
//  donc il est toujours à jour, sans rien préparer.
// =================================================================

async function telechargerAlbum(album, bouton) {
  if (bouton.classList.contains("en-cours")) return;
  bouton.classList.add("en-cours");
  try {
    const fichiers = [];
    for (const m of album.morceaux) {
      const rep = await fetch(album.dossier + m.fichier);
      if (!rep.ok) throw new Error("Fichier introuvable : " + m.fichier);
      fichiers.push({ nom: m.fichier, donnees: new Uint8Array(await rep.arrayBuffer()) });
    }
    const zip = creerZip(fichiers);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(zip);
    a.download = album.id + ".zip";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } catch (err) {
    alert("Le téléchargement n'a pas marché : " + err.message);
  } finally {
    bouton.classList.remove("en-cours");
  }
}

// Fabrique un fichier .zip (sans compression : les MP3 sont déjà compressés)
function creerZip(fichiers) {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  const crc32 = (d) => {
    let c = 0xffffffff;
    for (let i = 0; i < d.length; i++) c = table[(c ^ d[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const enc = new TextEncoder();
  const morceaux = [], central = [];
  let position = 0;

  for (const f of fichiers) {
    const nom = enc.encode(f.nom), crc = crc32(f.donnees), taille = f.donnees.length;
    const entete = new DataView(new ArrayBuffer(30));
    entete.setUint32(0, 0x04034b50, true);
    entete.setUint16(4, 20, true);
    entete.setUint16(6, 0x0800, true); // noms en UTF-8
    entete.setUint32(14, crc, true);
    entete.setUint32(18, taille, true);
    entete.setUint32(22, taille, true);
    entete.setUint16(26, nom.length, true);
    morceaux.push(entete, nom, f.donnees);

    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true);
    c.setUint16(4, 20, true);
    c.setUint16(6, 20, true);
    c.setUint16(8, 0x0800, true);
    c.setUint32(16, crc, true);
    c.setUint32(20, taille, true);
    c.setUint32(24, taille, true);
    c.setUint16(28, nom.length, true);
    c.setUint32(42, position, true);
    central.push(c, nom);

    position += 30 + nom.length + taille;
  }

  const tailleCentral = central.reduce((t, p) => t + p.byteLength, 0);
  const fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true);
  fin.setUint16(8, fichiers.length, true);
  fin.setUint16(10, fichiers.length, true);
  fin.setUint32(12, tailleCentral, true);
  fin.setUint32(16, position, true);

  return new Blob([...morceaux, ...central, fin], { type: "application/zip" });
}


// =================================================================
//  DÉMARRAGE : on construit la bonne page
// =================================================================

// Pages du site : couleurs, police, menu et pied de page communs
if (document.body.classList.contains("page")) {
  appliquerCouleurs(SITE.couleurs);
  appliquerPolice(SITE.police);
  construireMenu();
  construirePied();
  const classes = document.body.classList;
  if (classes.contains("musique")) construireMusique();
  if (classes.contains("visuels")) construireVisuels();
  if (classes.contains("apropos")) construireApropos();
}

// Page d'accueil (animation, sans menu ni pied de page)
if (document.body.classList.contains("accueil")) construireAccueil();

// Page d'un album
if (document.body.classList.contains("album")) construireAlbum();
