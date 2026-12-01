// Panier, commandes, devis : API Node si disponible, sinon stockage local du navigateur.
(function () {
  const CFG = window.SAMA_CONFIG;
  const mem = {};
  const local = {
    get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return k in mem ? mem[k] : def; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };

  // apiDispo : true = serveur présent, false = site statique (aperçu), null = pas encore vérifié
  let apiDispo = CFG.sansServeur ? false : null, detection = null;
  function detecter() {
    if (apiDispo !== null) return Promise.resolve(apiDispo);
    if (!detection) detection = fetch("api/?r=", { cache: "no-store" })
      .then(async r => {
        const type = r.headers.get("content-type") || "";
        apiDispo = r.ok && type.includes("json") && !!(await r.json()).ok;
        return apiDispo;
      })
      .catch(() => { detection = null; return null; }); // réseau indisponible : on réessaiera
    return detection;
  }
  async function api(chemin, options = {}) {
    const dispo = await detecter();
    if (dispo === false) throw Object.assign(new Error("hors-ligne"), { horsLigne: true });
    let r;
    try {
      // Chemin relatif : fonctionne à la racine du domaine comme dans un sous-dossier
      const sess = local.get("sama_session", null);
      const [route, qs] = chemin.replace(/^\//, "").split("?");
      r = await fetch("api/?r=" + encodeURIComponent(route) + (qs ? "&" + qs : ""), { ...options, headers: { "Content-Type": "application/json", ...(sess ? { "X-Session": sess } : {}), ...(options.headers || {}) } });
    } catch {
      throw new Error("Connexion impossible. Vérifie ta connexion internet et réessaie.");
    }
    const type = r.headers.get("content-type") || "";
    if (!type.includes("json")) throw new Error("Le serveur ne répond pas correctement. Réessaie dans un instant.");
    const data = await r.json();
    if (!r.ok) throw Object.assign(new Error(data.erreur || "Erreur serveur"), { status: r.status });
    return data;
  }
  // Mode sans serveur (aperçu) uniquement : on garde une copie locale.
  // Avec un serveur, une erreur est remontée à l'écran : aucune commande n'est perdue en silence.
  async function envoyer(chemin, data, secours) {
    try { return await api(chemin, { method: "POST", body: JSON.stringify(data) }); }
    catch (e) { if (e.horsLigne) return secours(); throw e; }
  }

  const fcfa = n => new Intl.NumberFormat("fr-FR").format(Math.round(n)).replace(/ | /g, " ") + " " + CFG.devise;

  function remisePour(qte) {
    const r = CFG.remisesVolume.find(r => qte >= r.min);
    return r ? r.remise : 0;
  }

  const Panier = {
    lignes() { return local.get("sama_panier", []); },
    sauver(l) {
      if (!local.set("sama_panier", l)) {
        // Quota dépassé (grosses images) : on garde en mémoire pour la session
        console.warn("Panier gardé en mémoire uniquement (stockage plein)");
      }
      document.dispatchEvent(new CustomEvent("panier"));
    },
    ajouter(ligne) { const l = this.lignes(); l.push({ ...ligne, id: "L" + Date.now().toString(36) }); this.sauver(l); },
    maj(id, props) { this.sauver(this.lignes().map(x => (x.id === id ? { ...x, ...props } : x))); },
    retirer(id) { this.sauver(this.lignes().filter(x => x.id !== id)); },
    vider() { this.sauver([]); },
    quantite() { return this.lignes().reduce((s, l) => s + Object.values(l.tailles).reduce((a, b) => a + b, 0), 0); },
    totaux(zoneId, promo) {
      const lignes = this.lignes();
      const qteTotale = this.quantite();
      const sousTotal = lignes.reduce((s, l) => s + l.prixUnitaire * Object.values(l.tailles).reduce((a, b) => a + b, 0), 0);
      const pct = remisePour(qteTotale);
      const remise = Math.round(sousTotal * pct / 100);
      const zone = CFG.livraison.find(z => z.id === zoneId);
      const livraison = zone ? zone.prix : 0;
      const p = promo && promo.ok ? { code: promo.code, libelle: promo.libelle, remise: promo.remise } : null;
      return { qteTotale, sousTotal, pct, remise, livraison, ...(p ? { promo: p } : {}), total: sousTotal - remise - (p ? p.remise : 0) + livraison };
    }
  };

  const Commandes = {
    async creer(commande) {
      commande.id = commande.id || "SP-" + Date.now().toString(36).toUpperCase().slice(-6);
      commande.date = new Date().toISOString();
      commande.statut = "En attente de paiement";
      return envoyer("/commandes", commande, () => {
        const l = local.get("sama_commandes", []);
        l.unshift(commande);
        if (!local.set("sama_commandes", l.slice(0, 30))) local.set("sama_commandes", [{ ...commande, lignes: commande.lignes.map(x => ({ ...x, design: undefined })) }]);
        return commande;
      });
    },
    async liste(token) {
      try { return await api("/commandes", { headers: { "x-admin-token": token || "" } }); }
      catch (e) { if (!e.horsLigne) throw e; return local.get("sama_commandes", []); }
    },
    async statut(id, statut, token) {
      try { return await api("/commandes/" + encodeURIComponent(id) + "/statut", { method: "POST", headers: { "x-admin-token": token || "" }, body: JSON.stringify({ statut }) }); }
      catch (e) {
        if (!e.horsLigne) throw e;
        local.set("sama_commandes", local.get("sama_commandes", []).map(c => (c.id === id ? { ...c, statut } : c)));
      }
    },
    locale(id) { return local.get("sama_commandes", []).find(c => c.id === id); },
    async suivi(id) {
      try { return await api("/commandes/" + encodeURIComponent(id)); }
      catch (e) { if (e.horsLigne) return this.locale(id) || null; if (e.status === 404) return null; throw e; }
    }
  };

  const Devis = {
    async envoyer(d) {
      d.id = "DV-" + Date.now().toString(36).toUpperCase().slice(-6); d.date = new Date().toISOString();
      return envoyer("/devis", d, () => { local.set("sama_devis", [d, ...local.get("sama_devis", [])]); return d; });
    },
    async liste(token) {
      try { return await api("/devis", { headers: { "x-admin-token": token || "" } }); }
      catch (e) { if (!e.horsLigne) throw e; return local.get("sama_devis", []); }
    }
  };

  const DesignsCreateurs = {
    async proposer(d) {
      d.id = "DS-" + Date.now().toString(36).toUpperCase().slice(-6); d.date = new Date().toISOString(); d.statut = "En validation";
      return envoyer("/designs", d, () => { const l = local.get("sama_designs", []); l.unshift(d); local.set("sama_designs", l.slice(0, 20)); return d; });
    },
    async liste(token) {
      try { return await api("/designs", { headers: { "x-admin-token": token || "" } }); }
      catch (e) { if (!e.horsLigne) throw e; return local.get("sama_designs", []); }
    }
  };

  // Designs publiés depuis l'admin (Studio IA ou import)
  const Catalogue = {
    async charger() {
      try { const l = await api("/catalogue"); return Array.isArray(l) ? l : []; }
      catch { return []; }
    },
    genererIA(token, idee, style) { return api("/ia", { method: "POST", headers: { "x-admin-token": token || "" }, body: JSON.stringify({ idee, style }) }); },
    publier(token, d) { return api("/publies", { method: "POST", headers: { "x-admin-token": token || "" }, body: JSON.stringify(d) }); },
    supprimer(token, id) { return api("/publies/" + encodeURIComponent(id) + "/supprimer", { method: "POST", headers: { "x-admin-token": token || "" }, body: "{}" }); }
  };

  // ---------- Comptes, favoris, promos, avis, boutiques ----------
  const Compte = {
    session() { return local.get("sama_session", null); },
    profil() { return local.get("sama_profil", null); },
    connecte() { return !!this.session(); },
    _ok(r) { local.set("sama_session", r.session); local.set("sama_profil", r.compte); Favoris.fusionner(r.compte.favoris || []); document.dispatchEvent(new CustomEvent("compte")); return r.compte; },
    async inscrire(d) { return this._ok(await api("/compte/inscription", { method: "POST", body: JSON.stringify(d) })); },
    async connecter(d) { return this._ok(await api("/compte/connexion", { method: "POST", body: JSON.stringify(d) })); },
    async deconnecter() { try { await api("/compte/deconnexion", { method: "POST", body: "{}" }); } catch {} local.set("sama_session", null); local.set("sama_profil", null); document.dispatchEvent(new CustomEvent("compte")); },
    async moi() {
      try { const r = await api("/compte/moi"); local.set("sama_profil", r.compte); return r; }
      catch (e) { if (e.status === 401) { local.set("sama_session", null); local.set("sama_profil", null); document.dispatchEvent(new CustomEvent("compte")); } throw e; }
    },
    sauverCreation(c) { return api("/compte/creations", { method: "POST", body: JSON.stringify(c) }); },
    supprimerCreation(id) { return api("/compte/creations/" + id + "/supprimer", { method: "POST", body: "{}" }); },
    boutique(d) { return api("/compte/boutique", { method: "POST", body: JSON.stringify(d) }); },
    devenirCreateur() { return api("/compte/devenir-createur", { method: "POST", body: "{}" }); }
  };
  const Favoris = {
    liste() { return local.get("sama_favoris", []); },
    a(id) { return this.liste().includes(id); },
    basculer(id) {
      const l = this.liste(), i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else l.unshift(id);
      local.set("sama_favoris", l); this._sync(); document.dispatchEvent(new CustomEvent("favoris"));
      return i < 0;
    },
    fusionner(serveur) { local.set("sama_favoris", [...new Set([...this.liste(), ...serveur])]); this._sync(); },
    _sync() { if (Compte.connecte()) api("/compte/favoris", { method: "POST", body: JSON.stringify({ favoris: this.liste() }) }).catch(() => {}); }
  };
  const Promo = {
    async verifier(code, base) {
      try { return await api("/promo/verifier", { method: "POST", body: JSON.stringify({ code, base }) }); }
      catch (e) { return { ok: false, erreur: e.horsLigne ? "Codes promo disponibles sur le site en ligne" : e.message }; }
    }
  };
  const Avis = {
    async liste(designId) { try { return await api("/avis" + (designId ? "?design=" + encodeURIComponent(designId) : "")); } catch { return { moyenne: null, nombre: 0, avis: [] }; } },
    envoyer(d) { return api("/avis", { method: "POST", body: JSON.stringify(d) }); }
  };
  const Boutiques = { async voir(slug) { return api("/boutique/" + encodeURIComponent(slug)); } };

  function lienWhatsApp(texte) { return `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(texte)}`; }

  window.Sama = { api, detecter, Catalogue, Compte, Favoris, Promo, Avis, Boutiques, local, Panier, Commandes, Devis, DesignsCreateurs, fcfa, remisePour, lienWhatsApp };
})();
