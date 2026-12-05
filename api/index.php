<?php
/**
 * API Defnice — version PHP (compatible avec tous les hébergements Hostinger).
 * Routes (paramètre ?r=) :
 *   POST commandes                  → créer une commande (public, prix recalculés ici)
 *   GET  commandes/{ID}             → suivi public (statut et total uniquement)
 *   GET  commandes                  → liste (admin)
 *   POST commandes/{ID}/statut      → changer le statut (admin)
 *   POST devis | designs            → créer (public)
 *   GET  devis | designs            → liste (admin)
 * L'admin s'authentifie avec l'en-tête X-Admin-Token (voir config.php).
 */
declare(strict_types=1);

date_default_timezone_set('Africa/Dakar');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

const STATUTS = ['En attente de paiement', 'Payée', 'En production', 'Expédiée', 'Livrée', 'Annulée'];
const MAX_CORPS = 25 * 1024 * 1024;

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$TOKEN = (string)($config['admin_token'] ?? '');

// ---------- Stockage : de préférence hors du dossier public ----------
function dossier_donnees(array $config): string {
  if (!empty($config['data_dir'])) $d = $config['data_dir'];
  else {
    $parent = dirname(__DIR__, 2); // ex. /home/u123/domains/monsite.com
    $d = (is_dir($parent) && is_writable($parent)) ? $parent . '/samaprint-data' : __DIR__ . '/data';
  }
  if (!is_dir($d) && !@mkdir($d, 0750, true)) repondre(500, ['erreur' => 'Impossible de créer le dossier de données']);
  foreach (['commandes', 'devis', 'designs', 'publies'] as $s) if (!is_dir("$d/$s")) @mkdir("$d/$s", 0750, true);
  if (str_starts_with($d, __DIR__) && !is_file("$d/.htaccess")) @file_put_contents("$d/.htaccess", "Require all denied\nDeny from all\n");
  return $d;
}

function repondre(int $code, $data): void {
  http_response_code($code);
  echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
function corps(): array {
  $taille = (int)($_SERVER['CONTENT_LENGTH'] ?? 0);
  if ($taille > MAX_CORPS) repondre(413, ['erreur' => 'Requête trop volumineuse']);
  $brut = file_get_contents('php://input') ?: '{}';
  $d = json_decode($brut, true);
  if (!is_array($d)) repondre(400, ['erreur' => 'JSON invalide']);
  return $d;
}
function txt($v, int $max = 500): string { return mb_substr(trim((string)($v ?? '')), 0, $max); }
function est_admin(string $token): bool {
  if ($token === '' || $token === 'CHANGE-MOI') return false;
  $h = $_SERVER['HTTP_X_ADMIN_TOKEN'] ?? '';
  if ($h === '' && function_exists('getallheaders')) foreach (getallheaders() as $k => $v) if (strtolower($k) === 'x-admin-token') $h = $v;
  if (!hash_equals($token, (string)$h)) return false;
  // E-mail admin optionnel (admin_email dans config.php)
  $email = strtolower(trim((string)($GLOBALS['config']['admin_email'] ?? '')));
  if ($email === '') return true;
  $e = $_SERVER['HTTP_X_ADMIN_EMAIL'] ?? '';
  if ($e === '' && function_exists('getallheaders')) foreach (getallheaders() as $k => $v) if (strtolower($k) === 'x-admin-email') $e = $v;
  return hash_equals($email, strtolower(trim((string)$e)));
}
function exiger_admin(string $token): void {
  if ($token === '' || $token === 'CHANGE-MOI') repondre(401, ['erreur' => "Admin désactivé : définis admin_token dans api/config.php"]);
  if (!est_admin($token)) repondre(401, ['erreur' => 'Accès refusé']);
}
function id_valide(string $id): bool { return (bool)preg_match('/^[A-Z]{2}-[A-Z0-9]{3,16}$/i', $id); }
function nouvel_id(string $prefixe): string { return $prefixe . '-' . strtoupper(substr(base_convert((string)(int)(microtime(true) * 1000), 10, 36), -6)) . strtoupper(bin2hex(random_bytes(1))); }

function ecrire(string $fichier, array $data): void {
  $tmp = $fichier . '.' . bin2hex(random_bytes(4)) . '.tmp';
  if (file_put_contents($tmp, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), LOCK_EX) === false || !rename($tmp, $fichier)) {
    @unlink($tmp); repondre(500, ['erreur' => "Impossible d'enregistrer"]);
  }
}
function lire(string $fichier): ?array { $c = @file_get_contents($fichier); return $c ? json_decode($c, true) : null; }
function liste(string $dossier, int $max = 500): array {
  $f = glob($dossier . '/*.json') ?: [];
  usort($f, fn($a, $b) => filemtime($b) <=> filemtime($a));
  return array_values(array_filter(array_map('lire', array_slice($f, 0, $max))));
}

// ---------- Catalogue : lu directement dans les fichiers du site (source unique) ----------
function catalogue(): ?array {
  $js = dirname(__DIR__) . '/js/';
  $cfg = @file_get_contents($js . 'config.js'); $prd = @file_get_contents($js . 'products.js'); $dsg = @file_get_contents($js . 'designs.js') . @file_get_contents($js . 'designs-senegal.js') . @file_get_contents($js . 'designs-premium.js');
  if (!$cfg || !$prd || !$dsg) return null;
  $c = ['produits' => [], 'designs' => [], 'livraison' => [], 'remises' => [], 'impression' => null];
  preg_match_all('/id:\s*"([\w-]+)",\s*nom:\s*"[^"]*",\s*categorie:\s*"[^"]*",\s*prix:\s*(\d+)/u', $prd, $m, PREG_SET_ORDER);
  foreach ($m as $x) $c['produits'][$x[1]] = (int)$x[2];
  preg_match_all('/id:\s*"([\w-]+)",\s*nom:\s*"[^"]*",\s*createur:\s*"[^"]*",\s*prix:\s*(\d+)/u', $dsg, $m, PREG_SET_ORDER);
  foreach ($m as $x) $c['designs'][$x[1]] = (int)$x[2];
  preg_match_all('/\{\s*id:\s*"([\w-]+)",\s*label:\s*"[^"]*",\s*prix:\s*(\d+)/u', $cfg, $m, PREG_SET_ORDER);
  foreach ($m as $x) $c['livraison'][$x[1]] = (int)$x[2];
  preg_match_all('/\{\s*min:\s*(\d+),\s*remise:\s*(\d+)\s*\}/', $cfg, $m, PREG_SET_ORDER);
  foreach ($m as $x) $c['remises'][] = ['min' => (int)$x[1], 'remise' => (int)$x[2]];
  usort($c['remises'], fn($a, $b) => $b['min'] <=> $a['min']);
  if (preg_match('/prixImpressionFace:\s*(\d+)/', $cfg, $x)) $c['impression'] = (int)$x[1];
  if (!$c['produits'] || $c['impression'] === null || !$c['livraison']) return null;
  global $D;
  foreach (glob(($D ?? '') . '/publies/*.json') ?: [] as $f) { $p = lire($f); if ($p) $c['designs'][$p['id']] = (int)$p['prix']; }
  return $c;
}

// ---------- Gemini (génération de designs) ----------
function gemini(array $config, string $prompt): array {
  $cle = (string)($config['gemini_api_key'] ?? '');
  if ($cle === '') repondre(400, ['erreur' => "Ajoute ta clé Gemini (gemini_api_key) dans api/config.php"]);
  if (!function_exists('curl_init')) repondre(500, ['erreur' => "L'extension PHP cURL est requise"]);
  @set_time_limit(150);
  $modeles = array_values(array_unique(array_filter([$config['gemini_modele'] ?? '', 'gemini-3.1-flash-image', 'gemini-nano-banana-2.1', 'gemini-2.5-flash-image'])));
  $corps = json_encode(['contents' => [['parts' => [['text' => $prompt]]]],
    'generationConfig' => ['responseModalities' => ['IMAGE'], 'imageConfig' => ['aspectRatio' => '1:1']]]);
  $derniere = 'Aucune réponse';
  foreach ($modeles as $m) foreach (['v1beta', 'v1'] as $v) {
    $ch = curl_init("https://generativelanguage.googleapis.com/$v/models/$m:generateContent");
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 120,
      CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-goog-api-key: ' . $cle], CURLOPT_POSTFIELDS => $corps]);
    $rep = curl_exec($ch); $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE); $err = curl_error($ch); curl_close($ch);
    if ($rep === false) { $derniere = "Connexion à Gemini impossible : $err"; continue; }
    $d = json_decode($rep, true);
    if ($code === 404) { $derniere = "Modèle $m introuvable"; continue; }
    if ($code >= 400) repondre(502, ['erreur' => 'Gemini : ' . ($d['error']['message'] ?? "erreur $code")]);
    foreach (($d['candidates'][0]['content']['parts'] ?? []) as $part) {
      $img = $part['inlineData'] ?? $part['inline_data'] ?? null;
      if ($img && !empty($img['data'])) return ['image' => 'data:' . ($img['mimeType'] ?? $img['mime_type'] ?? 'image/png') . ';base64,' . $img['data'], 'modele' => $m];
    }
    repondre(502, ['erreur' => "Gemini n'a pas renvoyé d'image (contenu refusé ou demande trop vague). Reformule l'idée."]);
  }
  repondre(502, ['erreur' => $derniere]);
}

const STYLES_IA = [
  'streetwear' => "streetwear graphic, bold, urban, high contrast, thick clean outlines",
  'wax' => "inspired by West African wax print patterns, vibrant geometric shapes, bold flat colors",
  'vintage' => "vintage retro badge, distressed-free clean look, 70s sunset palette, circular emblem",
  'typo' => "bold typographic design, the text is the main subject, perfectly spelled, strong layout",
  'ligne' => "minimal single-line art, elegant, one or two colors",
  'manga' => "dynamic illustration style with bold ink lines and flat cel shading",
];
function prompt_design(string $idee, string $style): string {
  $st = STYLES_IA[$style] ?? STYLES_IA['streetwear'];
  return "Create a print-ready graphic design for a custom T-shirt. Subject: $idee. Style: $st. "
    . "Vector-like illustration with flat solid colors and crisp edges, centered composition, the design fills the frame. "
    . "Isolated on a pure plain solid white background (#FFFFFF) with nothing else: no T-shirt, no mockup, no person wearing it, no shadow, no frame, no watermark. "
    . "Any text must be spelled exactly as written in the subject.";
}

// Recalcule les prix à partir du catalogue (on ne fait jamais confiance au navigateur)
function recalculer(array $lignes, string $zoneId, array $cat): array {
  $sous = 0; $qteTot = 0; $sorties = [];
  foreach ($lignes as $l) {
    $pid = (string)($l['produitId'] ?? '');
    if (!isset($cat['produits'][$pid])) repondre(400, ['erreur' => "Produit inconnu : $pid"]);
    $tailles = [];
    foreach ((array)($l['tailles'] ?? []) as $t => $n) { $n = (int)$n; if ($n > 0 && $n <= 5000) $tailles[txt($t, 20)] = $n; }
    $qte = array_sum($tailles);
    if ($qte < 1) repondre(400, ['erreur' => 'Quantité invalide']);
    $faces = 0; $designs = [];
    foreach ((array)($l['design']['objets'] ?? []) as $vue => $objets) {
      if (is_array($objets) && count($objets) > 0) $faces++;
      foreach ((array)$objets as $o) {
        $did = (string)($o['designId'] ?? '');
        if ($did !== '' && isset($cat['designs'][$did])) $designs[$did] = $cat['designs'][$did];
      }
    }
    if ($faces < 1) repondre(400, ['erreur' => 'Article sans personnalisation']);
    $unitaire = $cat['produits'][$pid] + $faces * $cat['impression'] + array_sum($designs);
    $sous += $unitaire * $qte; $qteTot += $qte;
    $l['tailles'] = $tailles; $l['prixUnitaire'] = $unitaire; $l['faces'] = $faces;
    $sorties[] = $l;
  }
  $pct = 0;
  foreach ($cat['remises'] as $r) if ($qteTot >= $r['min']) { $pct = $r['remise']; break; }
  $remise = (int)round($sous * $pct / 100);
  $livraison = $cat['livraison'][$zoneId] ?? null;
  if ($livraison === null) repondre(400, ['erreur' => 'Zone de livraison inconnue']);
  return [$sorties, ['qteTotale' => $qteTot, 'sousTotal' => $sous, 'pct' => $pct, 'remise' => $remise, 'livraison' => $livraison, 'total' => $sous - $remise + $livraison]];
}

// ---------- Routage ----------
$route = trim((string)($_GET['r'] ?? ''), '/');
$parts = $route === '' ? [] : explode('/', $route);
$methode = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($methode === 'OPTIONS') repondre(204, null);
$ressource = $parts[0] ?? '';
$id = $parts[1] ?? '';

if ($ressource === '') repondre(200, ['ok' => true, 'service' => 'Defnice API', 'php' => PHP_VERSION]);
$D = dossier_donnees($config);
$GLOBALS['D'] = $D;
require __DIR__ . '/extras.php';

if ($ressource === 'commandes') {
  if ($methode === 'POST' && $id === '') {
    $c = corps();
    $cli = (array)($c['client'] ?? []);
    if (txt($cli['nom'] ?? '') === '' || !preg_match('/^[+\d][\d\s]{7,15}$/', txt($cli['telephone'] ?? '', 30)))
      repondre(400, ['erreur' => 'Nom ou téléphone invalide']);
    $lignes = (array)($c['lignes'] ?? []);
    if (!$lignes || count($lignes) > 50) repondre(400, ['erreur' => 'Panier vide ou trop grand']);
    $paiement = txt($c['paiement'] ?? '', 20);
    if (!in_array($paiement, ['wave'], true)) repondre(400, ['erreur' => 'Moyen de paiement invalide']);
    $liv = (array)($c['livraison'] ?? []);
    $zoneId = txt($liv['zoneId'] ?? '', 30);

    $cat = catalogue();
    $alerte = null;
    if ($cat) {
      [$lignes, $totaux] = recalculer($lignes, $zoneId, $cat);
      if (!empty($c['promo'])) {
        $pv = promo_valide($D, (string)$c['promo'], $totaux['sousTotal'] - $totaux['remise']);
        if (!$pv['ok']) repondre(400, ['erreur' => $pv['erreur']]);
        $totaux['promo'] = ['code' => $pv['code'], 'remise' => $pv['remise'], 'libelle' => $pv['libelle']];
        $totaux['total'] -= $pv['remise'];
      }
      $client = (int)($c['totaux']['total'] ?? -1);
      if ($client !== $totaux['total']) $alerte = "Total recalculé par le serveur (navigateur : $client FCFA)";
    } else {
      $totaux = (array)($c['totaux'] ?? []);
      $alerte = 'Catalogue illisible : total non vérifié';
    }
    $cmd = [
      'id' => nouvel_id('DN'), 'date' => date('c'), 'statut' => STATUTS[0],
      'client' => ['nom' => txt($cli['nom'], 120), 'telephone' => txt($cli['telephone'], 30), 'email' => txt($cli['email'] ?? '', 120)],
      'livraison' => ['zoneId' => $zoneId, 'zone' => txt($liv['zone'] ?? '', 120), 'adresse' => txt($liv['adresse'] ?? '', 300), 'note' => txt($liv['note'] ?? '', 500), 'prix' => $totaux['livraison'] ?? 0],
      'paiement' => $paiement, 'lignes' => $lignes, 'totaux' => $totaux,
    ];
    if ($alerte) $cmd['alerte'] = $alerte;
    $sess = session_compte($D);
    if ($sess) $cmd['compteId'] = $sess['id'];
    ecrire("$D/commandes/{$cmd['id']}.json", $cmd);
    if (!empty($totaux['promo'])) { $pf = "$D/promos/{$totaux['promo']['code']}.json"; $pr = lire($pf); if ($pr) { $pr['utilises'] = ($pr['utilises'] ?? 0) + 1; ecrire($pf, $pr); } }
    if (!empty($config['email_notification'])) @mail($config['email_notification'], "Nouvelle commande {$cmd['id']}", "{$cmd['client']['nom']} — {$cmd['client']['telephone']}\nTotal : {$totaux['total']} FCFA\n");
    repondre(201, $cmd);
  }
  if ($methode === 'GET' && $id !== '') {
    if (!id_valide($id)) repondre(404, ['erreur' => 'Introuvable']);
    $c = lire("$D/commandes/$id.json");
    if (!$c) repondre(404, ['erreur' => 'Introuvable']);
    repondre(200, ['id' => $c['id'], 'date' => $c['date'], 'statut' => $c['statut'], 'totaux' => ['total' => $c['totaux']['total'] ?? 0]]);
  }
  exiger_admin($TOKEN);
  if ($methode === 'GET') repondre(200, liste("$D/commandes"));
  if (($methode === 'POST' || $methode === 'PATCH') && $id !== '' && (($parts[2] ?? '') === 'statut' || $methode === 'PATCH')) {
    if (!id_valide($id)) repondre(404, ['erreur' => 'Introuvable']);
    $statut = (string)(corps()['statut'] ?? '');
    if (!in_array($statut, STATUTS, true)) repondre(400, ['erreur' => 'Statut invalide']);
    $f = "$D/commandes/$id.json"; $c = lire($f);
    if (!$c) repondre(404, ['erreur' => 'Introuvable']);
    $c['statut'] = $statut; $c['majLe'] = date('c');
    ecrire($f, $c);
    repondre(200, $c);
  }
}

if ($ressource === 'catalogue') {
  $l = liste("$D/publies", 300);
  $slugs = [];
  foreach (glob("$D/comptes/*.json") ?: [] as $f) { $cc = lire($f); if (!empty($cc['boutique']['slug'])) $slugs[$cc['id']] = $cc['boutique']['slug']; }
  repondre(200, array_map(fn($p) => ['id' => $p['id'], 'nom' => $p['nom'], 'createur' => $p['createur'], 'prix' => $p['prix'], 'tags' => $p['tags'], 'boutique' => $slugs[$p['createurId'] ?? ''] ?? null,
    'src' => 'api/?r=image/' . $p['id'] . '&v=' . substr(md5($p['date']), 0, 6)], $l));
}
if ($ressource === 'premium' && $id !== '') {
  // Collection Premium et photos portées : image téléchargée une fois depuis le CDN, réduite avec GD si possible, puis mise en cache
  $src = @file_get_contents(dirname(__DIR__) . '/js/designs-premium.js') ?: '';
  if (!preg_match('/\{\s*id:\s*"' . preg_quote($id, '/') . '"[^\n]*?fichier:\s*"([\w\/-]+)"([^\n]*)/u', $src, $mm) || !preg_match('/const CDN = "(https:\/\/d8j0ntlcm91z4\.cloudfront\.net\/[\w\/]+)";/', $src, $cdn))
    repondre(404, ['erreur' => 'Introuvable']);
  $ext = preg_match('/ext:\s*"(webp|jpg|jpeg|png|mp4|glb)"/', $mm[2], $me) ? $me[1] : 'png';
  $types = ['png' => 'image/png', 'webp' => 'image/webp', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'mp4' => 'video/mp4', 'glb' => 'model/gltf-binary'];
  $t = ($_GET['t'] ?? '') === 'm' ? 'm' : 'g';
  @mkdir("$D/premium", 0755, true);
  $sortie = "$D/premium/$id-$t.$ext";
  if (!is_file($sortie)) {
    $orig = "$D/premium/$id-orig.$ext";
    if (!is_file($orig)) {
      $url = (strpos($mm[1], '/') !== false ? 'https://d8j0ntlcm91z4.cloudfront.net/' : $cdn[1]) . $mm[1] . '.' . $ext; $bin = false;
      if (function_exists('curl_init')) { $ch = curl_init($url); curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 60, CURLOPT_FOLLOWLOCATION => true]); $bin = curl_exec($ch); if (curl_getinfo($ch, CURLINFO_HTTP_CODE) !== 200) $bin = false; curl_close($ch); }
      else $bin = @file_get_contents($url);
      if (!$bin || strlen($bin) < 100) repondre(502, ['erreur' => 'Image indisponible']);
      file_put_contents($orig, $bin);
    }
    $ok = false;
    if ($ext === 'png' && function_exists('imagecreatefrompng')) {
      $im = @imagecreatefrompng($orig);
      if ($im) {
        $max = $t === 'm' ? 360 : 1200; $w = imagesx($im); $h = imagesy($im); $k = max($w, $h) / $max;
        if ($k > 1) { $nw = (int)round($w / $k); $nh = (int)round($h / $k); $dst = imagecreatetruecolor($nw, $nh);
          imagealphablending($dst, false); imagesavealpha($dst, true); imagefill($dst, 0, 0, imagecolorallocatealpha($dst, 0, 0, 0, 127));
          imagecopyresampled($dst, $im, 0, 0, 0, 0, $nw, $nh, $w, $h); $im = $dst; }
        imagesavealpha($im, true); $ok = imagepng($im, $sortie, 9);
      }
    }
    if (!$ok) copy($orig, $sortie);
  }
  header_remove('Cache-Control');
  header('Content-Type: ' . $types[$ext]);
  header('Cache-Control: public, max-age=31536000, immutable');
  readfile($sortie);
  exit;
}
if ($ressource === 'image' && $id !== '') {
  if (!id_valide($id)) repondre(404, ['erreur' => 'Introuvable']);
  $p = lire("$D/publies/$id.json");
  if (!$p || !preg_match('#^data:(image/(png|jpeg|webp|svg\+xml));base64,(.+)$#s', $p['image'], $m)) repondre(404, ['erreur' => 'Introuvable']);
  header_remove('Cache-Control');
  header('Content-Type: ' . $m[1]);
  header('Cache-Control: public, max-age=31536000, immutable');
  echo base64_decode($m[3]);
  exit;
}
if ($ressource === 'ia') {
  exiger_admin($TOKEN);
  if ($methode !== 'POST') repondre(405, ['erreur' => 'POST attendu']);
  $d = corps();
  $idee = txt($d['idee'] ?? '', 400);
  if (mb_strlen($idee) < 3) repondre(400, ['erreur' => "Décris l'idée du design"]);
  repondre(200, gemini($config, prompt_design($idee, txt($d['style'] ?? '', 20))));
}
if ($ressource === 'publies') {
  exiger_admin($TOKEN);
  if ($methode === 'POST' && $id === '') {
    $d = corps();
    $img = (string)($d['image'] ?? '');
    if (!preg_match('#^data:image/(png|jpeg|webp);base64,#', $img) || strlen($img) > 12 * 1024 * 1024) repondre(400, ['erreur' => 'Image invalide (PNG, JPG ou WEBP, 9 Mo max)']);
    $p = ['id' => nouvel_id('DG'), 'date' => date('c'), 'nom' => txt($d['nom'] ?? 'Design', 60) ?: 'Design',
      'createur' => txt($d['createur'] ?? 'Defnice', 60) ?: 'Defnice', 'prix' => max(0, min(20000, (int)($d['prix'] ?? 1000))),
      'tags' => array_values(array_filter(array_map(fn($t) => txt($t, 24), array_slice((array)($d['tags'] ?? []), 0, 6)))), 'image' => $img,
      'createurId' => txt($d['createurId'] ?? '', 20)];
    if (!empty($d['propositionId']) && id_valide((string)$d['propositionId'])) { $pf = "$D/designs/{$d['propositionId']}.json"; $pp = lire($pf); if ($pp) { $pp['statut'] = 'Publié'; $pp['publieId'] = $p['id']; ecrire($pf, $pp); } }
    ecrire("$D/publies/{$p['id']}.json", $p);
    unset($p['image']);
    repondre(201, $p);
  }
  if ($methode === 'POST' && $id !== '' && ($parts[2] ?? '') === 'supprimer') {
    if (!id_valide($id) || !is_file("$D/publies/$id.json")) repondre(404, ['erreur' => 'Introuvable']);
    @unlink("$D/publies/$id.json");
    repondre(200, ['ok' => true]);
  }
}

if ($ressource === 'devis' || $ressource === 'designs') {
  if ($methode === 'POST') {
    $d = corps();
    $propre = [];
    foreach ($d as $k => $v) {
      if (!preg_match('/^\w{1,30}$/', (string)$k)) continue;
      if ($k === 'image') { if (is_string($v) && preg_match('#^data:image/(png|svg\+xml|jpeg|webp);#', $v)) $propre[$k] = $v; continue; }
      $propre[$k] = is_array($v) ? array_map(fn($x) => txt($x, 200), array_slice($v, 0, 10)) : txt($v, 2000);
    }
    $propre['id'] = nouvel_id($ressource === 'devis' ? 'DV' : 'DS');
    if ($ressource === 'designs' && ($sess = session_compte($D))) { $propre['compteId'] = $sess['id']; $propre['artiste'] = $propre['artiste'] ?? ($sess['boutique']['nom'] ?? $sess['nom']); }
    $propre['date'] = date('c');
    if ($ressource === 'designs') $propre['statut'] = 'En validation';
    ecrire("$D/$ressource/{$propre['id']}.json", $propre);
    repondre(201, $propre);
  }
  exiger_admin($TOKEN);
  if ($methode === 'GET') repondre(200, liste("$D/$ressource"));
}

repondre(404, ['erreur' => 'Route inconnue']);
