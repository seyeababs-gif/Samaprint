// Collection « Premium » : illustrations haute définition (générées avec Higgsfield, personnages fictifs).
// Le serveur télécharge chaque image une seule fois, la redimensionne et la sert depuis le site (api/?r=premium/ID).
(function () {
  const CFG = window.SAMA_CONFIG || {};
  const CDN = "https://d8j0ntlcm91z4.cloudfront.net/user_33tFAnmtBydJTHrZjNdCvemoAtn/hf_";
  const HOTE = "https://d8j0ntlcm91z4.cloudfront.net/";
  // Un « fichier » qui contient « / » vient d'un autre compte Higgsfield : chemin complet depuis l'hôte
  const url = f => (f.includes("/") ? HOTE : CDN) + f;
  const collection = [
    { id: "pr-da-fass", nom: "Da Fass, Dial Diop Sangomar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sport", "Lutte", "Culture", "Dakar"], vitrine: "#ffffff", badge: "Nouveau", local: "designs/pr-da-fass", natW: 819 },
    // ----- Studio Defnice : 10 directions artistiques (déc. 2026) -----
    { id: "da-ndank-ndank-ukiyo", nom: "Ndank Ndank, ukiyo-e", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Wolof Expressions",  "Wolof",  "Art",  "Streetwear"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140325_56c71c1d-fa1f-456a-9abd-15cdb2784047" },
    { id: "da-car-rapide", nom: "Car Rapide Express", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Dakar Street Culture",  "Dakar",  "Vintage"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140148_fb48dcda-c401-4982-b344-c93863dee885" },
    { id: "da-lions-teranga", nom: "Lions de la Teranga", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Lions Pride",  "Sport",  "Lion",  "Streetwear"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140325_c432a89b-895b-4bd1-902c-030d03fb4788" },
    { id: "da-goree-poster", nom: "Gorée, affiche de voyage", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Senegal Landmarks",  "Voyage",  "Vintage",  "Mer"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140149_77e075d2-5d4f-420d-a9a0-62b5d6b0fb63" },
    { id: "da-lac-rose-pop", nom: "Lac Rose pop art", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Senegal Landmarks",  "Femme",  "Art",  "Voyage"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140329_5384ef56-9126-46f2-97c2-96d097c0f833" },
    { id: "da-laamb-3000", nom: "Laamb 3000", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "African Future",  "Sport",  "Geek"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140400_f453ba90-cb6a-4e79-9df8-19226554ca95" },
    { id: "da-jerejef", nom: "Jërëjëf, ataya", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Teranga Collection",  "Wolof",  "Mode"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140149_6fe35335-cf12-435d-93ee-7055962a748a" },
    { id: "da-sabar-graffiti", nom: "Sabar graffiti", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "African Streetwear",  "Musique",  "Streetwear"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140149_64613bdd-07b6-4d41-b454-721a309f9518" },
    { id: "da-made-in-senegal", nom: "Made in Senegal, blason", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Made in Senegal",  "Luxe",  "Mode",  "Lion"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140552_fd24e7c8-1ae3-42dd-a8fb-8a98e119aedf" },
    { id: "da-dafa-neex", nom: "Dafa Neex !", createur: "Defnice Studio", prix: 1000, tags: ["Premium",  "Studio",  "Wolof Expressions",  "Humour",  "Wolof",  "Culture"], vitrine: "#ffffff", badge: "Nouveau", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_140552_1779d909-3b35-46b0-bb88-c73ea9f09b42" },
    // ----- Tes visuels + marabouts (en tête du catalogue) -----
    { id: "sn-teranga-collage", nom: "Sénégal Teranga, collage", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Sénégal", "Dakar"], vitrine: "#ffffff", local: "designs/sn-teranga-collage", natW: 1444 },
    { id: "sn-teranga-dakar", nom: "Sénégal Teranga, Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Sénégal", "Dakar"], vitrine: "#ffffff", local: "designs/sn-teranga-dakar", natW: 1519 },
    { id: "sn-renaissance-dakar", nom: "Dakar, Renaissance africaine", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Dakar", "Monument"], vitrine: "#ffffff", local: "designs/sn-renaissance-dakar", natW: 1180 },
    // ----- Collection Signature (techniques haut de gamme) -----
    { id: "sg-vitrail-gainde", nom: "Gaïndé vitrail", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Lion", "Art"], vitrine: "#141414", fichier: "20261201_190355_8ef39ee3-dab3-46e1-b201-9d392a0974d3" },
    { id: "sg-patch-dakar", nom: "Patch brodé Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Dakar", "Vintage"], vitrine: "#ffffff", fichier: "20261201_190354_e5396fb2-cf7d-4854-89c0-4eced1cae49e" },
    { id: "sg-neon-teranga", nom: "Teranga néon", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Streetwear", "Mode"], vitrine: "#141414", fichier: "20261201_190355_42eb3e20-5b28-47e9-817f-05f3d7ada0f6" },
    { id: "sg-billet-teranga", nom: "République de la Teranga", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Vintage", "Art"], vitrine: "#ffffff", fichier: "20261201_190355_9eec06d0-56c3-4003-9d9b-56d13e061597" },
    { id: "sg-dakar-ame", nom: "Dakar Âme", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Femme", "Art", "Dakar"], vitrine: "#ffffff", fichier: "20261201_190356_70ddb0a7-08ed-4e5a-8458-a1c14463e465" },
    { id: "sg-clay-dakar", nom: "Dakar en pâte à modeler", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Dakar", "Humour", "Enfants"], vitrine: "#ffffff", fichier: "20261201_190356_486795d7-e7e7-4d3e-9475-99322f0fb2be" },
    { id: "sg-signare", nom: "Signare art nouveau", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Femme", "Art", "Culture"], vitrine: "#ffffff", fichier: "20261201_190354_1dad9365-94a1-48bc-8abe-ccf48a6043e9" },
    { id: "sg-baraka", nom: "Baraka, géométrie sacrée", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Religion", "Art"], vitrine: "#141414", fichier: "20261201_190355_a3d9fcda-b17b-4f8c-abf7-e2964a8688d2" },
    { id: "sg-vague-dakar", nom: "La grande vague de Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Mer", "Art"], vitrine: "#ffffff", fichier: "20261201_190542_a870fca9-1944-4976-a563-d1b930afef62" },
    { id: "sg-tattoo-geej", nom: "Sunu Géej tattoo", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Streetwear", "Lion", "Mer"], vitrine: "#ffffff", fichier: "20261201_190546_0dc0c584-689d-44f0-af16-4d3a0598cf65" },
    { id: "sg-cristal-senegal", nom: "Sénégal cristal", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Sénégal", "Art"], vitrine: "#141414", fichier: "20261201_190552_28dfd22c-f772-4531-b8f4-8ec7208c0fee" },
    { id: "sg-space-program", nom: "Teranga Space Program", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Geek", "Humour", "Vintage"], vitrine: "#ffffff", fichier: "20261201_190545_f96db377-1f55-479f-b933-14d2ca526fb6" },
    { id: "sg-savane", nom: "Savane en papier découpé", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Nature", "Art"], vitrine: "#ffffff", fichier: "20261201_190547_5ed6f4a1-6c82-4111-9b1b-484014dc8f3d" },
    { id: "sg-monogramme-dn", nom: "Monogramme DN", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Mode", "Luxe"], vitrine: "#ffffff", fichier: "20261202_110136_c83a1ca0-e16a-435f-a507-37873c7555a8" },
    { id: "sg-galsen-wildstyle", nom: "GALSEN wildstyle", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Streetwear", "Musique"], vitrine: "#ffffff", fichier: "20261201_190544_b41b9eda-508d-4ba8-86c8-ca495b46c716" },
    { id: "sg-sunu-gaal-reve", nom: "Sunu Gaal, le rêve", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Signature", "Mer", "Art", "Nature"], vitrine: "#141414", fichier: "20261201_190546_15f04276-bd40-4874-89bd-3a7d46bbac94" },
    { id: "pr-baye-niass", nom: "Baye Niass, portrait à l'encre", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Baye Niass"], vitrine: "#ffffff", badge: "Nouveau", local: "designs/pr-baye-niass", natW: 2178, v: 2 },
    { id: "pr-ibra-fall-medaillon", nom: "Mame Cheikh Ibra Fall, médaillon", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Baye Fall"], vitrine: "#ffffff", fichier: "20261201_140524_3259fff1-f9f9-492f-97bb-fea316964a43" },
    { id: "pr-ibra-fall-street", nom: "Mame Cheikh Ibra Fall streetwear", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Baye Fall", "Streetwear"], vitrine: "#ffffff", fichier: "20261201_140601_1325e1d1-c80e-4d29-8670-3139dbd5c9b7" },
    { id: "pr-st-arche-hd", nom: "Serigne Touba, arche HD", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba"], vitrine: "#141414", fichier: "20261201_140518_a788c224-7a7f-4f57-b65a-7681b258a751" },
    { id: "pr-st-soleil", nom: "Serigne Touba, soleil d'or", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba"], vitrine: "#141414", fichier: "20261201_140514_bd7662aa-b40a-406e-88dc-f4824fc50a56" },
    { id: "pr-st-silhouette-or", nom: "Silhouette d'or, Touba", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba"], vitrine: "#141414", fichier: "20261201_140521_142b2fe1-0283-4466-8b88-d9fac3f6e8f2" },
    { id: "pr-st-silhouette-wax", nom: "Khadimou Rassoul wax", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba", "Streetwear"], vitrine: "#ffffff", fichier: "20261201_140558_473487b3-7f4b-4677-9c9a-e2c03cb11f84" },
    { id: "pr-ibra-fall-gravure", nom: "Mame Cheikh Ibra Fall, gravure", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Baye Fall"], vitrine: "#ffffff", fichier: "20261201_140516_6d3d4d82-1387-463c-a595-0bcb11e313ad" },
    { id: "pr-st-royal", nom: "Serigne Touba, médaillon royal", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba"], vitrine: "#ffffff", fichier: "20261201_140559_5fcb5af2-f9cb-4800-ac40-cf03c727c95f" },
    { id: "pr-mamelles", nom: "Les Mamelles, Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Dakar", "Vintage"], vitrine: "#ffffff", fichier: "20261201_140845_5cb21183-731f-43e6-ac04-319060ee5b60" },
    { id: "pr-renaissance-afrique", nom: "Renaissance africaine", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Afrique", "Wax"], vitrine: "#ffffff", fichier: "20261201_140848_ea8430ea-e793-4be0-8242-a32bd3e64872" },
    // ----- Serigne Touba (portraits stylisés, fichiers dans designs/) -----
    { id: "st-medaillon", nom: "Serigne Touba, médaillon d'or", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba"], vitrine: "#ffffff", local: "designs/st-medaillon", archive: true },
    { id: "st-arche", nom: "Serigne Touba, Khadimou Rassoul", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba"], vitrine: "#141414", local: "designs/st-arche", archive: true },
    { id: "st-street", nom: "Serigne Touba streetwear", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion", "Serigne Touba", "Streetwear"], vitrine: "#ffffff", local: "designs/st-street", archive: true },
    // ----- Culture & patrimoine (remplacent les anciens designs basiques) -----
    { id: "pr-touba", nom: "Touba, la ville sainte", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion"], vitrine: "#ffffff", fichier: "20261201_132647_518954b0-872c-4541-a872-ebe92637a200" },
    { id: "pr-gamou", nom: "Gamou, Tivaouane", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion"], vitrine: "#141414", fichier: "20261201_132648_cffba8e1-f525-4f39-9270-ef5f686d9e7f" },
    { id: "pr-ceebu-jen", nom: "Ceebu jën, plat national", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Culture", "Cuisine"], vitrine: "#ffffff", fichier: "20261201_132649_e9c4e2a7-17c9-4497-9433-a86f59d661c0" },
    { id: "pr-ndar", nom: "Ndar, Saint-Louis", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Voyage", "Vintage"], vitrine: "#ffffff", fichier: "20261201_132649_da40ed8d-f3b0-48ba-953e-ec6f5cf5ca9d" },
    { id: "pr-lac-rose", nom: "Lac Rose", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Voyage", "Nature"], vitrine: "#ffffff", fichier: "20261201_132650_f7ee5f0a-b105-4ef2-8967-c37a002d9e6f" },
    { id: "pr-casamance", nom: "Casamance", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Voyage", "Nature"], vitrine: "#ffffff", fichier: "20261201_132648_dec08410-35c3-42e9-9a66-6f7c4264730a" },
    { id: "pr-kora", nom: "Kora, l'âme des griots", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Musique"], vitrine: "#ffffff", fichier: "20261201_132647_4c6a4353-29c6-47d2-8fda-f1b8f54ba08f" },
    { id: "pr-fanal", nom: "Fanal, Noël à Ndar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Fêtes"], vitrine: "#141414", fichier: "20261201_132647_ca3e965b-848e-472e-93da-41fa27ca0b54" },
    { id: "pr-dakar-night", nom: "Dakar by night", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Dakar", "Streetwear"], vitrine: "#141414", fichier: "20261201_132732_1ffd9baf-7536-4f0c-88e4-2be7178186d4" },
    { id: "pr-jamm", nom: "Jamm, la paix", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Culture", "Wax"], vitrine: "#141414", fichier: "20261201_132732_9fc525ca-89c3-45a4-a241-c25c925e690e" },
    { id: "pr-devise", nom: "Un Peuple, Un But, Une Foi", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Culture", "Sénégal"], vitrine: "#ffffff", fichier: "20261201_132824_69c0991a-2253-4d14-833d-b05fc09c48ae" },
    { id: "pr-sabar", nom: "Sabar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Musique", "Femme"], vitrine: "#ffffff", fichier: "20261201_132825_41daf0e6-5144-44cd-aece-b5e75719ae27" },
    { id: "pr-ku-mun", nom: "Ku muñ, muñ kheewel", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Culture", "Wolof", "Typo"], vitrine: "#ffffff", fichier: "20261201_132823_e79781ce-1338-4275-be8e-f2cff8cf133f" },
    { id: "pr-soumbedioune", nom: "Soumbédioune", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Dakar", "Mer"], vitrine: "#ffffff", fichier: "20261201_132822_3690f3fc-ee90-44d0-800d-ba1c53f71eac" },
    { id: "pr-baobab-or", nom: "Baobab d'or, 221", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Nature", "Baobab"], vitrine: "#141414", fichier: "20261201_132828_32dc6ca4-008b-4ce6-9d4f-a46a6dde9484" },
    { id: "pr-sunu-gainde", nom: "Sunu Gaïndé", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sénégal", "Lion", "Streetwear"], vitrine: "#141414", fichier: "20261201_132823_31ffcdc8-c69d-405c-b83b-6fda6bc84eac" },
    // ----- Événements : baby shower, anniversaires, baptême, diplôme, mariage, famille -----
    { id: "fx-je-taime-papa", nom: "Je t'aime Papa", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Famille"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_143030_94f045b8-44d7-4e82-94bc-aa1f2b27192b" },
    { id: "fx-monsieur-parfait", nom: "Bonjour Monsieur Parfait", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Couple", "Humour"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_143558_93ffa7aa-a70b-4670-b646-b1ede0ef8a5c" },
    { id: "fx-super-papa", nom: "Super Papa", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Famille"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_143031_f4dad80d-bc61-461d-9b77-0fcc92307ee3" },
    { id: "fx-papa-heros", nom: "Papa, mon héros", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Humour"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_143030_3ff06eba-e8b9-493d-b1b3-56b2045ce5c0" },
    { id: "fx-meilleur-papa", nom: "Meilleur Papa du monde", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Famille"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_143557_9ff04ad8-da66-4beb-aba8-4e433e6ec877" },
    { id: "fx-mode-papa", nom: "Mode Papa activé", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Humour", "Baby shower"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_144424_a966732b-9da7-4e11-9cce-70bf27d625b2" },
    { id: "fx-borom-ker", nom: "Borom Kër", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des pères", "Wolof", "Famille"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_144423_0a1d90bb-37e0-4b95-8bc9-d23d893ebfb5" },
    { id: "fx-je-taime-maman", nom: "Je t'aime Maman", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des mères", "Famille"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_144434_4ba85671-8c64-497d-9841-dcf56b60de7a" },
    { id: "fx-madame-parfaite", nom: "Bonjour Madame Parfaite", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Fête des mères", "Couple", "Humour"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_145305_9fe31951-6ba1-4a14-887b-680179f60453" },
    { id: "fx-monsieur", nom: "Monsieur (duo)", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Couple", "Mariage"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_145306_4fd64daa-91c6-4746-a262-75df6031dedf" },
    { id: "fx-madame", nom: "Madame (duo)", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Couple", "Mariage"], vitrine: "#ffffff", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261204_145307_fde5c1d9-65e3-4347-9db1-7810e543e0c3" },
    { id: "ev-baby-shower", nom: "Baby Shower", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Baby shower"], vitrine: "#ffffff", fichier: "20261201_185831_3c6b5765-85ff-43fc-89cc-89870289322e" },
    { id: "ev-garcon-fille", nom: "Garçon ou fille ?", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Baby shower"], vitrine: "#ffffff", fichier: "20261201_185830_cd6ade26-287c-4b90-b807-04b05de09e2e" },
    { id: "ev-futur-papa", nom: "Futur Papa", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Baby shower", "Famille"], vitrine: "#ffffff", fichier: "20261201_185830_32cc04de-70d3-4051-a7a2-6c7c579413ad" },
    { id: "ev-future-maman", nom: "Future Maman", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Baby shower", "Famille", "Femme"], vitrine: "#ffffff", fichier: "20261201_185830_add608ea-3aee-4095-9591-a3cf8d55ee5f" },
    { id: "ev-joyeux-anniv", nom: "Joyeux Anniversaire", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Anniversaire", "Fêtes"], vitrine: "#ffffff", fichier: "20261201_185832_a0283bb7-f116-468e-a91f-2633e8c4fa3a" },
    { id: "ev-birthday-squad", nom: "Birthday Squad", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Anniversaire", "Fêtes"], vitrine: "#ffffff", fichier: "20261201_185832_28817a35-b7aa-4d4a-9eb8-d0524afc4de0" },
    { id: "ev-mon-anniv", nom: "C'est mon anniv !", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Anniversaire", "Enfants"], vitrine: "#ffffff", fichier: "20261201_185830_26df935b-078c-494e-a4c4-04e341756c92" },
    { id: "ev-dirty-thirty", nom: "Dirty Thirty", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Événements", "Anniversaire", "Fêtes"], vitrine: "#141414", fichier: "20261201_185831_bb151996-c779-4a2d-a154-30cc2629d1e2" },
    { id: "ev-ngente", nom: "Ngénte, bienvenue bébé", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Baptême", "Famille", "Culture"], vitrine: "#ffffff", fichier: "20261201_190009_63c7c629-2132-4538-a835-20b5404acb31" },
    { id: "ev-diplome", nom: "Diplômé, promo 2027", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Diplôme", "Étudiants"], vitrine: "#ffffff", fichier: "20261201_190010_c46a5af6-6d19-48b1-86d3-05cf751ee1da" },
    { id: "ev-team-mariee", nom: "Team Mariée", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Mariage", "Femme"], vitrine: "#ffffff", fichier: "20261201_190009_b780d95c-0e2e-4417-8662-0a948051f865" },
    { id: "ev-njaboot-gi", nom: "Njaboot gi, réunion de famille", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Événements", "Famille", "Culture"], vitrine: "#ffffff", fichier: "20261201_190011_8783d927-89cf-494d-b95a-a83a4b081bcf" },
    // ----- Série 6 -----
    { id: "pr-cafe-touba", nom: "Café Touba", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Cuisine", "Vintage"], vitrine: "#ffffff", fichier: "20261201_184811_91243c5d-e928-4d95-a9d9-4f5147cee5f2" },
    { id: "pr-dakar-gothic", nom: "DAKAR gothique", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Streetwear", "Dakar", "Typo"], vitrine: "#ffffff", fichier: "20261201_184812_76106223-d155-4139-a0d0-edcd0779f279" },
    { id: "pr-chrome-221", nom: "221 chrome Y2K", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Streetwear", "Mode"], vitrine: "#141414", fichier: "20261201_184810_7f6f4b44-fe16-4b92-8d2b-4522c9066590" },
    { id: "pr-korite", nom: "Korité Mubarak", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Religion", "Fêtes", "Culture"], vitrine: "#141414", fichier: "20261201_184809_75df83be-f5d2-4726-a063-d0817e60ae58" },
    { id: "pr-sama-gox", nom: "Sama Gox", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Dakar", "Culture", "Streetwear"], vitrine: "#ffffff", fichier: "20261201_184810_d6a84363-e4db-487a-a058-d0c0581261ac" },
    { id: "pr-leuk-bouki", nom: "Leuk & Bouki", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Enfants", "Culture", "Humour"], vitrine: "#ffffff", fichier: "20261201_184810_ba602284-427a-421a-8a62-942b9cd3ce0b" },
    { id: "pr-ndiaga-ndiaye", nom: "Ndiaga Ndiaye", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Dakar", "Culture", "Vintage"], vitrine: "#ffffff", fichier: "20261201_184811_6bf47d5f-02e8-4110-9f31-77901372dc06" },
    { id: "pr-jef-jel", nom: "Jëf Jël", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Religion", "Baye Fall", "Culture"], vitrine: "#ffffff", fichier: "20261201_184810_4e43817f-8e43-4fad-97e6-54e0980fa07b" },
    { id: "pr-teranga-warrior", nom: "Teranga Warrior", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Mode", "Geek", "Femme"], vitrine: "#ffffff", fichier: "20261201_184952_1029903d-9ff2-4862-bab2-ed5926535cde" },
    { id: "pr-senegal-90s", nom: "Sénégal 90s Classic", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sport", "Football", "Vintage"], vitrine: "#ffffff", fichier: "20261201_184950_becd65f7-9676-4e1e-a6d7-6d63a7fdb790" },
    { id: "pr-dieuredieuf", nom: "Dieuredieuf", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Wolof", "Typo", "Famille"], vitrine: "#ffffff", fichier: "20261201_184951_0cc686a2-3789-489f-b654-cb27e17e835f" },
    { id: "pr-sama-noppie", nom: "Sama Noppié", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Mariage", "Famille", "Wax"], vitrine: "#ffffff", fichier: "20261201_184953_47f4fec2-79b0-4bb7-9b88-14be197a9ce9" },
    { id: "pr-jakarta", nom: "Jakarta Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Dakar", "Humour", "Pop art"], vitrine: "#ffffff", fichier: "20261201_184952_b2298c45-6e18-4a2d-9419-1f6a864d8db5" },
    { id: "pr-sine-saloum", nom: "Sine Saloum", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Nature", "Voyage", "Culture"], vitrine: "#ffffff", fichier: "20261201_184951_39c0f115-c8b9-4230-8dfa-823708fd998b" },
    { id: "pr-djembe", nom: "Djembé mandala", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Musique", "Art", "Culture"], vitrine: "#ffffff", fichier: "20261201_184953_07bf0aff-c10f-4787-9eca-4633cbf5510d" },
    { id: "pr-night-senegal", nom: "Night in Sénégal", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Nature", "Baobab", "Art"], vitrine: "#141414", fichier: "20261201_184952_31ffda11-4a11-46cc-9dd1-061e97936b75" },
    // ----- Série 4 -----
    { id: "pr-magal", nom: "Touba Magal", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Religion"], vitrine: "#141414", fichier: "20261201_135632_8cf82abc-f3aa-42be-916f-1ecaca63ceaf" },
    { id: "pr-dakar-hoops", nom: "Dakar Hoops", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sport", "Basket", "Streetwear"], vitrine: "#141414", fichier: "20261201_135631_254d4af5-5de1-435f-9c8f-5189a1bdb6b1" },
    { id: "pr-taxi-dakar", nom: "Taxi Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Dakar", "Vintage"], vitrine: "#ffffff", fichier: "20261201_135632_bc5cfe8a-64aa-4cdf-9227-03edcca2b63f" },
    { id: "pr-class-2027", nom: "Class of 2027", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Étudiants", "Famille"], vitrine: "#ffffff", fichier: "20261201_135635_a37e7431-62b7-4012-a856-050e7e99de51" },
    { id: "pr-tailleur", nom: "Tailleur de Dakar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Business", "Culture", "Wax"], vitrine: "#ffffff", fichier: "20261201_135632_3204ec46-9e85-4c2b-aef8-af6e9f2a094a" },
    { id: "pr-diriyanke", nom: "Diriyanké", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Mode", "Femme", "Culture"], vitrine: "#ffffff", fichier: "20261201_135634_45761b62-88b1-4f42-8399-ced4ee175959" },
    { id: "pr-gamer-221", nom: "Gamer 221", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Tech", "Geek", "Humour"], vitrine: "#141414", fichier: "20261201_135635_0ac68ae3-7f76-43f9-b934-d660eb2e415a" },
    { id: "pr-kayar", nom: "Kayar pêche", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Mer"], vitrine: "#ffffff", fichier: "20261201_135631_35310615-2668-4bdb-977c-cd9c5e36ad60" },
    { id: "pr-borom-boppam", nom: "Borom boppam", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Streetwear", "Wolof", "Business"], vitrine: "#ffffff", fichier: "20261201_135718_b0f2fff1-f4ae-4b79-9d98-017615cb00c9" },
    { id: "pr-njaboot", nom: "Njaboot, la famille", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Famille", "Enfants", "Animaux"], vitrine: "#ffffff", fichier: "20261201_135721_96ceaf84-5c75-4b01-be22-16d52bf97c07" },
    // ----- Sénégal, fierté nationale -----
    { id: "pr-gainde", nom: "Gaïndé couronné", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sénégal", "Lion"], vitrine: "#141414", fichier: "20261201_124425_33b51415-5b98-4f67-8a16-6a42c03a017d" },
    { id: "pr-senegal-wax", nom: "SÉNÉGAL en wax", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Sénégal", "Wax", "Typo"], vitrine: "#ffffff", fichier: "20261201_124429_d6060d4f-ddca-4526-8acc-7f8c257173c5" },
    { id: "pr-proud", nom: "Proud of Senegal", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Sénégal", "Afrique", "Wax"], vitrine: "#ffffff", fichier: "20261201_124524_329ec4f4-ab8e-4a2b-8a19-b578cb3c35aa" },
    { id: "pr-teranga-baobab", nom: "Teranga, l'arbre de vie", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Nature", "Baobab"], vitrine: "#ffffff", fichier: "20261201_124427_39c5a1ff-3f31-4dad-a5b9-f938d0fdf153" },
    { id: "pr-teranga-graffiti", nom: "Teranga graffiti", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Streetwear", "Typo"], vitrine: "#ffffff", fichier: "20261201_124524_8a7b05fa-eb75-46d2-91f0-05436184a1dc" },
    // ----- Villes & voyages -----
    { id: "pr-dakar-221", nom: "Dakar 221 rétro", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Dakar", "Vintage"], vitrine: "#ffffff", fichier: "20261201_124423_a111570e-2a30-457c-b594-f7bba9089b5b" },
    { id: "pr-sunu-gaal", nom: "Sunu Gaal, la grande vague", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Mer", "Art"], vitrine: "#ffffff", fichier: "20261201_124422_f07a17d5-578b-4fd1-9462-88dbd5386b79" },
    { id: "pr-car-rapide", nom: "Car rapide pop art", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Dakar", "Pop art"], vitrine: "#ffffff", fichier: "20261201_124423_878cc8e3-a6b7-4034-96ee-614c746307cf" },
    { id: "pr-goree", nom: "Île de Gorée", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Voyage", "Vintage"], vitrine: "#ffffff", fichier: "20261201_125221_6a5f98ce-2c77-4aa4-a700-7b263a770e69" },
    { id: "pr-ngor-surf", nom: "Ngor Surf Club", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Plage", "Vintage"], vitrine: "#ffffff", fichier: "20261201_125116_2773629e-abf5-4928-8d81-94994f88f60e" },
    { id: "pr-niokolo", nom: "Éléphant du Niokolo-Koba", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Nature", "Animaux"], vitrine: "#ffffff", fichier: "20261201_125115_0ac70f39-337b-46d0-bcc6-5d05f52a1555" },
    // ----- Sport -----
    { id: "pr-lions-221", nom: "Lions 221", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sport", "Football"], vitrine: "#ffffff", fichier: "20261201_125113_d0c6781b-b94c-4618-8b7f-dbb09b58f3d3" },
    { id: "pr-laamb", nom: "Laamb, l'arène", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Sport", "Lutte"], vitrine: "#ffffff", fichier: "20261201_124424_b137c1e7-f8ec-4f40-80cc-028fd05667df" },
    { id: "pr-corniche-run", nom: "Corniche Run Club", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Sport", "Fitness"], vitrine: "#ffffff", fichier: "20261201_125219_38bb7eac-b016-49f9-89ed-da13d0f3970e" },
    // ----- Musique & mode -----
    { id: "pr-mbalax", nom: "Mbalax, maître du sabar", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Musique"], vitrine: "#ffffff", fichier: "20261201_124431_9f97a250-639a-4825-ae01-f6601666f526" },
    { id: "pr-galsen-hiphop", nom: "Galsen Hip Hop", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Musique", "Streetwear"], vitrine: "#141414", fichier: "20261201_125114_5ca60f61-c3f9-4f80-b1e3-b433559070fc" },
    { id: "pr-afro-futur", nom: "Afro Futur 221", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Mode", "Art"], vitrine: "#141414", fichier: "20261201_125220_c6767ca9-1a25-4ec8-ba1b-dd77a4c20e27" },
    { id: "pr-diongoma", nom: "Diongoma", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Culture", "Mode", "Femme", "Wax"], vitrine: "#ffffff", fichier: "20261201_124526_4ee71dd4-b669-4152-bc7b-4a12ec2a9f40" },
    // ----- Religion & fêtes -----
    { id: "pr-alhamdulillah", nom: "Alhamdulillah", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Religion", "Calligraphie"], vitrine: "#141414", fichier: "20261201_125112_497440da-6261-4235-b85f-beecbb99fb6a" },
    { id: "pr-tabaski", nom: "Tabaski Mubarak", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Culture", "Fêtes", "Enfants"], vitrine: "#ffffff", fichier: "20261201_125114_df74af30-ed45-4c1d-bdb6-062ab19d9361" },
    // ----- Famille & événements -----
    { id: "pr-yaay-boy", nom: "Yaay Boy, ma reine", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Famille", "Femme"], vitrine: "#ffffff", fichier: "20261201_125219_f68a0de9-ac2d-442c-8356-66afeea06e11" },
    { id: "pr-just-married", nom: "Just Married", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Mariage", "Famille"], vitrine: "#ffffff", fichier: "20261201_125218_af5d7b59-0518-4c89-a45a-b43dc09c6c09" },
    { id: "pr-petit-gainde", nom: "Petit Gaïndé", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Enfants", "Lion"], vitrine: "#ffffff", fichier: "20261201_125310_a3565d66-04f8-4da6-b6b9-20bdf8fe56d1" },
    { id: "pr-ndank-ndank", nom: "Ndank ndank", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Humour", "Enfants", "Wolof"], vitrine: "#ffffff", fichier: "20261201_124532_61e581c1-eb1f-484c-96de-8a32593ee11b" },
    // ----- Business, tech, cuisine, humour -----
    { id: "pr-boss-marche", nom: "Boss du Marché", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Business", "Typo"], vitrine: "#ffffff", fichier: "20261201_125118_e33cca59-8171-488b-9caa-cbf71c0b298d" },
    { id: "pr-dakar-tech", nom: "Dakar Tech", createur: "Defnice Studio", prix: 1000, tags: ["Premium", "Tech", "Geek"], vitrine: "#141414", fichier: "20261201_125220_852e2e2b-16b1-4933-922e-56c50b45b143" },
    { id: "pr-team-yassa", nom: "Team Yassa", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Cuisine", "Humour"], vitrine: "#ffffff", fichier: "20261201_125222_590566eb-4e29-4cd4-9dec-8bc6336034e8" },
    { id: "pr-attaya-cool", nom: "Attaya cool", createur: "Defnice Studio", prix: 500, tags: ["Premium", "Culture", "Humour", "Wolof"], vitrine: "#ffffff", fichier: "20261201_125112_097b302f-1c35-4714-be29-6048986385bf" },
  ];
  collection.forEach(d => {
    d.collection = "Premium";
    if (d.local) { d.src = d.local + ".webp?v=" + (d.v || 1); d.mini = d.local + "-m.webp?v=" + (d.v || 1); d.natW = d.natW || 2000; return; }
    d.distant = url(d.fichier) + ".png";
    d.natW = 2048; // résolution d'origine utilisée pour l'impression
    d.collection = "Premium";
    d.src = CFG.sansServeur ? d.distant : "api/?r=premium/" + d.id;
    d.mini = CFG.sansServeur ? d.distant : "api/?r=premium/" + d.id + "&t=m";
  });

  // ----- Lookbook : photos « portées à Dakar » (mannequins fictifs générés avec Higgsfield) -----
  const lookbook = [
    { id: "lb-gainde-corniche", design: "pr-gainde", produit: "tshirt", titre: "Gaïndé couronné", lieu: "Corniche, Dakar", fichier: "20261201_171355_6b4219fa-1e1a-4834-9db3-7ee0e22493d2", ext: "webp" },
    { id: "lb-wax-medina", design: "pr-senegal-wax", produit: "tshirt-femme", titre: "SÉNÉGAL en wax", lieu: "Médina, Dakar", fichier: "20261201_171356_a2d202f5-e831-4599-8cb8-6fbf04a41970", ext: "webp" },
    { id: "lb-hiphop-graffiti", design: "pr-galsen-hiphop", produit: "hoodie", titre: "Galsen Hip Hop", lieu: "Grand Yoff, Dakar", fichier: "20261201_171356_376cdca8-34c3-44e7-bb1e-e62b83e14350", ext: "webp" },
    { id: "lb-lions-supporters", design: "pr-lions-221", produit: "tshirt", titre: "Lions 221", lieu: "Jour de match", fichier: "20261201_171353_e8cc2d00-af04-425f-8eac-1bdd2148d773", ext: "webp" },
    { id: "lb-afro-futur", design: "pr-afro-futur", produit: "tshirt-femme", titre: "Afro Futur 221", lieu: "Plateau by night", fichier: "20261201_171357_f7ab663a-99bd-4548-ad7a-23128f51e6b9", ext: "webp" },
    { id: "lb-dakar221-ngor", design: "pr-dakar-221", produit: "tshirt", titre: "Dakar 221 rétro", lieu: "Plage de Ngor", fichier: "20261201_171354_5a63c3c9-6ad9-4312-819a-72a32bd9a5f8", ext: "webp" },
    { id: "lb-yaay-boy", design: "pr-yaay-boy", produit: "tshirt-femme", titre: "Yaay Boy, ma reine", lieu: "En famille", fichier: "20261201_171353_2494da26-f5e0-41b0-8424-aa14cdcb6aa0", ext: "webp" },
    { id: "lb-just-married", design: "pr-just-married", produit: "tshirt", titre: "Just Married", lieu: "Mariage à Saly", fichier: "20261201_171356_a22206d9-7cca-437c-8b46-bc79451d4ec0", ext: "webp" },
  ];
  lookbook.forEach(l => {
    l.distant = url(l.fichier) + "." + l.ext;
    l.src = CFG.sansServeur ? l.distant : "api/?r=premium/" + l.id;
  });
  window.SAMA_LOOKBOOK = lookbook;

  // ----- Médias de marque : vidéo d'accueil, pub verticale, image de partage WhatsApp/Facebook -----
  const medias = {
    heroVideo: { id: "hero-video", fichier: "20261201_172803_ef4eac2d-88c0-4b82-b57b-3a44837092ec", ext: "mp4" },
    pubVerticale: { id: "pub-verticale", fichier: "20261201_172806_80b5461c-0676-410c-9a80-ae5ed667f44b", ext: "mp4" },
    partage: { id: "partage-defnice", fichier: "20261202_110139_98999ac1-4f0b-479b-8916-cee131b39616", ext: "jpeg" },
    // Modèles 3D (Higgsfield / Meshy 7) pour la vue 3D de l'éditeur
    modeleTshirt: { id: "modele-3d-tshirt", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_133006_9eb76cba-96e3-40a4-b281-8d2d1261c930", ext: "glb" },
    modeleHoodie: { id: "modele-3d-hoodie", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_140908_1a5ff186-5160-4dfb-81b2-c94822a194bd", ext: "glb" },
    modelePolo: { id: "modele-3d-polo", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141210_ce9152ea-d2a7-4fa3-b8f5-22d2e222a29e", ext: "glb" },
    modeleTshirtFemme: { id: "modele-3d-tshirt-femme", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141211_c1791d03-eef7-4a65-ae68-f325e63d372d", ext: "glb" },
    modeleManchesLongues: { id: "modele-3d-manches-longues", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141211_03cb7520-6fd7-4783-9a0a-6bb234a12733", ext: "glb" },
    modeleDebardeur: { id: "modele-3d-debardeur", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141212_195a47bf-fbc8-4715-aaba-b098befed2fc", ext: "glb" },
    modeleCasquette: { id: "modele-3d-casquette", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141343_3880948b-c64b-4839-a3cb-5e0e23d3f392", ext: "glb" },
    modeleTote: { id: "modele-3d-tote", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141344_96278fdd-ab43-4688-8c55-461daf3aa35a", ext: "glb" },
    modeleCoussin: { id: "modele-3d-coussin", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141345_bf2f7238-1514-4783-9b0f-ee7037d0dc1d", ext: "glb" },
    modeleCoque: { id: "modele-3d-coque", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_141346_591e2425-30f4-41e5-9160-87937cfab293", ext: "glb" },
    modeleMug: { id: "modele-3d-mug", fichier: "user_3N0geLH1OBUB0SGtLPAhAKYJ2ET/hf_20261205_133008_69086d9b-f7bc-4dd8-ae16-c9d8edcddd5c", ext: "glb" },
  };
  Object.values(medias).forEach(x => {
    x.distant = url(x.fichier) + "." + x.ext;
    x.src = CFG.sansServeur ? x.distant : "api/?r=premium/" + x.id;
  });
  window.SAMA_MEDIAS = medias;
  window.SAMA_PREMIUM = collection;
  // Les anciens designs vectoriels basiques sont archivés : invisibles, mais toujours valides pour les paniers et commandes existants
  window.SAMA_DESIGNS.forEach(d => { d.archive = true; });
  window.SAMA_DESIGNS.unshift(...collection);
})();
