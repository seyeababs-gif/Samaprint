// Application SamaPrint : routage et vues.
(function () {
  const CFG = window.SAMA_CONFIG, PRODUITS = window.SAMA_PRODUITS, DESIGNS = window.SAMA_DESIGNS;
  const { Panier, Commandes, Devis, DesignsCreateurs, fcfa, remisePour, lienWhatsApp, local } = window.Sama;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const app = $("#app");
  const produit = id => PRODUITS.find(p => p.id === id);
  let editeurActif = null;

  // ---------- Utilitaires UI ----------
  function toast(msg, type = "ok") {
    const t = document.createElement("div");
    t.className = "toast " + type; t.textContent = msg;
    $("#toasts").appendChild(t);
    setTimeout(() => t.classList.add("on"), 10);
    setTimeout(() => { t.classList.remove("on"); setTimeout(() => t.remove(), 300); }, 2800);
  }
  function majBadge() { const n = Panier.quantite(); const b = $("#badge-panier"); b.textContent = n; b.hidden = n === 0; }
  document.addEventListener("panier", majBadge);

  // Miniature produit (canvas) pour les cartes
  function miniature(p, couleur, designSrc) {
    const c = document.createElement("canvas"); c.width = 500; c.height = 560;
    const ctx = c.getContext("2d");
    const v = p.vues.front;
    v.dessiner(ctx, couleur || p.couleurs[0].hex);
    if (designSrc) {
      window.SamaEditeur.precharger(designSrc).then(img => {
        const z = v.zone, s = Math.min(z.w / img.naturalWidth, z.h / img.naturalHeight) * 0.9;
        const w = img.naturalWidth * s, h = img.naturalHeight * s;
        ctx.save(); ctx.beginPath(); ctx.rect(z.x, z.y, z.w, z.h); ctx.clip();
        ctx.drawImage(img, z.x + (z.w - w) / 2, z.y + (z.h - h) / 2, w, h); ctx.restore();
      }).catch(() => {});
    }
    c.className = "mini";
    return c;
  }

  // ---------- Routage ----------
  const routes = {
    "": vueAccueil, produits: vueProduits, creer: vueCreer, designs: vueDesigns, volume: vueVolume,
    createurs: vueCreateurs, panier: vuePanier, commande: vueCommande, merci: vueMerci, suivi: vueSuivi
  };
  function routeur() {
    const [chemin, qs] = (location.hash.replace(/^#\/?/, "") || "").split("?");
    const [nom, ...params] = chemin.split("/");
    const query = Object.fromEntries(new URLSearchParams(qs || ""));
    editeurActif = null;
    app.onclick = null;
    $("#modale").hidden = true;
    (routes[nom] || vueAccueil)(params, query);
    $$(".nav a").forEach(a => a.classList.toggle("actif", a.getAttribute("href") === "#/" + nom));
    $("#menu").classList.remove("ouvert");
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", routeur);

  // ---------- Accueil ----------
  function vueAccueil() {
    app.innerHTML = `
      <section class="hero">
        <div class="hero-texte">
          <span class="pastille">🇸🇳 Imprimé à Dakar · Livré partout au Sénégal</span>
          <h1>Crée ton t-shirt <em>unique</em> en 2 minutes.</h1>
          <p>Ajoute ton texte, ta photo ou un design de créateur sénégalais. On imprime et on livre chez toi. Paiement Wave, Orange Money ou à la livraison.</p>
          <div class="cta">
            <a class="btn btn-primaire" href="#/creer/tshirt">Personnaliser maintenant</a>
            <a class="btn btn-ghost" href="#/volume">Commande en volume</a>
          </div>
          <ul class="atouts"><li>✓ Dès 1 pièce</li><li>✓ Livraison 24 h à Dakar</li><li>✓ -25 % dès 100 pièces</li></ul>
        </div>
        <div class="hero-visuel" id="hero-visuel"></div>
      </section>

      <section class="bloc">
        <h2>Comment ça marche</h2>
        <div class="etapes">
          <div class="etape"><b>1</b><h3>Choisis</h3><p>T-shirt, polo, sweat, casquette, tote bag ou mug, dans la couleur de ton choix.</p></div>
          <div class="etape"><b>2</b><h3>Personnalise</h3><p>Texte, photo, logo ou design de la marketplace. Tu vois le résultat en direct.</p></div>
          <div class="etape"><b>3</b><h3>Reçois</h3><p>Paie par Wave, Orange Money ou à la livraison. On imprime et on livre.</p></div>
        </div>
      </section>

      <section class="bloc">
        <div class="titre-bloc"><h2>Nos produits</h2><a href="#/produits">Tout voir →</a></div>
        <div class="grille-produits" id="accueil-produits"></div>
      </section>

      <section class="bloc">
        <div class="titre-bloc"><h2>Designs de créateurs</h2><a href="#/designs">Marketplace →</a></div>
        <div class="grille-designs" id="accueil-designs"></div>
      </section>

      <section class="bandeau-volume">
        <div>
          <h2>Mariage, baptême, entreprise, association, campagne ?</h2>
          <p>Tenues assorties pour ton événement : remises automatiques de 10 % (10 pièces) à 25 % (100 pièces et plus).</p>
        </div>
        <a class="btn btn-jaune" href="#/volume">Demander un devis</a>
      </section>

      <section class="bloc paiements">
        <h2>Paiement simple et sécurisé</h2>
        <div class="logos-paiement">${Object.values(CFG.paiement).map(p => `<span style="--c:${p.couleur}">${esc(p.label)}</span>`).join("")}</div>
      </section>`;

    const hv = $("#hero-visuel");
    [["tshirt", "#ffffff", "lions"], ["hoodie", "#1b1b1b", "wax"], ["tshirt", "#1f2a44", "baobab"]].forEach(([pid, c, did], i) => {
      const m = miniature(produit(pid), c, DESIGNS.find(d => d.id === did).src);
      m.style.setProperty("--i", i); hv.appendChild(m);
    });
    remplirProduits($("#accueil-produits"), PRODUITS);
    remplirDesigns($("#accueil-designs"), DESIGNS.slice(0, 6));
  }

  function remplirProduits(el, liste) {
    el.innerHTML = "";
    liste.forEach(p => {
      const a = document.createElement("a"); a.className = "carte-produit"; a.href = "#/creer/" + p.id;
      a.appendChild(miniature(p, p.couleurs[p.couleurs.length > 2 ? 2 : 0].hex));
      a.insertAdjacentHTML("beforeend", `<div class="infos"><h3>${esc(p.nom)}</h3><p>${esc(p.description)}</p>
        <div class="pied"><span class="prix">dès ${fcfa(p.prix)}</span><span class="pastilles">${p.couleurs.slice(0, 6).map(c => `<i style="background:${c.hex}"></i>`).join("")}</span></div></div>`);
      el.appendChild(a);
    });
  }
  function remplirDesigns(el, liste) {
    el.innerHTML = liste.map(d => `
      <div class="carte-design">
        <div class="img-design"><img src="${d.src}" alt="${esc(d.nom)}" loading="lazy"></div>
        <div class="infos"><h3>${esc(d.nom)}</h3><p>par ${esc(d.createur)}</p>
          <div class="pied"><span class="prix">${d.prix ? "+" + fcfa(d.prix) : "Gratuit"}</span>
          <a class="btn btn-petit" href="#/creer/tshirt?design=${d.id}">Utiliser</a></div></div>
      </div>`).join("") || `<p class="vide">Aucun design trouvé.</p>`;
  }

  // ---------- Catalogue ----------
  function vueProduits(_, q) {
    const cats = ["Tous", ...new Set(PRODUITS.map(p => p.categorie))];
    const actif = q.cat || "Tous";
    app.innerHTML = `<section class="bloc"><h1>Produits personnalisables</h1>
      <div class="filtres">${cats.map(c => `<a class="chip ${c === actif ? "on" : ""}" href="#/produits?cat=${encodeURIComponent(c)}">${esc(c)}</a>`).join("")}</div>
      <div class="grille-produits" id="liste"></div></section>`;
    remplirProduits($("#liste"), PRODUITS.filter(p => actif === "Tous" || p.categorie === actif));
  }

  // ---------- Marketplace ----------
  function vueDesigns(_, q) {
    const tags = ["Tous", ...new Set(DESIGNS.flatMap(d => d.tags))];
    app.innerHTML = `<section class="bloc"><h1>Marketplace des créateurs</h1>
      <p class="sous-titre">Des designs créés au Sénégal. Chaque vente rémunère son créateur (${Math.round(CFG.commissionCreateur * 100)} % du prix du design).</p>
      <div class="barre-recherche"><input id="recherche" type="search" placeholder="Rechercher : lion, wax, Dakar…" value="${esc(q.q || "")}"></div>
      <div class="filtres" id="tags">${tags.map(t => `<button class="chip ${t === (q.tag || "Tous") ? "on" : ""}" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}</div>
      <div class="grille-designs" id="liste"></div>
      <div class="bandeau-createur"><div><h2>Tu es graphiste ou illustrateur ?</h2><p>Publie tes designs et gagne de l'argent à chaque vente.</p></div><a class="btn btn-primaire" href="#/createurs">Devenir créateur</a></div>
      </section>`;
    let tag = q.tag || "Tous";
    const filtrer = () => {
      const s = $("#recherche").value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");
      remplirDesigns($("#liste"), DESIGNS.filter(d => (tag === "Tous" || d.tags.includes(tag)) &&
        (d.nom + " " + d.createur + " " + d.tags.join(" ")).toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").includes(s)));
    };
    $("#recherche").addEventListener("input", filtrer);
    $("#tags").addEventListener("click", e => {
      const b = e.target.closest("[data-tag]"); if (!b) return;
      tag = b.dataset.tag; $$("#tags .chip").forEach(x => x.classList.toggle("on", x === b)); filtrer();
    });
    filtrer();
  }

  // ---------- Éditeur ----------
  const POLICES = ["Arial Black", "Arial", "Impact", "Georgia", "Times New Roman", "Trebuchet MS", "Verdana", "Courier New", "Brush Script MT", "Comic Sans MS"];
  const PALETTE = ["#ffffff", "#1b1b1b", "#00853F", "#FDEF42", "#E31B23", "#1f2a44", "#f7a21b", "#1d8fd0", "#7a1f2b", "#e6d5b3", "#ff6fae", "#8e44ad"];

  async function vueCreer(params, q) {
    let p = produit(params[0]) || PRODUITS[0];
    const ligneEdit = q.ligne ? Panier.lignes().find(l => l.id === q.ligne) : null;
    if (ligneEdit) p = produit(ligneEdit.produitId) || p;

    app.innerHTML = `
      <section class="editeur">
        <div class="ed-scene">
          <div class="vues" id="vues"></div>
          <div class="toile"><canvas id="toile" aria-label="Aperçu du produit personnalisé"></canvas></div>
          <p class="astuce">Glisse pour déplacer · <b>⤡</b> taille · <b>↻</b> rotation · <b>✕</b> supprimer</p>
        </div>
        <aside class="ed-panneau">
          <div class="onglets" role="tablist">
            <button class="on" data-onglet="produit">Produit</button>
            <button data-onglet="texte">Texte</button>
            <button data-onglet="designs">Designs</button>
            <button data-onglet="importer">Photo / logo</button>
          </div>
          <div class="onglet" data-panneau="produit">
            <label class="lbl">Produit</label>
            <div class="choix-produits" id="choix-produits"></div>
            <label class="lbl">Couleur : <span id="nom-couleur"></span></label>
            <div class="nuancier" id="nuancier"></div>
          </div>
          <div class="onglet" data-panneau="texte" hidden>
            <label class="lbl" for="nouveau-texte">Ton texte</label>
            <textarea id="nouveau-texte" rows="2" placeholder="Ex. : Famille Ndiaye · Mariage 2026"></textarea>
            <button class="btn btn-primaire plein" id="ajouter-texte">+ Ajouter le texte</button>
            <p class="aide">Idées : prénom, date d'événement, nom d'entreprise, devise en wolof…</p>
          </div>
          <div class="onglet" data-panneau="designs" hidden>
            <input id="recherche-design" type="search" placeholder="Rechercher un design…">
            <div class="mini-designs" id="mini-designs"></div>
          </div>
          <div class="onglet" data-panneau="importer" hidden>
            <label class="depot" id="depot">
              <input type="file" id="fichier" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden>
              <span>📷</span><b>Choisir une image</b><small>PNG transparent conseillé · JPG, WEBP, SVG · 10 Mo max</small>
            </label>
            <p class="aide">Pour un bon rendu, utilise une image d'au moins 1500 px de large. Tu certifies avoir les droits sur l'image importée.</p>
          </div>

          <div class="props" id="props" hidden></div>

          <div class="recap">
            <label class="lbl">Tailles et quantités</label>
            <div class="tailles" id="tailles"></div>
            <div class="ligne-prix"><span>Prix unitaire</span><b id="prix-unitaire"></b></div>
            <div class="detail-prix" id="detail-prix"></div>
            <div class="ligne-prix total"><span>Total (<span id="qte-totale">1</span> pièce·s)</span><b id="prix-total"></b></div>
            <p class="aide" id="aide-remise"></p>
            <button class="btn btn-primaire plein" id="ajouter-panier">${ligneEdit ? "Mettre à jour le panier" : "Ajouter au panier"}</button>
          </div>
        </aside>
      </section>`;

    const tailles = {};
    const initTailles = prod => {
      Object.keys(tailles).forEach(k => delete tailles[k]);
      const def = prod.tailles.includes("M") ? "M" : prod.tailles[0];
      tailles[def] = 1;
    };
    if (ligneEdit) Object.assign(tailles, ligneEdit.tailles); else initTailles(p);

    const ed = new window.SamaEditeur($("#toile"), { produit: p, couleur: q.couleur, onChange: majUI });
    editeurActif = ed;

    function majVues() {
      $("#vues").innerHTML = Object.entries(ed.produit.vues).map(([k, v]) =>
        `<button class="${k === ed.vue ? "on" : ""}" data-vue="${k}">${esc(v.label)}${ed.objets[k].length ? ` <i>${ed.objets[k].length}</i>` : ""}</button>`).join("");
    }
    function majProduit() {
      $("#choix-produits").innerHTML = PRODUITS.map(x =>
        `<button class="${x.id === ed.produit.id ? "on" : ""}" data-produit="${x.id}"><span>${esc(x.nom)}</span><small>${fcfa(x.prix)}</small></button>`).join("");
      $("#nuancier").innerHTML = ed.produit.couleurs.map(c =>
        `<button class="${c.hex === ed.couleur ? "on" : ""}" data-couleur="${c.hex}" title="${esc(c.nom)}" style="background:${c.hex}"></button>`).join("");
      const c = ed.produit.couleurs.find(c => c.hex === ed.couleur);
      $("#nom-couleur").textContent = c ? c.nom : "";
    }
    function majTailles() {
      $("#tailles").innerHTML = ed.produit.tailles.map(t => `
        <div class="taille"><span>${esc(t)}</span>
          <div class="compteur"><button data-moins="${esc(t)}" aria-label="Moins">−</button>
          <input type="number" min="0" max="999" value="${tailles[t] || 0}" data-taille="${esc(t)}" aria-label="Quantité ${esc(t)}">
          <button data-plus="${esc(t)}" aria-label="Plus">+</button></div></div>`).join("");
    }
    function prix() {
      const faces = ed.facesPersonnalisees().length;
      const designs = ed.designsUtilises();
      const unitaire = ed.produit.prix + faces * CFG.prixImpressionFace + designs.reduce((s, d) => s + d.prix, 0);
      return { faces, designs, unitaire };
    }
    function majPrix() {
      const { faces, designs, unitaire } = prix();
      const qte = Object.values(tailles).reduce((a, b) => a + b, 0);
      const pct = remisePour(qte + Panier.quantite() - (ligneEdit ? Object.values(ligneEdit.tailles).reduce((a, b) => a + b, 0) : 0));
      $("#prix-unitaire").textContent = fcfa(unitaire);
      $("#detail-prix").innerHTML = [`${esc(ed.produit.nom)} : ${fcfa(ed.produit.prix)}`,
        faces ? `Impression ${faces} face${faces > 1 ? "s" : ""} : ${fcfa(faces * CFG.prixImpressionFace)}` : "",
        ...designs.map(d => `Design « ${esc(d.nom)} » : ${fcfa(d.prix)}`)].filter(Boolean).map(x => `<div>${x}</div>`).join("");
      $("#qte-totale").textContent = qte;
      const brut = unitaire * qte;
      $("#prix-total").innerHTML = pct ? `<s>${fcfa(brut)}</s> ${fcfa(brut * (1 - pct / 100))}` : fcfa(brut);
      const prochain = [...CFG.remisesVolume].reverse().find(r => r.min > qte);
      $("#aide-remise").textContent = pct ? `Remise volume de ${pct} % appliquée sur ta commande.` :
        prochain ? `Encore ${prochain.min - qte} pièce·s pour obtenir -${prochain.remise} %.` : "";
    }
    function majProps() {
      const o = ed.selectionne, el = $("#props");
      if (!o) { el.hidden = true; el.innerHTML = ""; return; }
      el.hidden = false;
      const texte = o.type === "texte";
      el.innerHTML = `
        <div class="props-titre"><b>${texte ? "Texte sélectionné" : esc(o.nom || "Image")}</b><button class="lien" data-action="deselect">Fermer</button></div>
        ${texte ? `
          <textarea data-prop="texte" rows="2">${esc(o.texte)}</textarea>
          <div class="rang"><select data-prop="police">${POLICES.map(f => `<option ${f === o.police ? "selected" : ""} style="font-family:'${f}'">${f}</option>`).join("")}</select>
            <button class="tog ${o.gras ? "on" : ""}" data-tog="gras"><b>G</b></button>
            <button class="tog ${o.italique ? "on" : ""}" data-tog="italique"><i>I</i></button></div>
          <label class="lbl">Couleur du texte</label>
          <div class="nuancier petit">${PALETTE.map(c => `<button class="${c === o.couleur ? "on" : ""}" data-prop-couleur="${c}" style="background:${c}"></button>`).join("")}<input type="color" value="${o.couleur}" data-prop="couleur" title="Autre couleur"></div>
          <label class="lbl">Contour</label>
          <div class="nuancier petit"><button class="${!o.contour ? "on" : ""} sans" data-prop-contour="">∅</button>${PALETTE.slice(0, 6).map(c => `<button class="${c === o.contour ? "on" : ""}" data-prop-contour="${c}" style="background:${c}"></button>`).join("")}</div>
        ` : ""}
        <label class="lbl">Taille <span>${Math.round(o.echelle * 100)} %</span></label>
        <input type="range" min="10" max="400" value="${Math.round(o.echelle * 100)}" data-range="echelle">
        <label class="lbl">Rotation <span>${o.rot}°</span></label>
        <input type="range" min="-180" max="180" value="${o.rot}" data-range="rot">
        <div class="actions-objet">
          <button data-action="centrer">↔ Centrer</button><button data-action="dupliquer">⧉ Dupliquer</button>
          <button data-action="avant">▲ Devant</button><button data-action="arriere">▼ Derrière</button>
          <button data-action="supprimer" class="danger">🗑 Supprimer</button>
        </div>`;
    }
    let dernierSel = null;
    function majUI() {
      majVues(); majPrix();
      // On ne reconstruit le panneau que si la sélection change (évite de perdre le focus en tapant)
      const sel = ed.selectionne;
      if ((sel && sel.id) !== dernierSel || !sel) { majProps(); dernierSel = sel && sel.id; }
      else {
        const r1 = $("[data-range=echelle]"), r2 = $("[data-range=rot]");
        if (r1 && document.activeElement !== r1) { r1.value = Math.round(sel.echelle * 100); r1.previousElementSibling.querySelector("span").textContent = r1.value + " %"; }
        if (r2 && document.activeElement !== r2) { r2.value = sel.rot; r2.previousElementSibling.querySelector("span").textContent = sel.rot + "°"; }
      }
    }
    function majDesigns(f = "") {
      const s = f.toLowerCase();
      $("#mini-designs").innerHTML = DESIGNS.filter(d => (d.nom + d.tags.join(" ") + d.createur).toLowerCase().includes(s)).map(d =>
        `<button data-design="${d.id}" title="${esc(d.nom)}"><img src="${d.src}" alt=""><span>${d.prix ? "+" + fcfa(d.prix) : "Gratuit"}</span></button>`).join("");
    }

    // Événements
    app.addEventListener("click", async function handler(e) {
      if (editeurActif !== ed) { app.removeEventListener("click", handler); return; }
      const t = e.target.closest("button, [data-onglet]"); if (!t) return;
      if (t.dataset.onglet) {
        $$(".onglets button").forEach(b => b.classList.toggle("on", b === t));
        $$(".onglet").forEach(x => (x.hidden = x.dataset.panneau !== t.dataset.onglet));
      } else if (t.dataset.vue) ed.changerVue(t.dataset.vue);
      else if (t.dataset.produit) {
        ed.changerProduit(produit(t.dataset.produit)); initTailles(ed.produit); majProduit(); majTailles(); majPrix();
        history.replaceState(null, "", "#/creer/" + ed.produit.id);
      } else if (t.dataset.couleur) { ed.changerCouleur(t.dataset.couleur); majProduit(); }
      else if (t.id === "ajouter-texte") {
        const v = $("#nouveau-texte").value.trim() || "Ton texte";
        ed.ajouterTexte(v); $("#nouveau-texte").value = "";
      } else if (t.dataset.design) {
        const d = DESIGNS.find(x => x.id === t.dataset.design);
        await ed.ajouterImage(d.src, { designId: d.id, prix: d.prix, nom: d.nom });
        toast(`« ${d.nom} » ajouté`);
      } else if (t.dataset.moins || t.dataset.plus) {
        const k = t.dataset.moins || t.dataset.plus;
        tailles[k] = Math.max(0, (tailles[k] || 0) + (t.dataset.plus ? 1 : -1));
        majTailles(); majPrix();
      } else if (t.dataset.tog) { ed.modifier({ [t.dataset.tog]: !ed.selectionne[t.dataset.tog] }); t.classList.toggle("on"); }
      else if ("propCouleur" in t.dataset) { ed.modifier({ couleur: t.dataset.propCouleur }); majProps(); }
      else if ("propContour" in t.dataset) { ed.modifier({ contour: t.dataset.propContour }); majProps(); }
      else if (t.dataset.action) {
        const a = t.dataset.action;
        if (a === "deselect") { ed.selection = null; ed.changer(); }
        if (a === "centrer") ed.centrer();
        if (a === "dupliquer") ed.dupliquer();
        if (a === "avant") ed.ordre(1);
        if (a === "arriere") ed.ordre(-1);
        if (a === "supprimer") ed.supprimer();
      } else if (t.id === "ajouter-panier") ajouterAuPanier();
    });
    app.addEventListener("input", function handler(e) {
      if (editeurActif !== ed) { app.removeEventListener("input", handler); return; }
      const t = e.target;
      if (t.dataset.prop) ed.modifier({ [t.dataset.prop]: t.value });
      else if (t.dataset.range) {
        const v = Number(t.value);
        ed.modifier(t.dataset.range === "echelle" ? { echelle: v / 100 } : { rot: v });
        t.previousElementSibling.querySelector("span").textContent = t.dataset.range === "echelle" ? v + " %" : v + "°";
      } else if (t.dataset.taille) { tailles[t.dataset.taille] = Math.max(0, Math.min(999, parseInt(t.value) || 0)); majPrix(); }
      else if (t.id === "recherche-design") majDesigns(t.value);
    });
    $("#fichier").addEventListener("change", e => {
      const f = e.target.files[0]; if (!f) return;
      if (f.size > 10 * 1024 * 1024) { toast("Image trop lourde (10 Mo max)", "erreur"); return; }
      const r = new FileReader();
      r.onload = async () => {
        const src = await reduireImage(r.result, 1600);
        await ed.ajouterImage(src, { nom: f.name.replace(/\.[^.]+$/, "") });
        toast("Image ajoutée");
      };
      r.readAsDataURL(f);
      e.target.value = "";
    });

    function ajouterAuPanier() {
      const qte = Object.values(tailles).reduce((a, b) => a + b, 0);
      if (!qte) { toast("Choisis au moins une taille et une quantité", "erreur"); return; }
      if (!ed.facesPersonnalisees().length) { toast("Ajoute un texte, un design ou une image avant de commander", "erreur"); return; }
      const { faces, designs, unitaire } = prix();
      const couleur = ed.produit.couleurs.find(c => c.hex === ed.couleur);
      const apercus = {};
      ed.facesPersonnalisees().forEach(v => (apercus[v] = ed.apercu(v, 280)));
      const ligne = {
        produitId: ed.produit.id, nom: ed.produit.nom, couleur: ed.couleur, couleurNom: couleur ? couleur.nom : "",
        tailles: Object.fromEntries(Object.entries(tailles).filter(([, n]) => n > 0)),
        prixUnitaire: unitaire, faces, designs, design: ed.exporter(), apercus
      };
      if (ligneEdit) { Panier.maj(ligneEdit.id, ligne); toast("Panier mis à jour"); location.hash = "#/panier"; }
      else {
        Panier.ajouter(ligne);
        toast("Ajouté au panier 🎉");
        afficherModale(`<h2>Ajouté au panier</h2><img class="apercu-modale" src="${Object.values(apercus)[0]}" alt="">
          <p>${esc(ligne.nom)} · ${esc(ligne.couleurNom)} · ${qte} pièce·s</p>
          <div class="cta"><a class="btn btn-ghost" href="#/creer/${ed.produit.id}" data-fermer>Créer un autre article</a><a class="btn btn-primaire" href="#/panier" data-fermer>Voir le panier</a></div>`);
      }
    }

    majProduit(); majTailles(); majDesigns(); majUI();
    if (ligneEdit) await ed.importer(ligneEdit.design);
    if (q.design) {
      const d = DESIGNS.find(x => x.id === q.design);
      if (d) { await ed.ajouterImage(d.src, { designId: d.id, prix: d.prix, nom: d.nom }); }
    }
    if (q.texte) ed.ajouterTexte(q.texte);
  }

  function reduireImage(dataUrl, max) {
    return new Promise(ok => {
      if (dataUrl.startsWith("data:image/svg")) return ok(dataUrl);
      const img = new Image();
      img.onload = () => {
        const s = Math.min(1, max / Math.max(img.width, img.height));
        if (s === 1) return ok(dataUrl);
        const c = document.createElement("canvas"); c.width = img.width * s; c.height = img.height * s;
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        ok(c.toDataURL(dataUrl.startsWith("data:image/jpeg") ? "image/jpeg" : "image/png", 0.9));
      };
      img.onerror = () => ok(dataUrl);
      img.src = dataUrl;
    });
  }

  function afficherModale(html) {
    const m = $("#modale");
    $("#modale-contenu").innerHTML = html;
    m.hidden = false;
    m.onclick = e => { if (e.target === m || e.target.closest("[data-fermer]")) m.hidden = true; };
  }

  // ---------- Panier ----------
  function vuePanier() {
    const lignes = Panier.lignes();
    if (!lignes.length) {
      app.innerHTML = `<section class="bloc centre"><h1>Ton panier est vide</h1><p>Crée ton premier article personnalisé en quelques clics.</p>
        <a class="btn btn-primaire" href="#/creer/tshirt">Commencer</a></section>`;
      return;
    }
    const t = Panier.totaux();
    app.innerHTML = `<section class="bloc"><h1>Mon panier</h1>
      <div class="panier">
        <div class="lignes">${lignes.map(l => {
          const qte = Object.values(l.tailles).reduce((a, b) => a + b, 0);
          return `<article class="ligne">
            <div class="apercus">${Object.values(l.apercus).map(src => `<img src="${src}" alt="">`).join("")}</div>
            <div class="desc"><h3>${esc(l.nom)}</h3><p>${esc(l.couleurNom)} · ${l.faces} face${l.faces > 1 ? "s" : ""} imprimée${l.faces > 1 ? "s" : ""}</p>
              <p class="tailles-ligne">${Object.entries(l.tailles).map(([k, n]) => `<span>${esc(k)} × ${n}</span>`).join("")}</p>
              <div class="liens"><a href="#/creer/${l.produitId}?ligne=${l.id}">Modifier</a><button class="lien danger" data-retirer="${l.id}">Retirer</button></div></div>
            <div class="montant"><small>${fcfa(l.prixUnitaire)} × ${qte}</small><b>${fcfa(l.prixUnitaire * qte)}</b></div>
          </article>`; }).join("")}</div>
        <aside class="resume">
          <h2>Récapitulatif</h2>
          <div class="ligne-prix"><span>Sous-total (${t.qteTotale} pièces)</span><b>${fcfa(t.sousTotal)}</b></div>
          ${t.pct ? `<div class="ligne-prix remise"><span>Remise volume -${t.pct} %</span><b>-${fcfa(t.remise)}</b></div>` : ""}
          <div class="ligne-prix"><span>Livraison</span><span>calculée à l'étape suivante</span></div>
          <div class="ligne-prix total"><span>Total</span><b>${fcfa(t.sousTotal - t.remise)}</b></div>
          <a class="btn btn-primaire plein" href="#/commande">Commander</a>
          <a class="btn btn-ghost plein" href="#/produits">Continuer mes achats</a>
        </aside>
      </div></section>`;
    app.onclick = e => {
      const b = e.target.closest("[data-retirer]");
      if (b) { Panier.retirer(b.dataset.retirer); vuePanier(); toast("Article retiré"); }
    };
  }

  // ---------- Commande ----------
  function vueCommande() {
    app.onclick = null;
    if (!Panier.lignes().length) { location.hash = "#/panier"; return; }
    const client = local.get("sama_client", {});
    app.innerHTML = `<section class="bloc"><h1>Finaliser ma commande</h1>
      <form class="panier" id="form-commande">
        <div class="lignes">
          <fieldset><legend>Mes coordonnées</legend>
            <label>Nom complet<input name="nom" required autocomplete="name" value="${esc(client.nom)}"></label>
            <label>Téléphone (WhatsApp de préférence)<input name="telephone" required inputmode="tel" pattern="[0-9 +]{9,16}" placeholder="77 123 45 67" value="${esc(client.telephone)}"></label>
            <label>E-mail (facultatif)<input name="email" type="email" autocomplete="email" value="${esc(client.email)}"></label>
          </fieldset>
          <fieldset><legend>Livraison</legend>
            ${CFG.livraison.map((z, i) => `<label class="radio"><input type="radio" name="zone" value="${z.id}" ${(client.zone ? client.zone === z.id : i === 0) ? "checked" : ""}>
              <span><b>${esc(z.label)}</b><small>${z.prix ? fcfa(z.prix) : "Gratuit"} · ${esc(z.delai)}</small></span></label>`).join("")}
            <label>Quartier / adresse précise<input name="adresse" required placeholder="Ex. : Sacré-Cœur 3, villa 1234, près de la pharmacie" value="${esc(client.adresse)}"></label>
            <label>Instructions (facultatif)<textarea name="note" rows="2" placeholder="Date souhaitée, repère, etc."></textarea></label>
          </fieldset>
          <fieldset><legend>Paiement</legend>
            ${Object.entries(CFG.paiement).map(([k, p], i) => `<label class="radio paie" style="--c:${p.couleur}"><input type="radio" name="paiement" value="${k}" ${i === 0 ? "checked" : ""}>
              <span><b>${esc(p.label)}</b><small>${k === "livraison" ? "Tu paies en espèces ou par mobile money à la réception" : "Instructions de paiement après validation"}</small></span></label>`).join("")}
          </fieldset>
        </div>
        <aside class="resume"><div id="resume-commande"></div>
          <button class="btn btn-primaire plein" type="submit">Valider la commande</button>
          <p class="aide">Production en 48 à 72 h après confirmation. Tu recevras un aperçu sur WhatsApp avant impression.</p></aside>
      </form></section>`;
    const form = $("#form-commande");
    const majResume = () => {
      const t = Panier.totaux(form.zone.value);
      $("#resume-commande").innerHTML = `<h2>Ma commande</h2>
        ${Panier.lignes().map(l => `<div class="ligne-prix"><span>${esc(l.nom)} × ${Object.values(l.tailles).reduce((a, b) => a + b, 0)}</span><span>${fcfa(l.prixUnitaire * Object.values(l.tailles).reduce((a, b) => a + b, 0))}</span></div>`).join("")}
        ${t.pct ? `<div class="ligne-prix remise"><span>Remise volume -${t.pct} %</span><b>-${fcfa(t.remise)}</b></div>` : ""}
        <div class="ligne-prix"><span>Livraison</span><span>${t.livraison ? fcfa(t.livraison) : "Gratuit"}</span></div>
        <div class="ligne-prix total"><span>Total à payer</span><b>${fcfa(t.total)}</b></div>`;
    };
    form.addEventListener("change", majResume); majResume();
    form.addEventListener("submit", async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      local.set("sama_client", { nom: f.nom, telephone: f.telephone, email: f.email, zone: f.zone, adresse: f.adresse });
      const btn = form.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Envoi…";
      const t = Panier.totaux(f.zone);
      const zone = CFG.livraison.find(z => z.id === f.zone);
      const cmd = await Commandes.creer({
        client: { nom: f.nom, telephone: f.telephone, email: f.email },
        livraison: { zone: zone.label, adresse: f.adresse, note: f.note, prix: t.livraison },
        paiement: f.paiement, lignes: Panier.lignes(), totaux: t
      });
      sessionStorageSet("sama_derniere", cmd);
      Panier.vider();
      location.hash = "#/merci/" + cmd.id;
    });
  }
  function sessionStorageSet(k, v) { try { sessionStorage.setItem(k, JSON.stringify({ ...v, lignes: v.lignes.map(l => ({ ...l, design: undefined })) })); } catch {} }
  function sessionStorageGet(k) { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }

  function messageWhatsApp(c) {
    return [`Bonjour ${CFG.nom} 👋`, `Commande *${c.id}*`, ...c.lignes.map(l => `• ${l.nom} (${l.couleurNom}) : ${Object.entries(l.tailles).map(([k, n]) => `${k}×${n}`).join(", ")}`),
      `Livraison : ${c.livraison.zone} — ${c.livraison.adresse}`, `Paiement : ${CFG.paiement[c.paiement].label}`, `Total : ${fcfa(c.totaux.total)}`, `Nom : ${c.client.nom} · ${c.client.telephone}`].join("\n");
  }

  function vueMerci(params) {
    const id = params[0];
    const c = sessionStorageGet("sama_derniere") || Commandes.locale(id);
    if (!c || c.id !== id) { app.innerHTML = `<section class="bloc centre"><h1>Commande ${esc(id)}</h1><p>Merci ! Suis ta commande depuis la page <a href="#/suivi/${esc(id)}">Suivi</a>.</p></section>`; return; }
    const p = CFG.paiement[c.paiement];
    app.innerHTML = `<section class="bloc centre merci">
      <div class="coche">✓</div>
      <h1>Merci ${esc(c.client.nom.split(" ")[0])}, commande reçue !</h1>
      <p>Numéro de commande : <b class="code">${esc(c.id)}</b></p>
      ${c.paiement === "livraison" ? `<div class="encart"><h2>Paiement à la livraison</h2><p>Prépare <b>${fcfa(c.totaux.total)}</b> en espèces ou par mobile money pour le livreur.</p></div>`
        : `<div class="encart" style="--c:${p.couleur}"><h2>Payer avec ${esc(p.label)}</h2>
          <ol><li>Ouvre ton application ${esc(p.label)}.</li><li>Envoie <b>${fcfa(c.totaux.total)}</b> au <b>${esc(p.numero)}</b>.</li><li>Mets la référence <b>${esc(c.id)}</b> en commentaire.</li><li>Envoie-nous la capture sur WhatsApp.</li></ol></div>`}
      <div class="cta"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${lienWhatsApp(messageWhatsApp(c))}">Confirmer sur WhatsApp</a>
      <a class="btn btn-ghost" href="#/suivi/${esc(c.id)}">Suivre ma commande</a></div>
    </section>`;
  }

  async function vueSuivi(params) {
    app.innerHTML = `<section class="bloc centre"><h1>Suivre ma commande</h1>
      <form id="form-suivi" class="suivi"><input name="id" placeholder="Ex. : SP-K3X9QA" value="${esc(params[0] || "")}" required><button class="btn btn-primaire">Rechercher</button></form>
      <div id="resultat"></div></section>`;
    const chercher = async id => {
      let c = null;
      try { const r = await fetch("/api/commandes/" + encodeURIComponent(id)); if (r.ok) c = await r.json(); } catch {}
      c = c || Commandes.locale(id);
      const etapes = ["En attente de paiement", "Payée", "En production", "Expédiée", "Livrée"];
      $("#resultat").innerHTML = !c ? `<p class="vide">Aucune commande trouvée pour « ${esc(id)} ».</p>` :
        `<ol class="frise">${etapes.map((e, i) => `<li class="${i <= etapes.indexOf(c.statut) ? "fait" : ""}">${e}</li>`).join("")}</ol>
         ${c.statut === "Annulée" ? `<p class="vide">Cette commande a été annulée.</p>` : ""}
         <p>Commande du ${new Date(c.date).toLocaleDateString("fr-FR")} · Total ${fcfa(c.totaux.total)}</p>`;
    };
    $("#form-suivi").addEventListener("submit", e => { e.preventDefault(); chercher(e.target.id.value.trim()); });
    if (params[0]) chercher(params[0]);
  }

  // ---------- Commandes en volume ----------
  function vueVolume() {
    app.onclick = null;
    app.innerHTML = `<section class="bloc"><h1>Commandes en volume</h1>
      <p class="sous-titre">Entreprises, associations, mariages, baptêmes, dahiras, écoles, clubs de sport, campagnes : tenues assorties à prix dégressif.</p>
      <div class="grille-remises">${[...CFG.remisesVolume].reverse().map(r => `<div><b>-${r.remise} %</b><span>dès ${r.min} pièces</span></div>`).join("")}</div>
      <div class="panier">
        <div class="lignes">
          <fieldset><legend>Simulateur de prix</legend>
            <div class="rang"><label>Produit<select id="sim-produit">${PRODUITS.map(p => `<option value="${p.id}">${esc(p.nom)}</option>`).join("")}</select></label>
            <label>Quantité<input id="sim-qte" type="number" min="1" value="50"></label>
            <label>Faces imprimées<select id="sim-faces"><option value="1">1 face</option><option value="2">2 faces</option></select></label></div>
            <div class="sim-resultat" id="sim-resultat"></div>
          </fieldset>
          <form id="form-devis"><fieldset><legend>Demande de devis gratuite</legend>
            <div class="rang"><label>Nom / organisation<input name="organisation" required></label><label>Téléphone<input name="telephone" required inputmode="tel"></label></div>
            <div class="rang"><label>Type d'événement<select name="type"><option>Entreprise / uniforme</option><option>Mariage</option><option>Baptême</option><option>Association / dahira</option><option>École / université</option><option>Club de sport</option><option>Campagne / événement</option><option>Autre</option></select></label>
            <label>Date souhaitée<input name="date" type="date"></label></div>
            <label>Détails (produits, couleurs, tailles, logo…)<textarea name="details" rows="3" required></textarea></label>
            <button class="btn btn-primaire">Envoyer la demande</button>
          </fieldset></form>
        </div>
        <aside class="resume"><h2>Pourquoi nous ?</h2><ul class="liste-check"><li>Maquette offerte avant production</li><li>Mélange des tailles sans surcoût</li><li>Broderie ou impression selon le support</li><li>Livraison groupée partout au Sénégal</li><li>Facture pour les entreprises</li></ul>
          <a class="btn btn-whatsapp plein" target="_blank" rel="noopener" href="${lienWhatsApp("Bonjour, je souhaite un devis pour une commande en volume.")}">Discuter sur WhatsApp</a></aside>
      </div></section>`;
    const sim = () => {
      const p = produit($("#sim-produit").value), q = Math.max(1, parseInt($("#sim-qte").value) || 1), f = +$("#sim-faces").value;
      const u = p.prix + f * CFG.prixImpressionFace, pct = remisePour(q), total = u * q * (1 - pct / 100);
      $("#sim-resultat").innerHTML = `<div><span>Prix unitaire</span><b>${fcfa(u * (1 - pct / 100))}</b></div><div><span>Remise</span><b>${pct ? "-" + pct + " %" : "—"}</b></div><div><span>Total estimé</span><b>${fcfa(total)}</b></div>`;
    };
    $$("#sim-produit, #sim-qte, #sim-faces").forEach(x => x.addEventListener("input", sim)); sim();
    $("#form-devis").addEventListener("submit", async e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      d.simulation = { produit: $("#sim-produit").value, quantite: $("#sim-qte").value, faces: $("#sim-faces").value };
      const r = await Devis.envoyer(d);
      e.target.reset();
      afficherModale(`<h2>Demande envoyée ✓</h2><p>Référence <b>${esc(r.id)}</b>. Nous te recontactons sous 24 h.</p>
        <div class="cta"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${lienWhatsApp(`Bonjour, je viens d'envoyer la demande de devis ${r.id} (${d.type}).`)}">Accélérer sur WhatsApp</a></div>`);
    });
  }

  // ---------- Espace créateurs ----------
  function vueCreateurs() {
    app.onclick = null;
    app.innerHTML = `<section class="bloc"><h1>Deviens créateur SamaPrint</h1>
      <p class="sous-titre">Publie tes designs. Les clients les impriment sur nos produits, et tu touches ${Math.round(CFG.commissionCreateur * 100)} % du prix du design à chaque vente, versés par Wave ou Orange Money.</p>
      <div class="etapes"><div class="etape"><b>1</b><h3>Envoie</h3><p>PNG transparent, 3000 px minimum.</p></div><div class="etape"><b>2</b><h3>Validation</h3><p>Notre équipe vérifie la qualité et les droits sous 48 h.</p></div><div class="etape"><b>3</b><h3>Gagne</h3><p>Ton design est en vente, tu es payé chaque mois.</p></div></div>
      <form id="form-createur" class="panier"><div class="lignes"><fieldset><legend>Proposer un design</legend>
        <div class="rang"><label>Nom d'artiste<input name="artiste" required></label><label>Téléphone Wave / OM<input name="telephone" required inputmode="tel"></label></div>
        <div class="rang"><label>Titre du design<input name="titre" required></label><label>Prix du design (FCFA)<select name="prix"><option>500</option><option selected>1000</option><option>1500</option><option>2000</option><option>3000</option></select></label></div>
        <label>Mots-clés<input name="tags" placeholder="wax, lion, Dakar, mariage…"></label>
        <label class="depot"><input type="file" name="fichier" accept="image/png,image/svg+xml" required hidden><span>🎨</span><b id="nom-fichier">Choisir le fichier</b><small>PNG ou SVG</small></label>
        <label class="radio"><input type="checkbox" name="droits" required><span>Je certifie être l'auteur de ce design et accepte les conditions créateurs.</span></label>
        <button class="btn btn-primaire">Envoyer pour validation</button>
      </fieldset></div>
      <aside class="resume"><h2>Exemple de gains</h2><p>Design à 1 500 FCFA vendu 200 fois :</p><p class="gros">${fcfa(1500 * 200 * CFG.commissionCreateur)}</p><p class="aide">pour toi, sans rien produire ni livrer.</p></aside></form>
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
        const res = await DesignsCreateurs.proposer(d);
        form.reset(); $("#nom-fichier").textContent = "Choisir le fichier";
        afficherModale(`<h2>Design envoyé ✓</h2><p>Référence <b>${esc(res.id)}</b>. Réponse sous 48 h sur ton téléphone.</p>`);
      };
      r.readAsDataURL(f);
    });
  }

  // ---------- Démarrage ----------
  $("#burger").addEventListener("click", () => $("#menu").classList.toggle("ouvert"));
  $("#annee").textContent = new Date().getFullYear();
  $("#lien-wa").href = lienWhatsApp("Bonjour SamaPrint, j'ai une question.");
  majBadge();
  routeur();
})();
