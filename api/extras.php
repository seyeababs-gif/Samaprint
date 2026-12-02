<?php
/**
 * Fonctions « grandes plateformes » : comptes clients, boutiques de créateurs,
 * codes promo, avis vérifiés. Inclus par index.php (mêmes variables et fonctions).
 *
 *   POST compte/inscription | compte/connexion | compte/deconnexion
 *   GET  compte/moi                      (en-tête X-Session)
 *   POST compte/favoris | compte/creations | compte/creations/{ID}/supprimer | compte/boutique
 *   GET  boutique/{slug}
 *   POST promo/verifier                  (public)
 *   GET  promos | POST promos | POST promos/{CODE}/supprimer   (admin)
 *   GET  avis[&design=ID] | POST avis    (public, achat vérifié)
 *   POST avis/{ID}/supprimer             (admin)
 */
foreach (['comptes', 'promos', 'avis'] as $s) if (!is_dir("$D/$s")) @mkdir("$D/$s", 0750, true);

function tel_normalise(string $t): string { $t = preg_replace('/\D/', '', $t); return strlen($t) === 9 ? '221' . $t : $t; }
function fichier_compte(string $D, string $tel): string { return "$D/comptes/" . hash('sha256', tel_normalise($tel)) . '.json'; }
function compte_public(array $c): array { unset($c['mdp'], $c['jetons']); return $c; }
function slugifier(string $s): string {
  $s = strtolower(trim(preg_replace('/[^a-z0-9]+/i', '-', iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s), '-'));
  return substr($s ?: 'boutique', 0, 40);
}
/** Compte connecté (en-tête X-Session : "<fichier>.<jeton>") ou null */
function session_compte(string $D): ?array {
  $h = $_SERVER['HTTP_X_SESSION'] ?? '';
  if ($h === '' && function_exists('getallheaders')) foreach (getallheaders() as $k => $v) if (strtolower($k) === 'x-session') $h = $v;
  if (!preg_match('/^([a-f0-9]{64})\.([a-f0-9]{48})$/', (string)$h, $m)) return null;
  $c = lire("$D/comptes/{$m[1]}.json");
  if (!$c) return null;
  foreach ($c['jetons'] ?? [] as $j) if (hash_equals($j['h'], hash('sha256', $m[2])) && $j['exp'] > time()) { $c['_fichier'] = "$D/comptes/{$m[1]}.json"; $c['_cle'] = $m[1]; return $c; }
  return null;
}
function exiger_session(string $D): array { $c = session_compte($D); if (!$c) repondre(401, ['erreur' => 'Connecte-toi pour continuer']); return $c; }
function sauver_compte(array $c): void { $f = $c['_fichier']; unset($c['_fichier'], $c['_cle']); ecrire($f, $c); }
function nouveau_jeton(array &$c, string $cle): string {
  $j = bin2hex(random_bytes(24));
  $c['jetons'] = array_values(array_filter($c['jetons'] ?? [], fn($x) => $x['exp'] > time()));
  $c['jetons'][] = ['h' => hash('sha256', $j), 'exp' => time() + 90 * 86400];
  $c['jetons'] = array_slice($c['jetons'], -5);
  return "$cle.$j";
}
/** Limite simple contre les essais de mot de passe : 8 essais / 15 min / téléphone */
function limiter(string $D, string $cle): void {
  $f = "$D/comptes/.essais-" . hash('sha256', $cle);
  $l = array_filter(json_decode(@file_get_contents($f) ?: '[]', true) ?: [], fn($t) => $t > time() - 900);
  if (count($l) >= 8) repondre(429, ['erreur' => 'Trop de tentatives. Réessaie dans 15 minutes.']);
  $l[] = time(); @file_put_contents($f, json_encode(array_values($l)));
}

// ---------- Ventes d'un créateur (commandes payées contenant ses designs) ----------
function commission(): float {
  $cfg = @file_get_contents(dirname(__DIR__) . '/js/config.js');
  return ($cfg && preg_match('/commissionCreateur:\s*([\d.]+)/', $cfg, $m)) ? (float)$m[1] : 0.7;
}
function ventes_createur(string $D, string $compteId): array {
  $mes = []; foreach (glob("$D/publies/*.json") ?: [] as $f) { $p = lire($f); if ($p && ($p['createurId'] ?? '') === $compteId) $mes[$p['id']] = $p; }
  $ventes = 0; $gains = 0; $parDesign = [];
  $valides = ['Payée', 'En production', 'Expédiée', 'Livrée'];
  foreach (glob("$D/commandes/*.json") ?: [] as $f) {
    $c = lire($f); if (!$c || !in_array($c['statut'], $valides, true)) continue;
    foreach ($c['lignes'] ?? [] as $l) {
      $ids = [];
      foreach ((array)($l['design']['objets'] ?? []) as $objets) foreach ((array)$objets as $o) if (!empty($o['designId']) && isset($mes[$o['designId']])) $ids[$o['designId']] = 1;
      $q = array_sum((array)($l['tailles'] ?? []));
      foreach (array_keys($ids) as $id) {
        $ventes += $q; $gain = $q * $mes[$id]['prix'] * commission(); $gains += $gain;
        $parDesign[$id] = ($parDesign[$id] ?? 0) + $q;
      }
    }
  }
  return ['designs' => array_values(array_map(fn($p) => ['id' => $p['id'], 'nom' => $p['nom'], 'prix' => $p['prix'], 'src' => 'api/?r=image/' . $p['id'], 'ventes' => $parDesign[$p['id']] ?? 0], $mes)),
          'ventes' => $ventes, 'gains' => (int)round($gains), 'commission' => commission()];
}

// ---------- Codes promo ----------
function promo_valide(string $D, string $code, int $base): array {
  $code = strtoupper(preg_replace('/[^A-Z0-9]/i', '', $code));
  $p = $code !== '' ? lire("$D/promos/$code.json") : null;
  if (!$p || empty($p['actif'])) return ['ok' => false, 'erreur' => 'Code promo inconnu'];
  if (!empty($p['expire']) && strtotime($p['expire'] . ' 23:59:59') < time()) return ['ok' => false, 'erreur' => 'Ce code a expiré'];
  if (!empty($p['max']) && ($p['utilises'] ?? 0) >= $p['max']) return ['ok' => false, 'erreur' => 'Ce code a atteint sa limite'];
  if ($base < (int)($p['min'] ?? 0)) return ['ok' => false, 'erreur' => 'Minimum de commande : ' . number_format((int)$p['min'], 0, ',', ' ') . ' FCFA'];
  $remise = $p['type'] === 'pct' ? (int)round($base * min(90, (int)$p['valeur']) / 100) : min($base, (int)$p['valeur']);
  return ['ok' => true, 'code' => $code, 'remise' => $remise, 'libelle' => $p['type'] === 'pct' ? "-{$p['valeur']} %" : '-' . number_format((int)$p['valeur'], 0, ',', ' ') . ' FCFA'];
}

// ================================================================ ROUTES
if ($ressource === 'compte') {
  $action = $id;
  if ($methode === 'POST' && $action === 'inscription') {
    $d = corps();
    $tel = tel_normalise((string)($d['telephone'] ?? ''));
    $nom = txt($d['nom'] ?? '', 80); $mdp = (string)($d['mdp'] ?? '');
    if (strlen($tel) < 9 || strlen($tel) > 15) repondre(400, ['erreur' => 'Numéro de téléphone invalide']);
    if (mb_strlen($nom) < 2) repondre(400, ['erreur' => 'Indique ton nom']);
    if (strlen($mdp) < 6) repondre(400, ['erreur' => 'Mot de passe : 6 caractères minimum']);
    $f = fichier_compte($D, $tel);
    if (is_file($f)) repondre(409, ['erreur' => 'Un compte existe déjà avec ce numéro. Connecte-toi.']);
    $cle = basename($f, '.json');
    $c = ['id' => nouvel_id('CL'), 'date' => date('c'), 'nom' => $nom, 'telephone' => $tel, 'email' => txt($d['email'] ?? '', 120),
      'role' => ($d['role'] ?? '') === 'createur' ? 'createur' : 'client', 'mdp' => password_hash($mdp, PASSWORD_DEFAULT),
      'favoris' => [], 'creations' => [], 'jetons' => []];
    if ($c['role'] === 'createur') $c['boutique'] = ['slug' => slugifier($nom) . '-' . strtolower(substr($c['id'], -4)), 'nom' => $nom, 'bio' => ''];
    $jeton = nouveau_jeton($c, $cle);
    ecrire($f, $c);
    repondre(201, ['session' => $jeton, 'compte' => compte_public($c)]);
  }
  if ($methode === 'POST' && $action === 'connexion') {
    $d = corps();
    $tel = tel_normalise((string)($d['telephone'] ?? ''));
    limiter($D, $tel);
    $f = fichier_compte($D, $tel); $c = lire($f);
    if (!$c || !password_verify((string)($d['mdp'] ?? ''), $c['mdp'])) repondre(401, ['erreur' => 'Téléphone ou mot de passe incorrect']);
    $jeton = nouveau_jeton($c, basename($f, '.json'));
    ecrire($f, $c);
    repondre(200, ['session' => $jeton, 'compte' => compte_public($c)]);
  }
  $c = exiger_session($D);
  if ($methode === 'POST' && $action === 'deconnexion') { $c['jetons'] = []; sauver_compte($c); repondre(200, ['ok' => true]); }
  if ($methode === 'GET' && $action === 'moi') {
    $cmds = [];
    foreach (glob("$D/commandes/*.json") ?: [] as $f) {
      $o = lire($f);
      if ($o && (($o['compteId'] ?? '') === $c['id'] || tel_normalise($o['client']['telephone'] ?? '') === $c['telephone']))
        $cmds[] = ['id' => $o['id'], 'date' => $o['date'], 'statut' => $o['statut'], 'totaux' => ['total' => $o['totaux']['total'] ?? 0],
          'lignes' => array_map(fn($l) => ['nom' => $l['nom'] ?? '', 'couleurNom' => $l['couleurNom'] ?? '', 'tailles' => $l['tailles'] ?? [], 'apercus' => array_slice((array)($l['apercus'] ?? []), 0, 1)], $o['lignes'] ?? [])];
    }
    usort($cmds, fn($a, $b) => strcmp($b['date'], $a['date']));
    $r = ['compte' => compte_public($c), 'commandes' => array_slice($cmds, 0, 50)];
    if (($c['role'] ?? '') === 'createur') {
      $r['createur'] = ventes_createur($D, $c['id']);
      $r['createur']['propositions'] = array_values(array_map(fn($p) => ['id' => $p['id'], 'titre' => $p['titre'] ?? '', 'statut' => $p['statut'] ?? '', 'date' => $p['date']],
        array_filter(liste("$D/designs", 200), fn($p) => ($p['compteId'] ?? '') === $c['id'])));
    }
    repondre(200, $r);
  }
  if ($methode === 'POST' && $action === 'favoris') {
    $f = (array)(corps()['favoris'] ?? []);
    $c['favoris'] = array_values(array_unique(array_filter(array_map(fn($x) => txt($x, 40), array_slice($f, 0, 300)))));
    sauver_compte($c); repondre(200, ['favoris' => $c['favoris']]);
  }
  if ($methode === 'POST' && $action === 'creations' && ($parts[2] ?? '') === '') {
    $d = corps();
    if (strlen(json_encode($d)) > 6 * 1024 * 1024) repondre(413, ['erreur' => 'Création trop lourde (photo trop grande)']);
    $cr = ['id' => nouvel_id('CR'), 'date' => date('c'), 'nom' => txt($d['nom'] ?? 'Ma création', 60), 'produitId' => txt($d['produitId'] ?? '', 30),
      'couleur' => txt($d['couleur'] ?? '', 10), 'design' => $d['design'] ?? null, 'apercu' => txt($d['apercu'] ?? '', 400000)];
    array_unshift($c['creations'], $cr); $c['creations'] = array_slice($c['creations'], 0, 30);
    sauver_compte($c); repondre(201, $cr);
  }
  if ($methode === 'POST' && $action === 'creations' && ($parts[3] ?? '') === 'supprimer') {
    $c['creations'] = array_values(array_filter($c['creations'], fn($x) => $x['id'] !== ($parts[2] ?? ''))); sauver_compte($c); repondre(200, ['ok' => true]);
  }
  if ($methode === 'POST' && $action === 'boutique') {
    if (($c['role'] ?? '') !== 'createur') repondre(403, ['erreur' => 'Réservé aux créateurs']);
    $d = corps();
    $c['boutique'] = ['slug' => $c['boutique']['slug'], 'nom' => txt($d['nom'] ?? $c['nom'], 60), 'bio' => txt($d['bio'] ?? '', 400), 'wave' => txt($d['wave'] ?? '', 20)];
    sauver_compte($c); repondre(200, ['boutique' => $c['boutique']]);
  }
  if ($methode === 'POST' && $action === 'devenir-createur') {
    $c['role'] = 'createur';
    $c['boutique'] = $c['boutique'] ?? ['slug' => slugifier($c['nom']) . '-' . strtolower(substr($c['id'], -4)), 'nom' => $c['nom'], 'bio' => ''];
    sauver_compte($c); repondre(200, ['compte' => compte_public($c)]);
  }
}

if ($ressource === 'boutique' && $id !== '' && $methode === 'GET') {
  $slug = preg_replace('/[^a-z0-9-]/', '', $id);
  foreach (glob("$D/comptes/*.json") ?: [] as $f) {
    $c = lire($f);
    if (($c['boutique']['slug'] ?? '') !== $slug) continue;
    $designs = array_values(array_filter(liste("$D/publies", 500), fn($p) => ($p['createurId'] ?? '') === $c['id']));
    repondre(200, ['nom' => $c['boutique']['nom'], 'bio' => $c['boutique']['bio'] ?? '', 'slug' => $slug, 'depuis' => $c['date'],
      'designs' => array_map(fn($p) => ['id' => $p['id'], 'nom' => $p['nom'], 'prix' => $p['prix'], 'createur' => $p['createur'], 'tags' => $p['tags'], 'src' => 'api/?r=image/' . $p['id']], $designs)]);
  }
  repondre(404, ['erreur' => 'Boutique introuvable']);
}

if ($ressource === 'promo' && $id === 'verifier' && $methode === 'POST') {
  $d = corps();
  repondre(200, promo_valide($D, (string)($d['code'] ?? ''), max(0, (int)($d['base'] ?? 0))));
}
if ($ressource === 'promos') {
  exiger_admin($TOKEN);
  if ($methode === 'GET') repondre(200, liste("$D/promos", 500));
  if ($methode === 'POST' && $id === '') {
    $d = corps();
    $code = strtoupper(preg_replace('/[^A-Z0-9]/i', '', (string)($d['code'] ?? '')));
    if (strlen($code) < 3 || strlen($code) > 20) repondre(400, ['erreur' => 'Code : 3 à 20 lettres ou chiffres']);
    $type = ($d['type'] ?? '') === 'fixe' ? 'fixe' : 'pct';
    $p = ['code' => $code, 'type' => $type, 'valeur' => max(1, (int)($d['valeur'] ?? 0)), 'min' => max(0, (int)($d['min'] ?? 0)),
      'expire' => preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($d['expire'] ?? '')) ? $d['expire'] : '', 'max' => max(0, (int)($d['max'] ?? 0)),
      'utilises' => (int)(lire("$D/promos/$code.json")['utilises'] ?? 0), 'actif' => true, 'date' => date('c')];
    if ($type === 'pct' && $p['valeur'] > 90) repondre(400, ['erreur' => 'Réduction maximale : 90 %']);
    ecrire("$D/promos/$code.json", $p); repondre(201, $p);
  }
  if ($methode === 'POST' && ($parts[2] ?? '') === 'supprimer') { @unlink("$D/promos/" . preg_replace('/[^A-Z0-9]/', '', strtoupper($id)) . '.json'); repondre(200, ['ok' => true]); }
}

// ---------- Paiement Wave (Wave Business API) ----------
function wave_api(array $config, string $chemin, ?array $corps = null): array {
  $ch = curl_init('https://api.wave.com/v1/' . $chemin);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
    CURLOPT_HTTPHEADER => ['Authorization: Bearer ' . ($config['wave_api_key'] ?? ''), 'Content-Type: application/json']]);
  if ($corps !== null) { curl_setopt($ch, CURLOPT_POST, true); curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($corps)); }
  $r = curl_exec($ch); $code = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch);
  $d = json_decode((string)$r, true) ?: [];
  if ($code < 200 || $code >= 300) repondre(502, ['erreur' => 'Wave : ' . ($d['message'] ?? $d['code'] ?? $code)]);
  return $d;
}
function wave_enregistrer(string $D, array $s): void {
  $id = (string)($s['client_reference'] ?? '');
  if (!id_valide($id)) return;
  $fc = "$D/commandes/$id.json"; $c = lire($fc);
  if (!$c || (($c['wave']['statut'] ?? '') === 'payé') || ($s['payment_status'] ?? '') !== 'succeeded') return;
  if ((int)($s['amount'] ?? 0) < (int)$c['totaux']['total']) { $c['alerte'] = 'Paiement Wave incomplet : ' . ($s['amount'] ?? 0) . ' FCFA reçus'; ecrire($fc, $c); return; }
  $c['wave'] = ['statut' => 'payé', 'session' => $s['id'] ?? '', 'transaction' => $s['transaction_id'] ?? '', 'montant' => (int)$s['amount'], 'date' => $s['when_completed'] ?? date('c')];
  if ($c['statut'] === STATUTS[0]) $c['statut'] = STATUTS[1];
  ecrire($fc, $c);
}
if ($ressource === 'paiement' && $id === '' && $methode === 'GET') repondre(200, ['wave' => !empty($config['wave_api_key'])]);
if ($ressource === 'paiement' && $id === 'wave') {
  if (empty($config['wave_api_key'])) repondre(503, ['erreur' => 'Paiement Wave pas encore activé']);
  $cid = txt($methode === 'POST' ? (corps()['commandeId'] ?? '') : ($_GET['commande'] ?? ''), 30);
  $fc = "$D/commandes/$cid.json"; $c = id_valide($cid) ? lire($fc) : null;
  if (!$c) repondre(404, ['erreur' => 'Commande introuvable']);
  if ($methode === 'GET') {
    if (!empty($c['wave']['session']) && ($c['wave']['statut'] ?? '') !== 'payé') wave_enregistrer($D, wave_api($config, 'checkout/sessions/' . rawurlencode($c['wave']['session'])));
    $c = lire($fc);
    repondre(200, ['id' => $c['id'], 'statut' => $c['statut'], 'paye' => ($c['wave']['statut'] ?? '') === 'payé']);
  }
  if (($c['wave']['statut'] ?? '') === 'payé') repondre(409, ['erreur' => 'Cette commande est déjà payée']);
  $base = 'https://' . preg_replace('/[^\w.:-]/', '', $_SERVER['HTTP_HOST'] ?? '');
  $s = wave_api($config, 'checkout/sessions', ['amount' => (string)(int)$c['totaux']['total'], 'currency' => 'XOF', 'client_reference' => $c['id'],
    'success_url' => "$base/?wave=ok&commande={$c['id']}", 'error_url' => "$base/?wave=erreur&commande={$c['id']}"]);
  $c['wave'] = ['statut' => 'en attente', 'session' => $s['id'] ?? '', 'cree' => date('c')];
  ecrire($fc, $c);
  repondre(200, ['url' => $s['wave_launch_url'] ?? '']);
}
if ($ressource === 'wave' && $id === 'webhook' && $methode === 'POST') {
  $secret = $config['wave_webhook_secret'] ?? '';
  if ($secret === '') repondre(503, ['erreur' => 'Secret webhook Wave manquant']);
  $brut = file_get_contents('php://input');
  $t = ''; $sigs = [];
  foreach (explode(',', $_SERVER['HTTP_WAVE_SIGNATURE'] ?? '') as $p) { $p = trim($p); if (str_starts_with($p, 't=')) $t = substr($p, 2); elseif (str_starts_with($p, 'v1=')) $sigs[] = substr($p, 3); }
  $attendu = hash_hmac('sha256', $t . $brut, $secret);
  $ok = $t !== '' && abs(time() - (int)$t) <= 300;
  if ($ok) { $ok = false; foreach ($sigs as $v) if (hash_equals($attendu, $v)) $ok = true; }
  if (!$ok) repondre(401, ['erreur' => 'Signature invalide']);
  $ev = json_decode($brut, true) ?: [];
  if (($ev['type'] ?? '') === 'checkout.session.completed' && !empty($ev['data'])) wave_enregistrer($D, $ev['data']);
  repondre(200, ['ok' => true]);
}

// Designs les plus commandés (90 derniers jours) : uniquement des compteurs
if ($ressource === 'populaires' && $methode === 'GET') {
  $limite = time() - 90 * 86400; $n = [];
  foreach (liste("$D/commandes", 2000) as $c) {
    if (($c['statut'] ?? '') === 'Annulée' || strtotime($c['date'] ?? '') < $limite) continue;
    foreach ($c['lignes'] ?? [] as $l) {
      $ids = [];
      foreach ((array)($l['design']['objets'] ?? []) as $objs) foreach ((array)$objs as $o) if (!empty($o['designId'])) $ids[(string)$o['designId']] = 1;
      $qte = max(1, (int)array_sum(array_map('intval', (array)($l['tailles'] ?? []))));
      foreach (array_keys($ids) as $did) $n[$did] = ($n[$did] ?? 0) + $qte;
    }
  }
  arsort($n); $r = [];
  foreach (array_slice($n, 0, 24, true) as $id => $v) $r[] = ['id' => $id, 'ventes' => $v];
  repondre(200, $r);
}

if ($ressource === 'avis') {
  if ($methode === 'GET' && $id === '') {
    $l = liste("$D/avis", 300);
    $dg = txt($_GET['design'] ?? '', 40);
    if ($dg !== '') $l = array_values(array_filter($l, fn($a) => in_array($dg, $a['designIds'] ?? [], true)));
    $notes = array_column($l, 'note');
    repondre(200, ['moyenne' => $notes ? round(array_sum($notes) / count($notes), 1) : null, 'nombre' => count($notes),
      'avis' => array_map(fn($a) => ['id' => $a['id'], 'nom' => $a['nom'], 'note' => $a['note'], 'texte' => $a['texte'], 'date' => $a['date'], 'produits' => $a['produits'] ?? []], array_slice($l, 0, 60))]);
  }
  if ($methode === 'POST' && $id === '') {
    $d = corps();
    $cid = txt($d['commandeId'] ?? '', 20);
    if (!id_valide($cid)) repondre(400, ['erreur' => 'Commande introuvable']);
    $o = lire("$D/commandes/$cid.json");
    if (!$o || tel_normalise($o['client']['telephone'] ?? '') !== tel_normalise((string)($d['telephone'] ?? ''))) repondre(403, ['erreur' => 'Le téléphone ne correspond pas à cette commande']);
    if ($o['statut'] !== 'Livrée') repondre(403, ['erreur' => 'Tu pourras laisser un avis une fois la commande livrée']);
    if (is_file("$D/avis/AV-$cid.json")) repondre(409, ['erreur' => 'Tu as déjà donné ton avis sur cette commande, merci !']);
    $note = (int)($d['note'] ?? 0); if ($note < 1 || $note > 5) repondre(400, ['erreur' => 'Note de 1 à 5']);
    $ids = []; $prods = [];
    foreach ($o['lignes'] ?? [] as $l) { $prods[] = $l['nom'] ?? ''; foreach ((array)($l['design']['objets'] ?? []) as $objs) foreach ((array)$objs as $ob) if (!empty($ob['designId'])) $ids[$ob['designId']] = 1; }
    $a = ['id' => "AV-$cid", 'commandeId' => $cid, 'date' => date('c'), 'nom' => explode(' ', $o['client']['nom'])[0] . ' ' . mb_substr(explode(' ', $o['client']['nom'] . ' ')[1] ?? '', 0, 1) . '.',
      'note' => $note, 'texte' => txt($d['texte'] ?? '', 600), 'designIds' => array_keys($ids), 'produits' => array_values(array_unique($prods))];
    ecrire("$D/avis/{$a['id']}.json", $a); repondre(201, $a);
  }
  if ($methode === 'POST' && ($parts[2] ?? '') === 'supprimer') { exiger_admin($TOKEN); @unlink("$D/avis/" . preg_replace('/[^A-Z0-9-]/i', '', $id) . '.json'); repondre(200, ['ok' => true]); }
}
