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

// Designs publiés (Studio IA / import) : un fichier JSON par design
const PUBLIES = path.join(DATA, "publies");
if (!fs.existsSync(PUBLIES)) fs.mkdirSync(PUBLIES, { recursive: true });
function lireDossier(nom) {
  const d = path.join(DATA, nom);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).filter(f => f.endsWith(".json")).map(f => { try { return JSON.parse(fs.readFileSync(path.join(d, f), "utf8")); } catch { return null; } })
    .filter(Boolean).sort((a, b) => String(b.date).localeCompare(String(a.date)));
}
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
  if (!cle) throw new ErreurClient("Définis la variable GEMINI_API_KEY pour utiliser le Studio IA");
  const prompt = `Create a print-ready graphic design for a custom T-shirt. Subject: ${idee}. Style: ${STYLES_IA[style] || STYLES_IA.streetwear}. ` +
    "Vector-like illustration with flat solid colors and crisp edges, centered composition, the design fills the frame. " +
    "Isolated on a pure plain solid white background (#FFFFFF) with nothing else: no T-shirt, no mockup, no person wearing it, no shadow, no frame, no watermark. " +
    "Any text must be spelled exactly as written in the subject.";
  const corpsReq = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } } });
  const modeles = [...new Set([process.env.GEMINI_MODELE, "gemini-3.1-flash-image", "gemini-nano-banana-2.1", "gemini-2.5-flash-image"].filter(Boolean))];
  let derniere = "Aucune réponse";
  for (const m of modeles) for (const v of ["v1beta", "v1"]) {
    const r = await fetch(`https://generativelanguage.googleapis.com/${v}/models/${m}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": cle }, body: corpsReq });
    const d = await r.json().catch(() => ({}));
    if (r.status === 404) { derniere = `Modèle ${m} introuvable`; continue; }
    if (!r.ok) throw new ErreurClient("Gemini : " + (d.error?.message || `erreur ${r.status}`));
    for (const part of d.candidates?.[0]?.content?.parts || []) {
      const img = part.inlineData || part.inline_data;
      if (img?.data) return { image: `data:${img.mimeType || img.mime_type || "image/png"};base64,${img.data}`, modele: m };
    }
    throw new ErreurClient("Gemini n'a pas renvoyé d'image. Reformule l'idée.");
  }
  throw new ErreurClient(derniere);
}

// Catalogue lu dans les fichiers du site (source unique des prix)
function catalogue() {
  const ctx = { window: {}, encodeURIComponent };
  vm.createContext(ctx);
  for (const f of ["config.js", "products.js", "designs.js", "designs-senegal.js"]) vm.runInContext(fs.readFileSync(path.join(RACINE, "js", f), "utf8"), ctx);
  const w = ctx.window;
  return {
    produits: Object.fromEntries(w.SAMA_PRODUITS.map(p => [p.id, p.prix])),
    designs: { ...Object.fromEntries(w.SAMA_DESIGNS.map(d => [d.id, d.prix])), ...Object.fromEntries(lireDossier("publies").map(d => [d.id, d.prix])) },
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
  if (ressource === "catalogue" && m === "GET")
    return json(res, 200, lireDossier("publies").map(p => ({ id: p.id, nom: p.nom, createur: p.createur, prix: p.prix, tags: p.tags, src: `api/?r=image/${p.id}&v=${String(p.date).length}` })));
  if (ressource === "image" && id) {
    if (!/^[A-Z]{2}-[A-Z0-9]{3,16}$/i.test(id)) return json(res, 404, { erreur: "Introuvable" });
    const f = path.join(PUBLIES, id + ".json");
    if (!fs.existsSync(f)) return json(res, 404, { erreur: "Introuvable" });
    const mt = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s.exec(JSON.parse(fs.readFileSync(f, "utf8")).image || "");
    if (!mt) return json(res, 404, { erreur: "Introuvable" });
    res.writeHead(200, { "Content-Type": mt[1], "Cache-Control": "public, max-age=31536000, immutable" });
    return res.end(Buffer.from(mt[2], "base64"));
  }
  if (ressource === "ia") {
    if (!estAdmin(req)) return json(res, 401, { erreur: "Accès refusé" });
    const d = await corps(req);
    const idee = nettoyer(d.idee, 400);
    if (idee.length < 3) return json(res, 400, { erreur: "Décris l'idée du design" });
    try { return json(res, 200, await gemini(idee, nettoyer(d.style, 20))); }
    catch (e) { return json(res, e instanceof ErreurClient ? 502 : 500, { erreur: e.message }); }
  }
  if (ressource === "publies") {
    if (!estAdmin(req)) return json(res, 401, { erreur: "Accès refusé" });
    if (m === "POST" && !id) {
      const d = await corps(req);
      if (!/^data:image\/(png|jpeg|webp);base64,/.test(d.image || "") || d.image.length > 12 * 1024 * 1024) return json(res, 400, { erreur: "Image invalide" });
      const p = { id: "DG-" + Date.now().toString(36).toUpperCase().slice(-6) + Math.floor(Math.random() * 256).toString(16).toUpperCase().padStart(2, "0"),
        date: new Date().toISOString(), nom: nettoyer(d.nom, 60) || "Design", createur: nettoyer(d.createur, 60) || "SamaPrint",
        prix: Math.max(0, Math.min(20000, parseInt(d.prix) || 0)), tags: (Array.isArray(d.tags) ? d.tags : []).slice(0, 6).map(t => nettoyer(t, 24)).filter(Boolean), image: d.image };
      fs.writeFileSync(path.join(PUBLIES, p.id + ".json"), JSON.stringify(p));
      const { image, ...meta } = p; return json(res, 201, meta);
    }
    if (m === "POST" && id && action === "supprimer") {
      if (!/^[A-Z]{2}-[A-Z0-9]{3,16}$/i.test(id)) return json(res, 404, { erreur: "Introuvable" });
      const f = path.join(PUBLIES, id + ".json"); if (fs.existsSync(f)) fs.unlinkSync(f);
      return json(res, 200, { ok: true });
    }
  }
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
