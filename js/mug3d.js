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
    const S = cv.width, R = S * 0.27, H = S * 0.62, e = 0.2, cx = S * 0.46, haut = S * 0.2;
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

    function anse(devant) {
      const th = Math.PI / 2; // anse sur le côté droit quand rot = 0
      const sx = Math.sin(th + rot), cz = Math.cos(th + rot);
      if ((cz > 0) !== devant) return;
      const y1 = haut + H * 0.2, y2 = haut + H * 0.74, d = R * 0.62;
      x.lineCap = "round";
      for (const [larg, coul] of [[R * 0.26, assombrir(couleur, fonce ? 1 : 0.74)], [R * 0.17, assombrir(couleur, fonce ? 1.6 : 0.96)]]) {
        x.beginPath();
        for (let t = 0; t <= 1.0001; t += 0.04) {
          const rho = R * 0.96 + d * Math.sin(Math.PI * t);
          const px = cx + rho * sx, py = y1 + (y2 - y1) * t + e * rho * cz;
          t === 0 ? x.moveTo(px, py) : x.lineTo(px, py);
        }
        x.strokeStyle = coul; x.lineWidth = larg; x.stroke();
      }
    }

    function dessiner() {
      x.clearRect(0, 0, S, cv.height);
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
        x.fillStyle = assombrir(couleur, fonce ? 0.6 + 0.9 * lum : 0.72 + 0.28 * lum);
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
        x.fillStyle = `rgba(0,0,0,${(1 - lum) * 0.45})`; x.fillRect(px, haut + dy, pas + 0.6, H);
        const reflet = Math.exp(-Math.pow((xn + 0.42) / 0.09, 2)) * 0.55;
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
