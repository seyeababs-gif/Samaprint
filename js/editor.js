// Éditeur de personnalisation sur canvas (texte, images, designs, devant/dos).
(function () {
  const W = 500, H = 560, POIGNEE = 16;
  const cacheImages = {};

  function chargerImage(src) {
    if (cacheImages[src]) return cacheImages[src];
    cacheImages[src] = new Promise((ok, ko) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = ko;
      img.src = src;
    });
    return cacheImages[src];
  }
  const imagesPretes = {};
  function imageSync(src) { return imagesPretes[src]; }
  async function precharger(src) { const img = await chargerImage(src); imagesPretes[src] = img; return img; }

  let compteur = 0;
  const nouvelId = () => "o" + Date.now().toString(36) + (compteur++);

  class Editeur {
    constructor(canvas, { produit, couleur, onChange }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      canvas.width = W; canvas.height = H;
      this.produit = produit;
      this.couleur = couleur || produit.couleurs[0].hex;
      this.vue = Object.keys(produit.vues)[0];
      this.objets = {};
      Object.keys(produit.vues).forEach(v => (this.objets[v] = []));
      this.selection = null;
      this.onChange = onChange || (() => {});
      this._drag = null;
      this._bind();
      this.rendre();
    }

    // ---------- Données ----------
    get zone() { return this.produit.vues[this.vue].zone; }
    get liste() { return this.objets[this.vue]; }
    get selectionne() { return this.liste.find(o => o.id === this.selection) || null; }

    changerProduit(produit) {
      const anciens = this.objets;
      this.produit = produit;
      this.objets = {};
      Object.keys(produit.vues).forEach(v => (this.objets[v] = anciens[v] || []));
      if (!produit.couleurs.some(c => c.hex === this.couleur)) this.couleur = produit.couleurs[0].hex;
      if (!produit.vues[this.vue]) this.vue = Object.keys(produit.vues)[0];
      this.selection = null;
      this._recadrerTout();
      this.changer();
    }
    changerVue(v) { this.vue = v; this.selection = null; this.changer(); }
    changerCouleur(hex) {
      this.couleur = hex;
      // Garde les textes lisibles : si le texte a presque la même teinte que le tissu, on l'inverse
      const lt = this._lum(hex);
      Object.values(this.objets).flat().forEach(o => {
        if (o.type === "texte" && /^#[0-9a-f]{6}$/i.test(o.couleur) && Math.abs(this._lum(o.couleur) - lt) < 0.2 && !o.contour)
          o.couleur = lt > 0.55 ? "#1b1b1b" : "#ffffff";
      });
      this.changer();
    }

    ajouterTexte(texte = "Ton texte") {
      const z = this.zone;
      const contraste = this._lum(this.couleur) > 0.55 ? "#1b1b1b" : "#ffffff";
      const o = { id: nouvelId(), type: "texte", texte, police: "Arial Black", couleur: contraste, taille: 40,
        gras: false, italique: false, contour: "", x: z.x + z.w / 2, y: z.y + z.h / 2, echelle: 1, rot: 0 };
      this._ajuster(o);
      o.echelle = Math.min(1, (z.w * 0.9) / o.w);
      // S'il y a déjà des éléments, on place le texte sous eux plutôt que par-dessus
      if (this.liste.length) o.y = Math.min(z.y + z.h - o.h * o.echelle / 2, z.y + z.h * 0.82);
      this.liste.push(o); this.selection = o.id; this.changer();
      return o;
    }

    async ajouterImage(src, meta = {}) {
      const img = await precharger(src);
      const z = this.zone;
      const ratio = img.naturalWidth / img.naturalHeight || 1;
      const base = 300;
      const w = ratio >= 1 ? base : base * ratio, h = ratio >= 1 ? base / ratio : base;
      const echelle = Math.min((z.w * 0.85) / w, (z.h * 0.85) / h);
      const o = { id: nouvelId(), type: "image", src, w, h, x: z.x + z.w / 2, y: z.y + z.h / 2, echelle, rot: 0,
        designId: meta.designId || null, prixDesign: meta.prix || 0, nom: meta.nom || "Image" };
      this.liste.push(o); this.selection = o.id; this.changer();
      return o;
    }

    modifier(props) {
      const o = this.selectionne; if (!o) return;
      Object.assign(o, props);
      this._ajuster(o); this.changer();
    }
    supprimer() {
      const i = this.liste.findIndex(o => o.id === this.selection);
      if (i >= 0) this.liste.splice(i, 1);
      this.selection = null; this.changer();
    }
    dupliquer() {
      const o = this.selectionne; if (!o) return;
      const c = { ...o, id: nouvelId(), x: o.x + 16, y: o.y + 16 };
      this.liste.push(c); this.selection = c.id; this.changer();
    }
    ordre(dir) {
      const l = this.liste, i = l.findIndex(o => o.id === this.selection);
      const j = dir > 0 ? Math.min(l.length - 1, i + 1) : Math.max(0, i - 1);
      if (i < 0 || i === j) return;
      [l[i], l[j]] = [l[j], l[i]]; this.changer();
    }
    centrer() {
      const o = this.selectionne; if (!o) return;
      o.x = this.zone.x + this.zone.w / 2; this.changer();
    }
    toutEffacer() { this.objets[this.vue] = []; this.selection = null; this.changer(); }

    changer() { this.rendre(); this.onChange(this); }

    // ---------- Sérialisation ----------
    exporter() {
      const objets = {};
      Object.keys(this.objets).forEach(v => (objets[v] = this.objets[v].map(o => ({ ...o }))));
      return { produitId: this.produit.id, couleur: this.couleur, objets };
    }
    async importer(data) {
      if (!data) return;
      this.couleur = data.couleur || this.couleur;
      const srcs = [];
      Object.keys(this.produit.vues).forEach(v => {
        this.objets[v] = (data.objets && data.objets[v] || []).map(o => ({ ...o, id: nouvelId() }));
        this.objets[v].forEach(o => o.type === "image" && srcs.push(o.src));
      });
      await Promise.all(srcs.map(s => precharger(s).catch(() => null)));
      this.selection = null; this.changer();
    }

    facesPersonnalisees() { return Object.keys(this.objets).filter(v => this.objets[v].length > 0); }
    designsUtilises() {
      const m = new Map();
      Object.values(this.objets).flat().forEach(o => { if (o.designId && o.prixDesign) m.set(o.designId, o); });
      return [...m.values()].map(o => ({ id: o.designId, nom: o.nom, prix: o.prixDesign }));
    }

    // ---------- Rendu ----------
    rendre(ctx = this.ctx, vue = this.vue, edition = true) {
      ctx.clearRect(0, 0, W, H);
      const def = this.produit.vues[vue];
      def.dessiner(ctx, this.couleur);
      const z = def.zone;
      if (edition) {
        ctx.save(); ctx.setLineDash([6, 5]); ctx.lineWidth = 1.5;
        ctx.strokeStyle = this._lum(this.couleur) > 0.55 ? "rgba(0,133,63,.7)" : "rgba(253,239,66,.8)";
        ctx.strokeRect(z.x, z.y, z.w, z.h); ctx.restore();
      }
      ctx.save();
      ctx.beginPath(); ctx.rect(z.x, z.y, z.w, z.h); ctx.clip();
      for (const o of this.objets[vue]) this._dessinerObjet(ctx, o);
      ctx.restore();
      if (edition && vue === this.vue) {
        const s = this.selectionne;
        if (s) this._dessinerSelection(ctx, s);
        if (!this.objets[vue].length) {
          ctx.save(); ctx.fillStyle = this._lum(this.couleur) > 0.55 ? "rgba(0,0,0,.35)" : "rgba(255,255,255,.55)";
          ctx.font = "600 14px system-ui, sans-serif"; ctx.textAlign = "center";
          ctx.fillText("Zone d'impression", z.x + z.w / 2, z.y + z.h / 2 - 8);
          ctx.fillText("Ajoute un texte ou un design", z.x + z.w / 2, z.y + z.h / 2 + 12);
          ctx.restore();
        }
      }
    }

    _police(o) { return `${o.italique ? "italic " : ""}${o.gras ? "bold " : ""}${o.taille}px "${o.police}", sans-serif`; }

    _ajuster(o) {
      if (o.type !== "texte") return;
      const c = this.ctx; c.save(); c.font = this._police(o);
      const lignes = String(o.texte || " ").split("\n");
      o.w = Math.max(10, ...lignes.map(l => c.measureText(l || " ").width)) + 8;
      o.h = lignes.length * o.taille * 1.15 + 6;
      c.restore();
    }

    _dessinerObjet(ctx, o) {
      ctx.save();
      ctx.translate(o.x, o.y); ctx.rotate(o.rot * Math.PI / 180); ctx.scale(o.echelle, o.echelle);
      if (o.type === "texte") {
        if (o.w == null) this._ajuster(o);
        ctx.font = this._police(o); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const lignes = String(o.texte).split("\n"), lh = o.taille * 1.15;
        lignes.forEach((l, i) => {
          const y = (i - (lignes.length - 1) / 2) * lh;
          if (o.contour) { ctx.lineWidth = Math.max(2, o.taille / 10); ctx.strokeStyle = o.contour; ctx.lineJoin = "round"; ctx.strokeText(l, 0, y); }
          ctx.fillStyle = o.couleur; ctx.fillText(l, 0, y);
        });
      } else {
        const img = imageSync(o.src);
        if (img) ctx.drawImage(img, -o.w / 2, -o.h / 2, o.w, o.h);
        else precharger(o.src).then(() => this.rendre()).catch(() => {});
      }
      ctx.restore();
    }

    _coins(o) {
      const a = o.rot * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
      const hw = o.w * o.echelle / 2, hh = o.h * o.echelle / 2;
      const p = (lx, ly) => ({ x: o.x + lx * cos - ly * sin, y: o.y + lx * sin + ly * cos });
      return { tl: p(-hw, -hh), tr: p(hw, -hh), br: p(hw, hh), bl: p(-hw, hh), rot: p(0, -hh - 34), suppr: p(-hw, -hh) };
    }

    _dessinerSelection(ctx, o) {
      const c = this._coins(o);
      ctx.save();
      ctx.strokeStyle = "#00853F"; ctx.lineWidth = 2; ctx.setLineDash([]);
      ctx.beginPath(); ctx.moveTo(c.tl.x, c.tl.y); ctx.lineTo(c.tr.x, c.tr.y); ctx.lineTo(c.br.x, c.br.y); ctx.lineTo(c.bl.x, c.bl.y); ctx.closePath(); ctx.stroke();
      const haut = { x: (c.tl.x + c.tr.x) / 2, y: (c.tl.y + c.tr.y) / 2 };
      ctx.beginPath(); ctx.moveTo(haut.x, haut.y); ctx.lineTo(c.rot.x, c.rot.y); ctx.stroke();
      const rond = (p, fill, label) => {
        ctx.beginPath(); ctx.arc(p.x, p.y, POIGNEE / 1.4, 0, Math.PI * 2);
        ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 13px system-ui"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(label, p.x, p.y + 1);
      };
      rond(c.br, "#00853F", "⤡"); rond(c.rot, "#1f2a44", "↻"); rond(c.suppr, "#E31B23", "✕");
      ctx.restore();
    }

    // ---------- Interactions (souris + tactile) ----------
    _point(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    }
    _dedans(o, p) {
      const a = -o.rot * Math.PI / 180, dx = p.x - o.x, dy = p.y - o.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) <= o.w * o.echelle / 2 + 4 && Math.abs(ly) <= o.h * o.echelle / 2 + 4;
    }
    _bind() {
      const cv = this.canvas;
      cv.style.touchAction = "none";
      cv.addEventListener("pointerdown", e => {
        const p = this._point(e), s = this.selectionne;
        const pres = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= POIGNEE * 1.3;
        if (s) {
          const c = this._coins(s);
          if (pres(p, c.suppr)) { this.supprimer(); return; }
          if (pres(p, c.br)) { this._drag = { mode: "echelle", o: s, d0: Math.hypot(p.x - s.x, p.y - s.y), e0: s.echelle }; }
          else if (pres(p, c.rot)) { this._drag = { mode: "rot", o: s }; }
        }
        if (!this._drag) {
          const cible = [...this.liste].reverse().find(o => this._dedans(o, p));
          if (cible) { this.selection = cible.id; this._drag = { mode: "deplacer", o: cible, dx: p.x - cible.x, dy: p.y - cible.y }; }
          else this.selection = null;
          this.changer();
        }
        if (this._drag) cv.setPointerCapture(e.pointerId);
      });
      cv.addEventListener("pointermove", e => {
        const d = this._drag; if (!d) return;
        const p = this._point(e), o = d.o;
        if (d.mode === "deplacer") { o.x = p.x - d.dx; o.y = p.y - d.dy; this._recadrer(o); }
        else if (d.mode === "echelle") { o.echelle = Math.max(0.1, Math.min(6, d.e0 * Math.hypot(p.x - o.x, p.y - o.y) / (d.d0 || 1))); }
        else if (d.mode === "rot") {
          let ang = Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI + 90;
          for (const snap of [0, 90, 180, -90, 270, -180]) if (Math.abs(ang - snap) < 4) ang = snap;
          o.rot = Math.round(((ang + 540) % 360) - 180);
        }
        this.rendre();
      });
      const fin = () => { if (this._drag) { this._drag = null; this.changer(); } };
      cv.addEventListener("pointerup", fin);
      cv.addEventListener("pointercancel", fin);
      window.addEventListener("keydown", e => {
        if (!this.selectionne || /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
        const o = this.selectionne, pas = e.shiftKey ? 10 : 2;
        if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); this.supprimer(); }
        else if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          if (e.key === "ArrowLeft") o.x -= pas; if (e.key === "ArrowRight") o.x += pas;
          if (e.key === "ArrowUp") o.y -= pas; if (e.key === "ArrowDown") o.y += pas;
          this.changer();
        }
      });
    }
    _recadrer(o) {
      const z = this.produit.vues[this.vue].zone;
      o.x = Math.max(z.x, Math.min(z.x + z.w, o.x));
      o.y = Math.max(z.y, Math.min(z.y + z.h, o.y));
    }
    _recadrerTout() {
      Object.keys(this.objets).forEach(v => {
        const z = this.produit.vues[v].zone;
        this.objets[v].forEach(o => {
          o.x = Math.max(z.x, Math.min(z.x + z.w, o.x)); o.y = Math.max(z.y, Math.min(z.y + z.h, o.y));
          const max = Math.min(z.w / (o.w || 1), z.h / (o.h || 1));
          if (o.echelle > max) o.echelle = max;
        });
      });
    }
    _lum(hex) {
      const n = parseInt(hex.slice(1), 16);
      return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    }

    // Aperçu image (sans les repères) pour le panier / la commande
    apercu(vue = this.vue, taille = 320, format = "image/jpeg") {
      const off = document.createElement("canvas"); off.width = W; off.height = H;
      const c = off.getContext("2d"); c.fillStyle = "#f4f1ea"; c.fillRect(0, 0, W, H);
      this.rendre(c, vue, false);
      const out = document.createElement("canvas");
      out.width = taille; out.height = Math.round(taille * H / W);
      out.getContext("2d").drawImage(off, 0, 0, out.width, out.height);
      return out.toDataURL(format, 0.82);
    }
    // Fichier d'impression haute définition (fond transparent, zone seule)
    fichierImpression(vue, facteur = 4) {
      const z = this.produit.vues[vue].zone;
      const c = document.createElement("canvas"); c.width = z.w * facteur; c.height = z.h * facteur;
      const ctx = c.getContext("2d"); ctx.scale(facteur, facteur); ctx.translate(-z.x, -z.y);
      for (const o of this.objets[vue]) this._dessinerObjet(ctx, o);
      return c.toDataURL("image/png");
    }
  }

  Editeur.precharger = precharger;
  window.SamaEditeur = Editeur;
})();
