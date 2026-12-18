// Serveur Defnice pour Node.js (Hostinger « Web App » Node, VPS, ou local).
// Aucune dépendance. Même API que api/index.php (version PHP).
//
// Variables d'environnement (hPanel → ton application → Variables d'environnement) :
//   ADMIN_TOKEN     mot de passe de admin.html (obligatoire pour l'admin)
//   GEMINI_API_KEY  clé Gemini pour le Studio IA (facultatif)
//   DATA_DIR        dossier des commandes (par défaut ~/samaprint-data, conservé entre les déploiements)
//   PORT            fourni par l'hébergeur
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os"), vm = require("vm"), crypto = require("crypto");

const RACINE = __dirname;
const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "";
// E-mail de l'administrateur (optionnel) : s'il est défini, il faut l'e-mail ET le mot de passe pour entrer dans l'admin
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
// Paiement Wave (Wave Business API) : actif dès que WAVE_API_KEY est défini dans hPanel
const WAVE_API_KEY = process.env.WAVE_API_KEY || "";
const WAVE_WEBHOOK_SECRET = process.env.WAVE_WEBHOOK_SECRET || "";
// Paiement PayDunya (Wave, Orange Money, Free Money, carte) : actif dès que les 3 clés sont définies dans hPanel.
// PAYDUNYA_MODE=live pour les vrais paiements ; sinon mode test (sandbox).
const PD = { master: process.env.PAYDUNYA_MASTER_KEY || "", prive: process.env.PAYDUNYA_PRIVATE_KEY || "", token: process.env.PAYDUNYA_TOKEN || "", live: process.env.PAYDUNYA_MODE === "live" };
const PD_ACTIF = !!(PD.master && PD.prive && PD.token);
const MAX_BODY = 25 * 1024 * 1024;
const STATUTS = ["En attente de paiement", "Payée", "En production", "Expédiée", "Livrée", "Annulée"];

// ---------- Dossier de données : hors du dossier de l'application pour survivre aux redéploiements ----------
function dossierDonnees() {
  const candidats = [process.env.DATA_DIR, path.join(os.homedir(), "samaprint-data"), path.join(RACINE, "data")].filter(Boolean);
  for (const d of candidats) {
    try { fs.mkdirSync(d, { recursive: true }); fs.accessSync(d, fs.constants.W_OK); return d; } catch {}
  }
  throw new Error("Aucun dossier de données accessible en écriture");
}
const D = dossierDonnees();
for (const s of ["commandes", "devis", "designs", "publies", "comptes", "promos", "avis"]) fs.mkdirSync(path.join(D, s), { recursive: true });
console.log("📁 Données :", D);
if (!ADMIN_TOKEN) console.warn("⚠️  ADMIN_TOKEN non défini : l'espace admin est désactivé.");

// ---------- Outils ----------
class ErreurHttp extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const erreur = (code, msg) => { throw new ErreurHttp(code, msg); };
const txt = (v, max = 500) => String(v ?? "").trim().slice(0, max);
const idValide = id => /^[A-Z]{2}-[A-Z0-9]{3,16}$/i.test(String(id));
const nouvelId = p => `${p}-${Date.now().toString(36).toUpperCase().slice(-6)}${crypto.randomBytes(1).toString("hex").toUpperCase()}`;
const f = (...p) => path.join(D, ...p);
const lire = fichier => { try { return JSON.parse(fs.readFileSync(fichier, "utf8")); } catch { return null; } };
function ecrire(fichier, data) {
  const tmp = fichier + "." + crypto.randomBytes(4).toString("hex") + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data)); fs.renameSync(tmp, fichier);
}
function liste(dossier, max = 500) {
  let fichiers = [];
  try { fichiers = fs.readdirSync(f(dossier)).filter(x => x.endsWith(".json")).map(x => f(dossier, x)); } catch {}
  return fichiers.map(x => ({ x, t: fs.statSync(x).mtimeMs })).sort((a, b) => b.t - a.t).slice(0, max).map(o => lire(o.x)).filter(Boolean);
}
const sha256 = s => crypto.createHash("sha256").update(s).digest("hex");
const egal = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const telNormalise = t => { t = String(t || "").replace(/\D/g, ""); return t.length === 9 ? "221" + t : t; };

// ---------- Collection Premium : images HD mises en cache côté serveur ----------
const { creerPremium } = require("./lib/images");
let cachePremium = null, cachePop = null;
function listePremium() {
  if (!cachePremium) {
    const ctx = { window: { SAMA_DESIGNS: [], SAMA_CONFIG: {} } }; vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(RACINE, "js", "designs-premium.js"), "utf8"), ctx);
    cachePremium = [...(ctx.window.SAMA_PREMIUM || []), ...(ctx.window.SAMA_LOOKBOOK || []), ...Object.values(ctx.window.SAMA_MEDIAS || {})].filter(d => d.fichier);
  }
  return cachePremium;
}
const premium = creerPremium(D, listePremium);
setTimeout(() => premium.prechauffer().then(() => console.log("🎨 Collection Premium prête")), 2000);

// ---------- Catalogue lu dans les fichiers du site (source unique des prix) ----------
function catalogue() {
  const ctx = { window: {}, encodeURIComponent }; vm.createContext(ctx);
  for (const x of ["config.js", "products.js", "designs.js", "designs-senegal.js", "designs-premium.js"]) vm.runInContext(fs.readFileSync(path.join(RACINE, "js", x), "utf8"), ctx);
  const w = ctx.window;
  const designs = Object.fromEntries(w.SAMA_DESIGNS.map(d => [d.id, d.prix]));
  for (const p of liste("publies")) designs[p.id] = p.prix;
  return {
    produits: Object.fromEntries(w.SAMA_PRODUITS.map(p => [p.id, p.prix])), designs,
    livraison: Object.fromEntries(w.SAMA_CONFIG.livraison.map(z => [z.id, z.prix])),
    remises: [...w.SAMA_CONFIG.remisesVolume].sort((a, b) => b.min - a.min),
    paiements: Object.entries(w.SAMA_CONFIG.paiement).filter(([, p]) => p.actif !== false).map(([k]) => k),
    impression: w.SAMA_CONFIG.prixImpressionFace, commission: w.SAMA_CONFIG.commissionCreateur || 0.7, CFG: w.SAMA_CONFIG
  };
}
function recalculer(lignes, zoneId, cat) {
  let sousTotal = 0, qteTotale = 0;
  const sorties = lignes.map(l => {
    if (!(l.produitId in cat.produits)) erreur(400, "Produit inconnu");
    const tailles = {};
    for (const [t, n] of Object.entries(l.tailles || {})) { const q = parseInt(n); if (q > 0 && q <= 5000) tailles[txt(t, 20)] = q; }
    const qte = Object.values(tailles).reduce((a, b) => a + b, 0);
    if (qte < 1) erreur(400, "Quantité invalide");
    const objets = (l.design && l.design.objets) || {};
    const faces = Object.values(objets).filter(o => Array.isArray(o) && o.length).length;
    if (!faces) erreur(400, "Article sans personnalisation");
    const ids = new Set(Object.values(objets).flat().map(o => o && o.designId).filter(id => id && id in cat.designs));
    const unitaire = cat.produits[l.produitId] + faces * cat.impression + [...ids].reduce((s, id) => s + cat.designs[id], 0);
    sousTotal += unitaire * qte; qteTotale += qte;
    return { ...l, tailles, prixUnitaire: unitaire, faces };
  });
  const r = cat.remises.find(r => qteTotale >= r.min), pct = r ? r.remise : 0;
  const remise = Math.round(sousTotal * pct / 100);
  if (!(zoneId in cat.livraison)) erreur(400, "Zone de livraison inconnue");
  const livraison = cat.livraison[zoneId];
  return [sorties, { qteTotale, sousTotal, pct, remise, livraison, total: sousTotal - remise + livraison }];
}

// ---------- Promos ----------
function promoValide(code, base) {
  code = String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const p = code ? lire(f("promos", code + ".json")) : null;
  if (!p || !p.actif) return { ok: false, erreur: "Code promo inconnu" };
  if (p.expire && new Date(p.expire + "T23:59:59") < new Date()) return { ok: false, erreur: "Ce code a expiré" };
  if (p.max && (p.utilises || 0) >= p.max) return { ok: false, erreur: "Ce code a atteint sa limite" };
  if (base < (p.min || 0)) return { ok: false, erreur: `Minimum de commande : ${p.min} FCFA` };
  const remise = p.type === "pct" ? Math.round(base * Math.min(90, p.valeur) / 100) : Math.min(base, p.valeur);
  return { ok: true, code, remise, libelle: p.type === "pct" ? `-${p.valeur} %` : `-${p.valeur} FCFA` };
}

// ---------- Comptes ----------
const fichierCompte = tel => f("comptes", sha256(telNormalise(tel)) + ".json");
const comptePublic = c => { const { mdp, jetons, _fichier, ...r } = c; return r; };
const hacher = mdp => { const sel = crypto.randomBytes(16).toString("hex"); return "scrypt$" + sel + "$" + crypto.scryptSync(mdp, sel, 32).toString("hex"); };
const verifier = (mdp, h) => { const [, sel, val] = String(h).split("$"); return !!sel && egal(crypto.scryptSync(String(mdp), sel, 32).toString("hex"), val); };
const slugifier = s => (String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase() || "boutique").slice(0, 40);
function nouveauJeton(c, cle) {
  const j = crypto.randomBytes(24).toString("hex");
  c.jetons = (c.jetons || []).filter(x => x.exp > Date.now() / 1000).concat({ h: sha256(j), exp: Date.now() / 1000 + 90 * 86400 }).slice(-5);
  return cle + "." + j;
}
function session(req) {
  const m = /^([a-f0-9]{64})\.([a-f0-9]{48})$/.exec(req.headers["x-session"] || "");
  if (!m) return null;
  const fichier = f("comptes", m[1] + ".json"), c = lire(fichier);
  if (!c) return null;
  if (!(c.jetons || []).some(j => egal(j.h, sha256(m[2])) && j.exp > Date.now() / 1000)) return null;
  c._fichier = fichier; return c;
}
const exigerSession = req => session(req) || erreur(401, "Connecte-toi pour continuer");
const sauverCompte = c => { const { _fichier, ...r } = c; ecrire(_fichier, r); };
const essais = new Map();
function limiter(cle) {
  const l = (essais.get(cle) || []).filter(t => t > Date.now() - 900000);
  if (l.length >= 8) erreur(429, "Trop de tentatives. Réessaie dans 15 minutes.");
  l.push(Date.now()); essais.set(cle, l);
}
function ventesCreateur(compteId, cat) {
  const mes = Object.fromEntries(liste("publies").filter(p => p.createurId === compteId).map(p => [p.id, p]));
  let ventes = 0, gains = 0; const parDesign = {};
  for (const c of liste("commandes", 5000)) {
    if (!["Payée", "En production", "Expédiée", "Livrée"].includes(c.statut)) continue;
    for (const l of c.lignes || []) {
      const ids = new Set(Object.values((l.design && l.design.objets) || {}).flat().map(o => o && o.designId).filter(id => id && mes[id]));
      const q = Object.values(l.tailles || {}).reduce((a, b) => a + b, 0);
      for (const id of ids) { ventes += q; gains += q * mes[id].prix * cat.commission; parDesign[id] = (parDesign[id] || 0) + q; }
    }
  }
  return { designs: Object.values(mes).map(p => ({ id: p.id, nom: p.nom, prix: p.prix, src: "api/?r=image/" + p.id, ventes: parDesign[p.id] || 0 })), ventes, gains: Math.round(gains), commission: cat.commission };
}

// ---------- Gemini ----------
const STYLES_IA = {
  streetwear: "streetwear graphic, bold, urban, high contrast, thick clean outlines",
  wax: "inspired by West African wax print patterns, vibrant geometric shapes, bold flat colors",
  vintage: "vintage retro badge, distressed-free clean look, 70s sunset palette, circular emblem",
  typo: "bold typographic design, the text is the main subject, perfectly spelled, strong layout",
  ligne: "minimal single-line art, elegant, one or two colors",
  manga: "dynamic illustration style with bold ink lines and flat cel shading"
};
async function gemini(idee, style) {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) erreur(400, "Ajoute la variable d'environnement GEMINI_API_KEY pour utiliser le Studio IA");
  const prompt = `Create a print-ready graphic design for a custom T-shirt. Subject: ${idee}. Style: ${STYLES_IA[style] || STYLES_IA.streetwear}. ` +
    "Vector-like illustration with flat solid colors and crisp edges, centered composition, the design fills the frame. " +
    "Isolated on a pure plain solid white background (#FFFFFF) with nothing else: no T-shirt, no mockup, no person wearing it, no shadow, no frame, no watermark. " +
    "Any text must be spelled exactly as written in the subject.";
  const corpsReq = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } } });
  let derniere = "Aucune réponse";
  for (const m of [...new Set([process.env.GEMINI_MODELE, "gemini-3.1-flash-image", "gemini-nano-banana-2.1", "gemini-2.5-flash-image"].filter(Boolean))]) for (const v of ["v1beta", "v1"]) {
    let r;
    try { r = await fetch(`https://generativelanguage.googleapis.com/${v}/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": cle }, body: corpsReq }); }
    catch (e) { derniere = "Connexion à Gemini impossible : " + e.message; continue; }
    const d = await r.json().catch(() => ({}));
    if (r.status === 404) { derniere = `Modèle ${m} introuvable`; continue; }
    if (!r.ok) erreur(502, "Gemini : " + ((d.error && d.error.message) || `erreur ${r.status}`));
    for (const part of (((d.candidates || [])[0] || {}).content || {}).parts || []) {
      const img = part.inlineData || part.inline_data;
      if (img && img.data) return { image: `data:${img.mimeType || img.mime_type || "image/png"};base64,${img.data}`, modele: m };
    }
    erreur(502, "Gemini n'a pas renvoyé d'image. Reformule l'idée.");
  }
  erreur(502, derniere);
}

// ---------- HTTP ----------
function json(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(data));
}
function corps(req) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on("data", c => { taille += c.length; if (taille > MAX_BODY) { ko(new ErreurHttp(413, "Requête trop volumineuse")); req.destroy(); } else morceaux.push(c); });
    req.on("end", () => { try { const d = JSON.parse(Buffer.concat(morceaux).toString("utf8") || "{}"); ok(d && typeof d === "object" ? d : {}); } catch { ko(new ErreurHttp(400, "JSON invalide")); } });
    req.on("error", ko);
  });
}
function corpsBrut(req) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on("data", c => { taille += c.length; if (taille > MAX_BODY) { ko(new ErreurHttp(413, "Requête trop volumineuse")); req.destroy(); } else morceaux.push(c); });
    req.on("end", () => ok(Buffer.concat(morceaux).toString("utf8")));
    req.on("error", ko);
  });
}

// ---------- Wave ----------
async function wave(chemin, options = {}) {
  let r;
  try {
    r = await fetch("https://api.wave.com/v1/" + chemin, {
      ...options, signal: AbortSignal.timeout(20000),
      headers: { Authorization: "Bearer " + WAVE_API_KEY, "Content-Type": "application/json", ...(options.headers || {}) }
    });
  } catch (e) { console.warn("Wave injoignable :", e.message); throw new ErreurHttp(502, "Wave est momentanément injoignable, réessaie dans un instant"); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new ErreurHttp(502, "Wave : " + (d.message || d.code || r.status));
  return d;
}
// Marque une commande payée si la session Wave est réussie et couvre le total (idempotent)
function enregistrerPaiementWave(session) {
  const id = String(session.client_reference || "");
  if (!idValide(id)) return null;
  const fc = f("commandes", id + ".json"), c = lire(fc);
  if (!c) return null;
  if (c.wave && c.wave.statut === "payé") return c;
  if (session.payment_status !== "succeeded") return c;
  if (parseInt(session.amount, 10) < c.totaux.total) { c.alerte = `Paiement Wave incomplet : ${session.amount} FCFA reçus pour ${c.totaux.total}`; ecrire(fc, c); return c; }
  c.wave = { ...(c.wave || {}), statut: "payé", session: session.id, transaction: session.transaction_id || "", montant: parseInt(session.amount, 10), date: session.when_completed || new Date().toISOString() };
  if (c.statut === STATUTS[0]) c.statut = STATUTS[1];
  ecrire(fc, c);
  console.log(`💸 Paiement Wave reçu : ${c.id} — ${session.amount} FCFA`);
  return c;
}
// ---------- PayDunya ----------
async function paydunya(chemin, options = {}) {
  let r, d = {};
  try {
    r = await fetch(`https://app.paydunya.com/${PD.live ? "api" : "sandbox-api"}/v1/${chemin}`, {
      ...options, signal: AbortSignal.timeout(15000),
      headers: { "Content-Type": "application/json", "PAYDUNYA-MASTER-KEY": PD.master, "PAYDUNYA-PRIVATE-KEY": PD.prive, "PAYDUNYA-TOKEN": PD.token }
    });
    d = await r.json().catch(() => ({}));
  } catch (e) { console.warn("PayDunya injoignable :", e.message); throw new ErreurHttp(502, "Le paiement est momentanément injoignable, réessaie dans un instant"); }
  return d;
}
// Vérifie une facture auprès de PayDunya (source de vérité) et marque la commande payée si tout concorde (idempotent)
async function confirmerPayDunya(jeton) {
  if (!/^[\w-]{6,80}$/.test(jeton || "")) return null;
  const inv = await paydunya("checkout-invoice/confirm/" + encodeURIComponent(jeton));
  if (inv.response_code !== "00") return null;
  const id = String((inv.custom_data || {}).commande || "");
  if (!idValide(id)) return null;
  const fc = f("commandes", id + ".json"), c = lire(fc);
  if (!c || !c.paydunya || c.paydunya.token !== jeton) return c || null;
  if (c.paydunya.statut === "payé") return c;
  const statut = String(inv.status || "").toLowerCase(), montant = parseInt((inv.invoice || {}).total_amount, 10) || 0;
  if (statut !== "completed") { if (statut === "cancelled" || statut === "failed") { c.paydunya.statut = statut === "failed" ? "échoué" : "annulé"; ecrire(fc, c); } return c; }
  if (montant < c.totaux.total) { c.alerte = `Paiement PayDunya incomplet : ${montant} FCFA reçus pour ${c.totaux.total}`; ecrire(fc, c); return c; }
  c.paydunya = { ...c.paydunya, statut: "payé", montant, recu: inv.receipt_url || "", moyen: (inv.customer || {}).payment_method || "", date: new Date().toISOString(), test: !PD.live };
  if (c.statut === STATUTS[0]) c.statut = STATUTS[1];
  ecrire(fc, c);
  console.log(`💸 Paiement PayDunya reçu : ${c.id} — ${montant} FCFA${PD.live ? "" : " (TEST)"}`);
  return c;
}
function baseUrl(req) {
  const hote = String(req.headers["x-forwarded-host"] || req.headers.host || "").replace(/[^\w.:-]/g, "");
  return "https://" + hote;
}

const estAdmin = req => !!ADMIN_TOKEN && egal(req.headers["x-admin-token"] || "", ADMIN_TOKEN)
  && (!ADMIN_EMAIL || egal(String(req.headers["x-admin-email"] || "").trim().toLowerCase(), ADMIN_EMAIL));
const echecsAdmin = new Map();
const exigerAdmin = req => {
  if (!ADMIN_TOKEN) erreur(401, "Admin désactivé : définis la variable ADMIN_TOKEN");
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  const l = (echecsAdmin.get(ip) || []).filter(t => t > Date.now() - 900000);
  if (l.length >= 10) erreur(429, "Trop de tentatives. Réessaie dans 15 minutes.");
  if (!estAdmin(req)) {
    // Une tentative de connexion déclenche plusieurs requêtes : on compte au plus un échec toutes les 3 secondes
    if (!l.length || Date.now() - l[l.length - 1] > 3000) l.push(Date.now());
    echecsAdmin.set(ip, l); erreur(401, "E-mail ou mot de passe incorrect");
  }
};

async function api(req, res, route, q) {
  const parts = route.split("/").filter(Boolean), [ressource = "", id = ""] = parts, m = req.method;
  if (!ressource) return json(res, 200, { ok: true, service: "Defnice API", node: process.version });

  // ----- Paiement Wave -----
  if (ressource === "paiement" && !id && m === "GET") return json(res, 200, { wave: !!WAVE_API_KEY, paydunya: PD_ACTIF, test: PD_ACTIF && !PD.live });
  // ----- Paiement PayDunya -----
  if (ressource === "paiement" && id === "paydunya") {
    if (!PD_ACTIF) erreur(503, "Paiement en ligne pas encore activé");
    const cid = txt(m === "POST" ? (await corps(req)).commandeId : q.get("commande"), 30);
    const fc = idValide(cid) && f("commandes", cid + ".json"), c = fc && lire(fc);
    if (!c) erreur(404, "Commande introuvable");
    if (m === "GET") {
      // Vérification au retour du client (au cas où la notification IPN arrive en retard)
      if (c.paydunya && c.paydunya.token && c.paydunya.statut !== "payé") { try { await confirmerPayDunya(c.paydunya.token); } catch (e) { console.warn(e.message); } }
      const maj = lire(fc);
      return json(res, 200, { id: maj.id, statut: maj.statut, paye: !!(maj.paydunya && maj.paydunya.statut === "payé") });
    }
    if (m === "POST") {
      if ((c.paydunya && c.paydunya.statut === "payé") || (c.wave && c.wave.statut === "payé")) erreur(409, "Cette commande est déjà payée");
      if (c.statut === "Annulée") erreur(409, "Commande annulée");
      const base = baseUrl(req), CFG = catalogue().CFG;
      const inv = await paydunya("checkout-invoice/create", { method: "POST", body: JSON.stringify({
        invoice: { total_amount: c.totaux.total, description: `Commande ${c.id} — ${(c.lignes || []).map(l => l.nom).join(", ")}`.slice(0, 250) },
        store: { name: "Defnice", tagline: "T-shirts personnalisés, imprimés à Dakar", phone: CFG.whatsapp ? "+" + CFG.whatsapp : undefined,
          postal_address: CFG.adresse, website_url: base, logo_url: base + "/icons/icone-512.png" },
        custom_data: { commande: c.id },
        actions: { return_url: `${base}/?pd=ok&commande=${c.id}`, cancel_url: `${base}/?pd=annule&commande=${c.id}`, callback_url: `${base}/api/?r=paydunya/ipn` }
      }) });
      if (inv.response_code !== "00" || !inv.token || !/^https:\/\//.test(inv.response_text || "")) {
        console.warn("PayDunya refus :", inv.response_code, inv.response_text);
        erreur(502, "Le paiement n'a pas pu être lancé : " + txt(inv.response_text || inv.description || "erreur PayDunya", 120));
      }
      c.paydunya = { statut: "en attente", token: inv.token, cree: new Date().toISOString(), test: !PD.live };
      ecrire(fc, c);
      return json(res, 200, { url: inv.response_text });
    }
  }
  // Notification instantanée (IPN) de PayDunya : vérifiée par le hash de la clé principale, puis re-confirmée auprès de PayDunya
  if (ressource === "paydunya" && id === "ipn" && m === "POST") {
    if (!PD_ACTIF) erreur(503, "PayDunya non configuré");
    const brut = await corpsBrut(req), u = new URLSearchParams(brut);
    let hash = u.get("data[hash]") || "", jeton = u.get("data[invoice][token]") || "";
    if (!hash) { try { const j = JSON.parse(brut); const d = j.data || j; hash = d.hash || ""; jeton = (d.invoice || {}).token || ""; } catch {} }
    const attendu = crypto.createHash("sha512").update(PD.master).digest("hex");
    if (!hash || hash.length !== attendu.length || !crypto.timingSafeEqual(Buffer.from(hash.toLowerCase()), Buffer.from(attendu))) erreur(401, "Signature invalide");
    await confirmerPayDunya(jeton);
    return json(res, 200, { ok: true });
  }
  if (ressource === "paiement" && id === "wave") {
    if (!WAVE_API_KEY) erreur(503, "Paiement Wave pas encore activé");
    const cid = txt(m === "POST" ? (await corps(req)).commandeId : q.get("commande"), 30);
    const fc = idValide(cid) && f("commandes", cid + ".json"), c = fc && lire(fc);
    if (!c) erreur(404, "Commande introuvable");
    if (m === "GET") {
      // Vérification au retour du client (au cas où le webhook arrive en retard)
      if (c.wave && c.wave.session && c.wave.statut !== "payé") { try { enregistrerPaiementWave(await wave("checkout/sessions/" + encodeURIComponent(c.wave.session))); } catch (e) { console.warn(e.message); } }
      const maj = lire(fc);
      return json(res, 200, { id: maj.id, statut: maj.statut, paye: !!(maj.wave && maj.wave.statut === "payé") });
    }
    if (m === "POST") {
      if (c.wave && c.wave.statut === "payé") erreur(409, "Cette commande est déjà payée");
      if (c.statut === "Annulée") erreur(409, "Commande annulée");
      const base = baseUrl(req);
      const session = await wave("checkout/sessions", { method: "POST", body: JSON.stringify({
        amount: String(c.totaux.total), currency: "XOF", client_reference: c.id,
        success_url: `${base}/?wave=ok&commande=${c.id}`, error_url: `${base}/?wave=erreur&commande=${c.id}`
      }) });
      c.wave = { statut: "en attente", session: session.id, cree: new Date().toISOString() };
      ecrire(fc, c);
      return json(res, 200, { url: session.wave_launch_url });
    }
  }
  if (ressource === "wave" && id === "webhook" && m === "POST") {
    const brut = await corpsBrut(req);
    if (!WAVE_WEBHOOK_SECRET) erreur(503, "Secret webhook Wave manquant");
    const entete = String(req.headers["wave-signature"] || ""), parts2 = entete.split(",").map(x => x.trim());
    const t = (parts2.find(x => x.startsWith("t=")) || "").slice(2), sigs = parts2.filter(x => x.startsWith("v1=")).map(x => x.slice(3));
    const attendu = crypto.createHmac("sha256", WAVE_WEBHOOK_SECRET).update(t + brut).digest("hex");
    if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300 || !sigs.some(v => v.length === attendu.length && crypto.timingSafeEqual(Buffer.from(v), Buffer.from(attendu)))) erreur(401, "Signature invalide");
    let ev; try { ev = JSON.parse(brut); } catch { erreur(400, "JSON invalide"); }
    if (ev.type === "checkout.session.completed" && ev.data) enregistrerPaiementWave(ev.data);
    return json(res, 200, { ok: true });
  }

  // ----- Commandes -----
  if (ressource === "commandes") {
    if (m === "POST" && !id) {
      const c = await corps(req), cli = c.client || {};
      if (!txt(cli.nom) || !/^[+\d][\d\s]{7,15}$/.test(txt(cli.telephone, 30))) erreur(400, "Nom ou téléphone invalide");
      if (!Array.isArray(c.lignes) || !c.lignes.length || c.lignes.length > 50) erreur(400, "Panier vide ou trop grand");
      if (!catalogue().paiements.includes(c.paiement)) erreur(400, "Moyen de paiement invalide");
      if (c.paiement === "paydunya" && !PD_ACTIF) erreur(400, "Paiement en ligne pas encore activé : choisis un autre moyen de paiement");
      const liv = c.livraison || {}, zoneId = txt(liv.zoneId, 30);
      const [lignes, totaux] = recalculer(c.lignes, zoneId, catalogue());
      if (c.promo) {
        const pv = promoValide(c.promo, totaux.sousTotal - totaux.remise);
        if (!pv.ok) erreur(400, pv.erreur);
        totaux.promo = { code: pv.code, remise: pv.remise, libelle: pv.libelle }; totaux.total -= pv.remise;
      }
      const cmd = {
        id: nouvelId("DN"), date: new Date().toISOString(), statut: STATUTS[0],
        client: { nom: txt(cli.nom, 120), telephone: txt(cli.telephone, 30), email: txt(cli.email, 120) },
        livraison: { zoneId, zone: txt(liv.zone, 120), adresse: txt(liv.adresse, 300), note: txt(liv.note, 500), prix: totaux.livraison },
        paiement: c.paiement, lignes, totaux
      };
      if (Number(c.totaux && c.totaux.total) !== totaux.total) cmd.alerte = `Total recalculé par le serveur (navigateur : ${c.totaux && c.totaux.total} FCFA)`;
      const s = session(req); if (s) cmd.compteId = s.id;
      ecrire(f("commandes", cmd.id + ".json"), cmd);
      if (totaux.promo) { const pf = f("promos", totaux.promo.code + ".json"), p = lire(pf); if (p) { p.utilises = (p.utilises || 0) + 1; ecrire(pf, p); } }
      console.log(`🧾 Commande ${cmd.id} — ${cmd.client.nom} — ${totaux.total} FCFA`);
      return json(res, 201, cmd);
    }
    if (m === "GET" && id) {
      const c = idValide(id) && lire(f("commandes", id + ".json"));
      if (!c) erreur(404, "Introuvable");
      return json(res, 200, { id: c.id, date: c.date, statut: c.statut, totaux: { total: c.totaux && c.totaux.total } });
    }
    exigerAdmin(req);
    if (m === "GET") return json(res, 200, liste("commandes", 2000));
    if ((m === "POST" && parts[2] === "statut") || m === "PATCH") {
      const { statut } = await corps(req);
      if (!STATUTS.includes(statut)) erreur(400, "Statut invalide");
      const fichier = f("commandes", id + ".json"), c = idValide(id) && lire(fichier);
      if (!c) erreur(404, "Introuvable");
      c.statut = statut; c.majLe = new Date().toISOString(); ecrire(fichier, c);
      return json(res, 200, c);
    }
  }

  // ----- Designs publiés, images, Studio IA -----
  if (ressource === "catalogue" && m === "GET") {
    const slugs = Object.fromEntries(liste("comptes", 100000).filter(c => c.boutique).map(c => [c.id, c.boutique.slug]));
    return json(res, 200, liste("publies").map(p => ({ id: p.id, nom: p.nom, createur: p.createur, prix: p.prix, tags: p.tags, boutique: slugs[p.createurId] || null, src: `api/?r=image/${p.id}&v=${sha256(p.date).slice(0, 6)}` })));
  }
  if (ressource === "premium" && id && m === "GET") {
    const fichier = await premium.obtenir(id, q.get("t") === "m" ? "m" : "g").catch(e => { console.warn("Premium", id, e.message); return null; });
    if (!fichier) erreur(404, "Image indisponible");
    const type = fichier.endsWith(".webp") ? "image/webp" : /\.jpe?g$/.test(fichier) ? "image/jpeg" : fichier.endsWith(".mp4") ? "video/mp4" : fichier.endsWith(".glb") ? "model/gltf-binary" : "image/png";
    const taille = fs.statSync(fichier).size, entetes = { "Content-Type": type, "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Accept-Ranges": "bytes" };
    // Lecture partielle (Range) : indispensable pour la vidéo sur iPhone
    const plage = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || "");
    if (plage) {
      let debut = plage[1] === "" ? Math.max(0, taille - parseInt(plage[2] || "0")) : parseInt(plage[1]);
      let fin = plage[1] !== "" && plage[2] !== "" ? Math.min(parseInt(plage[2]), taille - 1) : taille - 1;
      if (isNaN(debut) || debut >= taille || debut > fin) { res.writeHead(416, { "Content-Range": `bytes */${taille}` }); return res.end(); }
      res.writeHead(206, { ...entetes, "Content-Range": `bytes ${debut}-${fin}/${taille}`, "Content-Length": fin - debut + 1 });
      return fs.createReadStream(fichier, { start: debut, end: fin }).pipe(res);
    }
    res.writeHead(200, { ...entetes, "Content-Length": taille });
    return fs.createReadStream(fichier).pipe(res);
  }
  // Aperçu du produit designé d'une commande (lien partagé sur WhatsApp)
  if (ressource === "apercu" && id && m === "GET") {
    const c = idValide(id) && lire(f("commandes", id + ".json"));
    const l = c && (c.lignes || [])[Math.max(0, parseInt(q.get("l") || "0") || 0)];
    const ap = l && l.apercus ? (l.apercus[q.get("f")] || Object.values(l.apercus)[0]) : null;
    const d = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(ap || "");
    if (!d) erreur(404, "Aperçu indisponible");
    const buf = Buffer.from(d[2], "base64");
    res.writeHead(200, { "Content-Type": d[1], "Content-Length": buf.length, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" });
    return res.end(buf);
  }
  if (ressource === "image" && id) {
    const p = idValide(id) && lire(f("publies", id + ".json"));
    const mt = p && /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s.exec(p.image || "");
    if (!mt) erreur(404, "Introuvable");
    res.writeHead(200, { "Content-Type": mt[1], "Cache-Control": "public, max-age=31536000, immutable" });
    return res.end(Buffer.from(mt[2], "base64"));
  }
  if (ressource === "ia") {
    exigerAdmin(req);
    const d = await corps(req), idee = txt(d.idee, 400);
    if (idee.length < 3) erreur(400, "Décris l'idée du design");
    return json(res, 200, await gemini(idee, txt(d.style, 20)));
  }
  if (ressource === "publies") {
    exigerAdmin(req);
    if (m === "POST" && !id) {
      const d = await corps(req);
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(d.image || "") || d.image.length > 12 * 1024 * 1024) erreur(400, "Image invalide (PNG, JPG ou WEBP, 9 Mo max)");
      const p = { id: nouvelId("DG"), date: new Date().toISOString(), nom: txt(d.nom, 60) || "Design", createur: txt(d.createur, 60) || "Defnice",
        prix: Math.max(0, Math.min(20000, parseInt(d.prix) || 0)), tags: (Array.isArray(d.tags) ? d.tags : []).slice(0, 6).map(t => txt(t, 24)).filter(Boolean),
        image: d.image, createurId: txt(d.createurId, 20) };
      ecrire(f("publies", p.id + ".json"), p);
      if (d.propositionId && idValide(d.propositionId)) { const pf = f("designs", d.propositionId + ".json"), pp = lire(pf); if (pp) { pp.statut = "Publié"; pp.publieId = p.id; ecrire(pf, pp); } }
      const { image, ...meta } = p; return json(res, 201, meta);
    }
    if (m === "POST" && id && parts[2] === "supprimer") { if (idValide(id)) fs.rmSync(f("publies", id + ".json"), { force: true }); return json(res, 200, { ok: true }); }
  }

  // ----- Devis et propositions de designs -----
  if (ressource === "devis" || ressource === "designs") {
    if (m === "POST") {
      const d = await corps(req), propre = {};
      for (const [k, v] of Object.entries(d)) {
        if (!/^\w{1,30}$/.test(k)) continue;
        if (k === "image") { if (typeof v === "string" && /^data:image\/(png|svg\+xml|jpeg|webp);/.test(v)) propre.image = v; continue; }
        propre[k] = Array.isArray(v) ? v.slice(0, 10).map(x => txt(x, 200)) : (v && typeof v === "object" ? Object.fromEntries(Object.entries(v).slice(0, 10).map(([a, b]) => [txt(a, 30), txt(b, 200)])) : txt(v, 2000));
      }
      propre.id = nouvelId(ressource === "devis" ? "DV" : "DS"); propre.date = new Date().toISOString();
      if (ressource === "designs") { propre.statut = "En validation"; const s = session(req); if (s) { propre.compteId = s.id; propre.artiste = propre.artiste || (s.boutique && s.boutique.nom) || s.nom; } }
      ecrire(f(ressource, propre.id + ".json"), propre);
      return json(res, 201, propre);
    }
    exigerAdmin(req);
    if (m === "GET") return json(res, 200, liste(ressource));
  }

  // ----- Comptes -----
  if (ressource === "compte") {
    if (m === "POST" && id === "inscription") {
      const d = await corps(req), tel = telNormalise(d.telephone), nom = txt(d.nom, 80), mdp = String(d.mdp || "");
      if (tel.length < 9 || tel.length > 15) erreur(400, "Numéro de téléphone invalide");
      if (nom.length < 2) erreur(400, "Indique ton nom");
      if (mdp.length < 6) erreur(400, "Mot de passe : 6 caractères minimum");
      const fichier = fichierCompte(tel);
      if (fs.existsSync(fichier)) erreur(409, "Un compte existe déjà avec ce numéro. Connecte-toi.");
      const c = { id: nouvelId("CL"), date: new Date().toISOString(), nom, telephone: tel, email: txt(d.email, 120), role: d.role === "createur" ? "createur" : "client",
        mdp: hacher(mdp), favoris: [], creations: [], jetons: [] };
      if (c.role === "createur") c.boutique = { slug: slugifier(nom) + "-" + c.id.slice(-4).toLowerCase(), nom, bio: "" };
      const jeton = nouveauJeton(c, path.basename(fichier, ".json"));
      ecrire(fichier, c);
      return json(res, 201, { session: jeton, compte: comptePublic(c) });
    }
    if (m === "POST" && id === "connexion") {
      const d = await corps(req), tel = telNormalise(d.telephone);
      limiter(tel);
      const fichier = fichierCompte(tel), c = lire(fichier);
      if (!c || !verifier(d.mdp, c.mdp)) erreur(401, "Téléphone ou mot de passe incorrect");
      const jeton = nouveauJeton(c, path.basename(fichier, ".json")); ecrire(fichier, c);
      return json(res, 200, { session: jeton, compte: comptePublic(c) });
    }
    const c = exigerSession(req);
    if (m === "POST" && id === "deconnexion") { c.jetons = []; sauverCompte(c); return json(res, 200, { ok: true }); }
    if (m === "GET" && id === "moi") {
      const commandes = liste("commandes", 5000).filter(o => o.compteId === c.id || telNormalise(o.client && o.client.telephone) === c.telephone).slice(0, 50)
        .map(o => ({ id: o.id, date: o.date, statut: o.statut, totaux: { total: o.totaux && o.totaux.total }, lignes: (o.lignes || []).map(l => ({ nom: l.nom, couleurNom: l.couleurNom, tailles: l.tailles, apercus: Object.fromEntries(Object.entries(l.apercus || {}).slice(0, 1)) })) }));
      const r = { compte: comptePublic(c), commandes };
      if (c.role === "createur") {
        r.createur = ventesCreateur(c.id, catalogue());
        r.createur.propositions = liste("designs").filter(p => p.compteId === c.id).map(p => ({ id: p.id, titre: p.titre, statut: p.statut, date: p.date }));
      }
      return json(res, 200, r);
    }
    if (m === "POST" && id === "favoris") {
      const l = (await corps(req)).favoris;
      c.favoris = [...new Set((Array.isArray(l) ? l : []).slice(0, 300).map(x => txt(x, 40)).filter(Boolean))];
      sauverCompte(c); return json(res, 200, { favoris: c.favoris });
    }
    if (m === "POST" && id === "creations" && !parts[2]) {
      const d = await corps(req);
      if (JSON.stringify(d).length > 6 * 1024 * 1024) erreur(413, "Création trop lourde (photo trop grande)");
      const cr = { id: nouvelId("CR"), date: new Date().toISOString(), nom: txt(d.nom, 60) || "Ma création", produitId: txt(d.produitId, 30), couleur: txt(d.couleur, 10), design: d.design || null, apercu: txt(d.apercu, 400000) };
      c.creations = [cr, ...(c.creations || [])].slice(0, 30); sauverCompte(c); return json(res, 201, cr);
    }
    if (m === "POST" && id === "creations" && parts[3] === "supprimer") { c.creations = (c.creations || []).filter(x => x.id !== parts[2]); sauverCompte(c); return json(res, 200, { ok: true }); }
    if (m === "POST" && id === "boutique") {
      if (c.role !== "createur") erreur(403, "Réservé aux créateurs");
      const d = await corps(req);
      c.boutique = { slug: c.boutique.slug, nom: txt(d.nom || c.nom, 60), bio: txt(d.bio, 400), wave: txt(d.wave, 20) };
      sauverCompte(c); return json(res, 200, { boutique: c.boutique });
    }
    if (m === "POST" && id === "devenir-createur") {
      c.role = "createur"; c.boutique = c.boutique || { slug: slugifier(c.nom) + "-" + c.id.slice(-4).toLowerCase(), nom: c.nom, bio: "" };
      sauverCompte(c); return json(res, 200, { compte: comptePublic(c) });
    }
  }
  if (ressource === "boutique" && id && m === "GET") {
    const slug = id.replace(/[^a-z0-9-]/g, ""), c = liste("comptes", 100000).find(x => x.boutique && x.boutique.slug === slug);
    if (!c) erreur(404, "Boutique introuvable");
    return json(res, 200, { nom: c.boutique.nom, bio: c.boutique.bio || "", slug, depuis: c.date,
      designs: liste("publies").filter(p => p.createurId === c.id).map(p => ({ id: p.id, nom: p.nom, prix: p.prix, createur: p.createur, tags: p.tags, src: "api/?r=image/" + p.id })) });
  }

  // ----- Promos -----
  if (ressource === "promo" && id === "verifier" && m === "POST") { const d = await corps(req); return json(res, 200, promoValide(d.code, Math.max(0, parseInt(d.base) || 0))); }
  if (ressource === "promos") {
    exigerAdmin(req);
    if (m === "GET") return json(res, 200, liste("promos"));
    if (m === "POST" && !id) {
      const d = await corps(req), code = String(d.code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (code.length < 3 || code.length > 20) erreur(400, "Code : 3 à 20 lettres ou chiffres");
      const type = d.type === "fixe" ? "fixe" : "pct", valeur = Math.max(1, parseInt(d.valeur) || 0);
      if (type === "pct" && valeur > 90) erreur(400, "Réduction maximale : 90 %");
      const ancien = lire(f("promos", code + ".json")) || {};
      const p = { code, type, valeur, min: Math.max(0, parseInt(d.min) || 0), expire: /^\d{4}-\d{2}-\d{2}$/.test(d.expire || "") ? d.expire : "",
        max: Math.max(0, parseInt(d.max) || 0), utilises: ancien.utilises || 0, actif: true, date: new Date().toISOString() };
      ecrire(f("promos", code + ".json"), p); return json(res, 201, p);
    }
    if (m === "POST" && parts[2] === "supprimer") { fs.rmSync(f("promos", id.toUpperCase().replace(/[^A-Z0-9]/g, "") + ".json"), { force: true }); return json(res, 200, { ok: true }); }
  }

  // ----- Avis vérifiés -----
  // Designs les plus commandés (90 derniers jours) : uniquement des compteurs, aucune donnée client
  if (ressource === "populaires" && m === "GET") {
    if (!cachePop || Date.now() - cachePop.t > 600000) {
      const limite = Date.now() - 90 * 86400000, n = {};
      for (const c of liste("commandes", 2000)) {
        if (c.statut === "Annulée" || new Date(c.date).getTime() < limite) continue;
        for (const l of c.lignes || []) {
          const ids = new Set(Object.values((l.design && l.design.objets) || {}).flat().map(o => o && o.designId).filter(Boolean));
          const qte = Object.values(l.tailles || {}).reduce((a, b) => a + (parseInt(b) || 0), 0) || 1;
          for (const did of ids) n[did] = (n[did] || 0) + qte;
        }
      }
      cachePop = { t: Date.now(), data: Object.entries(n).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([id, ventes]) => ({ id, ventes })) };
    }
    return json(res, 200, cachePop.data);
  }
  if (ressource === "avis") {
    if (m === "GET" && !id) {
      let l = liste("avis", 1000);
      if (q.get("design")) l = l.filter(a => (a.designIds || []).includes(q.get("design")));
      const notes = l.map(a => a.note);
      return json(res, 200, { moyenne: notes.length ? Math.round(notes.reduce((a, b) => a + b, 0) / notes.length * 10) / 10 : null, nombre: notes.length,
        avis: l.slice(0, 60).map(a => ({ id: a.id, nom: a.nom, note: a.note, texte: a.texte, date: a.date, produits: a.produits || [] })) });
    }
    if (m === "POST" && !id) {
      const d = await corps(req), cid = txt(d.commandeId, 20);
      const o = idValide(cid) && lire(f("commandes", cid + ".json"));
      if (!o) erreur(400, "Commande introuvable");
      if (telNormalise(o.client.telephone) !== telNormalise(d.telephone)) erreur(403, "Le téléphone ne correspond pas à cette commande");
      if (o.statut !== "Livrée") erreur(403, "Tu pourras laisser un avis une fois la commande livrée");
      if (fs.existsSync(f("avis", "AV-" + cid + ".json"))) erreur(409, "Tu as déjà donné ton avis sur cette commande, merci !");
      const note = parseInt(d.note); if (!(note >= 1 && note <= 5)) erreur(400, "Note de 1 à 5");
      const ids = new Set(), prods = new Set();
      for (const l of o.lignes || []) { prods.add(l.nom); for (const ob of Object.values((l.design && l.design.objets) || {}).flat()) if (ob && ob.designId) ids.add(ob.designId); }
      const [prenom = "", nom2 = ""] = o.client.nom.split(" ");
      const a = { id: "AV-" + cid, commandeId: cid, date: new Date().toISOString(), nom: `${prenom} ${nom2.charAt(0)}.`, note, texte: txt(d.texte, 600), designIds: [...ids], produits: [...prods] };
      ecrire(f("avis", a.id + ".json"), a); return json(res, 201, a);
    }
    if (m === "POST" && parts[2] === "supprimer") { exigerAdmin(req); fs.rmSync(f("avis", id.replace(/[^A-Z0-9-]/gi, "") + ".json"), { force: true }); return json(res, 200, { ok: true }); }
  }

  erreur(404, "Route inconnue");
}

// ---------- Fichiers du site (liste blanche) ----------
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };
const PUBLICS = ["index.html", "admin.html", "manifest.webmanifest", "sw.js", "favicon.ico"], DOSSIERS = ["css/", "js/", "mockups/", "icons/", "designs/"];
function statique(req, res, chemin, pageSeo) {
  let rel = decodeURIComponent(chemin).replace(/^\/+/, "");
  if (rel === "" ) rel = "index.html";
  if (rel === "admin") rel = "admin.html";
  const ok = (PUBLICS.includes(rel) || DOSSIERS.some(d => rel.startsWith(d))) && !rel.includes("..");
  const fichier = path.join(RACINE, rel);
  if (!ok || !fichier.startsWith(RACINE)) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Page introuvable"); }
  fs.readFile(fichier, (err, contenu) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Page introuvable"); }
    if (rel === "index.html") contenu = Buffer.from(seo.enrichir(contenu.toString("utf8"), pageSeo || null));
    const ext = path.extname(fichier);
    res.writeHead(200, { "Content-Type": TYPES[ext] || "application/octet-stream", "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin", "X-Frame-Options": "SAMEORIGIN", "Strict-Transport-Security": "max-age=31536000",
      "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
      "Cache-Control": [".html", ".js", ".css", ".webmanifest"].includes(ext) ? "no-cache" : "public, max-age=2592000" });
    res.end(contenu);
  });
}

// ---------- Domaine principal : www.defnice.com et l'adresse Hostinger provisoire redirigent vers https://defnice.com ----------
const SITE_HOTE = (process.env.SITE_HOTE || "defnice.com").toLowerCase();
const seo = require("./lib/seo").creerSeo(RACINE, SITE_HOTE);
function redirectionDomaine(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  const hote = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim().toLowerCase().replace(/:\d+$/, "");
  const vers = hote === "www." + SITE_HOTE || hote.endsWith(".hostingersite.com");
  if (!vers) return false;
  res.writeHead(301, { Location: "https://" + SITE_HOTE + req.url, "Cache-Control": "public, max-age=86400" });
  res.end(); return true;
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    if (redirectionDomaine(req, res)) return;
    if (url.pathname === "/robots.txt") { res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
      return res.end(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /admin.html\nDisallow: /panier\nDisallow: /commande\nDisallow: /compte\nDisallow: /merci\nDisallow: /suivi\nAllow: /api/?r=premium\nDisallow: /api/\nSitemap: https://${SITE_HOTE}/sitemap.xml\n`); }
    if (url.pathname === "/sitemap.xml") { res.writeHead(200, { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" }); return res.end(seo.sitemap()); }
    if (url.pathname === "/api/" || url.pathname === "/api" || url.pathname === "/api/index.php") return await api(req, res, url.searchParams.get("r") || "", url.searchParams);
    if (req.method !== "GET" && req.method !== "HEAD") return json(res, 405, { erreur: "Méthode non autorisée" });
    let pageSeo = seo.page(url.pathname);
    // Lien de suivi partagé sur WhatsApp : aperçu du produit designé
    const ms = /^\/suivi\/([\w-]+)\/?$/.exec(url.pathname), cmd = ms && idValide(ms[1]) && lire(f("commandes", ms[1] + ".json"));
    if (cmd) {
      const noms = (cmd.lignes || []).map(l => `${l.nom}${l.couleurNom ? " " + l.couleurNom.toLowerCase() : ""}`).join(", ");
      pageSeo = { ...pageSeo, titre: `Commande ${cmd.id} — ${noms} | Defnice`, description: `${noms} personnalisé(s), imprimé(s) à Dakar par Defnice.`,
        image: `https://${SITE_HOTE}/api/?r=apercu/${cmd.id}`, canonique: `https://${SITE_HOTE}/suivi/${cmd.id}`, texte: "", noindex: true };
    }
    if (pageSeo || /^\/(design|produit|creer|boutique|aide|merci|suivi)(\/[\w%-]+)?\/?$/.test(url.pathname)) return statique(req, res, "/index.html", pageSeo);
    statique(req, res, url.pathname);
  } catch (e) {
    if (e instanceof ErreurHttp) return json(res, e.code, { erreur: e.message });
    console.error(e); json(res, 500, { erreur: "Erreur serveur" });
  }
}).listen(PORT, () => console.log(`✅ Defnice en ligne sur le port ${PORT} (admin : /admin.html)`));
