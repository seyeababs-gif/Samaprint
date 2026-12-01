# SamaPrint 🇸🇳

Plateforme de **textiles et objets personnalisés** pour le Sénégal, sur le modèle de l'impression à la demande : le client choisit un produit, le personnalise en direct (texte, photo, logo, design de créateur), paie par **Wave, Orange Money, Free Money ou à la livraison**, et reçoit sa commande partout au Sénégal.

## Fonctionnalités

| Côté client | Côté gestion |
|---|---|
| Atelier mobile-first : barre d'outils en bas, panneaux glissants, zoom automatique sur la zone d'impression | Tableau de bord `/admin` protégé par mot de passe |
| Texte : 16 polices, **texte en arc**, espacement, contour, modèles prêts (mariage, baptême, équipe…) | Liste des commandes, changement de statut |
| Photo ou logo : **retrait du fond blanc**, indicateur de qualité d'impression et taille en cm | Téléchargement des **fichiers d'impression PNG haute définition** par face |
| Gestes tactiles (pincer pour zoomer/tourner), guides d'alignement, annuler / rétablir, miroir |
| Rendu réaliste (volume et plis du tissu sur l'impression) · 12 designs originaux | Demandes de devis et designs proposés par les créateurs |
| 6 produits : t-shirt, polo, sweat, casquette, tote bag, mug | Lien WhatsApp direct vers chaque client |
| Prix en FCFA, remises volume automatiques (-10 % à -25 %) | |
| Livraison par zone (Dakar, banlieue, Thiès/Mbour, régions, retrait) | |
| Paiement mobile money avec référence + confirmation WhatsApp | |
| Suivi de commande par numéro | |
| Page « Commandes en volume » avec simulateur et devis | |
| Espace créateurs : proposition de designs avec commission | |

## Démarrer

Aucune dépendance à installer : il faut seulement Node.js 18 ou plus.

```bash
git clone https://github.com/seyeababs-gif/samaprint.git
cd samaprint
ADMIN_TOKEN=ton-mot-de-passe node server.js
```

- Boutique : http://localhost:3000
- Admin : http://localhost:3000/admin

Les commandes, devis et designs sont enregistrés dans `data/*.json`. Ce dossier n'est pas versionné et n'est pas accessible depuis le web.

> Le site fonctionne aussi **sans serveur**, par exemple sur GitHub Pages. Les commandes sont alors gardées dans le navigateur, et la confirmation passe par WhatsApp.

## Personnaliser

Tout se règle dans **`js/config.js`** :

- `whatsapp` : ton numéro WhatsApp Business (format `221771234567`)
- `paiement` : tes numéros marchands Wave, Orange Money et Free Money
- `livraison` : zones et tarifs
- `prixImpressionFace`, `remisesVolume`, `commissionCreateur`

Produits et prix : **`js/products.js`**. Designs : **`js/designs.js`**. Les créateurs indiqués sont des exemples, à remplacer par tes vrais créateurs.

## Structure

```
index.html        Boutique (application monopage)
admin.html        Espace administration
server.js         Serveur Node sans dépendance (fichiers + API JSON)
css/style.css     Styles (responsive mobile)
js/config.js      Réglages de la boutique
js/products.js    Catalogue et dessins des produits
js/designs.js     Galerie de designs (SVG)
js/editor.js      Éditeur de personnalisation (canvas)
js/store.js       Panier, commandes, devis (API ou stockage local)
js/app.js         Pages et navigation
```

## Mise en ligne

- **Avec serveur** (recommandé) : Render, Railway, Fly.io ou un VPS. Commande de démarrage `node server.js`, variable `ADMIN_TOKEN`. Prévois un disque persistant pour `data/`.
- **Sans serveur** : active GitHub Pages sur la branche `main`.

## Prochaines étapes conseillées

1. **Paiement automatique** : brancher l'API Wave Business, PayDunya ou CinetPay pour confirmer les paiements sans capture d'écran.
2. **Prix recalculés côté serveur** : aujourd'hui, le total vient du navigateur. Il faut le recalculer sur le serveur avant d'encaisser de vrais paiements.
3. **Base de données** : passer de `data/*.json` à PostgreSQL ou Supabase quand le volume augmente.
4. **Comptes clients et créateurs** : historique, tableau des gains, versements.
5. **Notifications** : SMS ou WhatsApp automatiques à chaque changement de statut.
