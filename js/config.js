// Configuration de la boutique — modifie ces valeurs pour ton entreprise.
window.SAMA_CONFIG = {
  nom: "Defnice",
  slogan: "Ton style. Ton print. Made in Sénégal.",
  devise: "FCFA",
  // Numéro WhatsApp Business (format international sans +)
  whatsapp: "221711113073",
  // Numéros marchands affichés au paiement (à remplacer)
  paiement: {
    // PayDunya : Wave, Orange Money, Free Money et carte sur une seule page sécurisée.
    // Affiché seulement quand les clés PAYDUNYA_* sont définies dans hPanel.
    paydunya: { label: "Mobile Money ou carte", detail: "Wave, Orange Money, Free Money ou carte bancaire · paiement sécurisé", couleur: "#2563eb", serveur: true },
    // lien : lien marchand Wave Business (le montant de la commande est ajouté automatiquement)
    wave: { label: "Wave", numero: "71 111 30 73", couleur: "#1dc8f2", lien: "https://pay.wave.com/m/M_sn_pxAbnehhxZIT/c/sn/" },
    // actif: false = caché au paiement (en attente du vrai numéro)
    orange: { label: "Orange Money", numero: "", couleur: "#ff7900", actif: false },
    free: { label: "Free Money", numero: "", couleur: "#cd0e2d", actif: false },
    livraison: { label: "Paiement à la livraison", numero: "", couleur: "#00853F", actif: false }
  },
  // Frais de livraison par zone (FCFA)
  livraison: [
    { id: "dakar", label: "Dakar (Plateau, Médina, Almadies, Parcelles…)", prix: 1500, delai: "24 h" },
    { id: "banlieue", label: "Banlieue (Pikine, Guédiawaye, Keur Massar, Rufisque)", prix: 2000, delai: "24–48 h" },
    { id: "thies", label: "Thiès, Mbour, Saly", prix: 3000, delai: "48 h" },
    { id: "regions", label: "Autres régions (Saint-Louis, Touba, Kaolack, Ziguinchor…)", prix: 3500, delai: "2–4 jours" },
    { id: "retrait", label: "Retrait à l'atelier (Parcelles Assainies, U7)", prix: 0, delai: "Dès que prêt" }
  ],
  // Coût d'impression par face personnalisée
  prixImpressionFace: 2000,
  // Atelier (retrait des commandes, fiche Google)
  adresse: "Parcelles Assainies, Unité 7, derrière le dépôt de gaz, Dakar",
  carte: "https://www.google.com/maps/search/?api=1&query=Parcelles+Assainies+Unit%C3%A9+7+Dakar+S%C3%A9n%C3%A9gal",
  // Remises en volume (quantité minimum → % de remise)
  remisesVolume: [
    { min: 100, remise: 25 },
    { min: 50, remise: 20 },
    { min: 25, remise: 15 },
    { min: 10, remise: 10 }
  ],
  // Commission reversée aux créateurs sur chaque vente de leur design
  commissionCreateur: 0.7,
  // Accueil : designs mis en avant tant qu'il n'y a pas assez de ventes réelles
  // (dès 6 designs vendus, l'accueil affiche automatiquement les vraies meilleures ventes)
  vedettes: [{ id: "pr-baye-niass", produit: "hoodie", couleur: "#ffffff" }, { id: "pr-ibra-fall-medaillon", produit: "hoodie", couleur: "#ffffff" }, "da-lions-teranga", "da-car-rapide", "da-dafa-neex", "da-goree-poster", "pr-st-arche-hd", "pr-lions-221", "pr-gainde", "sn-teranga-dakar", "pr-senegal-wax",
    "ev-joyeux-anniv", "pr-just-married", "pr-galsen-hiphop", "pr-yaay-boy", "sg-vitrail-gainde", "pr-dakar-221"],
  // Bannière « du moment » : à changer selon la saison (Korité, Tabaski, Magal, rentrée, CAN…)
  tendance: {
    titre: "Spécial fêtes de fin d'année",
    texte: "Fanal, Noël, Nouvel An, anniversaires : offre un t-shirt unique, prêt en 24 h à Dakar.",
    designs: ["pr-fanal", "ev-joyeux-anniv", "ev-birthday-squad", "sg-neon-teranga", "pr-dakar-night", "ev-dirty-thirty", "ev-team-mariee", "pr-sama-noppie"]
  },
  // Badges sur les produits de l'accueil
  badgesProduits: { tshirt: "Le plus vendu", hoodie: "Idéal en ce moment", polo: "Top entreprises", "tshirt-femme": "Coupe ajustée", coque: "Nouveau" }
};
