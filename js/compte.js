// Pages « grandes plateformes » : fiche design, compte client/créateur, boutiques, aide.
(function () {
  const U = window.SamaUI, S = window.Sama;
  const { $, $$, esc, ico, fcfa, toast, miniature, produit, PRODUITS, DESIGNS, CFG, routes, lienWhatsApp } = U;
  const app = $("#app");
  const etoiles = n => [1, 2, 3, 4, 5].map(i => `<span class="et ${i <= Math.round(n) ? "on" : ""}">${ico("etoile")}</span>`).join("");
  const urlPage = h => location.href.split("#")[0] + h;

  // ================================================================ FICHE DESIGN
  routes.design = async (params, q) => {
    const d = DESIGNS.find(x => x.id === params[0]);
    if (!d) { app.innerHTML = `<section class="bloc centre"><h1>Design introuvable</h1><a class="btn btn-primaire" href="#/designs">Voir la marketplace</a></section>`; return; }
    const look = (window.SAMA_LOOKBOOK || []).find(l => l.design === d.id);
    let p = produit((q && q.produit && PRODUITS.some(x => x.id === q.produit)) ? q.produit : "tshirt"), couleur = (q && /^#[0-9a-f]{6}$/i.test(q.couleur || "") && q.couleur) || d.vitrine || U.VITRINE[d.id] || "#ffffff";
    if (!p.couleurs.some(c => c.hex === couleur)) couleur = p.couleurs[0].hex;
    const tailles = {};
    // Emplacement du design : mode, décalage vertical, taille, face
    const pl = { mode: "centre", decalage: 0, taille: 1, face: "front" };
    const maillot = { nom: "", numero: "" };
    const avecMaillot = () => !!(p.vues.back && (maillot.nom || maillot.numero));
    const PLACEMENTS_TEXTILE = [["centre", "Centré"], ["haut", "Haut poitrine"], ["coeur", "Cœur"], ["grand", "Grand format (toute la zone)"]];
    const PLACEMENTS_OBJET = [["centre", "Centré"], ["grand", "Pleine surface"]];
    const prixUnit = () => p.prix + CFG.prixImpressionFace + (d.prix || 0) + (avecMaillot() ? CFG.prixImpressionFace : 0);
    const createurLien = d.boutique ? `<a href="#/boutique/${esc(d.boutique)}">${esc(d.createur)}</a>` : esc(d.createur);
    const lien = (d.fichier || d.local) && location.protocol === "https:" ? location.origin + "/design/" + d.id : urlPage("#/design/" + d.id);

    app.innerHTML = `<section class="fiche">
      <div class="fiche-visuel"><div class="fiche-scene" id="scene"></div>
        ${look ? `<figure class="fiche-porte"><img src="${look.src}" alt="${esc(d.nom)} porté" loading="lazy"><figcaption>Porté à Dakar · ${esc(look.lieu)}</figcaption></figure>` : ""}
        <div class="fiche-autres" id="autres" aria-label="Disponible sur"></div></div>
      <div class="fiche-infos">
        <p class="fil"><a href="#/designs">Marketplace</a> › ${esc(d.tags?.[0] || "Design")}</p>
        <h1>${esc(d.nom)}</h1>
        <p class="par">par ${createurLien} <span id="note-design"></span></p>
        <p class="fiche-prix"><b id="prix">${fcfa(prixUnit())}</b> <small>impression incluse</small></p>
        <p class="calcul-prix" id="calcul-fiche"></p>
        <h3 class="volet-titre">Produit : <span id="nom-produit">${esc(p.nom)}</span></h3>
        <div class="fiche-produits" id="choix"></div>
        <h3 class="volet-titre">Couleur : <span id="nom-couleur"></span></h3>
        <div class="nuancier" id="couleurs"></div>
        <h3 class="volet-titre">Emplacement : <span id="nom-placement">Centré</span></h3>
        <div class="placement" id="placement"></div>
        <div class="reglages-placement">
          <button class="btn btn-secondaire" data-regle="monter">${ico("fleche")} Monter</button>
          <button class="btn btn-secondaire" data-regle="descendre">${ico("fleche")} Descendre</button>
          <button class="btn btn-secondaire" data-regle="moins">− Plus petit</button>
          <button class="btn btn-secondaire" data-regle="plus">+ Plus grand</button>
        </div>
        <details class="maillot" id="bloc-maillot">
          <summary>${ico("ballon")} Nom et numéro au dos, style maillot <small>+${fcfa(CFG.prixImpressionFace)}</small></summary>
          <div class="maillot-champs">
            <label>Nom<input id="m-nom" maxlength="14" placeholder="DIOP" autocomplete="off"></label>
            <label>Numéro<input id="m-num" inputmode="numeric" maxlength="2" placeholder="10" autocomplete="off"></label>
          </div>
          <div class="maillot-apercu" id="m-apercu"></div>
          <p class="aide-maillot">Une équipe entière avec un nom par personne ? <a href="#/volume">Demande un devis groupé</a>, c'est moins cher.</p>
        </details>
        <h3 class="volet-titre"><span id="libelle-taille">Taille</span> <button class="lien" id="guide">Guide des tailles</button></h3>
        <div class="fiche-tailles" id="tailles"></div>
        <div class="fiche-actions">
          <button class="btn btn-primaire btn-grand" id="ajouter">${ico("panier")} Ajouter au panier</button>
          <button class="ic grand coeur-fiche ${S.Favoris.a(d.id) ? "on" : ""}" data-fav="${d.id}" aria-label="Favori">${ico("coeur")}</button>
        </div>
        <a class="btn btn-secondaire plein" id="perso" href="#">${ico("pinceau")} Personnaliser (ajouter un prénom, une date…)</a>
        <ul class="garanties"><li>${ico("camion")} Livré en 24 h à Dakar, 2 à 4 jours en régions</li><li>${ico("telephone")} Paiement sécurisé par Wave</li><li>${ico("bouclier")} Aperçu validé avec toi sur WhatsApp avant impression</li></ul>
        <div class="partage"><span>Partager :</span>
          <a class="ic" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`${d.nom} sur ${CFG.nom} : ${lien}`)}" aria-label="Partager sur WhatsApp">${ico("whatsapp")}</a>
          <a class="ic" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(lien)}" aria-label="Partager sur Facebook"><b>f</b></a>
          <button class="ic" id="copier" aria-label="Copier le lien">${ico("lien")}</button></div>
      </div></section>
      <section class="bloc" id="bloc-avis"></section>
      <section class="bloc"><h2>Vous aimerez aussi</h2><div class="grille-designs defile" id="similaires"></div></section>`;

    // Construit l'article complet (design + nom/numéro au dos) dans un éditeur hors écran
    async function construire() {
      const cv = document.createElement("canvas");
      const ed = new window.SamaEditeur(cv, { produit: p, couleur });
      const face = p.vues[pl.face] ? pl.face : "front";
      ed.vue = face;
      await ed.ajouterImage(d.src, { designId: d.id, prix: d.prix, nom: d.nom, placement: pl });
      if (avecMaillot()) {
        await window.SamaEditeur.chargerPolice("Anton");
        ed.vue = "back";
        const z = ed.zoneStd;
        let bas = z.y + z.h * 0.05;
        if (maillot.nom) {
          const o = ed.ajouterTexte(maillot.nom, { police: "Anton", taille: 60, espacement: 4, courbe: 10, y: 1 });
          o.echelle = Math.min((z.w * 0.86) / o.w, (z.h * 0.13) / o.h);
          o.y = bas + (o.h * o.echelle) / 2; bas = o.y + (o.h * o.echelle) / 2 + z.h * 0.03;
        }
        if (maillot.numero) {
          const o = ed.ajouterTexte(maillot.numero, { police: "Anton", taille: 200, y: 1 });
          o.echelle = Math.min((z.w * 0.7) / o.w, (z.h * 0.4) / o.h);
          o.y = bas + (o.h * o.echelle) / 2;
        }
      }
      ed.selection = null;
      return ed;
    }
    let minuterie;
    function apercuMaillot() {
      clearTimeout(minuterie);
      const box = $("#m-apercu"); if (!box) return;
      if (!avecMaillot()) { box.innerHTML = ""; return; }
      minuterie = setTimeout(async () => {
        const ed = await construire();
        await window.SamaEditeur.chargerMockup(p.id, "back").catch(() => {});
        box.innerHTML = `<img src="${ed.apercu("back", 360)}" alt="Aperçu du dos">`;
      }, 250);
    }
    const scene = $("#scene");
    function dessiner() {
      if (!p.vues[pl.face]) pl.face = "front";
      scene.innerHTML = ""; scene.appendChild(miniature(p, couleur, d.src, pl.face, 640, pl));
      const textile = p.categorie === "Vêtements";
      if (!textile && !["centre", "grand"].includes(pl.mode)) Object.assign(pl, { mode: "centre", decalage: 0, taille: 1 });
      $("#libelle-taille").textContent = p.libelleTaille || "Taille";
      $("#guide").hidden = !textile;
      const options = [...(textile ? PLACEMENTS_TEXTILE : PLACEMENTS_OBJET), ...(p.vues.back ? [["dos", p.vues.back.label || "Dos"]] : [])];
      const actif = pl.face === "back" ? "dos" : pl.mode;
      $("#placement").innerHTML = options.map(([k, l]) => `<button class="chip ${k === actif ? "on" : ""}" data-place="${k}">${esc(l)}</button>`).join("");
      $("#nom-placement").textContent = (options.find(o => o[0] === actif) || options[0])[1];
      $("#bloc-maillot").hidden = !p.vues.back;
      apercuMaillot();
      $("#prix").textContent = fcfa(prixUnit());
      $("#calcul-fiche").textContent = U.detailPrix(p.nom, p.prix, 1 + (avecMaillot() ? 1 : 0), d.prix ? [{ prix: d.prix }] : []);
      $("#nom-produit").textContent = p.nom;
      $("#choix").innerHTML = ""; $$("#choix button").forEach(b => b.remove());
      PRODUITS.forEach(x => {
        const b = document.createElement("button"); b.className = x.id === p.id ? "on" : ""; b.dataset.produit = x.id;
        b.appendChild(miniature(x, x.couleurs.some(c => c.hex === couleur) ? couleur : x.couleurs[0].hex, d.src, "front", 120));
        b.insertAdjacentHTML("beforeend", `<span>${esc(x.nom)}</span>`); $("#choix").appendChild(b);
      });
      $("#couleurs").innerHTML = p.couleurs.map(c => `<button class="${c.hex === couleur ? "on" : ""}" data-couleur="${c.hex}" style="--c:${c.hex}" title="${esc(c.nom)}" aria-label="${esc(c.nom)}"></button>`).join("");
      $("#nom-couleur").textContent = (p.couleurs.find(c => c.hex === couleur) || {}).nom || "";
      $("#tailles").innerHTML = p.tailles.map(t => `<button class="${tailles[t] ? "on" : ""}" data-taille="${esc(t)}">${esc(t)}${tailles[t] > 1 ? ` <i>×${tailles[t]}</i>` : ""}</button>`).join("");
      $("#perso").href = `#/creer/${p.id}?design=${d.id}&couleur=${encodeURIComponent(couleur)}`;
    }
    // « Disponible sur » : le design sur chaque produit, comme Redbubble
    $("#autres").innerHTML = "";
    dessiner();
    app.onclick = async e => {
      const t = e.target.closest("button, a"); if (!t) return;
      if (t.dataset.produit) { p = produit(t.dataset.produit); if (!p.couleurs.some(c => c.hex === couleur)) couleur = p.couleurs[0].hex; Object.keys(tailles).forEach(k => delete tailles[k]); dessiner(); }
      else if (t.dataset.couleur) { couleur = t.dataset.couleur; dessiner(); }
      else if (t.dataset.place) {
        const k = t.dataset.place;
        if (k === "dos" && avecMaillot()) { toast("Le dos est réservé au nom et au numéro : le design reste devant"); return; }
        if (k === "dos") Object.assign(pl, { face: "back", mode: "haut", decalage: 0.04, taille: 1.2 });
        else Object.assign(pl, { face: "front", mode: k, decalage: 0, taille: 1 });
        dessiner();
      }
      else if (t.dataset.regle) {
        const r = t.dataset.regle;
        if (r === "monter") pl.decalage = Math.max(-0.6, pl.decalage - 0.04);
        if (r === "descendre") pl.decalage = Math.min(0.6, pl.decalage + 0.04);
        if (r === "moins") pl.taille = Math.max(0.4, +(pl.taille - 0.1).toFixed(2));
        if (r === "plus") pl.taille = Math.min(1.25, +(pl.taille + 0.1).toFixed(2));
        dessiner();
      }
      else if (t.dataset.taille) { const k = t.dataset.taille; tailles[k] = (tailles[k] || 0) + 1; if (tailles[k] > 5) delete tailles[k]; dessiner(); }
      else if (t.id === "guide") guideTailles();
      else if (t.id === "copier") { try { await navigator.clipboard.writeText(lien); toast("Lien copié"); } catch { toast(lien); } }
      else if (t.id === "ajouter") ajouter();
    };
    app.oninput = e => {
      if (e.target.id === "m-nom") { maillot.nom = e.target.value.toUpperCase().replace(/[^A-ZÀ-Ÿ' .-]/g, "").slice(0, 14); e.target.value = maillot.nom; }
      else if (e.target.id === "m-num") { maillot.numero = e.target.value.replace(/\D/g, "").slice(0, 2); e.target.value = maillot.numero; }
      else return;
      if (avecMaillot() && pl.face === "back") Object.assign(pl, { face: "front", mode: "centre", decalage: 0, taille: 1 });
      dessiner();
    };
    async function ajouter() {
      if (!Object.keys(tailles).length) { if (p.tailles.length === 1) tailles[p.tailles[0]] = 1; else { toast("Choisis ta taille", "erreur"); $("#tailles").scrollIntoView({ block: "center", behavior: "smooth" }); return; } }
      const ed = await construire();
      const face = p.vues[pl.face] ? pl.face : "front";
      const faces = avecMaillot() ? ["front", "back"] : [face];
      for (const v of faces) await window.SamaEditeur.chargerMockup(p.id, v).catch(() => {});
      const qte = U.somme(tailles), c = p.couleurs.find(x => x.hex === couleur);
      S.Panier.ajouter({ produitId: p.id, nom: p.nom, couleur, couleurNom: c ? c.nom : "", tailles: { ...tailles }, prixUnitaire: prixUnit(), faces: faces.length,
        designs: d.prix ? [{ id: d.id, nom: d.nom, prix: d.prix }] : [], design: ed.exporter(), apercus: Object.fromEntries(faces.map(v => [v, ed.apercu(v, 300)])) });
      U.afficherModale(`<div class="modale-ok">${ico("check")}</div><h2>Ajouté au panier</h2><p>${esc(d.nom)} · ${esc(p.nom)} · ${qte} pièce${qte > 1 ? "s" : ""}</p>
        <div class="cta colonne"><a class="btn btn-primaire" href="#/panier" data-fermer>Voir le panier</a><button class="btn btn-secondaire" data-fermer>Continuer mes achats</button></div>`);
    }
    // Avis vérifiés
    S.Avis.liste(d.id).then(r => {
      if (r.nombre) $("#note-design").innerHTML = `· <span class="note">${etoiles(r.moyenne)} ${r.moyenne}/5 (${r.nombre})</span>`;
      $("#bloc-avis").innerHTML = `<h2>Avis clients</h2>` + (r.nombre ? `<p class="note grande">${etoiles(r.moyenne)} <b>${r.moyenne}/5</b> · ${r.nombre} avis vérifié${r.nombre > 1 ? "s" : ""}</p><div class="liste-avis">${r.avis.map(a => `<article><div>${etoiles(a.note)}</div><p>${esc(a.texte)}</p><small>${esc(a.nom)} · ${new Date(a.date).toLocaleDateString("fr-FR")} · achat vérifié</small></article>`).join("")}</div>`
        : `<p class="doux">Pas encore d'avis sur ce design. Les avis sont réservés aux clients qui ont reçu leur commande.</p>`);
    });
    const sim = DESIGNS.filter(x => !x.archive && x.id !== d.id && x.tags?.some(t => d.tags?.includes(t))).slice(0, 8);
    U.remplirDesigns($("#similaires"), sim.length ? sim : DESIGNS.filter(x => !x.archive && x.id !== d.id).slice(0, 8));
  };

  function guideTailles() {
    U.afficherModale(`<h2>Guide des tailles</h2><p class="doux">Mesures du vêtement à plat, en cm (± 2 cm). Compare avec un t-shirt que tu portes.</p>
      <div class="scroll"><table class="tableau"><thead><tr><th>Taille</th><th>Largeur</th><th>Longueur</th></tr></thead><tbody>
      ${[["XS", 45, 67], ["S", 48, 70], ["M", 51, 72], ["L", 54, 74], ["XL", 57, 76], ["XXL", 60, 78], ["3XL", 63, 80]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}
      </tbody></table></div><p class="aide">Coupe unisexe. Entre deux tailles ? Prends la plus grande. Sweat : +2 cm. T-shirt femme : coupe ajustée, prends ta taille habituelle.</p>`);
  }
  U.guideTailles = guideTailles;

  // ================================================================ COMPTE
  routes.compte = async (params) => {
    if (!S.Compte.connecte()) return afficherConnexion(params[0] === "inscription");
    app.innerHTML = `<section class="bloc"><div class="chargement-page">${ico("utilisateur", "grand")}</div></section>`;
    let r;
    try { r = await S.Compte.moi(); } catch (e) { if (e.horsLigne) return afficherConnexion(false, "Les comptes sont disponibles sur le site en ligne."); if (e.status === 401) return afficherConnexion(); app.innerHTML = `<section class="bloc centre"><p class="vide">${esc(e.message)}</p></section>`; return; }
    const c = r.compte, onglet = params[0] || "commandes", createur = c.role === "createur";
    const onglets = [["commandes", "Commandes"], ["favoris", "Favoris"], ["creations", "Mes créations"], ...(createur ? [["createur", "Ma boutique"]] : [])];
    app.innerHTML = `<section class="bloc compte">
      <div class="compte-tete"><div class="avatar">${esc(c.nom.charAt(0).toUpperCase())}</div><div><h1>Bonjour ${esc(c.nom.split(" ")[0])}</h1><p class="doux">${esc(c.telephone)}${createur ? " · Créateur" : ""}</p></div>
        <button class="btn btn-secondaire" id="deco">Se déconnecter</button></div>
      <nav class="filtres">${onglets.map(([k, v]) => `<a class="chip ${k === onglet ? "on" : ""}" href="#/compte/${k}">${v}</a>`).join("")}</nav>
      <div id="contenu-compte"></div></section>`;
    $("#deco").onclick = async () => { await S.Compte.deconnecter(); location.hash = "#/"; toast("À bientôt !"); };
    const el = $("#contenu-compte");

    if (onglet === "commandes") {
      el.innerHTML = r.commandes.length ? `<div class="lignes">${r.commandes.map(o => `<article class="ligne">
          <div class="apercus">${o.lignes.flatMap(l => Object.values(l.apercus || {})).slice(0, 2).map(s => `<img src="${s}" alt="">`).join("")}</div>
          <div class="desc"><h3>Commande ${esc(o.id)}</h3><p>${new Date(o.date).toLocaleDateString("fr-FR")} · ${o.lignes.map(l => esc(l.nom)).join(", ")}</p><span class="statut s-${esc(o.statut.split(" ")[0].toLowerCase())}">${esc(o.statut)}</span></div>
          <div class="montant"><b>${fcfa(o.totaux.total)}</b><a href="#/suivi/${esc(o.id)}">Suivre ${ico("fleche")}</a></div></article>`).join("")}</div>`
        : `<p class="vide">Aucune commande pour l'instant.</p><div class="cta" style="justify-content:center"><a class="btn btn-primaire" href="#/designs">Découvrir les designs</a></div>`;
    }
    if (onglet === "favoris") {
      const favs = S.Favoris.liste().map(id => DESIGNS.find(d => d.id === id)).filter(Boolean);
      el.innerHTML = favs.length ? `<div class="grille-designs" id="g-fav"></div>` : `<p class="vide">Touche le ${ico("coeur")} sur un design pour le retrouver ici.</p>`;
      if (favs.length) U.remplirDesigns($("#g-fav"), favs);
    }
    if (onglet === "creations") {
      const locales = S.local.get("sama_creations", []);
      const toutes = [...(c.creations || []), ...locales];
      U.creationsCache = toutes;
      el.innerHTML = toutes.length ? `<div class="grille-creations">${toutes.map(cr => `<article><img src="${cr.apercu}" alt=""><b>${esc(cr.nom)}</b>
          <div class="cta"><a class="btn btn-primaire btn-petit" href="#/creer/${esc(cr.produitId)}?creation=${esc(cr.id)}">Reprendre</a><button class="lien danger" data-suppr-creation="${esc(cr.id)}">Supprimer</button></div></article>`).join("")}</div>`
        : `<p class="vide">Tes créations sauvegardées (bouton ${ico("signet")} dans l'atelier) apparaîtront ici.</p>`;
      el.onclick = async e => {
        const b = e.target.closest("[data-suppr-creation]"); if (!b) return;
        const id = b.dataset.supprCreation;
        if (id.startsWith("LC")) S.local.set("sama_creations", locales.filter(x => x.id !== id)); else await S.Compte.supprimerCreation(id).catch(() => {});
        routes.compte(["creations"]);
      };
    }
    if (onglet === "createur" && createur) {
      const cr = r.createur, b = c.boutique || {};
      el.innerHTML = `<div class="stats-createur"><div><b>${cr.designs.length}</b><span>designs en vente</span></div><div><b>${cr.ventes}</b><span>articles vendus</span></div><div class="fort"><b>${fcfa(cr.gains)}</b><span>gains (${Math.round(cr.commission * 100)} % du prix du design)</span></div></div>
        <div class="panier"><div class="lignes">
          <fieldset><legend>Mes designs</legend>${cr.designs.length ? `<div class="grille-creations">${cr.designs.map(x => `<article><img src="${esc(x.src)}" alt="" class="damier"><b>${esc(x.nom)}</b><small>${fcfa(x.prix)} · ${x.ventes} vendu(s)</small><a href="#/design/${esc(x.id)}">Voir la fiche</a></article>`).join("")}</div>` : `<p class="doux">Aucun design en vente pour l'instant.</p>`}
            <a class="btn btn-primaire" href="#/createurs">${ico("plus")} Proposer un nouveau design</a>
            ${cr.propositions.length ? `<p class="aide">Propositions : ${cr.propositions.map(x => `${esc(x.titre)} (${esc(x.statut)})`).join(" · ")}</p>` : ""}</fieldset>
        </div><aside class="resume"><h2>Ma boutique</h2>
          <p><a href="#/boutique/${esc(b.slug)}">${ico("boutique")} Voir ma boutique publique</a></p>
          <form id="f-boutique"><label>Nom de la boutique<input name="nom" value="${esc(b.nom)}"></label>
            <label>Présentation<textarea name="bio" rows="3">${esc(b.bio || "")}</textarea></label>
            <label>Numéro Wave pour mes paiements<input name="wave" inputmode="tel" value="${esc(b.wave || "")}"></label>
            <button class="btn btn-primaire plein">Enregistrer</button></form>
          <p class="aide">Les gains sont versés chaque mois sur ton numéro Wave, pour les commandes payées.</p></aside></div>`;
      $("#f-boutique").onsubmit = async e => { e.preventDefault(); try { await S.Compte.boutique(Object.fromEntries(new FormData(e.target))); toast("Boutique mise à jour"); } catch (err) { toast(err.message, "erreur"); } };
    }
    if (!createur && onglet !== "createur") el.insertAdjacentHTML("beforeend", `<div class="bandeau-createur"><div><h2>Tu dessines ?</h2><p>Ouvre ta boutique de créateur et gagne de l'argent à chaque vente.</p></div><button class="btn btn-jaune" id="devenir">Devenir créateur</button></div>`);
    const dv = $("#devenir"); if (dv) dv.onclick = async () => { try { await S.Compte.devenirCreateur(); toast("Ta boutique est ouverte !"); location.hash = "#/compte/createur"; } catch (e) { toast(e.message, "erreur"); } };
  };

  function afficherConnexion(inscription, message) {
    app.innerHTML = `<section class="bloc auth"><div class="auth-boite">
      <h1>${inscription ? "Créer mon compte" : "Me connecter"}</h1>
      <p class="doux">${message ? esc(message) : "Suis tes commandes, garde tes favoris et tes créations sur tous tes appareils."}</p>
      <form id="f-auth">
        ${inscription ? `<label>Nom complet<input name="nom" required autocomplete="name"></label>` : ""}
        <label>Téléphone<input name="telephone" required inputmode="tel" autocomplete="tel" placeholder="77 123 45 67"></label>
        <label>Mot de passe<input name="mdp" type="password" required minlength="6" autocomplete="${inscription ? "new-password" : "current-password"}"></label>
        ${inscription ? `<label class="radio"><input type="checkbox" name="createur"><span><b>Je suis créateur / graphiste</b><small>Ouvre ta boutique et vends tes designs</small></span></label>` : ""}
        <button class="btn btn-primaire plein">${inscription ? "Créer mon compte" : "Me connecter"}</button>
      </form>
      <p class="centre">${inscription ? `Déjà un compte ? <a href="#/compte">Me connecter</a>` : `Nouveau ? <a href="#/compte/inscription">Créer un compte gratuit</a>`}</p>
      ${!inscription ? `<p class="aide centre">Mot de passe oublié ? <a target="_blank" rel="noopener" href="${lienWhatsApp("Bonjour, j'ai oublié le mot de passe de mon compte.")}">Écris-nous sur WhatsApp</a></p>` : ""}
    </div></section>`;
    $("#f-auth").onsubmit = async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target)), b = e.target.querySelector("button");
      b.disabled = true;
      try {
        if (inscription) await S.Compte.inscrire({ nom: f.nom, telephone: f.telephone, mdp: f.mdp, role: f.createur ? "createur" : "client" });
        else await S.Compte.connecter({ telephone: f.telephone, mdp: f.mdp });
        toast("Bienvenue !"); routes.compte([]);
      } catch (err) { b.disabled = false; toast(err.horsLigne ? "Les comptes sont disponibles sur le site en ligne" : err.message, "erreur"); }
    };
  }

  // ================================================================ BOUTIQUE CRÉATEUR
  routes.boutique = async params => {
    app.innerHTML = `<section class="bloc"><p class="vide">Chargement…</p></section>`;
    let b;
    try { b = await S.Boutiques.voir(params[0] || ""); } catch { app.innerHTML = `<section class="bloc centre"><h1>Boutique introuvable</h1><a class="btn btn-primaire" href="#/designs">Voir tous les designs</a></section>`; return; }
    const designs = b.designs.map(x => DESIGNS.find(d => d.id === x.id) || { ...x, tags: x.tags || [] });
    app.innerHTML = `<section class="vitrine-boutique"><div class="avatar grand">${esc(b.nom.charAt(0).toUpperCase())}</div>
      <div><h1>${esc(b.nom)}</h1><p>${esc(b.bio || "Créateur sur " + CFG.nom)}</p><small>Membre depuis ${new Date(b.depuis).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })} · ${designs.length} design${designs.length > 1 ? "s" : ""}</small></div>
      <a class="ic" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(`La boutique de ${b.nom} sur ${CFG.nom} : ${urlPage("#/boutique/" + b.slug)}`)}" aria-label="Partager">${ico("whatsapp")}</a></section>
      <section class="bloc"><div class="grille-designs" id="g-boutique"></div></section>`;
    U.remplirDesigns($("#g-boutique"), designs);
  };

  // ================================================================ AIDE
  const FAQ = [
    ["Combien de temps pour recevoir ma commande ?", "Production en 48 à 72 h après confirmation, puis livraison en 24 h à Dakar et 2 à 4 jours en régions. Les commandes en volume (plus de 50 pièces) peuvent demander quelques jours de plus."],
    ["Comment payer ?", "Par Wave (bouton « Payer avec Wave » à la fin de ta commande). Envoie-nous ensuite la capture du paiement sur WhatsApp avec ta référence de commande."],
    ["Puis-je voir le résultat avant l'impression ?", "Oui. Avant de lancer la production, on t'envoie l'aperçu final sur WhatsApp. On n'imprime qu'après ta validation."],
    ["Quelle qualité d'impression ?", "Impression textile durable (DTF ou sérigraphie selon la quantité) sur coton de qualité. Pour une photo, importe une image d'au moins 1500 px : l'atelier t'indique la qualité en direct."],
    ["Puis-je commander une seule pièce ?", "Oui, dès 1 pièce. Et des remises automatiques s'appliquent à partir de 10 pièces, jusqu'à -25 % dès 100 pièces."],
    ["Comment entretenir mon t-shirt ?", "Lavage à 30 °C, sur l'envers. Pas de sèche-linge. Repassage sur l'envers, jamais directement sur l'impression."],
    ["Puis-je utiliser n'importe quelle image ?", "Tu dois avoir les droits sur l'image (ta photo, ton logo, une création libre). Les logos de marques, de clubs ou de personnes célèbres ne sont pas autorisés sans accord."],
    ["Comment devenir créateur ?", "Crée un compte, coche « Je suis créateur » et propose tes designs. Après validation, ils sont en vente et tu touches une commission sur chaque vente."]
  ];
  routes.aide = params => {
    const s = params[0] || "faq";
    const nav = [["faq", "FAQ"], ["tailles", "Guide des tailles"], ["livraison", "Livraison & retours"], ["cgv", "Conditions de vente"], ["contact", "Contact"]];
    const contenu = {
      faq: `<div class="faq">${FAQ.map(([q, r]) => `<details><summary>${esc(q)}</summary><p>${esc(r)}</p></details>`).join("")}</div>`,
      tailles: `<p>Mesures du vêtement à plat, en centimètres (± 2 cm).</p><div class="scroll"><table class="tableau"><thead><tr><th>Taille</th><th>Largeur poitrine</th><th>Longueur</th></tr></thead><tbody>${[["XS", 45, 67], ["S", 48, 70], ["M", 51, 72], ["L", 54, 74], ["XL", 57, 76], ["XXL", 60, 78], ["3XL", 63, 80]].map(r => `<tr><td>${r[0]}</td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join("")}</tbody></table></div>
        <p class="aide">Enfants : 2-4 ans (largeur 32 cm), 6-8 ans (36 cm), 10-12 ans (41 cm). Sweat : +2 cm. T-shirt femme : coupe ajustée.</p>`,
      livraison: `<h3>Livraison</h3><p>Retrait gratuit à notre atelier : <b>${esc(CFG.adresse)}</b> (<a target="_blank" rel="noopener" href="${esc(CFG.carte)}">voir le plan</a>).</p><ul class="liste-check">${CFG.livraison.map(z => `<li>${ico("check")}<span><b>${esc(z.label)}</b> : ${z.prix ? fcfa(z.prix) : "gratuit"}, ${esc(z.delai)}</span></li>`).join("")}</ul>
        <h3>Retours et échanges</h3><p>Chaque article étant imprimé spécialement pour toi, il n'est ni repris ni échangé pour un changement d'avis ou de taille (vérifie le guide des tailles). En revanche, si ton article arrive abîmé, mal imprimé ou différent de l'aperçu validé, écris-nous sous 7 jours avec une photo : on le refait ou on te rembourse.</p>`,
      cgv: `<h3>1. Objet</h3><p>Les présentes conditions régissent les ventes d'articles personnalisés réalisées sur le site ${esc(CFG.nom)}.</p>
        <h3>2. Commande et paiement</h3><p>Le client valide l'aperçu de son article avant de commander. Le paiement se fait intégralement par Wave à la commande ; la production démarre dès réception du paiement. Le paiement à la livraison n'est pas proposé.</p>
        <h3>3. Prix</h3><p>Les prix sont indiqués en francs CFA (FCFA), toutes taxes comprises. Les frais de livraison sont précisés avant la validation.</p>
        <h3>4. Contenus fournis par le client</h3><p>Le client garantit détenir les droits sur les textes et images qu'il fournit. ${esc(CFG.nom)} peut refuser toute commande contraire à la loi, aux droits d'autrui ou aux bonnes mœurs.</p>
        <h3>5. Production et livraison</h3><p>Délais indicatifs : 48 à 72 h de production, puis livraison selon la zone choisie.</p>
        <h3>6. Réclamations</h3><p>Toute réclamation doit être faite sous 7 jours après réception, photo à l'appui.</p>
        <h3>7. Données personnelles</h3><p>Les données collectées (nom, téléphone, adresse) servent uniquement à traiter la commande. Elles ne sont ni vendues ni cédées.</p>`,
      contact: `<p>Le plus rapide : WhatsApp.</p><div class="cta"><a class="btn btn-whatsapp" target="_blank" rel="noopener" href="${lienWhatsApp("Bonjour, j'ai une question.")}">${ico("whatsapp")} Écrire sur WhatsApp</a></div><p class="doux">Numéro : +${esc(CFG.whatsapp)}</p><h3>Notre atelier</h3><p>${esc(CFG.adresse)}</p><div class="cta"><a class="btn btn-secondaire" target="_blank" rel="noopener" href="${esc(CFG.carte)}">Voir sur Google Maps</a></div>`
    };
    app.innerHTML = `<section class="bloc aide-page"><h1>Centre d'aide</h1>
      <nav class="filtres defile-x">${nav.map(([k, v]) => `<a class="chip ${k === s ? "on" : ""}" href="#/aide/${k}">${v}</a>`).join("")}</nav>
      <div class="aide-contenu">${contenu[s] || contenu.faq}</div></section>`;
  };

  // En-tête : initiale du compte connecté
  function majEntete() {
    const p = S.Compte.profil(), b = $("#btn-compte");
    if (b) b.innerHTML = p ? `<span class="mini-avatar">${esc(p.nom.charAt(0).toUpperCase())}</span>` : ico("utilisateur");
  }
  document.addEventListener("compte", majEntete); majEntete();

  // Application installable (PWA) : uniquement sur le vrai site (https ou localhost)
  if ("serviceWorker" in navigator && !CFG.sansServeur && (location.protocol === "https:" || location.hostname === "localhost")) {
    try { navigator.serviceWorker.register("sw.js").catch(() => {}); } catch {}
  }
})();
