// Référencement : pages indexables /design/ID et /produit/ID (titre, description, image, données structurées),
// plan du site complet et balises de la page d'accueil. Le site reste une application à #routes :
// ces adresses servent index.html enrichi, puis l'application bascule sur la route #/… correspondante.
const fs = require("fs"), path = require("path"), vm = require("vm");

function creerSeo(RACINE, SITE_HOTE) {
  let cat = null;
  function catalogue() {
    if (cat) return cat;
    const ctx = { window: { SAMA_DESIGNS: [] }, console }; ctx.window.window = ctx.window; vm.createContext(ctx);
    for (const f of ["config.js", "products.js", "designs.js", "designs-senegal.js", "designs-premium.js"]) {
      try { vm.runInContext(fs.readFileSync(path.join(RACINE, "js", f), "utf8"), ctx); } catch (e) { console.error("SEO", f, e.message); }
    }
    const w = ctx.window, CFG = w.SAMA_CONFIG || {};
    const produits = w.SAMA_PRODUITS || w.SAMA_PRODUCTS || [];
    const designs = (w.SAMA_DESIGNS || []).filter(d => !d.archive && (d.fichier || d.local));
    cat = { CFG, produits, designs, impression: CFG.prixImpressionFace || 2000 };
    return cat;
  }
  const base = () => "https://" + SITE_HOTE;
  const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const imageDesign = d => d.local ? `${base()}/${d.local}.webp` : `${base()}/api/?r=premium/${encodeURIComponent(d.id)}`;
  const imagePartage = () => `${base()}/icons/partage.jpg?v=5`;

  const ORGANISATION = () => ({
    "@context": "https://schema.org", "@type": "OnlineStore", name: "Defnice", url: base() + "/", logo: base() + "/icons/icone-512.png",
    description: "Impression à la demande au Sénégal : t-shirts, sweats, polos, casquettes, coques et mugs personnalisés, imprimés à Dakar.",
    address: { "@type": "PostalAddress", streetAddress: "Parcelles Assainies, Unité 7, derrière le dépôt de gaz", addressLocality: "Dakar", addressCountry: "SN" }, areaServed: { "@type": "Country", name: "Sénégal" },
    currenciesAccepted: "XOF", paymentAccepted: "Wave",
  });

  // Renvoie { titre, description, image, canonique, jsonld, texte, hash } ou null si l'adresse n'est pas une page SEO
  function page(chemin) {
    const { produits, designs, impression } = catalogue();
    let m = /^\/design\/([\w-]+)\/?$/.exec(chemin);
    if (m) {
      const d = designs.find(x => x.id === m[1]); if (!d) return null;
      const t = produits.find(p => p.id === "tshirt"), prix = (t ? t.prix : 3000) + impression + (d.prix || 0);
      const mots = (d.tags || []).filter(x => x !== "Premium" && x !== "Studio").slice(0, 4).join(", ");
      const description = `T-shirt, sweat ou casquette « ${d.nom} » imprimé à Dakar. Design original Defnice${mots ? " (" + mots + ")" : ""}. Dès ${prix.toLocaleString("fr-FR")} FCFA, livré partout au Sénégal.`;
      return { titre: `${d.nom} — T-shirt personnalisé | Defnice Sénégal`, description, image: imageDesign(d), canonique: `${base()}/design/${d.id}`, hash: `#/design/${d.id}`,
        texte: `<h1>${esc(d.nom)}</h1><p>${esc(description)}</p>`,
        jsonld: { "@context": "https://schema.org", "@type": "Product", name: d.nom, image: imageDesign(d), description, brand: { "@type": "Brand", name: "Defnice" },
          category: "Vêtements personnalisés", offers: { "@type": "Offer", priceCurrency: "XOF", price: prix, availability: "https://schema.org/InStock", url: `${base()}/design/${d.id}`,
            areaServed: "SN" } } };
    }
    m = /^\/produit\/([\w-]+)\/?$/.exec(chemin);
    if (m) {
      const p = produits.find(x => x.id === m[1]); if (!p) return null;
      const prix = p.prix + impression;
      const description = `${p.nom} personnalisé avec ton texte, ta photo ou un design. ${p.description || ""} Dès ${prix.toLocaleString("fr-FR")} FCFA imprimé, livraison partout au Sénégal.`.replace(/\s+/g, " ");
      return { titre: `${p.nom} personnalisé au Sénégal | Defnice`, description, image: imagePartage(), canonique: `${base()}/produit/${p.id}`, hash: `#/creer/${p.id}`,
        texte: `<h1>${esc(p.nom)} personnalisé</h1><p>${esc(description)}</p>`,
        jsonld: { "@context": "https://schema.org", "@type": "Product", name: `${p.nom} personnalisé`, description, image: imagePartage(), brand: { "@type": "Brand", name: "Defnice" },
          offers: { "@type": "Offer", priceCurrency: "XOF", price: prix, availability: "https://schema.org/InStock", url: `${base()}/produit/${p.id}`, areaServed: "SN" } } };
    }
    const fixes = { "/produits": ["Tous nos produits personnalisables | Defnice Sénégal", "#/produits", "T-shirts, polos, sweats, casquettes, tote bags, mugs et coques de téléphone personnalisés, imprimés à Dakar et livrés partout au Sénégal."],
      "/designs": ["Designs sénégalais pour t-shirts | Defnice", "#/designs", "Plus de 150 designs originaux : Dakar, Teranga, Lions, wolof, Serigne Touba, Baye Fall, événements et fêtes. À imprimer sur t-shirt, sweat ou casquette."] };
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
      .replace('<meta property="og:type" content="website">', '<meta property="og:type" content="product">');
    const ld = [ORGANISATION()]; if (p && p.jsonld) ld.push(p.jsonld);
    h = h.replace("</head>", `  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>\n</head>`);
    if (p) h = h.replace('<main id="app"></main>', `<main id="app"><div class="seo-texte">${p.texte}<p><a href="${esc(p.hash)}">Personnaliser maintenant</a></p></div></main>`);
    return h;
  }

  function sitemap() {
    const { produits, designs } = catalogue();
    const u = (loc, prio, img) => `<url><loc>${esc(loc)}</loc><changefreq>weekly</changefreq><priority>${prio}</priority>${img ? `<image:image><image:loc>${esc(img)}</image:loc></image:image>` : ""}</url>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n` +
      [u(base() + "/", "1.0"), u(base() + "/produits", "0.9"), u(base() + "/designs", "0.9"),
        ...produits.map(p => u(`${base()}/produit/${p.id}`, "0.8")),
        ...designs.map(d => u(`${base()}/design/${d.id}`, "0.6", imageDesign(d)))].join("\n") + "\n</urlset>\n";
  }
  return { page, enrichir, sitemap, catalogue };
}
module.exports = { creerSeo };
