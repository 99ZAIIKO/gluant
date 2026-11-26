/*
=====================================================================
  MUSIQUE.JS : LE SEUL FICHIER QUE TU AS BESOIN DE MODIFIER
=====================================================================
  Tout le contenu du site est ici : ton nom, ta bio, tes liens,
  tes albums et tes morceaux. Le reste (pages, lecteur, nuage 3D)
  se construit tout seul à partir de ces infos.

  RÈGLES D'ÉCRITURE (sinon le site ne s'affiche plus) :
    - les textes sont entre guillemets : "comme ça"
    - chaque élément d'une liste se termine par une virgule
    - ne supprime pas les crochets [ ] ni les accolades { }
    - les lignes qui commencent par // sont des commentaires (ignorés)
  Si la page devient blanche après une modif : il manque sûrement
  une virgule ou un guillemet. Appuie sur F12 → onglet "Console",
  l'erreur y indique le numéro de ligne.

  Pour tester : lance "python -m http.server" dans le dossier du site
  et ouvre http://localhost:8000
=====================================================================
*/

const SITE = {

  // ============================================================
  //  TOI
  // ============================================================

  artiste: "gluant",

  // Ta photo, dans le dossier img/
  photo: "img/artiste.png",

  // Une courte bio (laisse "" pour ne rien afficher)
  bio: "grenoble",

  // ============================================================
  //  LE MENU (en haut de chaque page)
  //  Tu peux renommer les pages ("nom") ou changer leur ordre.
  //  Ne change pas "page" : c'est le nom du fichier.
  // ============================================================

  menu: [
    { nom: "Accueil",  page: "index.html" },
    { nom: "Musique",  page: "musique.html" },
    { nom: "Visuels",  page: "visuels.html" },
    { nom: "À propos", page: "apropos.html" },
  ],

  // ============================================================
  //  PAGE D'ACCUEIL : L'ANIMATION ASCII
  //
  //  ★ ASTUCE : pour tout régler en direct avec des curseurs, ouvre
  //    http://localhost:8000/index.html?reglages
  //    puis clique "Copier les réglages" et colle le résultat ici,
  //    à la place de tout ce bloc (de  accueil: {  jusqu'à  },).
  //
  //  Couleurs : codes hexadécimaux, ex. "#ff00aa" (rose)
  //  Nombres  : 1 = normal, 0.5 = moitié, 2 = double
  // ============================================================

  accueil: {
    // --- Texte ---
    mot: "gluant",                     // mot imprimé dans la matière
    legende: "> gluant",               // texte sous l'animation ("" = rien)
    degrade: " .:;=+*xo%#&@",          // caractères, du plus sombre au plus clair
    quantiteMot: 0.35,                 // quantité du mot (0 = aucun, 0.9 = partout)

    // --- Couleurs ---
    fond: "#000000",                   // fond de la page
    ombre: "#144610",                  // couleur des zones sombres
    lumiere: "#8cff5a",                // couleur des zones éclairées (et des liens)
    reflet: "#ebffdc",                 // couleur des reflets brillants
    halo: 0.55,                        // halo lumineux autour (0 = aucun, 1 = fort)
    brillance: 1,                      // quantité de reflets (0 = aucun, 2 = beaucoup)

    // --- Taille et position ---
    tailleCaracteres: 11,              // taille des caractères en pixels (6 à 24)
    tailleMasse: 1,                    // taille de la masse
    hauteur: 0.38,                     // position verticale (0.2 = haut, 0.7 = bas)

    // --- Mouvement ---
    vitesse: 1,                        // vitesse générale (0 = figé)
    rotation: 0.25,                    // vitesse de rotation (négatif = autre sens)
    ondulation: 1,                     // force des ondulations (0 = boule lisse)
    detail: 1,                         // finesse des ondulations (petit = grosses vagues)
    affaissement: 1,                   // à quel point la masse s'affaisse (mollesse)

    // --- Gouttes et interaction ---
    gouttes: true,                     // gouttes qui coulent (true = oui, false = non)
    frequenceGouttes: 1,               // fréquence des gouttes
    gravite: 600,                      // vitesse de chute des gouttes et lettres
    attraction: 1,                     // la matière s'étire vers la souris (0 = non)
    eclaboussure: 26,                  // nombre de lettres qui giclent au clic (0 = aucune)

    // --- Explosion quand on clique sur un lien ---
    explosion: true,                   // la masse explose avant de changer de page (false = non)
    dureeExplosion: 1.5,               // durée en secondes avant d'arriver sur la page
    taches: 16,                        // nombre de taches projetées sur l'écran
    glissement: true,                  // sur la page suivante, les taches glissent vers le bas
    dureeGlissement: 1.3,              // durée du glissement en secondes
  },

  // ============================================================
  //  COULEURS PAR DÉFAUT DU SITE
  //  (codes hexadécimaux : #ffffff = blanc, #000000 = noir, #0000ff = bleu)
  //  Chaque album peut avoir ses propres couleurs (voir plus bas).
  // ============================================================

  couleurs: {
    fond:      "#a7b3a6",  // fond de la page
    texte:     "#0000ff",  // texte
    accent:    "#0000ff",  // liens, icônes, boutons play
    lecteur:   "#0000ff",  // fond du lecteur en bas + partie jouée des barres
  },

  // Police : un fichier du dossier fonts/
  // (inter.ttf, gnf.ttf, lamachine.ttf, mba.otf, wondertype.otf)
  police: "fonts/inter.ttf",

  // ============================================================
  //  TES RÉSEAUX (affichés en bas de chaque page)
  //  Mets ton lien entre les guillemets. Laissé vide "" = pas affiché.
  //  Tu peux ajouter une ligne pour un autre réseau.
  // ============================================================

  reseaux: [
    { nom: "Instagram",  lien: "" },
    { nom: "SoundCloud", lien: "https://soundcloud.com/tkeb-udjdnkebqb" },
    { nom: "Spotify",    lien: "" },
  ],

  // ============================================================
  //  ME SOUTENIR (affiché en bas de chaque page)
  //  Laissé vide "" = pas affiché.
  // ============================================================

  soutien: [
    { nom: "Buy me a coffee", lien: "" },
    { nom: "Tipeee",          lien: "" },
    { nom: "Patreon",         lien: "" },
  ],

  // ============================================================
  //  À ÉCOUTER AUSSI (tes potes artistes, en bas de la page Musique)
  //  Liste vide = la rubrique n'apparaît pas.
  //  Exemple :
  //    { nom: "Nom de l'artiste", lien: "https://...", texte: "Une petite phrase" },
  // ============================================================

  amis: [
  ],

  // ============================================================
  //  TES ALBUMS
  // ============================================================
  //
  //  ➜ AJOUTER UN MORCEAU À UN ALBUM :
  //    1. mets le MP3 dans le dossier de l'album (ex : albums/pourquoi/)
  //       nom de fichier sans accents ni espaces : 5_nouveautitre.mp3
  //    2. ajoute une ligne dans "morceaux", par exemple :
  //         { titre: "nouveau titre", fichier: "5_nouveautitre.mp3" },
  //    C'est tout : numéro, durée, lecteur et téléchargement suivent tout seuls.
  //
  //  ➜ AJOUTER UN ALBUM :
  //    1. crée un dossier dans albums/ (ex : albums/monalbum/)
  //       avec dedans : les MP3, la pochette (cover.jpg)
  //       et un sous-dossier images/ pour le nuage 3D
  //    2. copie un bloc { ... }, complet ci-dessous et colle-le EN PREMIER
  //       dans la liste si tu veux qu'il apparaisse en haut de la page Musique
  //    3. change id, dossier, titre, date, morceaux, images
  //    "id" sert dans l'adresse de la page : album.html?id=monalbum
  //    (lettres minuscules, chiffres et tirets uniquement, sans espaces)
  //
  //  Le bouton "télécharger" crée tout seul un .zip avec tous les morceaux,
  //  pas besoin de le préparer.
  // ============================================================

  albums: [

    // -------------------- ALBUM : pourquoi ? pour quoi ? --------------------
    {
      id: "trashbag",
      dossier: "albums/trashbag/",
      titre: "trashbag",
      date: "25/11/2026",
      pochette: "cover.png",

      // Description affichée sur la page de l'album ("" = rien)
      description: "",

      // Couleurs propres à cet album (supprime une ligne pour garder
      // la couleur par défaut du site)
      couleurs: {
        accent: "#000000",
      },

      // Les morceaux, dans l'ordre
      morceaux: [
        { titre: "les épaules légères",                     fichier: "1_lesepauleslegeres.mp3" },
        { titre: "dconjl",                                  fichier: "2_dconjl.mp3" },
        { titre: "je le fais mal mais au moins je le fais", fichier: "3_jelefaismalmaisaumoinsjelefais.mp3" },
        { titre: "pour quoi ?",                             fichier: "4_pourquoi.mp3" },
      ],

      // Les images du nuage 3D, dans le sous-dossier images/ de l'album
      // (JPG ou PNG, pas de GIF)
      images: [
        "ascii.png",
      ],
    },
    // -------------------- FIN ALBUM --------------------

  ],
};
