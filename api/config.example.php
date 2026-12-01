<?php
// Copie ce fichier en "config.php" (même dossier) puis modifie les valeurs.
return [
  // Mot de passe de l'espace admin (admin.html). Choisis-en un long et unique.
  'admin_token' => 'CHANGE-MOI',
  // Facultatif : e-mail qui reçoit une alerte à chaque commande.
  'email_notification' => '',
  // Facultatif : dossier de stockage. Par défaut : un dossier "samaprint-data"
  // à côté de public_html (inaccessible depuis le web), sinon api/data.
  'data_dir' => '',
];
