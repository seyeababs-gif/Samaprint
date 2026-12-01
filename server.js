// Serveur SamaPrint — Node.js pur, aucune dépendance.
// Lancement : ADMIN_TOKEN=motdepasse node server.js   →  http://localhost:3000
const http = require("http");
const vm = require("vm");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || "change-moi";
const RACINE = __dirname;
const DATA = path.join(RACINE, "data");
const MAX_BODY = 25 * 1024 * 1024;

if (!fs.existsSync(DATA)) fs.mkdirSync(DATA, { recursive: true });
if (ADMIN_TOKEN === "change-moi") console.warn("⚠️  Définis ADMIN_TOKEN pour protéger l'espace admin.");

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".webp": "image/webp" };

const lire = nom => { try { return JSON.parse(fs.readFileSync(path.join(DATA, nom + ".json"), "utf8")); } catch { return []; } };
const ecrire = (nom, data) => {
  const f = path.join(DATA, nom + ".json");
  fs.writeFileSync(f + ".tmp", JSON.stringify(data, null, 2));
  fs.renameSync(f + ".tmp", f);
};

function json(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify(data));
}
function corps(req) {
  return new Promise((ok, ko) => {
    let taille = 0; const morceaux = [];
    req.on("data", c => { taille += c.length; if (taille > MAX_BODY) { ko(new Error("Requête trop volumineuse")); req.destroy(); } else morceaux.push(c); });
    req.on("end", () => { try { ok(JSON.parse(Buffer.concat(morceaux).toString("utf8") || "{}")); } catch { ko(new Error("JSON invalide")); } });
    req.on("error", ko);
  });
}
const estAdmin = req => req.headers["x-admin-token"] === ADMIN_TOKEN;
const nettoyer = (s, max = 500) => String(s ?? "").slice(0, max);

// Catalogue lu dans les fichiers du site (source unique des prix)
function catalogue() {
  const ctx = { window: {}, encodeURIComponent };
  vm.createContext(ctx);
  for (const f of ["config.js", "products.js", "designs.js"]) vm.runInContext(fs.readFileSync(path.join(RACINE, "js", f), "utf8"), ctx);
  const w = ctx.window;
  return {
    produits: Object.fromEntries(w.SAMA_PRODUITS.map(p => [p.id, p.prix])),
    designs: Object.fromEntries(w.SAMA_DESIGNS.map(d => [d.id, d.prix])),
    livraison: Object.fromEntries(w.SAMA_CONFIG.livraison.map(z => [z.id, z.prix])),
    remises: [...w.SAMA_CONFIG.remisesVolume].sort((a, b) => b.min - a.min),
    impression: w.SAMA_CONFIG.prixImpressionFace
  };
}
class ErreurClient extends Error {}
function recalculer(lignes, zoneId, cat) {
  let sousTotal = 0, qteTotale = 0;
  const sorties = lignes.map(l => {
    if (!(l.produitId in cat.produits)) throw new ErreurClient("Produit inconnu");
    const tailles = {};
    for (const [t, n] of Object.entries(l.tailles || {})) { const q = parseInt(n); if (q > 0 && q <= 5000) tailles[nettoyer(t, 20)] = q; }
    const qte = Object.values(tailles).reduce((a, b) => a + b, 0);
    if (qte < 1) throw new ErreurClient("Quantité invalide");
    const objets = (l.design && l.design.objets) || {};
    const faces = Object.values(objets).filter(o => Array.isArray(o) && o.length).length;
    if (!faces) throw new ErreurClient("Article sans personnalisation");
    const designs = new Set(Object.values(objets).flat().map(o => o && o.designId).filter(id => id && id in cat.designs));
    const unitaire = cat.produits[l.produitId] + faces * cat.impression + [...designs].reduce((s, id) => s + cat.designs[id], 0);
    sousTotal += unitaire * qte; qteTotale += qte;
    return { ...l, tailles, prixUnitaire: unitaire, faces };
  });
  const r = cat.remises.find(r => qteTotale >= r.min), pct = r ? r.remise : 0;
  const remise = Math.round(sousTotal * pct / 100);
  if (!(zoneId in cat.livraison)) throw new ErreurClient("Zone de livraison inconnue");
  const livraison = cat.livraison[zoneId];
  return [sorties, { qteTotale, sousTotal, pct, remise, livraison, total: sousTotal - remise + livraison }];
}

const STATUTS = ["En attente de paiement", "Payée", "En production", "Expédiée", "Livrée", "Annulée"];

async function api(req, res, chemin) {
  const [ressource, id, action] = chemin.split("/").filter(Boolean);
  if (!ressource) return json(res, 200, { ok: true, service: "SamaPrint API", node: process.version });
  const m = req.method;

  if (ressource === "commandes") {
    if (m === "POST" && !id) {
      const c = await corps(req);
      if (!c.client || !c.client.nom || !/^[+\d][\d\s]{7,15}$/.test(String(c.client.telephone || "").trim()) || !Array.isArray(c.lignes) || !c.lignes.length || c.lignes.length > 50)
        return json(res, 400, { erreur: "Commande incomplète" });
      if (!["wave", "orange", "free", "livraison"].includes(c.paiement)) return json(res, 400, { erreur: "Moyen de paiement invalide" });
      let lignes, totaux, alerte;
      try { [lignes, totaux] = recalculer(c.lignes, nettoyer(c.livraison?.zoneId, 30), catalogue()); }
      catch (e) { if (e instanceof ErreurClient) return json(res, 400, { erreur: e.message }); throw e; }
      if (Number(c.totaux?.total) !== totaux.total) alerte = `Total recalculé par le serveur (navigateur : ${c.totaux?.total} FCFA)`;
      const commande = {
        id: "SP-" + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, "0"),
        date: new Date().toISOString(), statut: STATUTS[0],
        client: { nom: nettoyer(c.client.nom, 120), telephone: nettoyer(c.client.telephone, 30), email: nettoyer(c.client.email, 120) },
        livraison: { zoneId: nettoyer(c.livraison?.zoneId, 30), zone: nettoyer(c.livraison?.zone, 120), adresse: nettoyer(c.livraison?.adresse, 300), note: nettoyer(c.livraison?.note, 500), prix: totaux.livraison },
        paiement: c.paiement, lignes, totaux, ...(alerte ? { alerte } : {})
      };
      const l = lire("commandes"); l.unshift(commande); ecrire("commandes", l);
      console.log(`🧾 Nouvelle commande ${commande.id} — ${commande.client.nom} — ${commande.totaux?.total} FCFA`);
      return json(res, 201, commande);
    }
    if (m === "GET" && id) {
      const c = lire("commandes").find(x => x.id === id);
      if (!c) return json(res, 404, { erreur: "Introuvable" });
      // Vue publique limitée pour le suivi
      return json(res, 200, { id: c.id, date: c.date, statut: c.statut, totaux: { total: c.totaux?.total } });
    }
    if (!estAdmin(req)) return json(res, 401, { erreur: "Accès refusé" });
    if (m === "GET") return json(res, 200, lire("commandes"));
    if ((m === "PATCH" || (m === "POST" && action === "statut")) && id) {
      const { statut } = await corps(req);
      if (!STATUTS.includes(statut)) return json(res, 400, { erreur: "Statut invalide" });
      const l = lire("commandes"); const c = l.find(x => x.id === id);
      if (!c) return json(res, 404, { erreur: "Introuvable" });
      c.statut = statut; c.majLe = new Date().toISOString(); ecrire("commandes", l);
      return json(res, 200, c);
    }
  }

  if (ressource === "devis" || ressource === "designs") {
    if (m === "POST") {
      const d = await corps(req);
      d.id = nettoyer(d.id, 20) || (ressource === "devis" ? "DV-" : "DS-") + Date.now().toString(36).toUpperCase().slice(-6);
      d.date = new Date().toISOString();
      if (ressource === "designs") d.statut = "En validation";
      const l = lire(ressource); l.unshift(d); ecrire(ressource, l);
      console.log(`📨 Nouveau ${ressource === "devis" ? "devis" : "design créateur"} ${d.id}`);
      return json(res, 201, d);
    }
    if (!estAdmin(req)) return json(res, 401, { erreur: "Accès refusé" });
    if (m === "GET") return json(res, 200, lire(ressource));
  }

  return json(res, 404, { erreur: "Route inconnue" });
}

function statique(req, res, chemin) {
  if (chemin === "/") chemin = "/index.html";
  if (chemin === "/admin") chemin = "/admin.html";
  const fichier = path.normalize(path.join(RACINE, chemin));
  if (!fichier.startsWith(RACINE) || fichier.startsWith(DATA) || path.basename(fichier).startsWith(".") || fichier.endsWith("server.js") || fichier.startsWith(path.join(RACINE, "api"))) {
    res.writeHead(403); return res.end("Interdit");
  }
  fs.readFile(fichier, (err, contenu) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Page introuvable"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(fichier)] || "application/octet-stream" });
    res.end(contenu);
  });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  try {
    // Même format que l'API PHP : api/?r=commandes/ID
    if (url.pathname === "/api/" || url.pathname === "/api" || url.pathname === "/api/index.php") return await api(req, res, url.searchParams.get("r") || "");
    if (url.pathname.startsWith("/api/")) return await api(req, res, url.pathname.slice(5));
    statique(req, res, decodeURIComponent(url.pathname));
  } catch (e) {
    json(res, 400, { erreur: e.message });
  }
}).listen(PORT, () => console.log(`✅ SamaPrint en ligne : http://localhost:${PORT}  (admin : /admin)`));
