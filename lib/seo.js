// Référencement : pages indexables /design/ID et /produit/ID (titre, description, image, données structurées),
// plan du site complet et balises de la page d'accueil. Le site reste une application à #routes :
// ces adresses servent index.html enrichi, puis l'application bascule sur la route #/… correspondante.
const fs = require("fs"), path = require("path"), vm = require("vm");

function creerSeo(RACINE, SITE_HOTE) {
  let cat = null;
  function catalogue() {
    if (cat) return cat;
    const ctx = { window: { SAMA_DESIGNS: [] }, console }; ctx.window.window = ctx.window; vm.createContext(ctx);
    for (const f of ["config.js", "products.js", "designs.js", "designs-senegal.js", "designs-premium.js", "pages-seo.js"]) {
      try { vm.runInContext(fs.readFileSync(path.join(RACINE, "js", f), "utf8"), ctx); } catch (e) { console.error("SEO", f, e.message); }
    }
    const w = ctx.window, CFG = w.SAMA_CONFIG || {};
    const produits = w.SAMA_PRODUITS || w.SAMA_PRODUCTS || [];
    const designs = (w.SAMA_DESIGNS || []).filter(d => !d.archive && (d.fichier || d.local));
    cat = { CFG, produits, designs, pages: w.SAMA_PAGES || [], impression: CFG.prixImpressionFace || 2000 };
    return cat;
  }
  const base = () => "https://" + SITE_HOTE;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const imageDesign = d => d.local ? `${base()}/${d.local}.webp` : `${base()}/api/?r=premium/${encodeURIComponent(d.id)}`;
  const imagePartage = () => `${base()}/icons/partage.jpg?v=5`;

  const fcfa = n => Number(n).toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ") + " FCFA";
  const remplirPrix = t => { const { produits, impression } = catalogue(); return String(t).replace(/\{prix:([\w-]+)\}/g, (_, id) => { const p = produits.find(x => x.id === id); return p ? fcfa(p.prix + impression) : ""; }); };
  // Boutique locale (Google Maps / recherches « près de moi ») + site
  const ORGANISATION = () => {
    const { CFG, produits, impression } = catalogue(), prix = produits.map(p => p.prix + impression);
    return [{
      "@context": "https://schema.org", "@type": ["Store", "OnlineStore"], "@id": base() + "/#boutique", name: "Defnice", url: base() + "/",
      logo: base() + "/icons/icone-512.png", image: base() + "/icons/partage.jpg",
      description: "Impression à la demande au Sénégal : t-shirts, sweats, polos, casquettes, coques et mugs personnalisés, imprimés à Dakar et livrés partout au Sénégal.",
      telephone: CFG.whatsapp ? "+" + CFG.whatsapp : undefined,
      address: { "@type": "PostalAddress", streetAddress: "Parcelles Assainies, Unité 7, derrière le dépôt de gaz", addressLocality: "Dakar", addressRegion: "Dakar", addressCountry: "SN" },
      areaServed: { "@type": "Country", name: "Sénégal" }, currenciesAccepted: "XOF", paymentAccepted: "Wave",
      priceRange: prix.length ? `${Math.min(...prix)} - ${Math.max(...prix)} FCFA` : undefined,
      hasMap: CFG.carte, hasMerchantReturnPolicy: retourLD(), sameAs: CFG.reseaux || undefined,
    }, { "@context": "https://schema.org", "@type": "WebSite", name: "Defnice", url: base() + "/", inLanguage: "fr-SN", publisher: { "@id": base() + "/#boutique" } }];
  };
  // Livraison et retours (exigés par Google pour les fiches marchand)
  const jours = (a, b) => ({ "@type": "QuantitativeValue", minValue: a, maxValue: b, unitCode: "DAY" });
  const livraisonLD = () => {
    const z = id => (catalogue().CFG.livraison || []).find(x => x.id === id) || {};
    const zone = (region, prix, tmin, tmax) => ({ "@type": "OfferShippingDetails",
      shippingRate: { "@type": "MonetaryAmount", value: prix, currency: "XOF" },
      shippingDestination: { "@type": "DefinedRegion", addressCountry: "SN", ...(region ? { addressRegion: region } : {}) },
      deliveryTime: { "@type": "ShippingDeliveryTime", handlingTime: jours(1, 2), transitTime: jours(tmin, tmax) } });
    return [zone("DK", z("dakar").prix ?? 1500, 0, 1), zone("TH", z("thies").prix ?? 3000, 1, 2), zone(null, z("regions").prix ?? 3500, 2, 4)];
  };
  const retourLD = () => ({ "@type": "MerchantReturnPolicy", applicableCountry: "SN", returnPolicyCountry: "SN",
    returnPolicyCategory: "https://schema.org/MerchantReturnNotPermitted", merchantReturnLink: base() + "/aide/livraison" });
  const offre = (prix, url) => ({ "@type": "Offer", priceCurrency: "XOF", price: prix, availability: "https://schema.org/InStock", url,
    itemCondition: "https://schema.org/NewCondition", shippingDetails: livraisonLD(), hasMerchantReturnPolicy: retourLD() });
  const ariane = liste => ({ "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: liste.map(([nom, url], i) => ({ "@type": "ListItem", position: i + 1, name: nom, item: base() + url })) });
  // Pages internes du site (servies, mais pas toutes indexées)
  const PRIVEES = ["panier", "commande", "compte", "merci", "suivi", "creer"];
  const AIDE = { faq: ["Questions fréquentes", "Réponses aux questions sur la personnalisation, l'impression, les délais, la livraison et le paiement Wave chez Defnice."],
    tailles: ["Guide des tailles", "Guide des tailles des t-shirts, sweats et polos Defnice : largeur et longueur en centimètres, de l'enfant au 3XL."],
    livraison: ["Livraison et retours", "Livraison en 24 h à Dakar, 24-48 h en banlieue, 2 à 4 jours dans les régions du Sénégal, ou retrait gratuit à l'atelier des Parcelles Assainies."],
    cgv: ["Conditions générales de vente", "Conditions générales de vente de Defnice : commande, paiement par Wave, production, livraison et retours."],
    contact: ["Contact", "Contacte Defnice sur WhatsApp ou passe à l'atelier : Parcelles Assainies, Unité 7, derrière le dépôt de gaz, Dakar."] };

  // Renvoie { titre, description, image, canonique, jsonld, texte, hash } ou null si l'adresse n'est pas une page SEO
  function page(chemin) {
    const { produits, designs, impression } = catalogue();
    let m = /^\/design\/([\w-]+)\/?$/.exec(chemin);
    if (m) {
      const d = designs.find(x => x.id === m[1]); if (!d) return null;
      const t = produits.find(p => p.id === "tshirt"), prix = (t ? t.prix : 3000) + impression + (d.prix || 0);
      const mots = (d.tags || []).filter(x => x !== "Premium" && x !== "Studio").slice(0, 4).join(", ");
      const description = `T-shirt, sweat ou casquette « ${d.nom} » imprimé à Dakar. Design original Defnice${mots ? " (" + mots + ")" : ""}. Dès ${prix.toLocaleString("fr-FR")} FCFA, livré partout au Sénégal.`;
      return { titre: `${d.nom} — T-shirt personnalisé | Defnice Sénégal`, description, image: imageDesign(d), canonique: `${base()}/design/${d.id}`, hash: `/design/${d.id}`,
        texte: `<h1>${esc(d.nom)}</h1><p>${esc(description)}</p><img src="${esc(imageDesign(d))}" alt="Design ${esc(d.nom)} pour t-shirt personnalisé" width="300">`,
        ld2: ariane([["Accueil", "/"], ["Designs", "/designs"], [d.nom, "/design/" + d.id]]),
        jsonld: { "@context": "https://schema.org", "@type": "Product", name: d.nom, image: imageDesign(d), description, brand: { "@type": "Brand", name: "Defnice" },
          category: "Vêtements personnalisés", offers: offre(prix, `${base()}/design/${d.id}`) } };
    }
    m = /^\/produit\/([\w-]+)\/?$/.exec(chemin);
    if (m) {
      const p = produits.find(x => x.id === m[1]); if (!p) return null;
      const prix = p.prix + impression;
      const description = `${p.nom} personnalisé avec ton texte, ta photo ou un design. ${p.description || ""} Dès ${prix.toLocaleString("fr-FR")} FCFA imprimé, livraison partout au Sénégal.`.replace(/\s+/g, " ");
      return { titre: `${p.nom} personnalisé au Sénégal | Defnice`, description, image: imagePartage(), canonique: `${base()}/produit/${p.id}`, hash: `/produit/${p.id}`,
        texte: `<h1>${esc(p.nom)} personnalisé</h1><p>${esc(description)}</p>`,
        ld2: ariane([["Accueil", "/"], ["Produits", "/produits"], [p.nom, "/produit/" + p.id]]),
        jsonld: { "@context": "https://schema.org", "@type": "Product", name: `${p.nom} personnalisé`, description, image: imagePartage(), brand: { "@type": "Brand", name: "Defnice" },
          offers: offre(prix, `${base()}/produit/${p.id}`) } };
    }
    // Guides (pages par mot-clé) : contenu complet rendu côté serveur
    const slug = chemin.replace(/^\/+|\/+$/g, "");
    const pg = catalogue().pages.find(x => x.slug === slug);
    if (pg) {
      const faq = pg.faq.map(([q, r]) => [q, remplirPrix(r)]);
      return { titre: remplirPrix(pg.titre), description: remplirPrix(pg.description), image: imagePartage(), canonique: `${base()}/${pg.slug}`, hash: pg.liens[0][1], type: "article",
        texte: `<nav>Accueil › ${esc(pg.h1)}</nav><h1>${esc(pg.h1)}</h1><p>${esc(remplirPrix(pg.intro))}</p>` +
          pg.sections.map(s => `<h2>${esc(s.h2)}</h2><p>${esc(remplirPrix(s.texte))}</p>`).join("") +
          `<h2>Questions fréquentes</h2>` + faq.map(([q, r]) => `<h3>${esc(q)}</h3><p>${esc(r)}</p>`).join("") +
          `<p>${pg.liens.map(([t, h]) => `<a href="${esc(h)}">${esc(t)}</a>`).join(" · ")}</p>`,
        jsonld: { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faq.map(([q, r]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: r } })) },
        ld2: ariane([["Accueil", "/"], [pg.h1, "/" + pg.slug]]) };
    }
    const seg = slug.split("/");
    if (seg[0] === "aide") {
      const a = AIDE[seg[1] || "faq"]; if (!a) return null;
      return { titre: `${a[0]} | Defnice`, description: a[1], image: imagePartage(), canonique: `${base()}/aide${seg[1] ? "/" + seg[1] : ""}`, hash: "/produits", type: "website", texte: `<h1>${esc(a[0])}</h1><p>${esc(a[1])}</p>`, jsonld: null };
    }
    if (seg[0] === "createurs") return { titre: "Vends tes designs sur Defnice : devenir créateur au Sénégal", description: "Artistes et graphistes sénégalais : publiez vos designs sur Defnice et touchez 70 % du prix de chaque design vendu, versés par Wave.", image: imagePartage(), canonique: base() + "/createurs", hash: "/createurs", type: "website", texte: "<h1>Devenir créateur Defnice</h1>", jsonld: null };
    if (seg[0] === "volume") return { titre: "T-shirts personnalisés en quantité : devis entreprises et événements | Defnice", description: "Commandes en volume pour entreprises, associations, écoles et événements au Sénégal : remises jusqu'à −25 %, devis rapide sur WhatsApp.", image: imagePartage(), canonique: base() + "/volume", hash: "/volume", type: "website", texte: "<h1>Entreprises et événements</h1>", jsonld: null };
    if (PRIVEES.includes(seg[0]) || seg[0] === "boutique") return { titre: "Defnice", description: "Defnice — t-shirts personnalisés au Sénégal.", image: imagePartage(), canonique: base() + "/", hash: "/", type: "website", texte: "", jsonld: null, noindex: PRIVEES.includes(seg[0]) };
    const fixes = { "/produits": ["Tous nos produits personnalisables | Defnice Sénégal", "/produits", "T-shirts, polos, sweats, casquettes, tote bags, mugs et coques de téléphone personnalisés, imprimés à Dakar et livrés partout au Sénégal."],
      "/designs": ["Designs sénégalais pour t-shirts | Defnice", "/designs", "Plus de 150 designs originaux : Dakar, Teranga, Lions, wolof, Serigne Touba, Baye Fall, événements et fêtes. À imprimer sur t-shirt, sweat ou casquette."] };
    const f = fixes[chemin.replace(/\/$/, "")];
    if (f) return { titre: f[0], description: f[2], image: imagePartage(), canonique: base() + chemin.replace(/\/$/, ""), hash: f[1], texte: `<h1>${esc(f[0])}</h1><p>${esc(f[2])}</p>`, jsonld: null };
    return null;
  }

  // Applique les balises à index.html (page d'accueil si p est null)
  function enrichir(html, p) {
    const titre = p ? p.titre : "Defnice — T-shirts personnalisés au Sénégal, imprimés à Dakar";
    const image = p ? p.image : imagePartage(), canon = p ? p.canonique : base() + "/";
    let h = html
      .replace(/<title>[^<]*<\/title>/, `<title>${esc(titre)}</title>`)
      .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(titre)}">`)
      .replace('content="icons/icone-512.png"', `content="${esc(image)}"`)
      .replace('<meta property="og:url" content="">', `<meta property="og:url" content="${esc(canon)}">`)
      .replace('<link rel="canonical" href="">', `<link rel="canonical" href="${esc(canon)}">`);
    if (p) h = h.replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(p.description)}">`)
      .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(p.description)}">`)
      .replace('<meta property="og:type" content="website">', `<meta property="og:type" content="${p.type || "product"}">`);
    if (p && p.noindex) h = h.replace("</head>", '  <meta name="robots" content="noindex, follow">\n</head>');
    const ld = [...ORGANISATION()]; if (p && p.jsonld) ld.push(p.jsonld); if (p && p.ld2) ld.push(p.ld2);
    h = h.replace("</head>", `  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n</head>`);
    if (p && p.texte) h = h.replace('<main id="app"></main>', `<main id="app"><div class="seo-texte">${p.texte}<p><a href="${esc(p.hash)}">Personnaliser maintenant</a></p></div></main>`);
    return h;
  }

  function sitemap() {
    const { produits, designs } = catalogue();
    const u = (loc, prio, img) => `<url><loc>${esc(loc)}</loc><changefreq>weekly</changefreq><priority>${prio}</priority>${img ? `<image:image><image:loc>${esc(img)}</image:loc></image:image>` : ""}</url>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
      [u(base() + "/", "1.0"), u(base() + "/produits", "0.9"), u(base() + "/designs", "0.9"),
        ...catalogue().pages.map(g => u(`${base()}/${g.slug}`, "0.9")),
        ...Object.keys(AIDE).map(k => u(`${base()}/aide/${k}`, "0.4")), u(base() + "/createurs", "0.5"), u(base() + "/volume", "0.7"),
        ...produits.map(p => u(`${base()}/produit/${p.id}`, "0.8")),
        ...designs.map(d => u(`${base()}/design/${d.id}`, "0.6", imageDesign(d)))].join("\n") + "\n</urlset>\n";
  }
  return { page, enrichir, sitemap, catalogue };
}
module.exports = { creerSeo };
