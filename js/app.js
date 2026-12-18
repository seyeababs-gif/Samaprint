// Application Defnice : routage et vues.
(function () {
  const CFG = window.SAMA_CONFIG, PRODUITS = window.SAMA_PRODUITS, DESIGNS = window.SAMA_DESIGNS;
  // Les anciens designs basiques restent valides (paniers, commandes) mais ne sont plus affichés
  const visibles = () => DESIGNS.filter(d => !d.archive);
  const { Panier, Commandes, Devis, DesignsCreateurs, fcfa, remisePour, lienWhatsApp, local } = window.Sama;
  const ico = window.ico;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const app = $("#app");
  const produit = id => PRODUITS.find(p => p.id === id);
  // Détail lisible d'un prix unitaire : « T-shirt 3 000 + impression 1 face 2 000 + design 1 000 »
  const nb = n => Number(n).toLocaleString("fr-FR");
  const detailPrix = (nomProduit, prixProduit, faces, designs) => [`${nomProduit} ${nb(prixProduit)}`,
    faces ? `impression ${faces} face${faces > 1 ? "s" : ""} ${nb(faces * CFG.prixImpressionFace)}` : "",
    ...(designs || []).map(d => `design ${nb(d.prix)}`)].filter(Boolean).join(" + ") + " FCFA";
  const somme = t => Object.values(t).reduce((a, b) => a + b, 0);
  const estMobile = () => window.matchMedia("(max-width: 900px)").matches;
  const icones = (r = document) => $$("[data-ico]", r).forEach(e => { e.outerHTML = ico(e.dataset.ico); });
  let editeurActif = null;

  // ---------- Données éditoriales ----------
  const POLICES = ["Anton", "Bebas Neue", "Archivo Black", "Oswald", "Montserrat", "Russo One", "Bungee", "Righteous",
    "Abril Fatface", "Playfair Display", "Pacifico", "Lobster", "Dancing Script", "Caveat", "Permanent Marker", "Georgia"];
  const PALETTE = ["#ffffff", "#141414", "#0a7c45", "#ffd23f", "#e4312b", "#1d3557", "#f28c28", "#2a9df4", "#7a1f2b", "#e6d5b3", "#ff6fae", "#7b3fe4", "#c9a227", "#8d99ae"];
  const MODELES = [
    { id: "mariage", icone: "coeur", nom: "Mariage", texte: "Awa & Moussa\n12 · 12 · 2026", police: "Playfair Display", italique: true, taille: 40 },
    { id: "bapteme", icone: "bebe", nom: "Baptême", texte: "Bienvenue Fatou", police: "Pacifico", taille: 44 },
    { id: "equipe", icone: "ballon", nom: "Équipe", texte: "LIONS", police: "Anton", taille: 72, courbe: 35, contour: "#ffd23f" },
    { id: "entreprise", icone: "mallette", nom: "Entreprise", texte: "NOM DE L'ENTREPRISE", police: "Montserrat", gras: true, taille: 30, espacement: 3 },
    { id: "fete", icone: "lune", nom: "Tabaski", texte: "Famille Diop\nTabaski 2026", police: "Abril Fatface", taille: 40 },
    { id: "promo", icone: "groupe", nom: "Promo / club", texte: "PROMO\n2026", police: "Bungee", taille: 52 },
    { id: "arc", icone: "arc", nom: "Texte en arc", texte: "DAKAR SÉNÉGAL", police: "Bebas Neue", taille: 60, courbe: 45, espacement: 2 },
    { id: "signature", icone: "pinceau", nom: "Manuscrit", texte: "Ndank ndank", police: "Caveat", taille: 60 }
  ];
  const OCCASIONS = [
    { modele: "mariage", titre: "Mariages", texte: "Tenues assorties pour les familles et les amis", couleur: "#ffffff", fond: "#f5e6d8" },
    { modele: "bapteme", titre: "Baptêmes", texte: "Le prénom du bébé sur toute la famille", couleur: "#FDEF42", fond: "#fff6cc" },
    { modele: "entreprise", titre: "Entreprises", texte: "Polos et t-shirts à votre logo", couleur: "#1f2a44", fond: "#dfe7f2", produit: "polo" },
    { modele: "equipe", titre: "Sport & supporters", texte: "Maillots d'équipe et tenues de supporters", couleur: "#00853F", fond: "#dcf1e5" },
    { modele: "fete", titre: "Tabaski & fêtes", texte: "Toute la famille habillée pareil", couleur: "#141414", fond: "#e9e6f2" },
    { modele: "promo", titre: "Écoles & associations", texte: "Promos, dahiras, clubs, ONG", couleur: "#E31B23", fond: "#fbe1df", produit: "hoodie" }
  ];

  // ---------- Utilitaires UI ----------
  function toast(msg, type = "ok") {
    const t = document.createElement("div");
    t.className = "toast " + type; t.innerHTML = ico(type === "ok" ? "check" : "fermer") + `<span>${esc(msg)}</span>`;
    $("#toasts").appendChild(t);
    requestAnimationFrame(() => t.classList.add("on"));
    setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 300); }, 2600);
  }
  function majBadge() {
    const n = Panier.quantite();
    ["#badge-panier", "#badge-panier-bas"].forEach(s => { const b = $(s); if (b) { b.textContent = n; b.hidden = n === 0; } });
  }
  document.addEventListener("panier", majBadge);

  // Vignette réaliste (mockup recoloré + design imprimé dans les plis)
  function miniature(p, couleur, designSrc, vue = "front", taille = 420, placement = null) {
    const c = window.SamaEditeur.vignette(p, couleur || p.couleurs[0].hex, { vue, designSrc, taille, placement });
    c.className = "mini"; c.setAttribute("role", "img"); c.setAttribute("aria-label", p.nom);
    return c;
  }
  // Couleur de t-shirt qui met le mieux en valeur chaque design de la marketplace
  const VITRINE = { wax: "#141414", baobab: "#141414", lions: "#FDEF42", goree: "#e6d5b3", jamm: "#e6d5b3", pirogue: "#ffffff", drapeau: "#ffffff", "jamm-neon": "#141414", "made-in-sn": "#ffffff", "teranga-sunset": "#e6d5b3", "lion-geo": "#ffffff", "varsity221": "#ffffff", sunugaal: "#ffffff", kora: "#e6d5b3", "afro-vagues": "#ffffff" };

  function afficherModale(html) {
    const m = $("#modale");
    $("#modale-contenu").innerHTML = html;
    m.hidden = false;
    m.onclick = e => { if (e.target === m || e.target.closest("[data-fermer]")) m.hidden = true; };
  }

  // ---------- Favoris (cœurs sur toutes les cartes) ----------
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-fav]"); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const on = window.Sama.Favoris.basculer(b.dataset.fav);
    $$(`[data-fav="${b.dataset.fav}"]`).forEach(x => x.classList.toggle("on", on));
    toast(on ? "Ajouté à tes favoris" : "Retiré des favoris");
  }, true);

  // ---------- Routage ----------
  const routes = {
    "": vueAccueil, produits: vueProduits, creer: vueCreer, designs: vueDesigns, volume: vueVolume,
    createurs: vueCreateurs, panier: vuePanier, commande: vueCommande, merci: vueMerci, suivi: vueSuivi
  };
  // ---------- Adresses propres pour Google ----------
  // Le site fonctionne avec des routes #/…, mais tous les liens affichent de vraies adresses (/designs, /design/ID,
  // /aide/faq, /t-shirt-personnalise-dakar…) que Google peut explorer. Au clic, on bascule vers la route #/… équivalente.
  const PAGES = window.SAMA_PAGES || [];
  const ROUTES_SPA = ["design", "produit", "designs", "produits", "creer", "volume", "createurs", "boutique", "aide", "suivi", "compte", "panier", "commande", "merci", "page"];
  const versHash = chemin => { // "/produit/tshirt?x=1" -> "#/creer/tshirt?x=1"
    const [p, q] = chemin.split("?"), seg = p.replace(/^\/+|\/+$/g, "").split("/");
    if (!seg[0]) return "#/" + (q ? "?" + q : "");
    if (PAGES.some(x => x.slug === seg[0])) return "#/page/" + seg[0];
    if (!ROUTES_SPA.includes(seg[0])) return null;
    if (seg[0] === "produit") seg[0] = "creer";
    return "#/" + seg.join("/") + (q ? "?" + q : "");
  };
  const versChemin = h => { // "#/page/slug" -> "/slug", "#/creer/tshirt" -> "/produit/tshirt"
    const r = h.replace(/^#\/?/, "");
    if (r.startsWith("page/")) return "/" + r.slice(5);
    if (/^creer\/[\w-]+$/.test(r)) return "/produit/" + r.slice(6);
    return "/" + r;
  };
  (() => {
    if (location.hash || location.pathname === "/") return;
    const h = versHash(location.pathname + location.search);
    if (h) history.replaceState(null, "", "/" + h);
  })();
  // Réécrit les liens #/… en vraies adresses (au rendu de chaque page)
  const reecrireLiens = racine => (racine.querySelectorAll ? racine.querySelectorAll('a[href^="#/"], a[href="#"]') : []).forEach(a => {
    const h = a.getAttribute("href"); if (h === "#") return; a.setAttribute("href", versChemin(h));
  });
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && (n.matches && n.matches('a[href^="#/"]') ? reecrireLiens(n.parentNode || n) : reecrireLiens(n))))).observe(document.body, { childList: true, subtree: true });
  reecrireLiens(document);
  document.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || a.target === "_blank") return;
    const href = a.getAttribute("href"); if (!href.startsWith("/") || href.startsWith("//")) return;
    const h = versHash(href); if (!h) return;
    e.preventDefault(); if (location.hash === h) routeur(); else location.hash = h;
  });
  // Retour de Wave (?wave=ok&commande=DN-…) : on bascule vers la page de remerciement
  (() => {
    const u = new URLSearchParams(location.search);
    const cmd = (u.get("commande") || "").split("?")[0];  // PayDunya ajoute « ?token=… » à l'URL de retour
    if (cmd && u.get("wave")) history.replaceState(null, "", location.pathname + "#/merci/" + encodeURIComponent(cmd) + "?wave=" + (u.get("wave") === "ok" ? "ok" : "erreur"));
    if (cmd && u.get("pd")) history.replaceState(null, "", location.pathname + "#/merci/" + encodeURIComponent(cmd) + "?pd=" + (u.get("pd").startsWith("ok") ? "ok" : "erreur"));
  })();
  // Moyens de paiement en ligne activés côté serveur
  const paiementEnLigne = window.Sama.api("paiement").then(r => { CFG.waveActif = !!(r && r.wave); CFG.paydunyaActif = !!(r && r.paydunya); })
    .catch(() => { CFG.waveActif = false; CFG.paydunyaActif = false; });
  const moyenVisible = (k, p) => p.actif !== false && (!p.serveur || (k === "paydunya" && CFG.paydunyaActif));
  function routeur() {
    const [chemin, qs] = (location.hash.replace(/^#\/?/, "") || "").split("?");
    const [nom, ...params] = chemin.split("/");
    const query = Object.fromEntries(new URLSearchParams(qs || ""));
    editeurActif = null;
    app.onclick = null; app.oninput = null; app.onchange = null;
    $("#modale").hidden = true;
    document.body.classList.toggle("mode-editeur", nom === "creer");
    (routes[nom] || vueAccueil)(params, query);
    const titreD = nom === "design" && DESIGNS.find(d => d.id === params[0]), titreP = nom === "creer" && PRODUITS.find(p => p.id === params[0]);
    if (nom !== "page") document.title = titreD ? `${titreD.nom} — T-shirt personnalisé | ${CFG.nom}` : titreP ? `${titreP.nom} personnalisé | ${CFG.nom}` : `${CFG.nom} — T-shirts personnalisés au Sénégal`;
    $$(".nav a, .barre-bas a").forEach(a => {
      const h = a.getAttribute("href").replace(/^#?\/?/, "").split(/[/?]/)[0].replace(/^produit$/, "creer");
      a.classList.toggle("actif", h === nom);
    });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", routeur);

  // ---------- Pages guides (référencement) : /t-shirt-personnalise-dakar… ----------
  const remplirPrix = t => String(t).replace(/\{prix:([\w-]+)\}/g, (_, id) => { const p = produit(id); return p ? fcfa(p.prix + CFG.prixImpressionFace) : ""; });
  routes.page = params => {
    const pg = PAGES.find(x => x.slug === params[0]);
    if (!pg) return vueAccueil();
    document.title = remplirPrix(pg.titre);
    const lies = pg.tag ? visibles(DESIGNS).filter(d => (d.tags || []).includes(pg.tag)).slice(0, 8) : [];
    app.innerHTML = `<article class="bloc page-guide">
      <nav class="ariane"><a href="#/">Accueil</a> › <span>${esc(pg.h1)}</span></nav>
      <h1>${esc(pg.h1)}</h1>
      <p class="chapeau">${esc(remplirPrix(pg.intro))}</p>
      <div class="cta">${pg.liens.map(([t, h], i) => `<a class="btn ${i ? "btn-secondaire" : "btn-primaire"}" href="${esc(versHash(h) || h)}">${esc(t)}</a>`).join("")}</div>
      ${pg.sections.map(s => `<h2>${esc(s.h2)}</h2><p>${esc(remplirPrix(s.texte))}</p>`).join("")}
      ${lies.length ? `<h2>Designs à découvrir</h2><div class="grille-designs" id="guide-designs"></div>` : ""}
      <h2>Questions fréquentes</h2>
      <div class="faq">${pg.faq.map(([q, r]) => `<details open><summary>${esc(q)}</summary><p>${esc(remplirPrix(r))}</p></details>`).join("")}</div>
      <h2>Nos autres guides</h2>
      <ul class="liens-guides">${PAGES.filter(x => x.slug !== pg.slug).map(x => `<li><a href="#/page/${x.slug}">${esc(x.h1)}</a></li>`).join("")}</ul>
    </article>`;
    if (lies.length) remplirDesigns($("#guide-designs"), lies);
  };
  // Outils partagés avec js/compte.js (pages compte, design, boutique, aide)
  window.SamaUI = { $, $$, esc, ico, fcfa, toast, afficherModale: (...a) => afficherModale(...a), miniature, produit, PRODUITS, DESIGNS, visibles, CFG, routes,
    remplirDesigns: (...a) => remplirDesigns(...a), lienWhatsApp, VITRINE, somme, detailPrix };

  // ---------- Accueil ----------
  function vueAccueil() {
    app.innerHTML = `
      <section class="hero">
        <div class="hero-int">
          <div class="hero-texte">
            <p class="sur-titre">Imprimé à Dakar · Livré partout au Sénégal</p>
            <h1>Ton idée, sur ton t-shirt, <span class="surligne">demain</span>.</h1>
            <p class="chapo">Texte, photo, logo ou design de créateur : tu vois le résultat en direct, on imprime et on livre. Dès une pièce, paiement sécurisé par Wave.</p>
            <div class="cta">
              <a class="btn btn-jaune btn-grand" href="#/creer/tshirt">${ico("pinceau")} Personnaliser maintenant</a>
              <a class="btn btn-contour-clair btn-grand" href="#/volume">Devis entreprise</a>
            </div>
          </div>
          <div class="hero-visuel" id="hero-visuel" aria-hidden="true"><div class="motif"></div></div>
        </div>
      </section>

      <section class="confiance">
        <div>${ico("camion")}<span><b>24 h à Dakar</b>2 à 4 jours en régions</span></div>
        <div>${ico("telephone")}<span><b>Paiement Wave</b>simple et sécurisé</span></div>
        <div>${ico("oeil")}<span><b>Aperçu avant impression</b>validé avec toi sur WhatsApp</span></div>
        <div>${ico("bouclier")}<span><b>Dès 1 pièce</b>jusqu'à -25 % en volume</span></div>
      </section>

      <section class="bloc vedettes-bloc">
        <div class="titre-bloc"><h2 id="titre-vedettes">Les incontournables</h2><a class="lien-fleche" href="#/designs?tag=Premium">Tout voir ${ico("fleche")}</a></div>
        <p class="sous-titre" id="sous-vedettes">Les designs préférés de nos clients, prêts à commander en 1 minute.</p>
        <div class="grille-designs defile" id="accueil-vedettes"></div>
      </section>

      <section class="bloc lookbook-bloc">
        <div class="titre-bloc"><h2>Portés à Dakar</h2><a class="lien-fleche" href="#/designs?tag=Premium">Tous les designs ${ico("fleche")}</a></div>
        <p class="sous-titre">Nos designs dans la vraie vie : Corniche, Médina, Ngor, jour de match, mariage…</p>
        <div class="lookbook defile-x">${(window.SAMA_LOOKBOOK || []).map(l => `
          <a class="look" href="#/design/${l.design}?produit=${l.produit}">
            <img src="${l.src}" alt="${esc(l.titre)} porté, ${esc(l.lieu)}" loading="lazy" width="400" height="500">
            <span class="look-txt"><b>${esc(l.titre)}</b><small>${esc(l.lieu)}</small></span>
            <span class="look-go">Je le veux ${ico("fleche")}</span>
          </a>`).join("")}</div>
      </section>

      ${CFG.tendance ? `<section class="bloc"><div class="tendance">
        <div class="tendance-txt"><span class="tendance-tag">Du moment</span><h2>${esc(CFG.tendance.titre)}</h2><p>${esc(CFG.tendance.texte)}</p></div>
        <div class="grille-designs defile" id="accueil-tendance"></div>
      </div></section>` : ""}

      <section class="bloc">
        <div class="titre-bloc"><h2>Pour chaque occasion</h2></div>
        <div class="occasions" id="occasions"></div>
      </section>

      <section class="bloc">
        <div class="titre-bloc"><h2>Choisis ton support</h2><a class="lien-fleche" href="#/produits">Tout voir ${ico("fleche")}</a></div>
        <div class="grille-produits defile" id="accueil-produits"></div>
      </section>

      <section class="bloc etapes-bloc">
        <h2>Simple comme bonjour</h2>
        <ol class="etapes">
          <li><span class="num">1</span><h3>Choisis</h3><p>Le produit, la couleur et les tailles. Mélange les tailles librement.</p></li>
          <li><span class="num">2</span><h3>Personnalise</h3><p>Texte en arc, 16 polices, ta photo ou un design. Pince pour zoomer, comme sur Instagram.</p></li>
          <li><span class="num">3</span><h3>Reçois</h3><p>Tu paies en sécurité avec Wave, on imprime à Dakar et on te livre. Suivi de commande sur WhatsApp.</p></li>
        </ol>
      </section>

      <section class="bloc">
        <div class="titre-bloc"><h2>Collection Premium <span class="badge-premium">HD</span></h2><a class="lien-fleche" href="#/designs?tag=Premium">Voir les ${DESIGNS.filter(d => d.collection === "Premium").length} designs ${ico("fleche")}</a></div>
        <p class="sous-titre">Illustrations haute définition pour chaque moment de vie : sport, musique, religion, famille, mariage, business, tech, voyage, enfants.</p>
        <div class="filtres defile-x" id="premium-tags">${["Tout", "Studio", "Signature", "Événements", "Serigne Touba", "Baye Fall", "Baye Niass", "Dakar", "Sport", "Musique", "Religion", "Famille", "Mode", "Voyage", "Business", "Humour", "Enfants"].map((t, i) => `<button class="chip ${i ? "" : "on"}" data-ptag="${t}">${t}</button>`).join("")}</div>
        <div class="grille-designs defile" id="accueil-premium"></div>
      </section>

      <section class="bloc">
        <div class="titre-bloc"><h2>Culture sénégalaise</h2><a class="lien-fleche" href="#/designs?tag=Culture">Toute la collection ${ico("fleche")}</a></div>
        <p class="sous-titre">Touba, Gamou, ceebu jën, kora, Ndar, Lac Rose, Casamance, Fanal… la culture sénégalaise à porter fièrement.</p>
        <div class="grille-designs defile" id="accueil-designs"></div>
      </section>

      <section class="bloc"><div class="bandeau-volume">
        <div><h2>Mariage, entreprise, dahira, club ?</h2>
          <p>Tenues assorties pour ton groupe, maquette offerte et remises automatiques jusqu'à -25 %.</p></div>
        <div class="remises-mini">${[...CFG.remisesVolume].reverse().map(r => `<span><b>-${r.remise} %</b>${r.min}+ pièces</span>`).join("")}</div>
        <a class="btn btn-jaune" href="#/volume">Demander un devis</a>
      </div></section>

      <section class="bloc paiements">
        <h2>Paiement simple et sécurisé</h2>
        <p class="sous-titre">Tu paies ta commande avec Wave en quelques secondes, depuis ton téléphone. La production démarre dès réception du paiement.</p>
        <div class="logos-paiement">${Object.entries(CFG.paiement).filter(([k, p]) => moyenVisible(k, p)).map(([, p]) => p).map(p => `<span style="--c:${p.couleur}">${esc(p.label)}</span>`).join("")}</div>
      </section>`;

    // Vidéo d'ambiance derrière le hero (pas en mode économie de données ni si l'utilisateur limite les animations)
    const M = window.SAMA_MEDIAS || {}, cnx = navigator.connection || {};
    const lent = cnx.saveData || /(^|-)2g$/.test(cnx.effectiveType || "");
    if (M.heroVideo && M.heroVideo.src && !lent && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const v = document.createElement("video");
      Object.assign(v, { muted: true, autoplay: true, loop: true, playsInline: true, preload: "metadata", className: "hero-video" });
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.src = M.heroVideo.src;
      v.addEventListener("playing", () => $(".hero") && $(".hero").classList.add("avec-video"), { once: true });
      $(".hero").prepend(v);
      v.play().catch(() => {});
    }
    const hv = $("#hero-visuel");
    [["tshirt", "#ffffff", "pr-lions-221"], ["hoodie", "#141414", "pr-gainde"], ["tshirt", "#FDEF42", "pr-senegal-wax"]].forEach(([pid, c, did], i) => {
      const m = miniature(produit(pid), c, DESIGNS.find(d => d.id === did).src, "front", 520);
      m.style.setProperty("--i", i); hv.appendChild(m);
    });
    $("#occasions").innerHTML = OCCASIONS.map((o, i) => {
      const m = MODELES.find(x => x.id === o.modele);
      return `<a class="occasion" style="--fond:${o.fond}" href="#/creer/${o.produit || "tshirt"}?modele=${o.modele}&couleur=${encodeURIComponent(o.couleur)}">
        <span class="occ-ico">${ico(m.icone)}</span><h3>${esc(o.titre)}</h3><p>${esc(o.texte)}</p><span class="occ-go">${ico("fleche")}</span></a>`;
    }).join("");
    remplirProduits($("#accueil-produits"), PRODUITS);
    // Incontournables : vraies meilleures ventes dès qu'il y en a assez, sinon la sélection de config.js
    const parId = id => visibles().find(d => d.id === id);
    // Une vedette peut être un id, ou { id, produit, couleur } pour la montrer sur un autre article (ex. sweat blanc)
    const vedettes = (CFG.vedettes || []).map(v => typeof v === "string" ? { id: v } : v).map(v => {
      const d = parId(v.id); return d && { ...d, badge: "★ Top", vitrineProduit: v.produit, vitrineCouleur: v.couleur };
    }).filter(Boolean);
    remplirDesigns($("#accueil-vedettes"), vedettes);
    window.Sama.api("populaires").then(top => {
      const vendus = (Array.isArray(top) ? top : []).map(t => { const d = parId(t.id); return d && { ...d, badge: `🔥 ${t.ventes} vendu${t.ventes > 1 ? "s" : ""}` }; }).filter(Boolean);
      if (vendus.length >= 6 && $("#accueil-vedettes")) {
        $("#titre-vedettes").textContent = "Meilleures ventes";
        $("#sous-vedettes").textContent = "Les designs les plus commandés ces 3 derniers mois.";
        remplirDesigns($("#accueil-vedettes"), vendus.slice(0, 12));
      }
    }).catch(() => {});
    if (CFG.tendance && $("#accueil-tendance")) remplirDesigns($("#accueil-tendance"), (CFG.tendance.designs || []).map(parId).filter(Boolean));
    remplirDesigns($("#accueil-designs"), visibles().filter(d => d.tags.includes("Culture")).slice(0, 12));
    const premium = DESIGNS.filter(d => d.collection === "Premium");
    const montrerPremium = t => remplirDesigns($("#accueil-premium"), (t === "Tout" ? premium : premium.filter(d => d.tags.includes(t))).slice(0, 12));
    montrerPremium("Tout");
    $("#premium-tags").addEventListener("click", e => {
      const b = e.target.closest("[data-ptag]"); if (!b) return;
      $$("#premium-tags .chip").forEach(x => x.classList.toggle("on", x === b)); montrerPremium(b.dataset.ptag);
    });
  }

  function remplirProduits(el, liste) {
    el.innerHTML = "";
    const couleurs = { tshirt: "#ffffff", polo: "#1f2a44", hoodie: "#00853F", "tshirt-femme": "#7a1f2b", "manches-longues": "#e6d5b3", debardeur: "#141414", casquette: "#141414", tote: "#efe4cc", coussin: "#efe4cc", mug: "#ffffff" };
    liste.forEach(p => {
      const a = document.createElement("a"); a.className = "carte-produit"; a.href = "#/creer/" + p.id;
      const badge = (CFG.badgesProduits || {})[p.id];
      if (badge) a.insertAdjacentHTML("beforeend", `<span class="badge-produit">${esc(badge)}</span>`);
      const fond = document.createElement("div"); fond.className = "fond-produit";
      fond.appendChild(miniature(p, p.couleurs.some(c => c.hex === couleurs[p.id]) ? couleurs[p.id] : p.couleurs[0].hex, null, "front", 400));
      a.appendChild(fond);
      a.insertAdjacentHTML("beforeend", `<div class="infos"><h3>${esc(p.nom)}</h3><p>${esc(p.description)}</p>
        <div class="pied"><span class="prix">dès ${fcfa(p.prix + CFG.prixImpressionFace)} <small>imprimé</small></span><span class="pastilles">${p.couleurs.slice(0, 5).map(c => `<i style="background:${c.hex}"></i>`).join("")}${p.couleurs.length > 5 ? `<small>+${p.couleurs.length - 5}</small>` : ""}</span></div></div>`);
      el.appendChild(a);
    });
  }
  function remplirDesigns(el, liste) {
    el.innerHTML = liste.map(d => `
      <a class="carte-design" href="#/design/${d.id}${d.vitrineProduit ? "?produit=" + d.vitrineProduit + (d.vitrineCouleur ? "&couleur=" + encodeURIComponent(d.vitrineCouleur) : "") : ""}">
        <button class="coeur ${window.Sama.Favoris.a(d.id) ? "on" : ""}" data-fav="${d.id}" aria-label="Ajouter aux favoris">${ico("coeur")}</button>
        <div class="fond-produit vitrine" data-vitrine="${d.id}" data-produit="${d.vitrineProduit || "tshirt"}" data-couleur="${esc(d.vitrineCouleur || "")}"></div>
        <div class="infos"><h3>${esc(d.nom)}</h3><p>par ${esc(d.createur)}</p>
          ${d.badge ? `<span class="badge-nouveau badge-top">${esc(d.badge)}</span>` : d.nouveau ? `<span class="badge-nouveau">Nouveau</span>` : d.collection === "Premium" ? `<span class="badge-nouveau badge-hd">HD</span>` : ""}
          <div class="pied"><span class="prix">${fcfa((produit(d.vitrineProduit || "tshirt") || produit("tshirt")).prix + CFG.prixImpressionFace + d.prix)}</span><span class="utiliser">Voir ${ico("fleche")}</span></div></div>
      </a>`).join("") || `<p class="vide">Aucun design trouvé.</p>`;
    // Rendu progressif des mockups (seulement quand la carte devient visible)
    const io = "IntersectionObserver" in window ? new IntersectionObserver(entrees => entrees.forEach(en => {
      if (!en.isIntersecting) return; io.unobserve(en.target); peindre(en.target);
    }), { rootMargin: "200px" }) : null;
    const peindre = box => {
      const d = DESIGNS.find(x => x.id === box.dataset.vitrine);
      if (d && !box.firstChild) {
        const pr = produit(box.dataset.produit) || produit("tshirt");
        box.appendChild(miniature(pr, box.dataset.couleur || d.vitrine || VITRINE[d.id] || "#ffffff", d.mini || d.src, "front", 360));
        box.firstChild.setAttribute("aria-label", `${pr.nom} personnalisé avec le design ${d.nom}`);
      }
    };
    $$("[data-vitrine]", el).forEach(b => (io ? io.observe(b) : peindre(b)));
  }

  // ---------- Catalogue ----------
  function vueProduits(_, q) {
    const cats = ["Tous", ...new Set(PRODUITS.map(p => p.categorie))];
    const actif = q.cat || "Tous";
    app.innerHTML = `<section class="bloc"><h1>Produits personnalisables</h1>
      <p class="sous-titre">Textiles de qualité, imprimés à Dakar. Choisis un support pour ouvrir l'atelier de personnalisation.</p>
      <div class="filtres">${cats.map(c => `<a class="chip ${c === actif ? "on" : ""}" href="#/produits?cat=${encodeURIComponent(c)}">${esc(c)}</a>`).join("")}</div>
      <div class="grille-produits" id="liste"></div></section>`;
    remplirProduits($("#liste"), PRODUITS.filter(p => actif === "Tous" || p.categorie === actif));
  }

  // ---------- Marketplace ----------
  function vueDesigns(_, q) {
    const tags = ["Tous", ...new Set(visibles().flatMap(d => d.tags))];
    app.innerHTML = `<section class="bloc"><h1>Marketplace des créateurs</h1>
      <p class="sous-titre">Des designs imaginés au Sénégal. Chaque vente rémunère son créateur à ${Math.round(CFG.commissionCreateur * 100)} % du prix du design.</p>
      <label class="recherche">${ico("loupe")}<input id="recherche" type="search" placeholder="Lion, wax, Dakar, mariage…" value="${esc(q.q || "")}" aria-label="Rechercher un design"></label>
      <div class="filtres defile-x" id="tags">${tags.map(t => `<button class="chip ${t === (q.tag || "Tous") ? "on" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>
      <div class="grille-designs" id="liste"></div>
      <div class="bandeau-createur"><div><h2>Graphiste ou illustrateur ?</h2><p>Publie tes designs et gagne de l'argent à chaque vente, sans rien produire.</p></div><a class="btn btn-jaune" href="#/createurs">Devenir créateur</a></div>
      </section>`;
    let tag = q.tag || "Tous";
    const norm = s => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
    const filtrer = () => {
      const s = norm($("#recherche").value);
      remplirDesigns($("#liste"), visibles().filter(d => (tag === "Tous" || d.tags.includes(tag)) && norm(d.nom + " " + d.createur + " " + d.tags.join(" ")).includes(s)));
    };
    $("#recherche").addEventListener("input", filtrer);
    $("#tags").addEventListener("click", e => {
      const b = e.target.closest("[data-tag]"); if (!b) return;
      tag = b.dataset.tag; $$("#tags .chip").forEach(x => x.classList.toggle("on", x === b)); filtrer();
    });
    filtrer();
  }

  // ---------- Atelier de personnalisation ----------
  async function vueCreer(params, q) {
    window.SamaEditeur.chargerFeuillePolices();
    let p = produit(params[0]) || PRODUITS[0];
    const ligneEdit = q.ligne ? Panier.lignes().find(l => l.id === q.ligne) : null;
    if (ligneEdit) p = produit(ligneEdit.produitId) || p;

    app.innerHTML = `
      <section class="editeur" id="editeur">
        <div class="ed-scene">
          <div class="ed-barre">
            <div class="vues" id="vues"></div>
            <div class="ed-actions">
              <button class="ic" id="btn-annuler" title="Annuler (Ctrl+Z)" aria-label="Annuler">${ico("annuler")}</button>
              <button class="ic" id="btn-retablir" title="Rétablir" aria-label="Rétablir">${ico("retablir")}</button>
              <button class="ic" id="btn-apercu" title="Voir et partager mon article" aria-label="Voir et partager mon article">${ico("oeil")}</button>
              <button class="ic" id="btn-sauver" title="Sauvegarder ma création" aria-label="Sauvegarder ma création">${ico("signet")}</button>
            </div>
          </div>
          <div class="toile"><canvas id="toile" aria-label="Aperçu du produit personnalisé"></canvas>
            <div class="info-selection" id="info-selection" hidden></div></div>
          <p class="astuce">Touche un élément pour le modifier · pince à deux doigts pour zoomer et tourner</p>
        </div>

        <aside class="ed-panneau" id="panneau" data-outil="produit">
          <div class="onglets" role="tablist">
            <button data-outil="produit">${ico("tshirt")}<span>Produit</span></button>
            <button data-outil="texte">${ico("texte")}<span>Texte</span></button>
            <button data-outil="designs">${ico("designs")}<span>Designs</span></button>
            <button data-outil="photo">${ico("photo")}<span>Photo</span></button>
            <button data-outil="tailles" class="seul-mobile">${ico("tailles")}<span>Tailles</span></button>
          </div>
          <div class="feuille" id="feuille">
            <button class="poignee" data-action="fermer-feuille" aria-label="Réduire le panneau"><i></i><span class="poignee-txt">Réduire ${ico("fleche")}</span></button>
            <div class="props" id="props" hidden></div>

            <div class="volet" data-volet="produit">
              <h3 class="volet-titre">Produit</h3>
              <div class="choix-produits" id="choix-produits"></div>
              <h3 class="volet-titre">Couleur <span id="nom-couleur"></span></h3>
              <div class="nuancier" id="nuancier"></div>
            </div>

            <div class="volet" data-volet="texte">
              <h3 class="volet-titre">Ajouter un texte</h3>
              <div class="saisie-texte">
                <textarea id="nouveau-texte" rows="2" placeholder="Prénom, date, slogan, nom d'entreprise…"></textarea>
                <button class="btn btn-primaire" id="ajouter-texte">${ico("plus")} Ajouter</button>
              </div>
              <h3 class="volet-titre">Modèles prêts à l'emploi</h3>
              <div class="modeles" id="modeles"></div>
            </div>

            <div class="volet" data-volet="designs">
              <label class="recherche petite">${ico("loupe")}<input id="recherche-design" type="search" placeholder="Rechercher un design" aria-label="Rechercher un design"></label>
              <div class="mini-designs" id="mini-designs"></div>
            </div>

            <div class="volet" data-volet="photo">
              <label class="depot">
                <input type="file" id="fichier" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
                ${ico("photo")}<b>Importer une photo ou un logo</b><small>PNG, JPG, WEBP ou SVG · 10 Mo max</small>
              </label>
              <p class="confidentialite">${ico("bouclier")} <span><b>Ta photo reste sur ton téléphone.</b> Elle n'est envoyée que si tu commandes (pour imprimer ton article) ou si tu sauvegardes ta création dans ton compte. Elle n'est jamais publiée ni réutilisée.</span></p>
              <ul class="conseils">
                <li>${ico("check")} <span>Logo sur un fond uni (blanc, noir, couleur) ? Le bouton <b>Retirer le fond</b> le rend transparent.</span></li>
                <li>${ico("check")} <span>On t'indique la qualité d'impression en direct.</span></li>
                <li>${ico("check")} <span>Tu certifies avoir les droits sur l'image importée.</span></li>
              </ul>
            </div>

            <div class="volet recap" data-volet="tailles">
              <h3 class="volet-titre" id="titre-tailles">Tailles et quantités</h3>
              <div class="tailles" id="tailles"></div>
              <div class="detail-prix" id="detail-prix"></div>
              <div class="ligne-prix"><span>Prix unitaire</span><b id="prix-unitaire"></b></div>
              <div class="ligne-prix total"><span>Total · <span id="qte-totale">1</span> pièce(s)</span><b id="prix-total"></b></div>
              <p class="aide-remise" id="aide-remise"></p>
              <button class="btn btn-primaire plein seul-bureau" id="ajouter-panier">${ico("panier")} ${ligneEdit ? "Mettre à jour le panier" : "Ajouter au panier"}</button>
            </div>
          </div>
        </aside>

        <div class="barre-achat">
          <div><small id="ba-detail">1 pièce</small><b id="ba-total"></b><small class="ba-calcul" id="ba-calcul"></small></div>
          <button class="btn btn-primaire" id="ajouter-panier-mobile">${ico("panier")} ${ligneEdit ? "Mettre à jour" : "Ajouter au panier"}</button>
        </div>
      </section>`;

    const panneau = $("#panneau");
    const tailles = {};
    const initTailles = prod => { Object.keys(tailles).forEach(k => delete tailles[k]); tailles[prod.tailles.includes("M") ? "M" : prod.tailles[0]] = 1; };
    if (ligneEdit) Object.assign(tailles, ligneEdit.tailles); else initTailles(p);

    const ed = new window.SamaEditeur($("#toile"), { produit: p, couleur: q.couleur, onChange: (e, enDrag) => majUI(enDrag) });
    editeurActif = ed;

    // Outil actif. Sur mobile, "" = feuille fermée ; "props" = réglages de l'élément sélectionné.
    function outil(nom) {
      if (!estMobile() && (nom === "" || nom === "props" || nom === "tailles")) nom = panneau.dataset.outil && !["props", "tailles", ""].includes(panneau.dataset.outil) ? panneau.dataset.outil : "produit";
      if (panneau.dataset.outil !== nom) $("#feuille").scrollTop = 0;
      panneau.dataset.outil = nom;
      panneau.classList.toggle("ouvert", nom !== "");
      $$(".onglets button").forEach(b => b.classList.toggle("on", b.dataset.outil === nom));
      $$(".volet").forEach(v => (v.hidden = estMobile() ? v.dataset.volet !== nom : v.dataset.volet !== nom && v.dataset.volet !== "tailles"));
      $("#props").hidden = !ed.selectionne || (estMobile() && nom !== "props");
      requestAnimationFrame(cadrer);
    }

    // Mobile : quand le panneau est ouvert, on zoome sur la zone d'impression
    // pour que le résultat reste visible au-dessus du panneau.
    function cadrer() {
      const toile = $(".toile"), cv = $("#toile");
      if (!toile) return;
      if (!estMobile() || !panneau.classList.contains("ouvert")) {
        cv.style.transform = ""; toile.style.height = ""; toile.classList.remove("zoom"); return;
      }
      const haut = toile.getBoundingClientRect().top + window.scrollY - window.scrollY;
      const feuille = $("#feuille");
      const basDispo = window.innerHeight - 130 - feuille.offsetHeight - 10;
      const dispo = Math.max(140, basDispo - haut);
      const cw = cv.offsetWidth, k = cw / 500, z = ed.zone;
      const zx = (z.x + z.w / 2) * k, zy = (z.y + z.h / 2) * k;
      const sc = Math.min(2.4, cw / (z.w * k * 1.35), dispo / (z.h * k * 1.25));
      const ox = cv.offsetLeft;
      toile.classList.add("zoom");
      toile.style.height = dispo + "px";
      cv.style.transformOrigin = "0 0";
      cv.style.transform = `translate(${(toile.clientWidth / 2 - ox) - sc * zx}px, ${dispo / 2 - sc * zy - cv.offsetTop}px) scale(${sc})`;
    }

    function majVues() {
      $("#vues").innerHTML = Object.entries(ed.produit.vues).map(([k, v]) =>
        `<button class="${k === ed.vue ? "on" : ""}" data-vue="${k}">${esc(v.label)}${ed.objets[k].length ? `<i>${ed.objets[k].length}</i>` : ""}</button>`).join("");
      $("#btn-annuler").disabled = !ed.peutAnnuler();
      $("#btn-retablir").disabled = !ed.peutRetablir();
    }
    function majProduit() {
      const box = $("#choix-produits"); box.innerHTML = "";
      PRODUITS.forEach(x => {
        const b = document.createElement("button");
        b.className = x.id === ed.produit.id ? "on" : ""; b.dataset.produit = x.id;
        b.appendChild(miniature(x, x.couleurs.some(c => c.hex === ed.couleur) ? ed.couleur : x.couleurs[0].hex, null, "front", 160));
        b.insertAdjacentHTML("beforeend", `<span>${esc(x.nom)}</span><small>${fcfa(x.prix)}</small>`);
        box.appendChild(b);
      });
      $("#nuancier").innerHTML = ed.produit.couleurs.map(c =>
        `<button class="${c.hex === ed.couleur ? "on" : ""}" data-couleur="${c.hex}" title="${esc(c.nom)}" aria-label="${esc(c.nom)}" style="--c:${c.hex}"></button>`).join("");
      const c = ed.produit.couleurs.find(c => c.hex === ed.couleur);
      $("#nom-couleur").textContent = c ? c.nom : "";
    }
    function majTailles() {
      if ($("#titre-tailles")) $("#titre-tailles").textContent = ed.produit.libelleTaille ? ed.produit.libelleTaille + " et quantité" : "Tailles et quantités";
      $("#tailles").innerHTML = ed.produit.tailles.map(t => `
        <div class="taille ${tailles[t] ? "on" : ""}"><span>${esc(t)}</span>
          <div class="compteur"><button data-moins="${esc(t)}" aria-label="Moins ${esc(t)}">${ico("moins")}</button>
          <input type="number" min="0" max="999" inputmode="numeric" value="${tailles[t] || 0}" data-taille="${esc(t)}" aria-label="Quantité ${esc(t)}">
          <button data-plus="${esc(t)}" aria-label="Plus ${esc(t)}">${ico("plus")}</button></div></div>`).join("");
    }
    function prix() {
      const faces = ed.facesPersonnalisees().length;
      const designs = ed.designsUtilises();
      const unitaire = ed.produit.prix + faces * CFG.prixImpressionFace + designs.reduce((s, d) => s + d.prix, 0);
      return { faces, designs, unitaire };
    }
    function majPrix() {
      const { faces, designs, unitaire } = prix();
      const qte = somme(tailles);
      const autres = Panier.quantite() - (ligneEdit ? somme(ligneEdit.tailles) : 0);
      const pct = remisePour(qte + autres);
      const total = unitaire * qte * (1 - pct / 100);
      $("#prix-unitaire").textContent = fcfa(unitaire);
      $("#detail-prix").innerHTML = [`<span>${esc(ed.produit.nom)}</span><span>${fcfa(ed.produit.prix)}</span>`,
        faces ? `<span>Impression ${faces} face${faces > 1 ? "s" : ""}</span><span>${fcfa(faces * CFG.prixImpressionFace)}</span>` : "",
        ...designs.map(d => `<span>Design « ${esc(d.nom)} »</span><span>${fcfa(d.prix)}</span>`)].filter(Boolean).map(x => `<div>${x}</div>`).join("");
      $("#qte-totale").textContent = qte;
      $("#prix-total").innerHTML = pct ? `<s>${fcfa(unitaire * qte)}</s> ${fcfa(total)}` : fcfa(total);
      const prochain = [...CFG.remisesVolume].reverse().find(r => r.min > qte + autres);
      $("#aide-remise").textContent = pct ? `Remise volume de ${pct} % appliquée.` : prochain ? `Plus que ${prochain.min - qte - autres} pièce(s) pour profiter de -${prochain.remise} %.` : "";
      $("#ba-total").textContent = fcfa(total);
      $("#ba-detail").textContent = `${qte} pièce${qte > 1 ? "s" : ""} · ${Object.entries(tailles).filter(([, n]) => n).map(([k, n]) => `${k}×${n}`).join(" ") || "choisis une taille"}`;
      $("#ba-calcul").textContent = (faces || designs.length) ? [nb(ed.produit.prix), faces ? `impr. ${nb(faces * CFG.prixImpressionFace)}` : "", ...designs.map(d => `design ${nb(d.prix)}`)].filter(Boolean).join(" + ") : `${ed.produit.nom} vierge · ajoute un texte, une photo ou un design`;
    }

    function infoSelection() {
      const o = ed.selectionne, el = $("#info-selection");
      if (!o || ed.apercuPur) { el.hidden = true; return; }
      const qa = ed.qualite(o);
      el.hidden = false;
      el.className = "info-selection q-" + qa.niveau;
      el.innerHTML = `<span>${qa.cm.l} × ${qa.cm.h} cm</span>` + (o.type === "image" ? `<span class="q">${qa.niveau === "parfaite" ? "Qualité parfaite" : qa.niveau === "bonne" ? "Bonne qualité" : qa.niveau === "moyenne" ? "Qualité moyenne" : "Qualité faible : réduis la taille"}</span>` : "");
    }

    function majProps() {
      const o = ed.selectionne, el = $("#props");
      if (!o) { el.innerHTML = ""; return; }
      const texte = o.type === "texte";
      const photo = o.type === "image" && !o.designId && !o.vectoriel;
      el.innerHTML = `
        <div class="props-titre"><b>${texte ? "Texte" : esc(o.nom || "Image")}</b>
          <button class="lien" data-action="deselect">Terminé</button></div>
        ${texte ? `
          <textarea data-prop="texte" rows="2" aria-label="Texte">${esc(o.texte)}</textarea>
          <div class="polices defile-x" role="listbox" aria-label="Police">${POLICES.map(f => `<button class="${f === o.police ? "on" : ""}" data-police="${esc(f)}" style="font-family:'${f}'">${esc(f === "Georgia" ? "Classique" : f)}</button>`).join("")}</div>
          <div class="ligne-reglage"><span>Couleur</span>
            <div class="nuancier petit defile-x">${PALETTE.map(c => `<button class="${c === o.couleur ? "on" : ""}" data-prop-couleur="${c}" style="--c:${c}" aria-label="Couleur ${c}"></button>`).join("")}<label class="perso" style="--c:${o.couleur}" title="Autre couleur"><input type="color" value="${o.couleur}" data-prop="couleur"></label></div></div>
          <div class="ligne-reglage"><span>Contour</span>
            <div class="nuancier petit defile-x"><button class="${!o.contour ? "on" : ""} sans" data-prop-contour="" aria-label="Sans contour">${ico("fermer")}</button>${PALETTE.slice(0, 7).map(c => `<button class="${c === o.contour ? "on" : ""}" data-prop-contour="${c}" style="--c:${c}" aria-label="Contour ${c}"></button>`).join("")}</div></div>
          <div class="reglages">
            <label>Arc <output>${o.courbe || 0}</output><input type="range" min="-100" max="100" value="${o.courbe || 0}" data-range="courbe"></label>
            <label>Espacement <output>${o.espacement || 0}</output><input type="range" min="-4" max="20" value="${o.espacement || 0}" data-range="espacement"></label>
          </div>
          <div class="bascules"><button class="${o.gras ? "on" : ""}" data-tog="gras"><b>G</b> Gras</button><button class="${o.italique ? "on" : ""}" data-tog="italique"><i>I</i> Italique</button></div>
        ` : ""}
        ${photo ? `<button class="btn btn-secondaire plein" data-action="fond">${ico("gomme")} ${o.srcOriginal ? "Remettre le fond" : "Retirer le fond"}</button>` : ""}
        <div class="reglages">
          <label>Taille <output>${Math.round(o.echelle * 100)} %</output><input type="range" min="8" max="400" value="${Math.round(o.echelle * 100)}" data-range="echelle"></label>
          <label>Rotation <output>${o.rot}°</output><input type="range" min="-180" max="180" value="${o.rot}" data-range="rot"></label>
        </div>
        <div class="actions-objet">
          <button data-action="centrerX">${ico("centrerX")}<span>Centrer</span></button>
          <button data-action="centrerY">${ico("centrerY")}<span>Milieu</span></button>
          <button data-action="dupliquer">${ico("copier")}<span>Dupliquer</span></button>
          <button data-action="miroir">${ico("miroir")}<span>Miroir</span></button>
          <button data-action="avant">${ico("avant")}<span>Devant</span></button>
          <button data-action="arriere">${ico("arriere")}<span>Derrière</span></button>
          <button data-action="supprimer" class="danger">${ico("corbeille")}<span>Supprimer</span></button>
        </div>`;
    }
    function majCurseurs() {
      const o = ed.selectionne; if (!o) return;
      const val = { echelle: Math.round(o.echelle * 100), rot: o.rot, courbe: o.courbe || 0, espacement: o.espacement || 0 };
      $$("#props [data-range]").forEach(r => {
        if (document.activeElement === r) return;
        r.value = val[r.dataset.range];
        r.previousElementSibling.textContent = r.dataset.range === "echelle" ? val.echelle + " %" : r.dataset.range === "rot" ? val.rot + "°" : val[r.dataset.range];
      });
    }

    let dernierSel = null;
    function majUI(enDrag) {
      infoSelection();
      if (enDrag) { majCurseurs(); return; }
      majVues(); majPrix();
      const sel = ed.selectionne, id = sel ? sel.id : null;
      if (id !== dernierSel) {
        majProps();
        if (estMobile()) { if (id) outil("props"); else if (panneau.dataset.outil === "props") outil(""); else requestAnimationFrame(cadrer); }
        else outil(panneau.dataset.outil);
        dernierSel = id;
      } else majCurseurs();
    }
    function majDesigns(f = "") {
      const s = f.toLowerCase();
      $("#mini-designs").innerHTML = visibles().filter(d => (d.nom + d.tags.join(" ") + d.createur).toLowerCase().includes(s)).map(d =>
        `<button data-design="${d.id}" title="${esc(d.nom)}"><span class="img-design"><img src="${d.mini || d.src}" alt="" loading="lazy"></span><small>${esc(d.nom)}</small><em>${d.prix ? "+" + fcfa(d.prix) : "Gratuit"}</em></button>`).join("");
    }
    $("#modeles").innerHTML = MODELES.map(m => `<button data-modele="${m.id}"><span style="font-family:'${m.police}'">${esc(m.texte.split("\n")[0])}</span><small>${ico(m.icone)}${esc(m.nom)}</small></button>`).join("");

    function appliquerModele(id) {
      const m = MODELES.find(x => x.id === id); if (!m) return;
      const { id: _, icone, nom, ...style } = m;
      ed.ajouterTexte(m.texte, style);
    }

    // ---------- Mobile : réduire le panneau en le glissant vers le bas, ou en touchant l'aperçu ----------
    (() => {
      const feuille = $("#feuille"); let y0 = null, dy = 0;
      feuille.addEventListener("touchstart", e => {
        const surPoignee = e.target.closest(".poignee");
        y0 = (surPoignee || feuille.scrollTop <= 0) ? e.touches[0].clientY : null; dy = 0;
      }, { passive: true });
      feuille.addEventListener("touchmove", e => {
        if (y0 === null) return;
        dy = e.touches[0].clientY - y0;
        if (dy > 0) { feuille.style.transition = "none"; feuille.style.transform = `translateY(${dy}px)`; } else { y0 = null; feuille.style.transform = ""; }
      }, { passive: true });
      feuille.addEventListener("touchend", () => {
        if (y0 === null) return;
        feuille.style.transition = ""; feuille.style.transform = "";
        if (dy > 70) { if (panneau.dataset.outil === "props") { ed.selection = null; ed.rendre(); majUI(); } else outil(""); }
        y0 = null; dy = 0;
      });
      // Toucher l'aperçu en dehors d'un élément referme le panneau pour voir le résultat en grand
      $(".toile").addEventListener("click", () => {
        if (estMobile() && !ed.selectionne && panneau.classList.contains("ouvert") && panneau.dataset.outil !== "props") outil("");
      });
    })();
    // ---------- Événements ----------
    app.onclick = async e => {
      const t = e.target.closest("button"); if (!t || !app.contains(t)) return;
      const d = t.dataset;
      if (d.outil) {
        if (estMobile() && panneau.dataset.outil === d.outil) outil(""); else { if (estMobile() && d.outil !== "props") { ed.selection = null; ed.rendre(); dernierSel = null; } outil(d.outil); }
      } else if (d.vue) ed.changerVue(d.vue);
      else if (d.produit) {
        ed.changerProduit(produit(d.produit)); initTailles(ed.produit); majProduit(); majTailles(); majPrix();
        history.replaceState(null, "", "#/creer/" + ed.produit.id);
      } else if (d.couleur) { ed.changerCouleur(d.couleur); majProduit(); }
      else if (t.id === "ajouter-texte") {
        const v = $("#nouveau-texte").value.trim() || "Ton texte";
        ed.ajouterTexte(v); $("#nouveau-texte").value = "";
      } else if (d.modele) appliquerModele(d.modele);
      else if (d.design) {
        const ds = DESIGNS.find(x => x.id === d.design);
        await ed.ajouterImage(ds.src, { designId: ds.id, prix: ds.prix, nom: ds.nom });
        toast(`« ${ds.nom} » ajouté`);
      } else if (d.moins || d.plus) {
        const k = d.moins || d.plus;
        tailles[k] = Math.max(0, (tailles[k] || 0) + (d.plus ? 1 : -1));
        majTailles(); majPrix();
      } else if (d.police) { ed.modifier({ police: d.police }); $$("[data-police]").forEach(b => b.classList.toggle("on", b === t)); }
      else if (d.tog) { ed.modifier({ [d.tog]: !ed.selectionne[d.tog] }); t.classList.toggle("on"); }
      else if ("propCouleur" in d) { ed.modifier({ couleur: d.propCouleur }); t.parentElement.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === t)); }
      else if ("propContour" in d) { ed.modifier({ contour: d.propContour }); t.parentElement.querySelectorAll("button").forEach(b => b.classList.toggle("on", b === t)); }
      else if (t.id === "btn-annuler") { ed.annuler(); dernierSel = undefined; majUI(); }
      else if (t.id === "btn-retablir") { ed.retablir(); dernierSel = undefined; majUI(); }
      else if (t.id === "btn-apercu") { ouvrirVitrine(); }
      else if (t.id === "btn-apercu-ancien") {
        ed.apercuPur = !ed.apercuPur; t.setAttribute("aria-pressed", ed.apercuPur); t.classList.toggle("on", ed.apercuPur);
        if (ed.apercuPur) ed.selection = null;
        ed.rendre(); majUI();
      } else if (t.id === "ajouter-panier" || t.id === "ajouter-panier-mobile") ajouterAuPanier();
      else if (t.id === "btn-sauver") {
        if (!ed.facesPersonnalisees().length) { toast("Ajoute d'abord un texte ou un design", "erreur"); return; }
        const creation = { nom: `${ed.produit.nom} · ${new Date().toLocaleDateString("fr-FR")}`, produitId: ed.produit.id, couleur: ed.couleur, design: ed.exporter(), apercu: ed.apercu(ed.facesPersonnalisees()[0], 260) };
        if (window.Sama.Compte.connecte()) {
          try { await window.Sama.Compte.sauverCreation(creation); toast("Création sauvegardée dans ton compte"); }
          catch (err) { toast(err.message, "erreur"); }
        } else {
          const l = local.get("sama_creations", []); l.unshift({ ...creation, id: "LC" + Date.now() });
          if (!local.set("sama_creations", l.slice(0, 10))) local.set("sama_creations", l.slice(0, 3));
          afficherModale(`<div class="modale-ok">${ico("signet")}</div><h2>Création sauvegardée</h2><p>Elle est gardée sur ce téléphone. Crée un compte gratuit pour la retrouver partout et suivre tes commandes.</p>
            <div class="cta colonne"><a class="btn btn-primaire" href="#/compte" data-fermer>Créer mon compte</a><button class="btn btn-secondaire" data-fermer>Continuer</button></div>`);
        }
      }
      else if (d.action) {
        const a = d.action, o = ed.selectionne;
        if (a === "fermer-feuille") { if (panneau.dataset.outil === "props") { ed.selection = null; ed.rendre(); majUI(); } else outil(""); }
        if (a === "deselect") { ed.selection = null; ed.rendre(); majUI(); }
        if (a === "centrerX") ed.centrer("x");
        if (a === "centrerY") ed.centrer("y");
        if (a === "dupliquer") ed.dupliquer();
        if (a === "miroir") ed.miroir();
        if (a === "avant") ed.ordre(1);
        if (a === "arriere") ed.ordre(-1);
        if (a === "supprimer") ed.supprimer();
        if (a === "fond" && o) {
          t.disabled = true;
          if (o.srcOriginal) { await ed.remplacerImage(o.srcOriginal); o.srcOriginal = null; }
          else { const orig = o.src; const src = await window.SamaEditeur.retirerFond(orig); o.srcOriginal = orig; await ed.remplacerImage(src); toast("Fond retiré"); }
          majProps();
        }
      }
    };
    app.oninput = e => {
      const t = e.target;
      if (t.dataset.prop) ed.modifier({ [t.dataset.prop]: t.value });
      else if (t.dataset.range) {
        const v = Number(t.value), k = t.dataset.range;
        ed.modifier({ [k]: k === "echelle" ? v / 100 : v });
        t.previousElementSibling.textContent = k === "echelle" ? v + " %" : k === "rot" ? v + "°" : v;
        infoSelection();
      } else if (t.dataset.taille) { tailles[t.dataset.taille] = Math.max(0, Math.min(999, parseInt(t.value) || 0)); majPrix(); }
      else if (t.id === "recherche-design") majDesigns(t.value);
    };
    $("#nouveau-texte").addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); $("#ajouter-texte").click(); } });
    $("#fichier").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 10 * 1024 * 1024) { toast("Image trop lourde (10 Mo max)", "erreur"); return; }
      const r = new FileReader();
      r.onload = async () => {
        const src = await reduireImage(r.result, 2000);
        const brut = f.name.replace(/\.[^.]+$/, ""), o = await ed.ajouterImage(src, { nom: /^(img|image|photo|dsc|pxl|screenshot)[_ -]?\d|^[0-9a-f]{8}-|^\d+$/i.test(brut) || brut.length > 24 ? "Ma photo" : brut });
        const qa = ed.qualite(o);
        toast(qa.niveau === "faible" ? "Image ajoutée, mais sa résolution est faible" : "Image ajoutée", qa.niveau === "faible" ? "erreur" : "ok");
      };
      r.readAsDataURL(f);
      e.target.value = "";
    });
    window.addEventListener("resize", function surResize() {
      if (editeurActif !== ed) return window.removeEventListener("resize", surResize);
      outil(panneau.dataset.outil);
    });

    function ajouterAuPanier() {
      const qte = somme(tailles);
      if (!qte) { toast("Choisis au moins une taille", "erreur"); outil("tailles"); return; }
      if (!ed.facesPersonnalisees().length) { toast("Ajoute un texte, un design ou une photo", "erreur"); outil("texte"); return; }
      const { faces, designs, unitaire } = prix();
      const couleur = ed.produit.couleurs.find(c => c.hex === ed.couleur);
      const apercus = {};
      ed.facesPersonnalisees().forEach(v => (apercus[v] = ed.apercu(v, 300)));
      const ligne = {
        produitId: ed.produit.id, nom: ed.produit.nom, couleur: ed.couleur, couleurNom: couleur ? couleur.nom : "",
        tailles: Object.fromEntries(Object.entries(tailles).filter(([, n]) => n > 0)),
        prixUnitaire: unitaire, faces, designs, design: ed.exporter(), apercus
      };
      if (ligneEdit) { Panier.maj(ligneEdit.id, ligne); toast("Panier mis à jour"); location.hash = "#/panier"; return; }
      Panier.ajouter(ligne);
      afficherModale(`<div class="modale-ok">${ico("check")}</div><h2>Ajouté au panier</h2>
        <div class="apercus-modale">${Object.values(apercus).map(s => `<img src="${s}" alt="">`).join("")}</div>
        <p>${esc(ligne.nom)} · ${esc(ligne.couleurNom)} · ${qte} pièce${qte > 1 ? "s" : ""}</p>
        <div class="cta colonne"><a class="btn btn-primaire" href="#/panier" data-fermer>Voir le panier et commander</a><button class="btn btn-secondaire" data-fermer>Continuer à personnaliser</button></div>`);
    }

    // Rotation au doigt de l'aperçu (effet 3D) : perspective, reflet de lumière qui glisse, inertie
    function pivoter(boite, rectoVerso) {
      const carte = boite.querySelector(".v3d-carte"), reflet = boite.querySelector(".v3d-reflet");
      let angle = 0, glisse = false, x0 = 0, vit = 0, actif = false;
      const appliquer = () => {
        if (!rectoVerso) angle = Math.max(-38, Math.min(38, angle));
        carte.style.transform = `rotateY(${angle}deg)`;
        const a = ((angle % 360) + 360) % 360, vu = a > 90 && a < 270 ? a - 180 : (a > 180 ? a - 360 : a);
        reflet.style.opacity = String(0.15 + Math.abs(vu) / 90 * 0.45);
        reflet.style.backgroundPosition = `${50 - vu * 1.6}% 0`;
      };
      const boucle = () => {
        if (!boite.isConnected) return;
        if (!glisse && Math.abs(vit) > 0.05) { angle += vit; vit *= 0.93; appliquer(); }
        else if (!glisse && rectoVerso) { // revient doucement sur la face la plus proche
          const cible = Math.round(angle / 180) * 180; angle += (cible - angle) * 0.08; appliquer();
        } else if (!glisse && !rectoVerso) { angle *= 0.92; appliquer(); }
        requestAnimationFrame(boucle);
      };
      boite.addEventListener("pointerdown", e => {
        if (!actif) { actif = true; boite.classList.add("manuel"); requestAnimationFrame(boucle); }
        glisse = true; x0 = e.clientX; vit = 0; boite.setPointerCapture(e.pointerId);
      });
      boite.addEventListener("pointermove", e => { if (!glisse) return; const d = (e.clientX - x0) * 0.6; x0 = e.clientX; angle += d; vit = d; appliquer(); });
      const lacher = () => { glisse = false; };
      boite.addEventListener("pointerup", lacher); boite.addEventListener("pointercancel", lacher);
    }

    // ---------- Vitrine : aperçu animé devant/dos + partage de l'image (inspiré des maquettes animées) ----------
    function ouvrirVitrine() {
      const sel = ed.selection; ed.selection = null;
      const faces = ed.facesPersonnalisees(), vues = faces.length ? faces : [ed.vue];
      const img = vues.map(v => ed.apercu(v, 720, "image/png", null));
      ed.selection = sel; ed.rendre();
      const deux = img.length > 1, M = window.SAMA_MEDIAS || {};
      // Vraie 3D (modèle Higgsfield) pour le t-shirt et le mug ; sinon aperçu 2D pivotant
      // cadres : contour du produit sur sa photo (éditeur 500 × 560), pour placer la zone d'impression sur le modèle 3D
      const R3D = { tshirt: { modele: M.modeleTshirt, cadres: { front: [20, 17.5, 479.5, 546.5], back: [29.5, 17, 470.5, 547] } },
        "tshirt-femme": { modele: M.modeleTshirtFemme, cadres: { front: [28.5, 17.5, 470.5, 546], back: [50.5, 17, 449.5, 547] } },
        polo: { modele: M.modelePolo, cadres: { front: [25, 17.5, 475, 546], back: [44, 17.5, 455.5, 546] } },
        hoodie: { modele: M.modeleHoodie, cadres: { front: [37.5, 17.5, 463.5, 545.5], back: [34.5, 17, 465.5, 547] } },
        "manches-longues": { modele: M.modeleManchesLongues, cadres: { front: [32, 17.5, 468.5, 546.5], back: [44, 17, 455.5, 547] } },
        debardeur: { modele: M.modeleDebardeur, cadres: { front: [96, 17.5, 404.5, 545.5], back: [104.5, 17, 395, 547] } },
        casquette: { modele: M.modeleCasquette, cadres: { front: [44, 58, 455.5, 505.5] } },
        tote: { modele: M.modeleTote, cadres: { front: [81.5, 18, 418, 546], back: [81.5, 18, 418, 546] } },
        coussin: { modele: M.modeleCoussin, cadres: { front: [35.5, 75.5, 465, 488.5] } },
        coque: { modele: M.modeleCoque, orient: [Math.PI / 2, 0, 0], cadres: { front: [111.5, 17, 388.5, 546.5] } },
        mug: { modele: M.modeleMug, type: "mug", cyl: { arc: 1.61, y0: -0.563, y1: 0.55 } } }[ed.produit.id];
      if (R3D && !R3D.type) { R3D.type = "textile"; R3D.zones = Object.fromEntries(Object.entries(ed.produit.vues).map(([v, d]) => [v, d.zone])); }
      const vraie3d = R3D && R3D.modele && window.SamaVue3D && window.WebGLRenderingContext;
      const mug3d = !vraie3d && ed.produit.id === "mug" && window.SamaMug3D;
      const apercuHtml = vraie3d
        ? `<div class="vue-3d" id="vue-3d"><span class="chargement-3d">Chargement de la 3D…</span></div><p class="petit"><b>Fais-le tourner avec ton doigt${deux ? " pour voir le dos" : ""}.</b> Envoie-le à tes amis avant de commander !</p>`
        : mug3d
        ? `<div class="mug-3d" id="mug-3d"></div><p class="petit"><b>Fais tourner le mug avec ton doigt.</b> Envoie-le à tes amis avant de commander !</p>`
        : `<div class="vitrine-3d${deux ? " recto-verso" : ""}"><div class="v3d-carte">
          <img class="v3d-face" src="${img[0]}" alt="Devant">${deux ? `<img class="v3d-face v3d-dos" src="${img[1]}" alt="Dos">` : ""}<i class="v3d-reflet"></i>
          </div><div class="v3d-ombre"></div></div>
          <p class="petit"><b>Fais-le pivoter avec ton doigt${deux ? " pour voir le dos" : ""}.</b> Envoie-le à tes amis avant de commander !</p>`;
      afficherModale(`<h2>Ton ${esc(ed.produit.nom.toLowerCase())}</h2>${apercuHtml}
        <div class="cta colonne"><button class="btn btn-whatsapp" id="v3d-partager">${ico("partager")} Partager mon ${esc(ed.produit.nom.split(" ")[0].toLowerCase())}</button>
        <button class="btn btn-secondaire" id="v3d-telecharger">Télécharger l'image</button></div>`);
      if (vraie3d) {
        const boite3d = $("#vue-3d"), faces3d = { front: ed.fichierImpression("front", 3) };
        if (ed.produit.vues.back) faces3d.back = ed.fichierImpression("back", 3);
        window.SamaVue3D.ouvrir(boite3d, { ...R3D, modele: R3D.modele.src, faces: faces3d, couleur: ed.couleur })
          .then(() => { const c = boite3d.querySelector(".chargement-3d"); if (c) c.remove(); })
          .catch(() => { // pas de WebGL ou réseau trop lent : aperçu 2D à la place
            boite3d.outerHTML = `<div class="vitrine-3d${deux ? " recto-verso" : ""}"><div class="v3d-carte"><img class="v3d-face" src="${img[0]}" alt="Devant">${deux ? `<img class="v3d-face v3d-dos" src="${img[1]}" alt="Dos">` : ""}<i class="v3d-reflet"></i></div><div class="v3d-ombre"></div></div>`;
            pivoter($(".vitrine-3d"), deux);
          });
      } else if (!mug3d) pivoter($(".vitrine-3d"), deux);
      if (mug3d) {
        const vue = ed.produit.vues.front, z = vue.zone, cyl = vue.cylindre || { r: z.w };
        window.SamaMug3D.ouvrir($("#mug-3d"), { texture: ed.fichierImpression("front", 3), couleur: ed.couleur, arc: z.w / cyl.r, hauteurDesign: 0.78 });
      }
      const fabriquer = async () => {
        const W = 1080, H = 1350, c = document.createElement("canvas"); c.width = W; c.height = H;
        const x = c.getContext("2d"); x.fillStyle = "#f6f3ec"; x.fillRect(0, 0, W, H);
        const charger = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
        const ims = await Promise.all(img.map(charger)), logo = await charger("icons/logo-d-96.png?v=5");
        if (ims.length === 1) x.drawImage(ims[0], 90, 170, 900, 900 * ims[0].height / ims[0].width);
        else ims.forEach((im, k) => {
          const w = 520, h = w * im.height / im.width, y = 170 + (H - 150 - 170 - h - 60) / 2;
          x.drawImage(im, 13 + k * 534, y, w, h);
          x.fillStyle = "#6b665c"; x.font = "600 34px 'DM Sans', sans-serif"; x.textAlign = "center";
          x.fillText(k ? "Dos" : "Devant", 13 + k * 534 + w / 2, y + h + 50); x.textAlign = "left";
        });
        if (logo) x.drawImage(logo, 60, 50, 84, 84);
        x.fillStyle = "#151515"; x.font = "800 50px 'DM Sans', sans-serif"; x.fillText("Def", 162, 110);
        const l = x.measureText("Def").width; x.fillStyle = "#0a8a3a"; x.fillText("nice", 162 + l, 110);
        x.fillStyle = "#0a5c36"; x.fillRect(0, H - 150, W, 150);
        x.fillStyle = "#fff"; x.font = "700 44px 'DM Sans', sans-serif"; x.textAlign = "center";
        x.fillText("Crée le tien sur defnice.com", W / 2, H - 82);
        x.font = "500 30px 'DM Sans', sans-serif"; x.fillStyle = "#cfe8d8"; x.fillText("Imprimé à Dakar · Livré partout au Sénégal", W / 2, H - 34);
        return new Promise(ok => c.toBlob(ok, "image/jpeg", .9));
      };
      const nomFichier = "ma-creation-defnice.jpg";
      $("#v3d-telecharger").onclick = async () => {
        const b = await fabriquer(), u = URL.createObjectURL(b), a = document.createElement("a");
        a.href = u; a.download = nomFichier; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
      };
      $("#v3d-partager").onclick = async () => {
        const b = await fabriquer(), f = new File([b], nomFichier, { type: "image/jpeg" });
        const vus = new Map(); Object.values(ed.objets).flat().forEach(o => { if (o && o.designId) vus.set(o.designId, o.nom); });
        const coul = (ed.produit.couleurs.find(c => c.hex === ed.couleur) || {}).nom;
        const texte = [`Regarde mon ${ed.produit.nom.toLowerCase()}${coul ? " " + coul.toLowerCase() : ""} personnalisé sur Defnice !`,
          ...[...vus].map(([id, nom]) => `Design « ${nom} » : ${location.origin}/design/${id}?produit=${ed.produit.id}&couleur=${encodeURIComponent(ed.couleur)}`),
          `Crée le tien : ${location.origin}/produit/${ed.produit.id}`].join("\n");
        try {
          if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], text: texte }); return; }
        } catch (e) { if (e && e.name === "AbortError") return; }
        $("#v3d-telecharger").click(); window.open(`https://wa.me/?text=${encodeURIComponent(texte)}`, "_blank");
      };
    }

    // ---------- Démarrage ----------
    majProduit(); majTailles(); majDesigns(); outil(estMobile() ? "" : "produit"); majUI();
    if (ligneEdit) await ed.importer(ligneEdit.design);
    if (q.design) {
      const d = DESIGNS.find(x => x.id === q.design);
      if (d) await ed.ajouterImage(d.src, { designId: d.id, prix: d.prix, nom: d.nom });
    }
    if (q.creation) {
      const cr = (window.SamaUI.creationsCache || []).find(x => x.id === q.creation) || local.get("sama_creations", []).find(x => x.id === q.creation);
      if (cr && cr.design) { if (cr.produitId !== ed.produit.id) { ed.changerProduit(produit(cr.produitId) || ed.produit); initTailles(ed.produit); majProduit(); majTailles(); } await ed.importer(cr.design); majProduit(); }
    }
    if (q.modele) appliquerModele(q.modele);
    if (q.texte) ed.ajouterTexte(q.texte);
    POLICES.forEach(f => window.SamaEditeur.chargerPolice(f));
    if (estMobile() && ed.selectionne) { ed.selection = null; ed.rendre(); majUI(); }
  }

  function reduireImage(dataUrl, max) {
    return new Promise(ok => {
      if (dataUrl.startsWith("data:image/svg")) return ok(dataUrl);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        if (s === 1) return ok(dataUrl);
        const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL(dataUrl.startsWith("data:image/jpeg") ? "image/jpeg" : "image/png", 0.9));
      };
      img.onerror = () => ok(dataUrl);
      img.src = dataUrl;
    });
  }

  // ---------- Panier ----------
  function vuePanier() {
    const lignes = Panier.lignes();
    if (!lignes.length) {
      app.innerHTML = `<section class="bloc centre vide-page">${ico("panier", "grand")}<h1>Ton panier est vide</h1><p>Crée ton premier article personnalisé en quelques minutes.</p>
        <div class="cta"><a class="btn btn-primaire" href="#/creer/tshirt">Commencer à créer</a></div></section>`;
      return;
    }
    const t = Panier.totaux();
    const prochain = [...CFG.remisesVolume].reverse().find(r => r.min > t.qteTotale);
    app.innerHTML = `<section class="bloc"><h1>Mon panier</h1>
      <div class="panier">
        <div class="lignes">${lignes.map(l => {
          const qte = somme(l.tailles);
          return `<article class="ligne">
            <div class="apercus">${Object.values(l.apercus).map(src => `<img src="${src}" alt="Aperçu ${esc(l.nom)}">`).join("")}</div>
            <div class="desc"><h3>${esc(l.nom)}</h3><p>${esc(l.couleurNom)} · ${l.faces} face${l.faces > 1 ? "s" : ""} imprimée${l.faces > 1 ? "s" : ""}</p>
              <p class="calcul-prix">${esc(detailPrix(l.nom, (produit(l.produitId) || { prix: l.prixUnitaire }).prix, l.faces, l.designs))}</p>
              <p class="tailles-ligne">${Object.entries(l.tailles).map(([k, n]) => `<span>${esc(k)} × ${n}</span>`).join("")}</p>
              <div class="liens"><a href="#/creer/${l.produitId}?ligne=${l.id}">${ico("pinceau")} Modifier</a><button class="lien danger" data-retirer="${l.id}">${ico("corbeille")} Retirer</button></div></div>
            <div class="montant"><small>${fcfa(l.prixUnitaire)} × ${qte}</small><b>${fcfa(l.prixUnitaire * qte)}</b></div>
          </article>`; }).join("")}</div>
        <aside class="resume">
          <h2>Récapitulatif</h2>
          <div class="ligne-prix"><span>Sous-total · ${t.qteTotale} pièce(s)</span><b>${fcfa(t.sousTotal)}</b></div>
          ${t.pct ? `<div class="ligne-prix remise"><span>Remise volume -${t.pct} %</span><b>-${fcfa(t.remise)}</b></div>` : ""}
          <div class="ligne-prix"><span>Livraison</span><span class="doux">à l'étape suivante</span></div>
          <div class="ligne-prix total"><span>Total</span><b>${fcfa(t.sousTotal - t.remise)}</b></div>
          ${prochain ? `<p class="aide-remise">Ajoute ${prochain.min - t.qteTotale} pièce(s) pour obtenir -${prochain.remise} %.</p>` : ""}
          <a class="btn btn-primaire plein" href="#/commande">Commander ${ico("fleche")}</a>
          <a class="btn btn-secondaire plein" href="#/produits">Ajouter un autre article</a>
        </aside>
      </div></section>`;
    app.onclick = e => {
      const b = e.target.closest("[data-retirer]");
      if (b) { Panier.retirer(b.dataset.retirer); vuePanier(); toast("Article retiré"); }
    };
  }

  // ---------- Commande ----------
  function vueCommande() {
    if (!Panier.lignes().length) { location.hash = "#/panier"; return; }
    if (CFG.paydunyaActif === undefined) { paiementEnLigne.then(() => { if (/^#\/commande/.test(location.hash)) vueCommande(); }); return; }
    const profil = window.Sama.Compte.profil() || {};
    const client = { nom: profil.nom, telephone: profil.telephone, email: profil.email, ...local.get("sama_client", {}) };
    let promo = null;
    app.innerHTML = `<section class="bloc"><h1>Finaliser ma commande</h1>
      <form class="panier" id="form-commande" novalidate>
        <div class="lignes">
          <fieldset><legend><span class="num">1</span> Mes coordonnées</legend>
            <label>Nom complet<input name="nom" required autocomplete="name" value="${esc(client.nom)}"></label>
            <label>Téléphone (WhatsApp de préférence)<input name="telephone" required inputmode="tel" autocomplete="tel" placeholder="77 123 45 67" value="${esc(client.telephone)}"></label>
            <label>E-mail <small>(facultatif)</small><input name="email" type="email" autocomplete="email" value="${esc(client.email)}"></label>
          </fieldset>
          <fieldset><legend><span class="num">2</span> Livraison</legend>
            ${CFG.livraison.map((z, i) => `<label class="radio"><input type="radio" name="zone" value="${z.id}" ${(client.zone ? client.zone === z.id : i === 0) ? "checked" : ""}>
              <span><b>${esc(z.label)}</b><small>${esc(z.delai)}</small></span><em>${z.prix ? fcfa(z.prix) : "Gratuit"}</em></label>`).join("")}
            <label>Quartier et adresse précise<input name="adresse" required placeholder="Ex. : Sacré-Cœur 3, villa 1234, près de la pharmacie" value="${esc(client.adresse)}"></label>
            <label>Instructions <small>(facultatif)</small><textarea name="note" rows="2" placeholder="Date souhaitée, point de repère…"></textarea></label>
          </fieldset>
          <fieldset><legend><span class="num">3</span> Paiement</legend>
            ${Object.entries(CFG.paiement).filter(([k, p]) => moyenVisible(k, p)).map(([k, p], i) => `<label class="radio paie" style="--c:${p.couleur}"><input type="radio" name="paiement" value="${k}" ${i === 0 ? "checked" : ""}>
              <span><b>${esc(p.label)}</b><small>${esc(p.detail || (k === "wave" ? "Paiement sécurisé, juste après la validation" : "Instructions après validation"))}</small></span></label>`).join("")}
          </fieldset>
        </div>
        <aside class="resume"><div id="resume-commande"></div>
          <div class="promo"><input id="code-promo" placeholder="Code promo" aria-label="Code promo" autocomplete="off"><button type="button" class="btn btn-secondaire" id="appliquer-promo">Appliquer</button></div>
          <p class="aide" id="msg-promo"></p>
          <button class="btn btn-primaire plein" type="submit">${ico("bouclier")} Valider la commande</button>
          <p class="aide">Production en 48 à 72 h. Tu reçois l'aperçu final sur WhatsApp avant impression.</p></aside>
      </form></section>`;
    const form = $("#form-commande");
    const majResume = () => {
      const t = Panier.totaux(form.zone.value, promo);
      $("#resume-commande").innerHTML = `<h2>Ma commande</h2>
        ${Panier.lignes().map(l => `<div class="ligne-resume"><img src="${Object.values(l.apercus)[0]}" alt=""><span>${esc(l.nom)}<small>${esc(l.couleurNom)} · ${somme(l.tailles)} pièce(s)</small></span><b>${fcfa(l.prixUnitaire * somme(l.tailles))}</b></div>`).join("")}
        ${t.pct ? `<div class="ligne-prix remise"><span>Remise volume -${t.pct} %</span><b>-${fcfa(t.remise)}</b></div>` : ""}
        ${t.promo ? `<div class="ligne-prix remise"><span>Code ${esc(t.promo.code)} (${esc(t.promo.libelle)})</span><b>-${fcfa(t.promo.remise)}</b></div>` : ""}
        <div class="ligne-prix"><span>Livraison</span><span>${t.livraison ? fcfa(t.livraison) : "Gratuit"}</span></div>
        <div class="ligne-prix total"><span>Total à payer</span><b>${fcfa(t.total)}</b></div>`;
    };
    form.addEventListener("change", majResume); majResume();
    $("#appliquer-promo").onclick = async () => {
      const code = $("#code-promo").value.trim(); if (!code) return;
      const t = Panier.totaux(form.zone.value);
      const r = await window.Sama.Promo.verifier(code, t.sousTotal - t.remise);
      promo = r.ok ? r : null;
      $("#msg-promo").textContent = r.ok ? `Code appliqué : ${r.libelle}` : r.erreur;
      $("#msg-promo").className = "aide " + (r.ok ? "ok" : "danger");
      majResume();
    };
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      const erreurs = [];
      if (!f.nom || f.nom.trim().length < 2) erreurs.push(["nom", "Indique ton nom"]);
      if (!/^[+\d][\d\s]{7,15}$/.test((f.telephone || "").trim())) erreurs.push(["telephone", "Numéro de téléphone invalide"]);
      if (!f.adresse || f.adresse.trim().length < 3) erreurs.push(["adresse", "Indique ton adresse ou ton quartier"]);
      $$(".erreur-champ", form).forEach(x => x.remove());
      $$("[aria-invalid]", form).forEach(x => x.removeAttribute("aria-invalid"));
      if (erreurs.length) {
        erreurs.forEach(([n, m]) => { const i = form[n]; i.setAttribute("aria-invalid", "true"); i.insertAdjacentHTML("afterend", `<span class="erreur-champ">${esc(m)}</span>`); });
        form[erreurs[0][0]].focus(); return;
      }
      local.set("sama_client", { nom: f.nom, telephone: f.telephone, email: f.email, zone: f.zone, adresse: f.adresse });
      const btn = form.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Envoi en cours…";
      const t = Panier.totaux(f.zone, promo);
      const zone = CFG.livraison.find(z => z.id === f.zone);
      let cmd;
      try {
        cmd = await Commandes.creer({
          client: { nom: f.nom.trim(), telephone: f.telephone.trim(), email: f.email },
          livraison: { zoneId: zone.id, zone: zone.label, adresse: f.adresse, note: f.note, prix: t.livraison },
          paiement: f.paiement, lignes: Panier.lignes(), totaux: t, ...(promo ? { promo: promo.code } : {})
        });
      } catch (err) {
        btn.disabled = false; btn.innerHTML = `${ico("bouclier")} Valider la commande`;
        afficherModale(`<h2>La commande n'est pas passée</h2><p>${esc(err.message)}</p><p class="doux">Ton panier est conservé. Tu peux réessayer, ou nous écrire sur WhatsApp.</p>
          <div class="cta colonne"><button class="btn btn-primaire" data-fermer>Réessayer</button><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${lienWhatsApp("Bonjour, je n'arrive pas à valider ma commande sur le site.")}">${ico("whatsapp")} WhatsApp</a></div>`);
        return;
      }
      sessionSet("sama_derniere", cmd);
      Panier.vider();
      if (cmd.paiement === "paydunya") {
        btn.innerHTML = "Ouverture du paiement sécurisé…";
        try { const r = await window.Sama.api("paiement/paydunya", { method: "POST", body: JSON.stringify({ commandeId: cmd.id }) }); if (r && r.url) { location.href = r.url; return; } } catch {}
      }
      if (cmd.paiement === "wave" && CFG.waveActif) {
        btn.innerHTML = "Ouverture de Wave…";
        try { const r = await window.Sama.api("paiement/wave", { method: "POST", body: JSON.stringify({ commandeId: cmd.id }) }); if (r && r.url) { location.href = r.url; return; } } catch {}
      }
      location.hash = "#/merci/" + cmd.id;
    });
  }
  function sessionSet(k, v) { try { sessionStorage.setItem(k, JSON.stringify({ ...v, lignes: v.lignes.map(l => ({ ...l, design: undefined })) })); } catch {} }
  function sessionGet(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }

  // Message WhatsApp de commande : chaque produit avec ses designs et le lien de son aperçu
  function messageWhatsApp(c) {
    const site = location.origin, api = `${site}/api/?r=apercu/${encodeURIComponent(c.id)}`;
    const lignes = c.lignes.map((l, i) => {
      const p = produit(l.produitId), qte = Object.values(l.tailles).reduce((a, b) => a + b, 0);
      return [`*${i + 1}. ${l.nom}*${l.couleurNom ? " — " + l.couleurNom : ""}`,
        `Tailles : ${Object.entries(l.tailles).map(([k, n]) => `${k}×${n}`).join(", ")}`,
        ...(l.designs || []).map(d => `Design : ${d.nom} — ${site}/design/${d.id}`),
        ...Object.keys(l.apercus || {}).map(v => `Aperçu ${((p && p.vues[v] && p.vues[v].label) || v).toLowerCase()} : ${api}&l=${i}&f=${v}`),
        `Prix : ${fcfa(l.prixUnitaire)} × ${qte}`].join("\n");
    });
    return [`Bonjour ${CFG.nom},`, `Commande *${c.id}*`, `Voir ma commande : ${site}/suivi/${c.id}`, "", ...lignes.flatMap(t => [t, ""]),
      `Livraison : ${c.livraison.zone} — ${c.livraison.adresse}`, `Paiement : ${CFG.paiement[c.paiement].label}`, `*Total : ${fcfa(c.totaux.total)}*`, `Nom : ${c.client.nom} · ${c.client.telephone}`].join("\n");
  }

  async function payerPayDunya(id, btn) {
    if (btn) { btn.disabled = true; btn.textContent = "Ouverture du paiement…"; }
    try { const r = await window.Sama.api("paiement/paydunya", { method: "POST", body: JSON.stringify({ commandeId: id }) }); location.href = r.url; }
    catch (e) { toast(e.message); if (btn) { btn.disabled = false; btn.textContent = "Payer maintenant"; } }
  }
  async function payerWave(id, btn) {
    if (btn) { btn.disabled = true; btn.textContent = "Ouverture de Wave…"; }
    try { const r = await window.Sama.api("paiement/wave", { method: "POST", body: JSON.stringify({ commandeId: id }) }); location.href = r.url; }
    catch (e) { toast(e.message); if (btn) { btn.disabled = false; btn.textContent = "Payer avec Wave"; } }
  }
  function vueMerci(params, q = {}) {
    const id = params[0];
    if ((q.wave && CFG.waveActif !== false) || q.pd) {
      // Retour depuis Wave ou PayDunya : on vérifie le paiement auprès du serveur
      const pd = !!q.pd, etat = pd ? q.pd : q.wave, nomP = pd ? "" : " Wave";
      app.innerHTML = `<section class="bloc centre merci"><div class="modale-ok grand">${ico("check")}</div><h1 id="wave-titre">Vérification du paiement…</h1><p id="wave-texte">Un instant, nous confirmons ton paiement${nomP}.</p><div class="cta" id="wave-cta"></div></section>`;
      let essais = 0;
      const verifier = async () => {
        let r; try { r = await window.Sama.api((pd ? "paiement/paydunya" : "paiement/wave") + "?commande=" + encodeURIComponent(id)); } catch { r = null; }
        if (r && r.paye) {
          $("#wave-titre").textContent = "Paiement reçu, merci !";
          $("#wave-texte").innerHTML = `Ta commande <b class="code">${esc(id)}</b> est payée et part en production. Tu recevras des nouvelles sur WhatsApp.`;
          $("#wave-cta").innerHTML = `<a class="btn btn-primaire" href="#/suivi/${esc(id)}">Suivre ma commande</a>`;
        } else if (etat === "ok" && ++essais < 6) setTimeout(verifier, 2500);
        else {
          $("#wave-titre").textContent = etat === "ok" ? "Paiement en cours de confirmation" : "Le paiement n'a pas abouti";
          $("#wave-texte").innerHTML = etat === "ok" ? `Le paiement n'est pas encore confirmé. Ta commande <b class="code">${esc(id)}</b> sera mise à jour automatiquement.` : `Aucun montant n'a été débité. Tu peux réessayer.`;
          $("#wave-cta").innerHTML = `<button class="btn ${pd ? "btn-primaire" : "btn-wave"}" id="re-wave">${pd ? "Payer maintenant" : "Payer avec Wave"}</button><a class="btn btn-secondaire" href="#/suivi/${esc(id)}">Suivre ma commande</a>`;
          $("#re-wave").onclick = e => (pd ? payerPayDunya : payerWave)(id, e.target);
        }
      };
      verifier();
      return;
    }
    const c = sessionGet("sama_derniere") || Commandes.locale(id);
    // Commande passée sur un autre appareil (ou lien partagé) : la page de suivi affiche son état à jour
    if (!c || c.id !== id) { location.replace("#/suivi/" + encodeURIComponent(id)); return; }
    const p = CFG.paiement[c.paiement];
    app.innerHTML = `<section class="bloc centre merci">
      <div class="modale-ok grand">${ico("check")}</div>
      <h1>Merci ${esc(c.client.nom.split(" ")[0])}, commande reçue !</h1>
      <p>Numéro de commande <b class="code">${esc(c.id)}</b></p>
      <div class="apercus-modale">${c.lignes.flatMap(l => Object.values(l.apercus || {})).slice(0, 4).map(s => `<img src="${s}" alt="">`).join("")}</div>
      ${c.livraison && c.livraison.zoneId === "retrait" ? `<div class="encart"><h2>Retrait à l'atelier</h2><p>Dès que ta commande est prête, on te prévient sur WhatsApp. Adresse : <b>${esc(CFG.adresse)}</b>.</p><a class="btn btn-secondaire" target="_blank" rel="noopener" href="${esc(CFG.carte)}">Voir sur Google Maps</a></div>` : ""}
      ${c.paiement === "livraison" ? `<div class="encart"><h2>Paiement à la livraison</h2><p>Prépare <b>${fcfa(c.totaux.total)}</b> en espèces ou par mobile money pour le livreur.</p></div>`
        : c.paiement === "paydunya" ? `<div class="encart" style="--c:${p.couleur}"><h2>Paiement en ligne</h2><p>Paie <b>${fcfa(c.totaux.total)}</b> par Wave, Orange Money, Free Money ou carte : ta commande est confirmée automatiquement.</p><button class="btn btn-primaire" id="btn-pd">Payer maintenant</button></div>`
        : c.paiement === "wave" && CFG.waveActif ? `<div class="encart" style="--c:${p.couleur}"><h2>Paiement Wave</h2><p>Paie <b>${fcfa(c.totaux.total)}</b> en un clic, ta commande est confirmée automatiquement.</p><button class="btn btn-wave" id="btn-wave">Payer avec Wave</button></div>`
        : c.paiement === "wave" && p.lien ? `<div class="encart" style="--c:${p.couleur}"><h2>Paiement Wave</h2>
          <p>Montant à payer : <b>${fcfa(c.totaux.total)}</b></p>
          <a class="btn btn-wave" target="_blank" rel="noopener" href="${esc(p.lien + (p.lien.includes("?") ? "&" : "?") + "amount=" + c.totaux.total)}">Payer ${fcfa(c.totaux.total)} avec Wave</a>
          <p class="doux">Vérifie que le montant affiché dans Wave est bien <b>${fcfa(c.totaux.total)}</b>, puis envoie-nous la capture du paiement sur WhatsApp avec ta référence <b>${esc(c.id)}</b>.</p></div>`
        : `<div class="encart" style="--c:${p.couleur}"><h2>Payer avec ${esc(p.label)}</h2>
          <ol><li>Ouvre ton application ${esc(p.label)}.</li><li>Envoie <b>${fcfa(c.totaux.total)}</b> au <b>${esc(p.numero)}</b>.</li><li>Indique la référence <b>${esc(c.id)}</b>.</li><li>Envoie-nous la capture sur WhatsApp.</li></ol></div>`}
      <div class="cta"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${lienWhatsApp(messageWhatsApp(c))}">${ico("whatsapp")} Confirmer sur WhatsApp</a>
      <a class="btn btn-secondaire" href="#/suivi/${esc(c.id)}">Suivre ma commande</a></div>
    </section>`;
    if ($("#btn-wave")) $("#btn-wave").onclick = e => payerWave(c.id, e.target);
    if ($("#btn-pd")) $("#btn-pd").onclick = e => payerPayDunya(c.id, e.target);
  }

  async function vueSuivi(params) {
    app.innerHTML = `<section class="bloc centre"><h1>Suivre ma commande</h1><p class="sous-titre centre">Entre le numéro reçu à la fin de ta commande.</p>
      <form id="form-suivi" class="suivi"><input name="id" placeholder="Ex. : DN-K3X9QA" value="${esc(params[0] || "")}" required aria-label="Numéro de commande"><button class="btn btn-primaire">Rechercher</button></form>
      <div id="resultat"></div></section>`;
    const chercher = async id => {
      let c;
      try { c = await Commandes.suivi(id); } catch (err) { $("#resultat").innerHTML = `<p class="vide">${esc(err.message)}</p>`; return; }
      const etapes = ["En attente de paiement", "Payée", "En production", "Expédiée", "Livrée"];
      $("#resultat").innerHTML = !c ? `<p class="vide">Aucune commande trouvée pour « ${esc(id)} ».</p>` :
        `<ol class="frise">${etapes.map((e, i) => `<li class="${i <= etapes.indexOf(c.statut) ? "fait" : ""}"><span>${ico("check")}</span>${e}</li>`).join("")}</ol>
         ${c.statut === "Annulée" ? `<p class="vide">Cette commande a été annulée.</p>` : ""}
         <p class="doux">Commande du ${new Date(c.date).toLocaleDateString("fr-FR")} · Total ${fcfa(c.totaux.total)}</p>
         ${c.statut === "Livrée" ? `<form class="form-avis" id="form-avis"><h2>Ton avis compte</h2>
           <div class="etoiles" role="radiogroup" aria-label="Note">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-note="${n}" aria-label="${n} sur 5">${ico("etoile")}</button>`).join("")}</div>
           <textarea name="texte" rows="3" placeholder="Qualité de l'impression, du tissu, de la livraison…"></textarea>
           <input name="telephone" inputmode="tel" placeholder="Ton téléphone (celui de la commande)" required>
           <button class="btn btn-primaire">Publier mon avis</button></form>` : ""}`;
      const fa = $("#form-avis");
      if (fa) {
        let note = 0;
        fa.onclick = e => { const b = e.target.closest("[data-note]"); if (!b) return; note = +b.dataset.note; $$("[data-note]", fa).forEach(x => x.classList.toggle("on", +x.dataset.note <= note)); };
        fa.onsubmit = async e => {
          e.preventDefault();
          if (!note) { toast("Choisis une note", "erreur"); return; }
          try { await window.Sama.Avis.envoyer({ commandeId: c.id, telephone: fa.telephone.value, note, texte: fa.texte.value }); fa.outerHTML = `<p class="encart">Merci pour ton avis !</p>`; }
          catch (err) { toast(err.message, "erreur"); }
        };
      }
    };
    $("#form-suivi").addEventListener("submit", e => { e.preventDefault(); chercher(e.target.id.value.trim()); });
    if (params[0]) chercher(params[0]);
  }

  // ---------- Entreprises & événements ----------
  function vueVolume() {
    app.innerHTML = `<section class="bloc"><h1>Entreprises &amp; événements</h1>
      <p class="sous-titre">Entreprises, mariages, baptêmes, dahiras, écoles, clubs, campagnes : tenues assorties à prix dégressifs, avec une maquette offerte.</p>
      <div class="grille-remises">${[...CFG.remisesVolume].reverse().map(r => `<div><b>-${r.remise} %</b><span>dès ${r.min} pièces</span></div>`).join("")}</div>
      <div class="panier">
        <div class="lignes">
          <fieldset><legend>Simulateur de prix</legend>
            <div class="rang"><label>Produit<select id="sim-produit">${PRODUITS.map(p => `<option value="${p.id}">${esc(p.nom)}</option>`).join("")}</select></label>
            <label>Quantité<input id="sim-qte" type="number" min="1" value="50" inputmode="numeric"></label>
            <label>Faces imprimées<select id="sim-faces"><option value="1">1 face</option><option value="2">2 faces</option></select></label></div>
            <div class="sim-resultat" id="sim-resultat"></div>
          </fieldset>
          <form id="form-devis"><fieldset><legend>Demande de devis gratuite</legend>
            <div class="rang"><label>Nom / organisation<input name="organisation" required></label><label>Téléphone<input name="telephone" required inputmode="tel"></label></div>
            <div class="rang"><label>Type d'événement<select name="type"><option>Entreprise / uniforme</option><option>Mariage</option><option>Baptême</option><option>Association / dahira</option><option>École / université</option><option>Club de sport</option><option>Campagne / événement</option><option>Autre</option></select></label>
            <label>Date souhaitée<input name="dateSouhaitee" type="date"></label></div>
            <label>Détails (produits, couleurs, tailles, logo…)<textarea name="details" rows="3" required></textarea></label>
            <button class="btn btn-primaire">Envoyer la demande</button>
          </fieldset></form>
        </div>
        <aside class="resume"><h2>Inclus</h2><ul class="liste-check">${["Maquette offerte avant production", "Mélange des tailles sans surcoût", "Impression ou broderie selon le support", "Livraison groupée partout au Sénégal", "Facture pour les entreprises"].map(x => `<li>${ico("check")}${x}</li>`).join("")}</ul>
          <a class="btn btn-whatsapp plein" target="_blank" rel="noopener" href="${lienWhatsApp("Bonjour, je souhaite un devis pour une commande en volume.")}">${ico("whatsapp")} Discuter sur WhatsApp</a></aside>
      </div></section>`;
    const sim = () => {
      const p = produit($("#sim-produit").value), q = Math.max(1, parseInt($("#sim-qte").value) || 1), f = +$("#sim-faces").value;
      const u = p.prix + f * CFG.prixImpressionFace, pct = remisePour(q), total = u * q * (1 - pct / 100);
      $("#sim-resultat").innerHTML = `<div><span>Prix unitaire</span><b>${fcfa(u * (1 - pct / 100))}</b></div><div><span>Remise</span><b>${pct ? "-" + pct + " %" : "—"}</b></div><div class="fort"><span>Total estimé</span><b>${fcfa(total)}</b></div>`;
    };
    $$("#sim-produit, #sim-qte, #sim-faces").forEach(x => x.addEventListener("input", sim)); sim();
    $("#form-devis").addEventListener("submit", async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      d.simulation = { produit: $("#sim-produit").value, quantite: $("#sim-qte").value, faces: $("#sim-faces").value };
      let r;
      try { r = await Devis.envoyer(d); } catch (err) { toast(err.message, "erreur"); return; }
      e.target.reset();
      afficherModale(`<div class="modale-ok">${ico("check")}</div><h2>Demande envoyée</h2><p>Référence <b>${esc(r.id)}</b>. Nous te recontactons sous 24 h.</p>
        <div class="cta colonne"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${lienWhatsApp(`Bonjour, je viens d'envoyer la demande de devis ${r.id} (${d.type}).`)}">${ico("whatsapp")} Accélérer sur WhatsApp</a></div>`);
    });
  }

  // ---------- Espace créateurs ----------
  function vueCreateurs() {
    app.innerHTML = `<section class="bloc"><h1>Deviens créateur Defnice</h1>
      <p class="sous-titre">Publie tes designs : les clients les impriment sur nos produits et tu touches ${Math.round(CFG.commissionCreateur * 100)} % du prix du design à chaque vente, versés par Wave.</p>
      <ol class="etapes"><li><span class="num">1</span><h3>Envoie</h3><p>PNG transparent de 3000 px minimum, ou SVG.</p></li><li><span class="num">2</span><h3>Validation</h3><p>On vérifie la qualité et les droits sous 48 h.</p></li><li><span class="num">3</span><h3>Gagne</h3><p>Ton design est en vente, tu es payé chaque mois.</p></li></ol>
      <form id="form-createur" class="panier"><div class="lignes"><fieldset><legend>Proposer un design</legend>
        <div class="rang"><label>Nom d'artiste<input name="artiste" required></label><label>Numéro Wave<input name="telephone" required inputmode="tel"></label></div>
        <div class="rang"><label>Titre du design<input name="titre" required></label><label>Prix du design<select name="prix"><option value="300">300 FCFA</option><option value="500" selected>500 FCFA</option><option value="1000">1 000 FCFA</option><option value="1500">1 500 FCFA</option><option value="2000">2 000 FCFA</option></select></label></div>
        <label>Mots-clés<input name="tags" placeholder="wax, lion, Dakar, mariage…"></label>
        <label class="depot"><input type="file" name="fichier" accept="image/png,image/svg+xml" required hidden>${ico("designs")}<b id="nom-fichier">Choisir le fichier</b><small>PNG ou SVG · 8 Mo max</small></label>
        <label class="radio"><input type="checkbox" name="droits" required><span>Je certifie être l'auteur de ce design et j'accepte les conditions créateurs.</span></label>
        <button class="btn btn-primaire">Envoyer pour validation</button>
      </fieldset></div>
      <aside class="resume"><h2>Exemple de gains</h2><p>Un design à 1 000 FCFA vendu 200 fois :</p><p class="gros">${fcfa(1000 * 200 * CFG.commissionCreateur)}</p><p class="aide">pour toi, sans rien produire ni livrer.</p></aside></form>
      </section>`;
    const form = $("#form-createur");
    form.fichier.addEventListener("change", e => { $("#nom-fichier").textContent = e.target.files[0] ? e.target.files[0].name : "Choisir le fichier"; });
    form.addEventListener("submit", e => {
      e.preventDefault();
      const f = form.fichier.files[0];
      if (!f || f.size > 8 * 1024 * 1024) { toast("Fichier manquant ou trop lourd (8 Mo max)", "erreur"); return; }
      const r = new FileReader();
      r.onload = async () => {
        const d = Object.fromEntries(new FormData(form)); delete d.fichier;
        d.image = await reduireImage(r.result, 1200);
        let res;
        try { res = await DesignsCreateurs.proposer(d); } catch (err) { toast(err.message, "erreur"); return; }
        form.reset(); $("#nom-fichier").textContent = "Choisir le fichier";
        afficherModale(`<div class="modale-ok">${ico("check")}</div><h2>Design envoyé</h2><p>Référence <b>${esc(res.id)}</b>. Réponse sous 48 h sur ton téléphone.</p>`);
      };
      r.readAsDataURL(f);
    });
  }

  // ---------- Démarrage ----------
  PRODUITS.forEach(p => Object.keys(p.vues).forEach(v => window.SamaEditeur.chargerMockup(p.id, v).catch(() => {})));
  icones();
  $("#annee").textContent = new Date().getFullYear();
  $("#lien-wa").href = lienWhatsApp("Bonjour Defnice, j'ai une question.");
  if ($("#lien-carte")) $("#lien-carte").href = CFG.carte;
  majBadge();
  // Les designs publiés depuis l'admin rejoignent la marketplace (2 s max d'attente)
  Promise.race([window.Sama.Catalogue.charger(), new Promise(ok => setTimeout(() => ok([]), 2000))]).then(liste => {
    liste.forEach(d => { if (!DESIGNS.some(x => x.id === d.id)) DESIGNS.unshift({ ...d, tags: d.tags && d.tags.length ? d.tags : ["Nouveau"], nouveau: true }); });
    routeur();
  });
})();
