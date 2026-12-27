/* =====================================================================
   LE SEUL FICHIER À MODIFIER POUR UN NOUVEAU LOGEMENT
   Tout ce que le voyageur lit et qui change d'un logement à l'autre est ici.
   Attention : ce dépôt est public. N'y mettez jamais le vrai code de la
   boîte à clés ni le vrai mot de passe Wi-Fi d'un logement.
   ===================================================================== */
window.LOGEMENT = {
  // Exemple repris de la maquette : à remplacer
  adresse: "12 Rue Saint-Honoré, 75001 Paris",
  type: "Appartement – 4 chambres",
  capacite: "8 voyageurs",
  wifi: { reseau: "BM_Conciergerie", motDePasse: "BM2026" },

  arrivee: { heure: "15h00", detail: "Accès autonome (boîte à clés)" },
  depart: { heure: "11h00", detail: "Merci de laisser le logement dans un état correct." },

  // icônes possibles : lit, cuisine, linge, wifi, tv, clim
  equipements: [
    { icone: "lit", titre: "Literie", detail: "haute qualité" },
    { icone: "cuisine", titre: "Cuisine", detail: "équipée" },
    { icone: "linge", titre: "Lave-linge", detail: "& sèche-linge" },
    { icone: "wifi", titre: "Wi-Fi", detail: "haut débit" },
    { icone: "tv", titre: "TV", detail: "connectée" },
    { icone: "clim", titre: "Climatisation", detail: "/ Chauffage" }
  ],

  regles: [
    { icone: "fumeur", texte: "Logement non-fumeur" },
    { icone: "patte", texte: "Animaux non autorisés" },
    { icone: "verre", texte: "Fêtes et soirées interdites" },
    { icone: "bruit", texte: "Respect du voisinage" },
    { icone: "poubelle", texte: "Merci de sortir les déchets avant votre départ" }
  ],

  /* Recommandations.
     adresses  : vos adresses préférées, { nom, lieu }. Elles passent en premier.
     recherches : [ce que lit le voyageur, ce qui est cherché sur Google Maps autour du logement] */
  recommandations: {
    restaurants: {
      titre: "Restaurants", detail: "Nos meilleures adresses à proximité",
      adresses: [],
      recherches: [["Restaurants", "restaurants"], ["Boulangeries", "boulangeries"], ["Cafés et petits-déjeuners", "cafés petit-déjeuner"], ["Plats à emporter", "plats à emporter"]]
    },
    activites: {
      titre: "Activités", detail: "À faire pendant votre séjour",
      adresses: [
        { nom: "Musée du Louvre", lieu: "Rue de Rivoli, 75001 Paris" },
        { nom: "Jardin des Tuileries", lieu: "Place de la Concorde, 75001 Paris" },
        { nom: "Jardin du Palais-Royal", lieu: "Rue de Montpensier, 75001 Paris" }
      ],
      recherches: [["Musées", "musées"], ["Parcs et jardins", "parcs et jardins"]]
    },
    commerces: {
      titre: "Commerces", detail: "Supermarchés, pharmacies, etc.",
      adresses: [],
      recherches: [["Supermarchés", "supermarchés"], ["Pharmacies", "pharmacies"], ["Distributeurs de billets", "distributeurs de billets"], ["Laveries", "laveries automatiques"]]
    }
  },

  // Coordonnées publiées sur bmconciergerie.fr. Numéros au format international, sans espace.
  contact: {
    whatsapp: "+33766765407",
    telephone: "+33766765407",
    email: "bmconciergerie0@gmail.com"
  }
};
