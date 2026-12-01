// Configuration de la boutique — modifie ces valeurs pour ton entreprise.
window.SAMA_CONFIG = {
  nom: "SamaPrint",
  slogan: "Ton style. Ton print. Made in Sénégal.",
  devise: "FCFA",
  // Numéro WhatsApp Business (format international sans +)
  whatsapp: "221770000000",
  // Numéros marchands affichés au paiement (à remplacer)
  paiement: {
    wave: { label: "Wave", numero: "77 000 00 00", couleur: "#1dc8f2" },
    orange: { label: "Orange Money", numero: "77 000 00 00", couleur: "#ff7900" },
    free: { label: "Free Money", numero: "76 000 00 00", couleur: "#cd0e2d" },
    livraison: { label: "Paiement à la livraison", numero: "", couleur: "#00853F" }
  },
  // Frais de livraison par zone (FCFA)
  livraison: [
    { id: "dakar", label: "Dakar (Plateau, Médina, Almadies, Parcelles…)", prix: 1500, delai: "24 h" },
    { id: "banlieue", label: "Banlieue (Pikine, Guédiawaye, Keur Massar, Rufisque)", prix: 2000, delai: "24–48 h" },
    { id: "thies", label: "Thiès, Mbour, Saly", prix: 3000, delai: "48 h" },
    { id: "regions", label: "Autres régions (Saint-Louis, Touba, Kaolack, Ziguinchor…)", prix: 3500, delai: "2–4 jours" },
    { id: "retrait", label: "Retrait à l'atelier (Dakar)", prix: 0, delai: "Dès que prêt" }
  ],
  // Coût d'impression par face personnalisée
  prixImpressionFace: 2000,
  // Remises en volume (quantité minimum → % de remise)
  remisesVolume: [
    { min: 100, remise: 25 },
    { min: 50, remise: 20 },
    { min: 25, remise: 15 },
    { min: 10, remise: 10 }
  ],
  // Commission reversée aux créateurs sur chaque vente de leur design
  commissionCreateur: 0.7
};
