// Panier, commandes, devis : API Node si disponible, sinon stockage local du navigateur.
(function () {
  const CFG = window.SAMA_CONFIG;
  const mem = {};
  const local = {
    get(k, def) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return k in mem ? mem[k] : def; } },
    set(k, v) { mem[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  };

  let apiDispo = null;
  async function api(chemin, options = {}) {
    if (apiDispo === false) throw new Error("hors-ligne");
    try {
      const r = await fetch("/api" + chemin, { headers: { "Content-Type": "application/json", ...(options.headers || {}) }, ...options });
      if (!r.ok && r.status === 404 && apiDispo === null) throw new Error("pas d'API");
      apiDispo = true;
      const data = await r.json();
      if (!r.ok) throw Object.assign(new Error(data.erreur || "Erreur serveur"), { status: r.status });
      return data;
    } catch (e) {
      if (apiDispo !== true) apiDispo = false;
      throw e;
    }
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
    totaux(zoneId) {
      const lignes = this.lignes();
      const qteTotale = this.quantite();
      const sousTotal = lignes.reduce((s, l) => s + l.prixUnitaire * Object.values(l.tailles).reduce((a, b) => a + b, 0), 0);
      const pct = remisePour(qteTotale);
      const remise = Math.round(sousTotal * pct / 100);
      const zone = CFG.livraison.find(z => z.id === zoneId);
      const livraison = zone ? zone.prix : 0;
      return { qteTotale, sousTotal, pct, remise, livraison, total: sousTotal - remise + livraison };
    }
  };

  const Commandes = {
    async creer(commande) {
      commande.id = commande.id || "SP-" + Date.now().toString(36).toUpperCase().slice(-6);
      commande.date = new Date().toISOString();
      commande.statut = "En attente de paiement";
      try { return await api("/commandes", { method: "POST", body: JSON.stringify(commande) }); }
      catch {
        const l = local.get("sama_commandes", []);
        // On allège les images pour le stockage local
        l.unshift({ ...commande, lignes: commande.lignes.map(x => ({ ...x, fichiers: undefined })) });
        local.set("sama_commandes", l.slice(0, 50));
        return commande;
      }
    },
    async liste(token) {
      try { return await api("/commandes", { headers: { "x-admin-token": token || "" } }); }
      catch (e) { if (e.status === 401) throw e; return local.get("sama_commandes", []); }
    },
    async statut(id, statut, token) {
      try { return await api("/commandes/" + encodeURIComponent(id), { method: "PATCH", headers: { "x-admin-token": token || "" }, body: JSON.stringify({ statut }) }); }
      catch (e) {
        if (e.status === 401) throw e;
        local.set("sama_commandes", local.get("sama_commandes", []).map(c => (c.id === id ? { ...c, statut } : c)));
      }
    },
    locale(id) { return local.get("sama_commandes", []).find(c => c.id === id); }
  };

  const Devis = {
    async envoyer(d) {
      d.id = "DV-" + Date.now().toString(36).toUpperCase().slice(-6); d.date = new Date().toISOString();
      try { return await api("/devis", { method: "POST", body: JSON.stringify(d) }); }
      catch { local.set("sama_devis", [d, ...local.get("sama_devis", [])]); return d; }
    },
    async liste(token) {
      try { return await api("/devis", { headers: { "x-admin-token": token || "" } }); }
      catch (e) { if (e.status === 401) throw e; return local.get("sama_devis", []); }
    }
  };

  const DesignsCreateurs = {
    async proposer(d) {
      d.id = "DS-" + Date.now().toString(36).toUpperCase().slice(-6); d.date = new Date().toISOString(); d.statut = "En validation";
      try { return await api("/designs", { method: "POST", body: JSON.stringify(d) }); }
      catch { const l = local.get("sama_designs", []); l.unshift(d); local.set("sama_designs", l.slice(0, 20)); return d; }
    },
    async liste(token) {
      try { return await api("/designs", { headers: { "x-admin-token": token || "" } }); }
      catch (e) { if (e.status === 401) throw e; return local.get("sama_designs", []); }
    }
  };

  function lienWhatsApp(texte) { return `https://wa.me/${CFG.whatsapp}?text=${encodeURIComponent(texte)}`; }

  window.Sama = { local, Panier, Commandes, Devis, DesignsCreateurs, fcfa, remisePour, lienWhatsApp };
})();
