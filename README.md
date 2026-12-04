# Defnice 🇸🇳

Plateforme de **textiles et objets personnalisés** pour le Sénégal, sur le modèle de l'impression à la demande : le client choisit un produit, le personnalise en direct (texte, photo, logo, design de créateur), paie par **Wave, Orange Money, Free Money ou à la livraison**, et reçoit sa commande partout au Sénégal.

## Fonctionnalités

| Côté client | Côté gestion |
|---|---|
| Atelier mobile-first : barre d'outils en bas, panneaux glissants, zoom automatique sur la zone d'impression | Tableau de bord `/admin` protégé par mot de passe |
| Texte : 16 polices, **texte en arc**, espacement, contour, modèles prêts (mariage, baptême, équipe…) | Liste des commandes, changement de statut |
| Photo ou logo : **retrait du fond blanc**, indicateur de qualité d'impression et taille en cm | Téléchargement des **fichiers d'impression PNG haute définition** par face |
| **Comptes clients** : historique des commandes, favoris ❤️, créations sauvegardées | **Codes promo** (%, montant, minimum, date, limite) |
| **Boutiques de créateurs** : page publique, tableau de bord des ventes et des gains | **Avis clients vérifiés** (après livraison uniquement), modération |
| **Fiche design** façon Redbubble : le design sur les 10 produits, partage WhatsApp/Facebook | Bouton « Prévenir le client sur WhatsApp » avec un message adapté au statut |
| **Centre d'aide** : FAQ, guide des tailles, livraison et retours, CGV (modèle), contact | **Application installable** sur le téléphone (PWA) |
| **Collection Sénégal** (15 designs) : Touba, Tivaouane, Renaissance africaine, laamb, mbalax, ceebu jën, attaya, car rapide, Ndar, Lac Rose, Casamance, devise nationale… |
| **Studio IA Gemini** dans l'admin : génère un design, retire le fond, publie sur la marketplace |
| Gestes tactiles (pincer pour zoomer/tourner), guides d'alignement, annuler / rétablir, miroir |
| **Mockups réalistes** recolorables (volume, plis, maille, coutures) : le design s'imprime dans les plis du tissu, s'enroule autour du mug · 12 designs originaux | Demandes de devis et designs proposés par les créateurs |
| 6 produits : t-shirt, polo, sweat, casquette, tote bag, mug | Lien WhatsApp direct vers chaque client |
| Prix en FCFA, remises volume automatiques (-10 % à -25 %) | |
| Livraison par zone (Dakar, banlieue, Thiès/Mbour, régions, retrait) | |
| Paiement mobile money avec référence + confirmation WhatsApp | |
| Suivi de commande par numéro | |
| Page « Commandes en volume » avec simulateur et devis | |
| Espace créateurs : proposition de designs avec commission | |

## Mettre en ligne sur Hostinger (recommandé)

Le site fonctionne sur **toutes les offres d'hébergement Hostinger** (Premium, Business, Cloud) grâce à l'API PHP du dossier `api/`. Il n'y a rien à installer et aucune base de données à créer.

1. **hPanel → Sites web → Gérer → Gestionnaire de fichiers**, puis ouvre `public_html`. Supprime le `default.php` s'il existe.
2. **Envoie** le fichier `samaprint-hostinger.zip`, puis fais un clic droit et choisis **Extraire** dans `public_html`.
   Sans le ZIP, copie : `index.html`, `admin.html`, `.htaccess`, `css/`, `js/`, `api/`.
3. **Mot de passe admin** : dans `api/`, ouvre `config.php` (crée-le à partir de `config.example.php` s'il manque) et indique ton `admin_token`.
4. **PHP 8.1 ou plus** : hPanel → Avancé → Configuration PHP. C'est la valeur par défaut chez Hostinger.
5. **HTTPS** : hPanel → Sécurité → SSL. Active le certificat gratuit, puis **Forcer HTTPS**.
6. **Teste** :
   - `https://ton-domaine/api/?r=` doit afficher `{"ok":true,...}` ;
   - passe une commande d'essai ;
   - ouvre `https://ton-domaine/admin.html`.

**Où sont les commandes ?** Dans un dossier `samaprint-data/` créé automatiquement **à côté** de `public_html`, donc inaccessible depuis le web. Si ce n'est pas possible, il est créé dans `api/data/`, protégé par `.htaccess`. Pense à le sauvegarder (hPanel → Sauvegardes).

**Mettre à jour le site** : remplace les fichiers. `api/config.php` et les commandes ne sont pas touchés, et les visiteurs reçoivent la nouvelle version tout de suite.

### Déploiement depuis GitHub (mises à jour automatiques)

1. hPanel → **Avancé → Git** → connecte GitHub, puis choisis le dépôt `Samaprint`, la branche `main` et le dossier `public_html`. Ce dossier doit être **vide** : supprime `default.php` avant.
2. Après le premier déploiement, dans le **Gestionnaire de fichiers** → `public_html/api/`, copie `config.example.php` en **`config.php`** et remplace `CHANGE-MOI` par ton mot de passe admin. Ce fichier n'est volontairement pas dans GitHub, car le dépôt est public.
3. Ensuite, chaque modification poussée sur `main` est mise en ligne automatiquement. `config.php` et les commandes sont conservés.

### Hostinger en application Node.js (Web App, déploiement GitHub)

Si ton site Hostinger est une **application Node.js** (offres Business ou Cloud), c'est `server.js` qui sert le site et l'API, avec exactement les mêmes fonctions que la version PHP.

- Réglages de build : Node **18 ou plus**, gestionnaire **npm**, fichier d'entrée **server.js**, commande de démarrage `npm start`.
- **Variables d'environnement** (hPanel → ton application → Paramètres) :
  - `ADMIN_TOKEN` : le mot de passe de l'admin (obligatoire) ;
  - `GEMINI_API_KEY` : pour le Studio IA (facultatif) ;
  - `DATA_DIR` : facultatif. Par défaut, les données vont dans `~/samaprint-data`, en dehors du dossier de l'application, donc elles sont **conservées** à chaque redéploiement.
- Chaque push sur `main` redéploie automatiquement.

### Autres options

- **En local** : crée `api/config.php` (à partir de l'exemple), lance `php -S localhost:8000` à la racine, puis ouvre http://localhost:8000. Il faut PHP 8.1 ou plus.

### Sécurité intégrée

- Les **prix sont recalculés par le serveur** à partir du catalogue (`js/*.js`). Un client qui modifierait le prix dans son navigateur est corrigé, et l'admin affiche une alerte.
- L'admin est protégé par mot de passe. Les identifiants de commande sont contrôlés, et les fichiers sensibles (`config.php`, données, `.git`) sont bloqués.
- Si le serveur ne répond pas au moment de commander, le client voit un message et **son panier est conservé**. Aucune commande n'est perdue en silence.

## Personnaliser

Tout se règle dans **`js/config.js`** :

- `whatsapp` : ton numéro WhatsApp Business (format `221771234567`)
- `paiement` : tes numéros marchands Wave, Orange Money et Free Money
- `livraison` : zones et tarifs
- `prixImpressionFace`, `remisesVolume`, `commissionCreateur`

Produits et prix : **`js/products.js`**. Designs : **`js/designs.js`**. Les créateurs indiqués sont des exemples, à remplacer par tes vrais créateurs.

## Studio IA (Gemini) : créer des designs en quelques secondes

Dans **admin.html → ✨ Studio IA**, tu décris une idée (« Lion couronné, texte GAÏNDÉ ») et tu choisis un style (streetwear, wax, vintage, typographie…). Gemini génère le design. Le site retire ensuite le fond blanc, recadre le design, et te le montre sur un t-shirt blanc et sur un t-shirt noir. Il ne reste qu'à choisir le nom et le prix, puis à **publier** : le design apparaît aussitôt sur la marketplace avec un badge « Nouveau ». Son prix est vérifié par le serveur.

1. Crée une clé API gratuite sur https://aistudio.google.com/apikey.
2. Ajoute-la dans `api/config.php` : `'gemini_api_key' => 'ta-clé'`.
3. Modèle par défaut : `gemini-3.1-flash-image` (Nano Banana 2), avec repli automatique sur d'autres modèles d'images Gemini.

Tu peux aussi **importer** une image créée ailleurs (app Gemini, Canva…), ou publier en un clic un design proposé par un créateur.

## Mockups réalistes

Les visuels produits (`mockups/*.webp`) sont générés par `tools/mockups.py`. Ce sont des rendus 3D procéduraux, libres de droits : la lumière, les plis, la maille et les coutures sont codés dans une image en niveaux de gris, et le site recolore le produit et applique la même lumière sur le design.

- Regénérer : `pip install numpy scipy pillow` puis `python3 tools/mockups.py`. Augmente ensuite `VERSION_MOCKUPS` dans `js/editor.js`.
- **Photos réelles (vues de face)** : les vues de face des 10 produits viennent de photos de produits blancs (générées avec Higgsfield / GPT Image 2.6), rangées dans `photos-source/`. `python3 tools/importer_photos.py` les détoure, les centre et les convertit en mockups recolorables. Pour utiliser **tes propres photos**, dépose `photos-source/{produit}-{vue}.png` (produit blanc, fond transparent), relance l'outil et augmente `VERSION_MOCKUPS`.
- Ordre conseillé : `tools/mockups.py` (vues de dos en 3D) **puis** `tools/importer_photos.py` (vues de face en photo), sinon les photos seraient écrasées.

## Structure

```
index.html        Boutique (application monopage)
admin.html        Espace administration
api/index.php     API PHP (Hostinger et tout hébergement PHP 8.1+)
api/config.example.php  Modèle de configuration (mot de passe admin…)
.htaccess         Sécurité et cache (Apache / LiteSpeed)
api/extras.php    Comptes clients, boutiques créateurs, codes promo, avis
js/compte.js      Pages compte, fiche design, boutique créateur, centre d'aide
sw.js, manifest.webmanifest, icons/  Application installable (PWA)
css/style.css     Styles (responsive mobile)
js/config.js      Réglages de la boutique
js/products.js    Catalogue et dessins des produits
js/designs.js     Galerie de designs (SVG)
js/designs-senegal.js  Collection Sénégal (SVG)
js/editor.js      Éditeur de personnalisation (canvas, rendu sur mockups)
mockups/          Visuels produits réalistes (générés par tools/mockups.py)
js/store.js       Panier, commandes, devis (API ou stockage local)
js/app.js         Pages et navigation
```

## Prochaines étapes conseillées

1. **Paiement automatique** : brancher l'API Wave Business, PayDunya ou CinetPay pour confirmer les paiements sans capture d'écran.
2. **Base de données** : passer de `data/*.json` à PostgreSQL ou Supabase quand le volume augmente.
3. **Comptes clients et créateurs** : historique, tableau des gains, versements.
4. **Notifications** : SMS ou WhatsApp automatiques à chaque changement de statut.


## Collection Premium (Higgsfield)

`js/designs-premium.js` liste 70 illustrations (dont 3 portraits de Serigne Touba dans designs/) HD générées avec Higgsfield. Au premier démarrage, le serveur
(Node ou PHP) télécharge chaque image depuis le CDN Higgsfield, retire un éventuel fond blanc, recadre,
crée deux tailles (1200 px pour l'atelier, 360 px pour les vignettes) et les garde dans `samaprint-data/premium/`.
Elles sont ensuite servies par `api/?r=premium/ID` (et `&t=m` pour la vignette). Pour l'impression,
l'original 2048 px est dans `samaprint-data/premium/ID-orig.png`.
Pour ajouter un design : ajoute une ligne dans `js/designs-premium.js` avec l'identifiant de fichier Higgsfield.

## Médias de marque

- Vidéo d'accueil : `api/?r=premium/hero-video` (lue en fond du hero, coupée en mode économie de données).
- Pub verticale pour statuts WhatsApp / TikTok : `https://ton-domaine/api/?r=premium/pub-verticale`.
- Image de partage WhatsApp / Facebook : `api/?r=premium/partage-defnice` (adresse absolue injectée par server.js dans `og:image`).

## Paiement Wave automatique (Wave Business API)

1. Ouvre un compte **Wave Business** (NINEA + RCCM) sur business.wave.com.
2. Dans le portail Wave Business → Développeurs : crée une **clé API** (droit « Checkout ») et un **webhook** vers
   `https://ton-domaine/api/?r=wave/webhook` (événement `checkout.session.completed`). Copie le **secret de signature**.
3. Hostinger (Node) → variables d'environnement : `WAVE_API_KEY` et `WAVE_WEBHOOK_SECRET`, puis redéploie.
   Version PHP : `wave_api_key` et `wave_webhook_secret` dans `api/config.php`.
4. Dès que la clé est présente, le choix « Wave » au paiement ouvre directement l'application Wave avec le bon montant ;
   la commande passe en « Payée » toute seule (webhook signé + vérification au retour du client).


## Connexion admin (e-mail + mot de passe)

Variables d'environnement Hostinger (Node) : `ADMIN_EMAIL` (e-mail de l'administrateur) et `ADMIN_TOKEN` (mot de passe).
Version PHP : `admin_email` et `admin_token` dans `api/config.php`. Ne jamais écrire ces valeurs dans le code (dépôt public).
Après 10 tentatives ratées, l'accès est bloqué 15 minutes pour cette adresse IP.

## Domaine
Le site principal est **https://defnice.com**. `www.defnice.com` et l'adresse provisoire `*.hostingersite.com` redirigent (301) vers lui ; `robots.txt` et `sitemap.xml` sont générés par le serveur. Pour changer de domaine : variable d'environnement `SITE_HOTE` (ex. `defnice.sn`).

## Référencement (SEO)
`lib/seo.js` : chaque design et produit a une adresse indexable (`/design/ID`, `/produit/ID`, `/designs`, `/produits`) servie avec son propre titre, sa description, son image, une balise canonique et des données structurées schema.org (Product + prix en XOF, OnlineStore). L'application bascule ensuite sur la route `#/…`. `sitemap.xml` liste toutes ces pages avec leurs images. Les liens partagés d'un design utilisent `/design/ID` (aperçu WhatsApp avec l'image du design).
