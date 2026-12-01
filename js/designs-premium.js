// Collection « Premium » : 28 illustrations haute définition (générées avec Higgsfield, personnages fictifs).
// Le serveur télécharge chaque image une seule fois, la redimensionne et la sert depuis le site (api/?r=premium/ID).
(function () {
  const CFG = window.SAMA_CONFIG || {};
  const CDN = "https://d8j0ntlcm91z4.cloudfront.net/user_33tFAnmtBydJTHrZjNdCvemoAtn/hf_20261201_";
  const collection = [
    // ----- Sénégal, fierté nationale -----
    { id: "pr-gainde", nom: "Gaïndé couronné", createur: "SamaPrint Studio", prix: 2000, tags: ["Premium", "Sénégal", "Lion"], vitrine: "#141414", fichier: "124425_33b51415-5b98-4f67-8a16-6a42c03a017d" },
    { id: "pr-senegal-wax", nom: "SÉNÉGAL en wax", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Sénégal", "Wax", "Typo"], vitrine: "#ffffff", fichier: "124429_d6060d4f-ddca-4526-8acc-7f8c257173c5" },
    { id: "pr-proud", nom: "Proud of Senegal", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Sénégal", "Afrique", "Wax"], vitrine: "#ffffff", fichier: "124524_329ec4f4-ab8e-4a2b-8a19-b578cb3c35aa" },
    { id: "pr-teranga-baobab", nom: "Teranga, l'arbre de vie", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Nature", "Baobab"], vitrine: "#ffffff", fichier: "124427_39c5a1ff-3f31-4dad-a5b9-f938d0fdf153" },
    { id: "pr-teranga-graffiti", nom: "Teranga graffiti", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Streetwear", "Typo"], vitrine: "#ffffff", fichier: "124524_8a7b05fa-eb75-46d2-91f0-05436184a1dc" },
    // ----- Villes & voyages -----
    { id: "pr-dakar-221", nom: "Dakar 221 rétro", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Dakar", "Vintage"], vitrine: "#ffffff", fichier: "124423_a111570e-2a30-457c-b594-f7bba9089b5b" },
    { id: "pr-sunu-gaal", nom: "Sunu Gaal, la grande vague", createur: "SamaPrint Studio", prix: 2000, tags: ["Premium", "Mer", "Art"], vitrine: "#ffffff", fichier: "124422_f07a17d5-578b-4fd1-9462-88dbd5386b79" },
    { id: "pr-car-rapide", nom: "Car rapide pop art", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Dakar", "Pop art"], vitrine: "#ffffff", fichier: "124423_878cc8e3-a6b7-4034-96ee-614c746307cf" },
    { id: "pr-goree", nom: "Île de Gorée", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Voyage", "Vintage"], vitrine: "#ffffff", fichier: "125221_6a5f98ce-2c77-4aa4-a700-7b263a770e69" },
    { id: "pr-ngor-surf", nom: "Ngor Surf Club", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Plage", "Vintage"], vitrine: "#ffffff", fichier: "125116_2773629e-abf5-4928-8d81-94994f88f60e" },
    { id: "pr-niokolo", nom: "Éléphant du Niokolo-Koba", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Nature", "Animaux"], vitrine: "#ffffff", fichier: "125115_0ac70f39-337b-46d0-bcc6-5d05f52a1555" },
    // ----- Sport -----
    { id: "pr-lions-221", nom: "Lions 221", createur: "SamaPrint Studio", prix: 2000, tags: ["Premium", "Sport", "Football"], vitrine: "#ffffff", fichier: "125113_d0c6781b-b94c-4618-8b7f-dbb09b58f3d3" },
    { id: "pr-laamb", nom: "Laamb, l'arène", createur: "SamaPrint Studio", prix: 2000, tags: ["Premium", "Sport", "Lutte"], vitrine: "#ffffff", fichier: "124424_b137c1e7-f8ec-4f40-80cc-028fd05667df" },
    { id: "pr-corniche-run", nom: "Corniche Run Club", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Sport", "Fitness"], vitrine: "#ffffff", fichier: "125219_38bb7eac-b016-49f9-89ed-da13d0f3970e" },
    // ----- Musique & mode -----
    { id: "pr-mbalax", nom: "Mbalax, maître du sabar", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Musique"], vitrine: "#ffffff", fichier: "124431_9f97a250-639a-4825-ae01-f6601666f526" },
    { id: "pr-galsen-hiphop", nom: "Galsen Hip Hop", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Musique", "Streetwear"], vitrine: "#141414", fichier: "125114_5ca60f61-c3f9-4f80-b1e3-b433559070fc" },
    { id: "pr-afro-futur", nom: "Afro Futur 221", createur: "SamaPrint Studio", prix: 2000, tags: ["Premium", "Mode", "Art"], vitrine: "#141414", fichier: "125220_c6767ca9-1a25-4ec8-ba1b-dd77a4c20e27" },
    { id: "pr-diongoma", nom: "Diongoma", createur: "SamaPrint Studio", prix: 2000, tags: ["Premium", "Mode", "Femme", "Wax"], vitrine: "#ffffff", fichier: "124526_4ee71dd4-b669-4152-bc7b-4a12ec2a9f40" },
    // ----- Religion & fêtes -----
    { id: "pr-alhamdulillah", nom: "Alhamdulillah", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Religion", "Calligraphie"], vitrine: "#141414", fichier: "125112_497440da-6261-4235-b85f-beecbb99fb6a" },
    { id: "pr-tabaski", nom: "Tabaski Mubarak", createur: "SamaPrint Studio", prix: 1000, tags: ["Premium", "Fêtes", "Enfants"], vitrine: "#ffffff", fichier: "125114_df74af30-ed45-4c1d-bdb6-062ab19d9361" },
    // ----- Famille & événements -----
    { id: "pr-yaay-boy", nom: "Yaay Boy, ma reine", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Famille", "Femme"], vitrine: "#ffffff", fichier: "125219_f68a0de9-ac2d-442c-8356-66afeea06e11" },
    { id: "pr-just-married", nom: "Just Married", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Mariage", "Famille"], vitrine: "#ffffff", fichier: "125218_af5d7b59-0518-4c89-a45a-b43dc09c6c09" },
    { id: "pr-petit-gainde", nom: "Petit Gaïndé", createur: "SamaPrint Studio", prix: 1000, tags: ["Premium", "Enfants", "Lion"], vitrine: "#ffffff", fichier: "125310_a3565d66-04f8-4da6-b6b9-20bdf8fe56d1" },
    { id: "pr-ndank-ndank", nom: "Ndank ndank", createur: "SamaPrint Studio", prix: 1000, tags: ["Premium", "Humour", "Enfants", "Wolof"], vitrine: "#ffffff", fichier: "124532_61e581c1-eb1f-484c-96de-8a32593ee11b" },
    // ----- Business, tech, cuisine, humour -----
    { id: "pr-boss-marche", nom: "Boss du Marché", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Business", "Typo"], vitrine: "#ffffff", fichier: "125118_e33cca59-8171-488b-9caa-cbf71c0b298d" },
    { id: "pr-dakar-tech", nom: "Dakar Tech", createur: "SamaPrint Studio", prix: 1500, tags: ["Premium", "Tech", "Geek"], vitrine: "#141414", fichier: "125220_852e2e2b-16b1-4933-922e-56c50b45b143" },
    { id: "pr-team-yassa", nom: "Team Yassa", createur: "SamaPrint Studio", prix: 1000, tags: ["Premium", "Cuisine", "Humour"], vitrine: "#ffffff", fichier: "125222_590566eb-4e29-4cd4-9dec-8bc6336034e8" },
    { id: "pr-attaya-cool", nom: "Attaya cool", createur: "SamaPrint Studio", prix: 1000, tags: ["Premium", "Humour", "Wolof"], vitrine: "#ffffff", fichier: "125112_097b302f-1c35-4714-be29-6048986385bf" },
  ];
  collection.forEach(d => {
    d.distant = CDN + d.fichier + ".png";
    d.natW = 2048; // résolution d'origine utilisée pour l'impression
    d.collection = "Premium";
    d.src = CFG.sansServeur ? d.distant : "api/?r=premium/" + d.id;
    d.mini = CFG.sansServeur ? d.distant : "api/?r=premium/" + d.id + "&t=m";
  });
  window.SAMA_PREMIUM = collection;
  window.SAMA_DESIGNS.unshift(...collection);
})();
