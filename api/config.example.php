<?php
// Copie ce fichier en "config.php" (même dossier) puis modifie les valeurs.
return [
  // Mot de passe de l'espace admin (admin.html). Choisis-en un long et unique.
  'admin_token' => 'CHANGE-MOI',
  // Facultatif : clé API Gemini pour générer des designs depuis l'admin (Studio IA).
  // À créer gratuitement sur https://aistudio.google.com/apikey
  'gemini_api_key' => '',
  // E-mail de l'administrateur (optionnel) : demandé en plus du mot de passe
  'admin_email' => '',
  'gemini_modele' => 'gemini-3.1-flash-image',
  // Paiement Wave Business (laisser vide tant que le compte marchand n'est pas activé)
  'wave_api_key' => '',
  'wave_webhook_secret' => '',
  // Facultatif : e-mail qui reçoit une alerte à chaque commande.
  'email_notification' => '',
  // Facultatif : dossier de stockage. Par défaut : un dossier "samaprint-data"
  // à côté de public_html (inaccessible depuis le web), sinon api/data.
  'data_dir' => '',
];
