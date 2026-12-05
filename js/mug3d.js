// Aperçu 3D du mug : le design du client est enroulé sur un cylindre que l'on fait tourner au doigt.
// Rendu en canvas 2D par colonnes (aucune bibliothèque, fonctionne sur tous les téléphones).
(function () {
  "use strict";

  function assombrir(hex, k) {
    const n = parseInt(hex.replace("#", ""), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(v * k)));
    return `rgb(${f(n >> 16 & 255)},${f(n >> 8 & 255)},${f(n & 255)})`;
  }

  // conteneur : élément qui recevra le canvas ; opts : { texture (dataURL), couleur, arc (radians couverts par le design), hauteurDesign (0-1 de la hauteur du mug) }
  function ouvrir(conteneur, opts) {
    const css = Math.min(320, conteneur.clientWidth || 300), dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cv = document.createElement("canvas");
    cv.width = css * dpr; cv.height = css * 1.05 * dpr;
    cv.style.width = css + "px"; cv.style.height = css * 1.05 + "px"; cv.style.touchAction = "none"; cv.style.cursor = "grab";
    cv.setAttribute("aria-label", "Mug en 3D : fais-le tourner avec ton doigt");
    conteneur.appendChild(cv);
    const x = cv.getContext("2d");
    // Proportions du mug de base (330 ml) : corps droit, vue presque de face, grande anse en « D »
    const S = cv.width, R = S * 0.27, H = R * 2.45, e = 0.09, cx = S * 0.43, haut = S * 0.17;
    const couleur = opts.couleur || "#ffffff", fonce = /^#(0|1|2)/.test(couleur);
    const arc = opts.arc || 1.7, hD = (opts.hauteurDesign || 0.8) * H;

    // Texture : image du design à plat
    let tex = null;
    const img = new Image();
    img.onload = () => { tex = img; };
    img.src = opts.texture;

    // Tant que le client n'a pas touché le mug, il se balance doucement (le design et l'anse restent visibles)
    let rot = -0.35, glisse = false, dernierX = 0, inertie = 0, fini = false, touche = false; const t0 = performance.now();
    const colonne = (a) => { // a : angle à l'écran (-π/2..π/2)
      const lum = 0.5 + 0.5 * Math.cos(a);
      return lum;
    };

    // Anse en « D » comme sur le mug de base : un tube épais, attaché sous le bord et au-dessus du fond
    function anse(devant) {
      const th = Math.PI / 2; // anse sur le côté droit quand rot = 0
      const sx = Math.sin(th + rot), cz = Math.cos(th + rot);
      if ((cz > 0) !== devant) return;
      const yc = haut + H * 0.47, b = H * 0.31, a = R * 0.46, base = R * 0.86;
      const point = t => { // t de 0 (attache haute) à 1 (attache basse), demi-ellipse extérieure
        const ang = -Math.PI / 2 + Math.PI * t;
        const rho = base + a * Math.cos(ang) + R * 0.08, y = yc + b * Math.sin(ang);
        return [cx + rho * sx, y + e * rho * cz];
      };
      const trace = () => { x.beginPath(); for (let t = 0; t <= 1.0001; t += 0.025) { const [px, py] = point(t); t === 0 ? x.moveTo(px, py) : x.lineTo(px, py); } };
      x.lineCap = "round"; x.lineJoin = "round";
      const lum = 0.55 + 0.45 * Math.abs(sx);
      trace(); x.strokeStyle = assombrir(couleur, fonce ? 0.9 : 0.66 + 0.12 * lum); x.lineWidth = R * 0.36; x.stroke();
      trace(); x.strokeStyle = assombrir(couleur, fonce ? 1.4 : 0.84 + 0.14 * lum); x.lineWidth = R * 0.28; x.stroke();
      x.save(); x.translate(-R * 0.03 * sx, -R * 0.02); trace(); x.strokeStyle = fonce ? "rgba(255,255,255,.18)" : "rgba(255,255,255,.75)"; x.lineWidth = R * 0.05; x.stroke(); x.restore();
    }

    function dessiner() {
      x.clearRect(0, 0, S, cv.height);
      x.fillStyle = "#f2efe8"; x.beginPath(); x.roundRect ? x.roundRect(0, 0, S, cv.height, 18 * dpr) : x.rect(0, 0, S, cv.height); x.fill();
      // ombre au sol
      const g = x.createRadialGradient(cx, haut + H + e * R + 4 * dpr, 2, cx, haut + H + e * R + 4 * dpr, R * 1.15);
      g.addColorStop(0, "rgba(0,0,0,.28)"); g.addColorStop(1, "rgba(0,0,0,0)");
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, haut + H + e * R + 4 * dpr, R * 1.15, R * 0.16, 0, 0, Math.PI * 2); x.fill();

      anse(false);

      // corps du mug, colonne par colonne
      const pas = Math.max(1, Math.round(dpr));
      for (let i = 0; i < 2 * R; i += pas) {
        const xn = (i + pas / 2) / R - 1, a = Math.asin(Math.max(-1, Math.min(1, xn)));
        const px = cx - R + i, dy = e * R * Math.cos(a);
        const lum = colonne(a);
        x.fillStyle = assombrir(couleur, fonce ? 0.6 + 0.9 * lum : 0.8 + 0.2 * lum);
        x.fillRect(px, haut + dy, pas + 0.6, H);
        if (tex) {
          const theta = a - rot; // angle sur le mug (0 = centre du design)
          let w = ((theta + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
          const u = w / arc + 0.5;
          if (u >= 0 && u < 1) {
            const sx = u * tex.width;
            x.drawImage(tex, sx, 0, Math.max(1, Math.min(tex.width - sx, tex.width * pas / (R * Math.max(0.05, Math.cos(a)) * arc))), tex.height, px, haut + dy + (H - hD) / 2, pas + 0.6, hD);
          }
        }
        // ombrage et reflet
        x.fillStyle = `rgba(0,0,0,${(1 - lum) * 0.32})`; x.fillRect(px, haut + dy, pas + 0.6, H);
        const reflet = Math.exp(-Math.pow((xn + 0.5) / 0.07, 2)) * 0.6 + Math.exp(-Math.pow((xn - 0.62) / 0.12, 2)) * 0.22;
        if (reflet > 0.02) { x.fillStyle = `rgba(255,255,255,${reflet})`; x.fillRect(px, haut + dy, pas + 0.6, H); }
      }
      // ouverture
      const gi = x.createLinearGradient(cx - R, haut, cx + R, haut);
      gi.addColorStop(0, assombrir(couleur, fonce ? 0.45 : 0.55)); gi.addColorStop(.6, assombrir(couleur, fonce ? 0.8 : 0.78)); gi.addColorStop(1, assombrir(couleur, fonce ? 1.2 : 0.92));
      x.fillStyle = gi; x.beginPath(); x.ellipse(cx, haut, R, e * R, 0, 0, Math.PI * 2); x.fill();
      x.strokeStyle = assombrir(couleur, fonce ? 1.8 : 1); x.lineWidth = R * 0.05; x.stroke();

      anse(true);
    }

    function boucle() {
      if (fini || !cv.isConnected) return;
      if (!touche) rot = -0.25 + 0.85 * Math.sin((performance.now() - t0) / 1400);
      else if (!glisse) { rot += inertie; inertie *= 0.94; }
      dessiner();
      requestAnimationFrame(boucle);
    }
    cv.addEventListener("pointerdown", ev => { glisse = true; touche = true; dernierX = ev.clientX; inertie = 0; cv.setPointerCapture(ev.pointerId); cv.style.cursor = "grabbing"; });
    cv.addEventListener("pointermove", ev => {
      if (!glisse) return;
      const d = (ev.clientX - dernierX) / (R / dpr); dernierX = ev.clientX; rot += d; inertie = d * 0.5;
    });
    const lacher = () => { glisse = false; cv.style.cursor = "grab"; };
    cv.addEventListener("pointerup", lacher); cv.addEventListener("pointercancel", lacher);
    boucle();
    return { arreter() { fini = true; }, canvas: cv };
  }

  window.SamaMug3D = { ouvrir };
})();
