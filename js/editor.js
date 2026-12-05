// Éditeur de personnalisation Defnice (canvas)
// Texte (dont texte en arc), images, designs, devant/dos, annuler/rétablir,
// gestes tactiles (glisser, pincer pour zoomer/tourner), guides d'alignement,
// rendu réaliste du tissu et contrôle de la qualité d'impression.
(function () {
  const W = 500, H = 560, POIGNEE = 16, CM_PAR_PX = 0.165; // ~30 cm pour 180 px
  const cacheImages = {}, imagesPretes = {};

  function precharger(src) {
    if (imagesPretes[src]) return Promise.resolve(imagesPretes[src]);
    if (!cacheImages[src]) {
      cacheImages[src] = new Promise((ok, ko) => {
        const img = new Image();
        img.onload = () => { imagesPretes[src] = img; ok(img); };
        img.onerror = ko;
        img.src = src;
      });
    }
    return cacheImages[src];
  }

  let compteur = 0;
  const nouvelId = () => "o" + Date.now().toString(36) + (compteur++);
  const copie = objets => { const r = {}; Object.keys(objets).forEach(v => (r[v] = objets[v].map(o => ({ ...o })))); return r; };

  class Editeur {
    constructor(canvas, { produit, couleur, onChange }) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      this.dpr = dpr;
      canvas.width = W * dpr; canvas.height = H * dpr;
      this.produit = produit;
      this.couleur = couleur && produit.couleurs.some(c => c.hex === couleur) ? couleur : produit.couleurs[0].hex;
      this.vue = Object.keys(produit.vues)[0];
      this.objets = {};
      Object.keys(produit.vues).forEach(v => (this.objets[v] = []));
      this.selection = null;
      this.apercuPur = false;
      this.guides = { x: false, y: false };
      this.onChange = onChange || (() => {});
      this._drag = null;
      this._pointeurs = new Map();
      this._histo = []; this._pos = -1; this._dernierMemo = 0;
      this._bind();
      this.memoriser(true);
      this.rendre();
    }

    // ---------- Accès ----------
    get zone() { return this.produit.vues[this.vue].zone; }
    // Zone « standard » (poitrine / dos) pour les positions et tailles par défaut ; la zone complète reste imprimable
    get zoneStd() { const z = this.zone; return z.std || z; }
    get liste() { return this.objets[this.vue]; }
    get selectionne() { return this.liste.find(o => o.id === this.selection) || null; }

    // ---------- Historique (annuler / rétablir) ----------
    memoriser(force) {
      const maintenant = Date.now();
      const etat = { couleur: this.couleur, objets: copie(this.objets) };
      // Les frappes rapprochées (saisie de texte, curseurs) fusionnent en une seule étape
      if (!force && maintenant - this._dernierMemo < 450 && this._pos === this._histo.length - 1 && this._pos > 0) this._histo[this._pos] = etat;
      else { this._histo = this._histo.slice(0, this._pos + 1); this._histo.push(etat); if (this._histo.length > 60) this._histo.shift(); this._pos = this._histo.length - 1; }
      this._dernierMemo = maintenant;
    }
    peutAnnuler() { return this._pos > 0; }
    peutRetablir() { return this._pos < this._histo.length - 1; }
    annuler() { if (this.peutAnnuler()) this._restaurer(this._histo[--this._pos]); }
    retablir() { if (this.peutRetablir()) this._restaurer(this._histo[++this._pos]); }
    _restaurer(etat) {
      this.couleur = etat.couleur;
      this.objets = copie(etat.objets);
      Object.keys(this.produit.vues).forEach(v => (this.objets[v] = this.objets[v] || []));
      if (!this.selectionne) this.selection = null;
      this._dernierMemo = 0;
      this.rendre(); this.onChange(this);
    }

    // ---------- Produit ----------
    changerProduit(produit) {
      const anciens = this.objets;
      this.produit = produit;
      this.objets = {};
      Object.keys(produit.vues).forEach(v => (this.objets[v] = anciens[v] || []));
      if (!produit.couleurs.some(c => c.hex === this.couleur)) this.couleur = produit.couleurs[0].hex;
      if (!produit.vues[this.vue]) this.vue = Object.keys(produit.vues)[0];
      this.selection = null;
      this._recadrerTout();
      this.changer(true);
    }
    changerVue(v) { this.vue = v; this.selection = null; this.rendre(); this.onChange(this); }
    changerCouleur(hex) {
      this.couleur = hex;
      const lt = lum(hex);
      Object.values(this.objets).flat().forEach(o => {
        if (o.type === "texte" && /^#[0-9a-f]{6}$/i.test(o.couleur) && Math.abs(lum(o.couleur) - lt) < 0.2 && !o.contour)
          o.couleur = lt > 0.55 ? "#141414" : "#ffffff";
      });
      this.changer(true);
    }

    // ---------- Ajouts ----------
    ajouterTexte(texte = "Ton texte", style = {}) {
      const z = this.zoneStd;
      const o = { id: nouvelId(), type: "texte", texte, police: "Anton", couleur: lum(this.couleur) > 0.55 ? "#141414" : "#ffffff",
        taille: 48, gras: false, italique: false, contour: "", courbe: 0, espacement: 0,
        x: z.x + z.w / 2, y: z.y + z.h / 2, echelle: 1, rot: 0, ...style };
      this._ajuster(o);
      o.echelle = Math.min(1, (z.w * 0.9) / o.w, (z.h * 0.6) / o.h);
      if (this.liste.length && !style.y) o.y = Math.min(z.y + z.h - (o.h * o.echelle) / 2, z.y + z.h * 0.8);
      this.liste.push(o); this.selection = o.id; this.changer(true);
      chargerPolice(o.police).then(() => { this._ajuster(o); this.rendre(); });
      return o;
    }

    async ajouterImage(src, meta = {}) {
      const img = await precharger(src);
      const z = this.zoneStd;
      const ratio = img.naturalWidth / img.naturalHeight || 1;
      const base = 300;
      const w = ratio >= 1 ? base : base * ratio, h = ratio >= 1 ? base / ratio : base;
      const echelle = Math.min((z.w * 0.85) / w, (z.h * 0.85) / h);
      const o = { id: nouvelId(), type: "image", src, w, h, x: z.x + z.w / 2, y: z.y + z.h / 2, echelle, rot: 0,
        natW: Math.max(img.naturalWidth, ((window.SAMA_DESIGNS || []).find(d => d.id === meta.designId) || {}).natW || 0), vectoriel: /^data:image\/svg/.test(src),
        designId: meta.designId || null, prixDesign: meta.prix || 0, nom: meta.nom || "Image" };
      if (meta.placement) Object.assign(o, placer(this.zone, w, h, meta.placement));
      else if (this.liste.length) {
        // Déjà du contenu : le visuel se place en haut, sans recouvrir le texte
        o.echelle = Math.min(o.echelle, (z.h * 0.4) / h);
        o.y = z.y + (h * o.echelle) / 2 + z.h * 0.03;
      }
      this.liste.push(o); this.selection = o.id; this.changer(true);
      return o;
    }

    // ---------- Modifications ----------
    modifier(props) {
      const o = this.selectionne; if (!o) return;
      Object.assign(o, props);
      this._ajuster(o);
      if (props.police) chargerPolice(props.police).then(() => { this._ajuster(o); this.rendre(); });
      this.changer();
    }
    async remplacerImage(src) {
      const o = this.selectionne; if (!o || o.type !== "image") return;
      await precharger(src); o.src = src; this.changer(true);
    }
    supprimer() {
      const i = this.liste.findIndex(o => o.id === this.selection);
      if (i >= 0) this.liste.splice(i, 1);
      this.selection = null; this.changer(true);
    }
    dupliquer() {
      const o = this.selectionne; if (!o) return;
      const c = { ...o, id: nouvelId(), x: o.x + 14, y: o.y + 14 };
      this.liste.push(c); this.selection = c.id; this.changer(true);
    }
    ordre(dir) {
      const l = this.liste, i = l.findIndex(o => o.id === this.selection);
      const j = dir > 0 ? Math.min(l.length - 1, i + 1) : Math.max(0, i - 1);
      if (i < 0 || i === j) return;
      [l[i], l[j]] = [l[j], l[i]]; this.changer(true);
    }
    centrer(axe = "x") {
      const o = this.selectionne; if (!o) return;
      if (axe === "x") o.x = this.zone.x + this.zone.w / 2; else o.y = this.zoneStd.y + this.zoneStd.h / 2;
      this.changer(true);
    }
    miroir() { const o = this.selectionne; if (o) { o.miroir = !o.miroir; this.changer(true); } }
    toutEffacer() { this.objets[this.vue] = []; this.selection = null; this.changer(true); }
    selectionner(id) { this.selection = id; this.rendre(); this.onChange(this); }

    changer(force) { this.memoriser(force); this.rendre(); this.onChange(this); }

    // ---------- Qualité d'impression ----------
    qualite(o) {
      if (!o || o.type !== "image" || o.vectoriel) return { niveau: "parfaite", dpi: null, cm: this.tailleCm(o) };
      const cm = this.tailleCm(o);
      const dpi = Math.round(o.natW / (cm.l / 2.54));
      return { niveau: dpi >= 150 ? "bonne" : dpi >= 90 ? "moyenne" : "faible", dpi, cm };
    }
    tailleCm(o) { return o ? { l: Math.round(o.w * o.echelle * CM_PAR_PX), h: Math.round(o.h * o.echelle * CM_PAR_PX) } : null; }

    // ---------- Sérialisation ----------
    exporter() { return { produitId: this.produit.id, couleur: this.couleur, objets: copie(this.objets) }; }
    async importer(data) {
      if (!data) return;
      if (data.couleur && this.produit.couleurs.some(c => c.hex === data.couleur)) this.couleur = data.couleur;
      const srcs = [], polices = [];
      Object.keys(this.produit.vues).forEach(v => {
        this.objets[v] = ((data.objets && data.objets[v]) || []).map(o => ({ ...o, id: nouvelId() }));
        this.objets[v].forEach(o => (o.type === "image" ? srcs.push(o.src) : polices.push(o.police)));
      });
      await Promise.all([...srcs.map(s => precharger(s).catch(() => null)), ...polices.map(chargerPolice)]);
      Object.values(this.objets).flat().forEach(o => this._ajuster(o));
      this.selection = null; this._histo = []; this._pos = -1; this.memoriser(true);
      this.rendre(); this.onChange(this);
    }
    facesPersonnalisees() { return Object.keys(this.objets).filter(v => this.objets[v].length > 0); }
    designsUtilises() {
      const m = new Map();
      Object.values(this.objets).flat().forEach(o => { if (o.designId && o.prixDesign) m.set(o.designId, o); });
      return [...m.values()].map(o => ({ id: o.designId, nom: o.nom, prix: o.prixDesign }));
    }

    // ---------- Rendu ----------
    rendre(ctx = this.ctx, vue = this.vue, edition = !this.apercuPur, echelle = this.dpr) {
      ctx.setTransform(echelle, 0, 0, echelle, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const def = this.produit.vues[vue];
      const z = def.zone, sombre = lum(this.couleur) < 0.55;
      this._caches = this._caches || {};
      const cache = this._caches[echelle] = this._caches[echelle] || {};
      composer(ctx, { produit: this.produit, vue, couleur: this.couleur, objets: this.objets[vue], e: echelle, cache, onLoad: () => this.rendre() });

      if (edition && vue === this.vue) {
        ctx.save(); ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
        ctx.strokeStyle = sombre ? "rgba(255,255,255,.5)" : "rgba(0,0,0,.3)";
        ctx.strokeRect(z.x + .5, z.y + .5, z.w, z.h); ctx.restore();
        // Guides d'alignement
        ctx.save(); ctx.strokeStyle = "#ff2d87"; ctx.lineWidth = 1;
        if (this.guides.x) { ctx.beginPath(); ctx.moveTo(z.x + z.w / 2, z.y - 6); ctx.lineTo(z.x + z.w / 2, z.y + z.h + 6); ctx.stroke(); }
        if (this.guides.y) { ctx.beginPath(); ctx.moveTo(z.x - 6, z.y + z.h / 2); ctx.lineTo(z.x + z.w + 6, z.y + z.h / 2); ctx.stroke(); }
        ctx.restore();
        const s = this.selectionne;
        if (s) this._dessinerSelection(ctx, s);
        if (!this.objets[vue].length) {
          ctx.save(); ctx.fillStyle = sombre ? "rgba(255,255,255,.65)" : "rgba(0,0,0,.4)";
          ctx.font = "600 13px 'DM Sans', system-ui, sans-serif"; ctx.textAlign = "center";
          ctx.fillText("Zone d'impression", z.x + z.w / 2, z.y + z.h / 2 - 7);
          ctx.font = "400 12px 'DM Sans', system-ui, sans-serif";
          ctx.fillText(`${Math.round(z.w * CM_PAR_PX)} × ${Math.round(z.h * CM_PAR_PX)} cm`, z.x + z.w / 2, z.y + z.h / 2 + 12);
          ctx.restore();
        }
      }
    }

    _police(o) { return police(o); }
    _ajuster(o) { ajuster(o); }
    _dessinerObjet(ctx, o) { dessinerObjet(ctx, o, () => this.rendre()); }

    _coins(o) {
      const a = o.rot * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
      const hw = o.w * o.echelle / 2 + 3, hh = o.h * o.echelle / 2 + 3;
      const p = (lx, ly) => ({ x: o.x + lx * cos - ly * sin, y: o.y + lx * sin + ly * cos });
      return { tl: p(-hw, -hh), tr: p(hw, -hh), br: p(hw, hh), bl: p(-hw, hh), rot: p(0, -hh - 30), suppr: p(-hw, -hh) };
    }

    _dessinerSelection(ctx, o) {
      const c = this._coins(o);
      ctx.save();
      ctx.strokeStyle = "#0a7c45"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(c.tl.x, c.tl.y); ctx.lineTo(c.tr.x, c.tr.y); ctx.lineTo(c.br.x, c.br.y); ctx.lineTo(c.bl.x, c.bl.y); ctx.closePath(); ctx.stroke();
      const haut = { x: (c.tl.x + c.tr.x) / 2, y: (c.tl.y + c.tr.y) / 2 };
      ctx.beginPath(); ctx.moveTo(haut.x, haut.y); ctx.lineTo(c.rot.x, c.rot.y); ctx.stroke();
      const rond = (p, fond, dessin) => {
        ctx.save(); ctx.shadowColor = "rgba(0,0,0,.25)"; ctx.shadowBlur = 6; ctx.shadowOffsetY = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, 12, 0, Math.PI * 2); ctx.fillStyle = fond; ctx.fill(); ctx.restore();
        ctx.save(); ctx.translate(p.x, p.y); ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.8; ctx.lineCap = "round"; dessin(); ctx.restore();
      };
      rond(c.br, "#0a7c45", () => { ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, 4); ctx.moveTo(4, 0); ctx.lineTo(4, 4); ctx.lineTo(0, 4); ctx.moveTo(-4, 0); ctx.lineTo(-4, -4); ctx.lineTo(0, -4); ctx.stroke(); });
      rond(c.rot, "#141414", () => { ctx.beginPath(); ctx.arc(0, 0, 5, -Math.PI * .1, Math.PI * 1.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(5, -4); ctx.lineTo(5, 0); ctx.lineTo(1.5, -1); ctx.stroke(); });
      rond(c.suppr, "#e4312b", () => { ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(4, 4); ctx.moveTo(4, -4); ctx.lineTo(-4, 4); ctx.stroke(); });
      ctx.restore();
    }

    // ---------- Interactions ----------
    _point(e) {
      const r = this.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
    }
    _dedans(o, p) {
      const a = -o.rot * Math.PI / 180, dx = p.x - o.x, dy = p.y - o.y;
      const lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      return Math.abs(lx) <= o.w * o.echelle / 2 + 6 && Math.abs(ly) <= o.h * o.echelle / 2 + 6;
    }
    _bind() {
      const cv = this.canvas;
      cv.style.touchAction = "none";
      cv.addEventListener("pointerdown", e => {
        const p = this._point(e);
        this._pointeurs.set(e.pointerId, p);
        cv.setPointerCapture(e.pointerId);

        // Deux doigts : pincer pour agrandir et tourner
        if (this._pointeurs.size === 2) {
          const s = this.selectionne; if (!s) return;
          const [a, b] = [...this._pointeurs.values()];
          this._drag = { mode: "pince", o: s, d0: Math.hypot(b.x - a.x, b.y - a.y), a0: Math.atan2(b.y - a.y, b.x - a.x), e0: s.echelle, r0: s.rot };
          return;
        }
        const s = this.selectionne;
        const pres = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= POIGNEE * (e.pointerType === "touch" ? 1.7 : 1.2);
        if (s && !this.apercuPur) {
          const c = this._coins(s);
          if (pres(p, c.suppr)) { this.supprimer(); return; }
          if (pres(p, c.br)) { this._drag = { mode: "echelle", o: s, d0: Math.hypot(p.x - s.x, p.y - s.y), e0: s.echelle }; return; }
          if (pres(p, c.rot)) { this._drag = { mode: "rot", o: s }; return; }
        }
        const cible = [...this.liste].reverse().find(o => this._dedans(o, p));
        if (cible) { this.selection = cible.id; this._drag = { mode: "deplacer", o: cible, dx: p.x - cible.x, dy: p.y - cible.y, bouge: false }; }
        else this.selection = null;
        this.rendre(); this.onChange(this);
      });
      cv.addEventListener("pointermove", e => {
        if (!this._pointeurs.has(e.pointerId)) return;
        const p = this._point(e);
        this._pointeurs.set(e.pointerId, p);
        const d = this._drag; if (!d) return;
        const o = d.o, z = this.zone;
        if (d.mode === "pince" && this._pointeurs.size >= 2) {
          const [a, b] = [...this._pointeurs.values()];
          o.echelle = Math.max(0.08, Math.min(8, d.e0 * Math.hypot(b.x - a.x, b.y - a.y) / (d.d0 || 1)));
          let r = d.r0 + (Math.atan2(b.y - a.y, b.x - a.x) - d.a0) * 180 / Math.PI;
          r = ((r + 540) % 360) - 180;
          for (const snap of [0, 90, -90, 180, -180]) if (Math.abs(r - snap) < 5) r = snap;
          o.rot = Math.round(r);
        } else if (d.mode === "deplacer") {
          d.bouge = true;
          let x = p.x - d.dx, y = p.y - d.dy;
          const cx = z.x + z.w / 2, cy = z.y + z.h / 2;
          this.guides.x = Math.abs(x - cx) < 5; if (this.guides.x) x = cx;
          this.guides.y = Math.abs(y - cy) < 5; if (this.guides.y) y = cy;
          o.x = Math.max(z.x, Math.min(z.x + z.w, x)); o.y = Math.max(z.y, Math.min(z.y + z.h, y));
        } else if (d.mode === "echelle") {
          o.echelle = Math.max(0.08, Math.min(8, d.e0 * Math.hypot(p.x - o.x, p.y - o.y) / (d.d0 || 1)));
        } else if (d.mode === "rot") {
          let ang = Math.atan2(p.y - o.y, p.x - o.x) * 180 / Math.PI + 90;
          ang = ((ang + 540) % 360) - 180;
          for (const snap of [0, 90, 180, -90, -180]) if (Math.abs(ang - snap) < 5) ang = snap;
          o.rot = Math.round(ang);
        }
        this.rendre();
        this.onChange(this, true);
      });
      const fin = e => {
        this._pointeurs.delete(e.pointerId);
        if (this._drag && this._pointeurs.size === 0) {
          const bouge = this._drag.mode !== "deplacer" || this._drag.bouge;
          this._drag = null; this.guides = { x: false, y: false };
          if (bouge) this.changer(true); else this.rendre();
        } else if (this._drag && this._drag.mode === "pince") {
          // Retour à un doigt : on reprend le déplacement
          const [p] = [...this._pointeurs.values()], o = this._drag.o;
          this._drag = { mode: "deplacer", o, dx: p.x - o.x, dy: p.y - o.y, bouge: true };
        }
      };
      cv.addEventListener("pointerup", fin);
      cv.addEventListener("pointercancel", fin);
      cv.addEventListener("wheel", e => {
        const o = this.selectionne; if (!o) return;
        e.preventDefault();
        o.echelle = Math.max(0.08, Math.min(8, o.echelle * (e.deltaY < 0 ? 1.06 : 0.94)));
        this.changer();
      }, { passive: false });
      this._clavier = e => {
        if (!document.body.contains(cv)) return window.removeEventListener("keydown", this._clavier);
        if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? this.retablir() : this.annuler(); return; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); this.retablir(); return; }
        const o = this.selectionne; if (!o) return;
        const pas = e.shiftKey ? 10 : 2;
        if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); this.supprimer(); }
        else if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          if (e.key === "ArrowLeft") o.x -= pas;
          if (e.key === "ArrowRight") o.x += pas;
          if (e.key === "ArrowUp") o.y -= pas;
          if (e.key === "ArrowDown") o.y += pas;
          this.changer();
        } else if (e.key === "Escape") { this.selection = null; this.rendre(); this.onChange(this); }
      };
      window.addEventListener("keydown", this._clavier);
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

    // ---------- Exports ----------
    apercu(vue = this.vue, taille = 320, format = "image/jpeg", fond = "#f2efe8") {
      const off = document.createElement("canvas"); off.width = W * 2; off.height = H * 2;
      const c = off.getContext("2d");
      this.rendre(c, vue, false, 2);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = "destination-over";
      if (fond) { c.fillStyle = fond; c.fillRect(0, 0, off.width, off.height); }
      const out = document.createElement("canvas");
      out.width = taille; out.height = Math.round(taille * H / W);
      const oc = out.getContext("2d"); oc.imageSmoothingQuality = "high";
      oc.drawImage(off, 0, 0, out.width, out.height);
      return out.toDataURL(format, 0.85);
    }
    fichierImpression(vue, facteur = 6) {
      const z = this.produit.vues[vue].zone;
      const c = document.createElement("canvas"); c.width = z.w * facteur; c.height = z.h * facteur;
      const ctx = c.getContext("2d"); ctx.scale(facteur, facteur); ctx.translate(-z.x, -z.y);
      for (const o of this.objets[vue]) this._dessinerObjet(ctx, o);
      return c.toDataURL("image/png");
    }
  }

  // ---------- Objets (texte / image) ----------
  function police(o) { return `${o.italique ? "italic " : ""}${o.gras ? "bold " : ""}${o.taille}px "${o.police}", sans-serif`; }

  const mesure = document.createElement("canvas").getContext("2d");
  function ajuster(o) {
      if (o.type !== "texte") return;
      const c = mesure; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.font = police(o);
      if ("letterSpacing" in c) c.letterSpacing = (o.espacement || 0) + "px";
      const lignes = String(o.texte || " ").split("\n");
      const larg = Math.max(10, ...lignes.map(l => c.measureText(l || " ").width));
      if (o.courbe && lignes.length === 1) {
        const theta = Math.abs(o.courbe) / 100 * Math.PI * 1.6, r = larg / theta;
        const fleche = r * (1 - Math.cos(Math.min(theta, Math.PI * 1.6) / 2));
        o.w = (theta >= Math.PI ? 2 * r : 2 * r * Math.sin(theta / 2)) + o.taille;
        o.h = fleche + o.taille * 1.25;
        o._r = r; o._fleche = fleche; o._theta = theta;
      } else {
        o.w = larg + 8; o.h = lignes.length * o.taille * 1.15 + 6; o._r = 0;
      }
      c.restore();
    }

  function dessinerObjet(ctx, o, onLoad) {
      ctx.save();
      ctx.translate(o.x, o.y); ctx.rotate(o.rot * Math.PI / 180); ctx.scale(o.echelle * (o.miroir ? -1 : 1), o.echelle);
      if (o.type === "texte") {
        if (o.w == null) ajuster(o);
        ctx.font = police(o); ctx.textAlign = "center"; ctx.textBaseline = "middle";
        if ("letterSpacing" in ctx) ctx.letterSpacing = (o.espacement || 0) + "px";
        const ecrire = (t, x, y) => {
          if (o.contour) { ctx.lineWidth = Math.max(2, o.taille / 9); ctx.strokeStyle = o.contour; ctx.lineJoin = "round"; ctx.strokeText(t, x, y); }
          ctx.fillStyle = o.couleur; ctx.fillText(t, x, y);
        };
        const lignes = String(o.texte).split("\n");
        if (o.courbe && lignes.length === 1 && o._r) {
          // Texte en arc : chaque lettre posée sur un cercle
          const r = o._r, haut = o.courbe > 0, sens = haut ? 1 : -1;
          const lettres = [...lignes[0]];
          const largeurs = lettres.map(l => ctx.measureText(l).width + (o.espacement || 0));
          const total = largeurs.reduce((a, b) => a + b, 0);
          let a = -total / r / 2;
          const cy = haut ? r - o._fleche / 2 : -r + o._fleche / 2;
          if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
          lettres.forEach((l, i) => {
            const am = a + largeurs[i] / r / 2;
            ctx.save();
            ctx.translate(r * Math.sin(am), cy - sens * r * Math.cos(am));
            ctx.rotate(sens * am);
            ecrire(l, 0, 0);
            ctx.restore();
            a += largeurs[i] / r;
          });
        } else {
          const lh = o.taille * 1.15;
          lignes.forEach((l, i) => ecrire(l, 0, (i - (lignes.length - 1) / 2) * lh));
        }
      } else {
        const img = imagesPretes[o.src];
        if (img) ctx.drawImage(img, -o.w / 2, -o.h / 2, o.w, o.h);
        else precharger(o.src).then(() => onLoad && onLoad()).catch(() => {});
      }
      ctx.restore();
    }


  // ---------- Mockups réalistes ----------
  // mockups/{produit}-{vue}.webp : niveaux de gris = lumière (128 neutre), alpha = silhouette.
  const VERSION_MOCKUPS = "7";
  const mockups = {}, mockupsPrets = {};
  function chargerMockup(id, vue) {
    const cle = id + "-" + vue;
    if (!mockups[cle]) mockups[cle] = new Promise((ok, ko) => {
      const img = new Image();
      img.onload = () => { mockupsPrets[cle] = img; ok(img); };
      img.onerror = () => { mockupsPrets[cle] = false; ko(new Error("mockup " + cle)); };
      img.src = `mockups/${cle}.webp?v=${VERSION_MOCKUPS}`;
    });
    return mockups[cle];
  }
  function toileHorsEcran(c, w, h) {
    if (!c) c = document.createElement("canvas");
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return c;
  }
  // Tissu recoloré : silhouette remplie de la couleur, puis lumière en "hard-light"
  function base(img, couleur, w, h) {
    const c = toileHorsEcran(null, w, h), x = c.getContext("2d");
    x.drawImage(img, 0, 0, w, h);
    x.globalCompositeOperation = "source-in"; x.fillStyle = couleur; x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = "hard-light"; x.drawImage(img, 0, 0, w, h);
    return c;
  }
  /** Dessine produit + impression. ctx doit déjà avoir la transformation d'échelle e. */
  function composer(ctx, { produit, vue, couleur, objets, e, cache = {}, onLoad }) {
    const def = produit.vues[vue], z = def.zone, cle = produit.id + "-" + vue;
    const img = mockupsPrets[cle];
    if (!img) {
      if (img === undefined) chargerMockup(produit.id, vue).then(() => onLoad && onLoad()).catch(() => {});
      // Repli vectoriel (le temps du chargement, ou si l'image est absente)
      def.dessiner(ctx, couleur);
      ctx.save(); ctx.beginPath(); ctx.rect(z.x, z.y, z.w, z.h); ctx.clip();
      for (const o of objets) dessinerObjet(ctx, o, onLoad);
      ctx.restore();
      return;
    }
    const pw = Math.max(1, Math.round(W * e)), ph = Math.max(1, Math.round(H * e));
    const cleBase = cle + couleur + pw;
    if (!cache.base || cache.base.cle !== cleBase) cache.base = { cle: cleBase, c: base(img, couleur, pw, ph) };
    ctx.save();
    ctx.shadowColor = "rgba(30,22,10,.20)"; ctx.shadowBlur = 26 * e; ctx.shadowOffsetY = 14 * e;
    ctx.drawImage(cache.base.c, 0, 0, W, H);
    ctx.restore();
    if (!objets.length) return;
    // Impression : dessinée sur un calque, puis la lumière du tissu est appliquée dessus
    const L = cache.L = toileHorsEcran(cache.L, pw, ph), M = cache.M = toileHorsEcran(cache.M, pw, ph);
    const lx = L.getContext("2d"), mx = M.getContext("2d");
    lx.setTransform(1, 0, 0, 1, 0, 0); lx.globalCompositeOperation = "source-over"; lx.globalAlpha = 1; lx.clearRect(0, 0, pw, ph);
    lx.setTransform(e, 0, 0, e, 0, 0);
    lx.save(); lx.beginPath(); lx.rect(z.x, z.y, z.w, z.h); lx.clip();
    for (const o of objets) dessinerObjet(lx, o, onLoad);
    lx.restore();
    lx.setTransform(1, 0, 0, 1, 0, 0);
    if (def.cylindre) {
      // Objet cylindrique (mug) : l'impression s'enroule autour du corps
      const { cx, r } = def.cylindre, pas = Math.max(1, Math.round(2 * e));
      mx.globalCompositeOperation = "copy"; mx.drawImage(L, 0, 0);
      lx.clearRect(0, 0, pw, ph);
      for (let x = Math.floor((cx - r) * e); x < Math.ceil((cx + r) * e); x += pas) {
        const t0 = Math.max(-1, Math.min(1, (x / e - cx) / r)), t1 = Math.max(-1, Math.min(1, ((x + pas) / e - cx) / r));
        const u0 = (cx + r * Math.asin(t0)) * e, u1 = (cx + r * Math.asin(t1)) * e;
        if (u1 - u0 > 0.01) lx.drawImage(M, u0, 0, u1 - u0, ph, x, 0, pas, ph);
      }
    }
    mx.globalCompositeOperation = "copy"; mx.drawImage(L, 0, 0);
    lx.globalCompositeOperation = "hard-light"; lx.globalAlpha = 0.95; lx.drawImage(img, 0, 0, pw, ph); lx.globalAlpha = 1;
    lx.globalCompositeOperation = "destination-in"; lx.drawImage(M, 0, 0); lx.drawImage(img, 0, 0, pw, ph);
    lx.globalCompositeOperation = "source-over";
    ctx.save(); ctx.globalAlpha = 0.97; ctx.drawImage(L, 0, 0, W, H); ctx.restore();
  }
  /** Vignette autonome (catalogue, marketplace) : renvoie un canvas qui se complète au chargement. */
  // Placement d'un design dans la zone : centre, haut (poitrine), coeur (petit logo), grand ; décalage vertical et taille réglables
  const COEF = { centre: 0.78, haut: 0.62, coeur: 0.3, grand: 1 };
  function placer(zone, w, h, pl = {}) {
    const mode = COEF[pl.mode] ? pl.mode : "centre";
    // « Grand format » occupe toute la zone imprimable ; les autres positions se calent sur la zone standard
    const z = mode === "grand" ? zone : (zone.std || zone);
    const sMax = Math.min((z.w * 0.96) / w, (z.h * 0.96) / h);
    const s = sMax * COEF[mode] * Math.min(1.25, Math.max(0.4, pl.taille || 1));
    const dw = w * s, dh = h * s;
    let x = z.x + z.w / 2, y;
    if (mode === "coeur") { x = z.x + z.w - dw / 2 - z.w * 0.06; y = z.y + z.h * 0.06 + dh / 2; }
    else if (mode === "haut") y = z.y + z.h * 0.02 + dh / 2;
    else if (mode === "grand") y = z.y + z.h / 2;
    else y = z.y + Math.min(z.h * 0.42, z.h - dh / 2);
    y += (pl.decalage || 0) * z.h;
    y = Math.max(zone.y + dh / 2, Math.min(zone.y + zone.h - dh / 2, y));
    return { x, y, echelle: s };
  }

  function vignette(produit, couleur, { vue = "front", designSrc = null, taille = 400, placement = null } = {}) {
    const c = document.createElement("canvas"), e = taille / W;
    c.width = Math.round(W * e); c.height = Math.round(H * e);
    const ctx = c.getContext("2d"), cache = {};
    let objets = [];
    const dessiner = () => { ctx.setTransform(e, 0, 0, e, 0, 0); ctx.clearRect(0, 0, W, H); composer(ctx, { produit, vue, couleur, objets, e, cache, onLoad: dessiner }); };
    if (designSrc) precharger(designSrc).then(img => {
      const z0 = produit.vues[vue].zone, z = placement ? z0 : (z0.std || z0), r = img.naturalWidth / img.naturalHeight || 1;
      const w = r >= 1 ? 300 : 300 * r, h = r >= 1 ? 300 / r : 300;
      const pos = placement ? placer(z, w, h, placement) : (() => { const s = Math.min((z.w * 0.96) / w, (z.h * 0.8) / h); return { x: z.x + z.w / 2, y: z.y + (h * s) / 2 + z.h * 0.03, echelle: s }; })();
      objets = [{ type: "image", src: designSrc, w, h, x: pos.x, y: pos.y, echelle: pos.echelle, rot: 0 }];
      dessiner();
    }).catch(() => {});
    dessiner();
    return c;
  }

  // ---------- Outils ----------
  function lum(hex) {
    const n = parseInt(String(hex).slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  const policesChargees = {};
  // Les polices de l'éditeur (Anton, Bebas…) ne sont chargées qu'au besoin : l'accueil reste léger
  let feuillePolices = null;
  function chargerFeuillePolices() {
    if (feuillePolices) return feuillePolices;
    feuillePolices = new Promise(ok => {
      const l = document.createElement("link"); l.rel = "stylesheet";
      l.href = "https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Archivo+Black&family=Oswald:wght@600&family=Montserrat:wght@500;800&family=Playfair+Display:ital,wght@0,700;1,700&family=Pacifico&family=Lobster&family=Permanent+Marker&family=Caveat:wght@700&family=Righteous&family=Bungee&family=Abril+Fatface&family=Dancing+Script:wght@700&family=Russo+One&display=swap";
      l.onload = l.onerror = () => ok(); document.head.appendChild(l); setTimeout(ok, 4000);
    });
    return feuillePolices;
  }
  function chargerPolice(nom) {
    if (!nom || !document.fonts || !document.fonts.load) return Promise.resolve();
    if (!policesChargees[nom]) policesChargees[nom] = chargerFeuillePolices().then(() => document.fonts.load(`48px "${nom}"`)).catch(() => {});
    return policesChargees[nom];
  }
  // Retire le fond d'une image, quelle que soit sa couleur (blanc, noir, couleur unie, dégradé léger) :
  // la couleur du fond est déduite des bords, puis on « remplit » depuis les bords tout ce qui lui ressemble.
  // Les zones de même couleur à l'intérieur du dessin (non reliées au bord) sont conservées.
  function retirerFond(src, tolerance = 42) {
    return precharger(src).then(img => {
      const c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
      const W = c.width, H = c.height, ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, W, H), px = d.data;
      // 1. Couleur dominante des bords (déjà transparents exclus)
      const compte = new Map(), bord = [];
      const noter = i => { if (px[i * 4 + 3] < 20) return; bord.push(i); const k = (px[i * 4] >> 4) << 8 | (px[i * 4 + 1] >> 4) << 4 | (px[i * 4 + 2] >> 4); compte.set(k, (compte.get(k) || 0) + 1); };
      for (let x = 0; x < W; x++) { noter(x); noter((H - 1) * W + x); }
      for (let y = 1; y < H - 1; y++) { noter(y * W); noter(y * W + W - 1); }
      if (!bord.length) return src; // déjà transparent
      let cle = 0, max = 0; compte.forEach((n, k) => { if (n > max) { max = n; cle = k; } });
      let r = 0, g = 0, b = 0, n = 0;
      bord.forEach(i => { const k = (px[i * 4] >> 4) << 8 | (px[i * 4 + 1] >> 4) << 4 | (px[i * 4 + 2] >> 4); if (k === cle) { r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; n++; } });
      r /= n; g /= n; b /= n;
      const dist = i => { const dr = px[i * 4] - r, dg = px[i * 4 + 1] - g, db = px[i * 4 + 2] - b; return Math.sqrt(dr * dr * .3 + dg * dg * .59 + db * db * .11) * 1.7; };
      // 2. Remplissage depuis les bords : le fond devient transparent, avec un bord adouci
      const vu = new Uint8Array(W * H), pile = new Int32Array(W * H); let sp = 0;
      const bande = 28;
      bord.forEach(i => { if (!vu[i] && dist(i) <= tolerance + bande) { vu[i] = 1; pile[sp++] = i; } });
      while (sp) {
        const i = pile[--sp], e = dist(i);
        if (e <= tolerance) px[i * 4 + 3] = 0;
        else { px[i * 4 + 3] = Math.min(px[i * 4 + 3], Math.round(255 * (e - tolerance) / bande)); continue; } // bord : on n'avance plus
        const x = i % W, y = (i / W) | 0;
        if (x > 0 && !vu[i - 1] && dist(i - 1) <= tolerance + bande) { vu[i - 1] = 1; pile[sp++] = i - 1; }
        if (x < W - 1 && !vu[i + 1] && dist(i + 1) <= tolerance + bande) { vu[i + 1] = 1; pile[sp++] = i + 1; }
        if (y > 0 && !vu[i - W] && dist(i - W) <= tolerance + bande) { vu[i - W] = 1; pile[sp++] = i - W; }
        if (y < H - 1 && !vu[i + W] && dist(i + W) <= tolerance + bande) { vu[i + W] = 1; pile[sp++] = i + W; }
      }
      ctx.putImageData(d, 0, 0);
      return c.toDataURL("image/png");
    });
  }

  Editeur.precharger = precharger;
  Editeur.vignette = vignette;
  Editeur.placer = placer;
  Editeur.chargerMockup = chargerMockup;
  Editeur.chargerPolice = chargerPolice;
  Editeur.chargerFeuillePolices = chargerFeuillePolices;
  Editeur.retirerFond = retirerFond;
  Editeur.lum = lum;
  window.SamaEditeur = Editeur;
})();
