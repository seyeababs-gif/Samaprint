// Catalogue produits : formes dessinées sur un canvas de 500 x 560.
(function () {
  const COULEURS_TEXTILE = [
    { nom: "Blanc", hex: "#ffffff" },
    { nom: "Noir", hex: "#141414" },
    { nom: "Vert Sénégal", hex: "#00853F" },
    { nom: "Jaune soleil", hex: "#FDEF42" },
    { nom: "Rouge", hex: "#E31B23" },
    { nom: "Bleu nuit", hex: "#1f2a44" },
    { nom: "Gris chiné", hex: "#a3a7ad" },
    { nom: "Bordeaux", hex: "#7a1f2b" },
    { nom: "Sable", hex: "#e6d5b3" },
    { nom: "Bleu ciel", hex: "#8ec5ee" }
  ];
  const TAILLES_ADULTE = ["XS", "S", "M", "L", "XL", "XXL", "3XL"];

  const TSHIRT_FRONT = "M170 40 Q250 95 330 40 L440 82 L492 198 L412 230 L396 192 L396 532 L104 532 L104 192 L88 230 L8 198 L60 82 Z";
  const TSHIRT_BACK = "M170 40 Q250 62 330 40 L440 82 L492 198 L412 230 L396 192 L396 532 L104 532 L104 192 L88 230 L8 198 L60 82 Z";
  const FEMME = "M 192 52 Q 250 {c} 308 52 Q 340 60 370 72 Q 404 108 426 156 L 386 180 Q 376 172 368 164 Q 350 250 366 330 Q 380 430 376 526 Q 250 538 124 526 Q 120 430 134 330 Q 150 250 132 164 Q 124 172 114 180 L 74 156 Q 96 108 130 72 Q 160 60 192 52 Z";
  const LONGUES = "M 182 46 Q 250 {c} 318 46 Q 354 58 392 68 Q 430 160 450 300 Q 462 400 470 470 L 474 506 L 424 512 L 418 476 Q 404 360 396 230 Q 392 380 398 528 Q 250 538 102 528 Q 108 380 104 230 Q 96 360 82 476 L 76 512 L 26 506 L 30 470 Q 38 400 50 300 Q 70 160 108 68 Q 146 58 182 46 Z";
  const DEBARDEUR = "M 196 40 Q 250 {c} 304 40 L 330 40 Q 334 122 382 170 Q 392 360 398 528 Q 250 538 102 528 Q 108 360 118 170 Q 166 122 170 40 Z";
  const HOODIE_BODY = "M160 58 L340 58 L448 110 L496 470 L430 482 L394 232 L394 534 L106 534 L106 232 L70 482 L4 470 L52 110 Z";

  const produits = [
    {
      id: "tshirt", nom: "T-shirt classique", categorie: "Vêtements", prix: 3000,
      description: "100 % coton, 180 g/m². Coupe unisexe, confortable sous la chaleur de Dakar.",
      couleurs: COULEURS_TEXTILE, tailles: ["2-4 ans", "6-8 ans", "10-12 ans", ...TAILLES_ADULTE],
      vues: {
        front: { label: "Devant", zone: { x: 130, y: 72, w: 240, h: 420, std: { x: 160, y: 92, w: 180, h: 298 } },
          dessiner(ctx, c) { corps(ctx, TSHIRT_FRONT, c); trait(ctx, "M104 192 L104 140 M396 192 L396 140 M170 40 Q250 110 330 40", c); } },
        back: { label: "Dos", zone: { x: 132, y: 62, w: 236, h: 430, std: { x: 160, y: 105, w: 180, h: 280 } },
          dessiner(ctx, c) { corps(ctx, TSHIRT_BACK, c); trait(ctx, "M104 192 L104 140 M396 192 L396 140", c); } }
      }
    },
    {
      id: "polo", nom: "Polo brodé", categorie: "Vêtements", prix: 5000,
      description: "Piqué coton 220 g/m², col et boutonnière. Idéal pour les tenues d'entreprise.",
      couleurs: COULEURS_TEXTILE, tailles: TAILLES_ADULTE,
      vues: {
        front: { label: "Devant", zone: { x: 132, y: 92, w: 236, h: 398, std: { x: 270, y: 140, w: 100, h: 90 } },
          dessiner(ctx, c) {
            corps(ctx, TSHIRT_FRONT, c);
            remplir(ctx, "M170 40 L215 120 L250 92 Z M330 40 L285 120 L250 92 Z", ombre(c, -0.12), c);
            trait(ctx, "M250 92 L250 175 M240 112 L260 112 M240 140 L260 140 M240 166 L260 166", c);
          } },
        back: { label: "Dos", zone: { x: 135, y: 70, w: 230, h: 425, std: { x: 160, y: 110, w: 180, h: 270 } },
          dessiner(ctx, c) { corps(ctx, TSHIRT_BACK, c); remplir(ctx, "M170 40 Q250 70 330 40 L330 52 Q250 82 170 52 Z", ombre(c, -0.12), c); } }
      }
    },
    {
      id: "hoodie", nom: "Sweat à capuche", categorie: "Vêtements", prix: 9000,
      description: "Molleton 280 g/m², poche kangourou. Parfait pour les soirées fraîches de l'harmattan.",
      couleurs: COULEURS_TEXTILE.filter(c => c.nom !== "Jaune soleil"), tailles: TAILLES_ADULTE,
      vues: {
        front: { label: "Devant", zone: { x: 130, y: 115, w: 240, h: 370, std: { x: 165, y: 168, w: 170, h: 200 } },
          dessiner(ctx, c) {
            corps(ctx, HOODIE_BODY, c);
            remplir(ctx, "M160 58 Q250 -20 340 58 Q310 128 250 134 Q190 128 160 58 Z", ombre(c, -0.15), c);
            trait(ctx, "M160 400 L340 400 L372 486 L128 486 Z M232 134 L226 210 M268 134 L274 210 M106 506 L394 506", c);
          } },
        back: { label: "Dos", zone: { x: 125, y: 180, w: 250, h: 320, std: { x: 160, y: 205, w: 180, h: 240 } },
          dessiner(ctx, c) {
            corps(ctx, HOODIE_BODY, c);
            remplir(ctx, "M160 58 Q250 10 340 58 L320 120 Q250 140 180 120 Z", ombre(c, -0.1), c);
            trait(ctx, "M106 506 L394 506", c);
          } }
      }
    },
    {
      id: "tshirt-femme", nom: "T-shirt femme", categorie: "Vêtements", prix: 3500,
      description: "Coupe ajustée, col rond dégagé, coton doux 160 g/m².",
      couleurs: COULEURS_TEXTILE, tailles: ["XS", "S", "M", "L", "XL", "XXL"],
      vues: {
        front: { label: "Devant", zone: { x: 150, y: 70, w: 200, h: 420, std: { x: 172, y: 102, w: 156, h: 274 } }, dessiner(ctx, c) { corps(ctx, FEMME.replace("{c}", "118"), c); } },
        back: { label: "Dos", zone: { x: 150, y: 60, w: 200, h: 430, std: { x: 170, y: 105, w: 160, h: 260 } }, dessiner(ctx, c) { corps(ctx, FEMME.replace("{c}", "70"), c); } }
      }
    },
    {
      id: "manches-longues", nom: "T-shirt manches longues", categorie: "Vêtements", prix: 4000,
      description: "Jersey coton 180 g/m², poignets côtelés. Pour l'harmattan et la clim.",
      couleurs: COULEURS_TEXTILE, tailles: TAILLES_ADULTE,
      vues: {
        front: { label: "Devant", zone: { x: 135, y: 72, w: 230, h: 420, std: { x: 160, y: 96, w: 180, h: 294 } }, dessiner(ctx, c) { corps(ctx, LONGUES.replace("{c}", "108"), c); } },
        back: { label: "Dos", zone: { x: 135, y: 62, w: 230, h: 428, std: { x: 162, y: 105, w: 176, h: 280 } }, dessiner(ctx, c) { corps(ctx, LONGUES.replace("{c}", "64"), c); } }
      }
    },
    {
      id: "debardeur", nom: "Débardeur", categorie: "Vêtements", prix: 2500,
      description: "Léger et respirant, parfait pour le sport et la plage.",
      couleurs: COULEURS_TEXTILE, tailles: ["XS", "S", "M", "L", "XL", "XXL"],
      vues: {
        front: { label: "Devant", zone: { x: 140, y: 150, w: 220, h: 345, std: { x: 166, y: 145, w: 168, h: 255 } }, dessiner(ctx, c) { corps(ctx, DEBARDEUR.replace("{c}", "124"), c); } },
        back: { label: "Dos", zone: { x: 140, y: 115, w: 220, h: 380, std: { x: 170, y: 120, w: 160, h: 270 } }, dessiner(ctx, c) { corps(ctx, DEBARDEUR.replace("{c}", "76"), c); } }
      }
    },
    {
      id: "casquette", nom: "Casquette", categorie: "Accessoires", prix: 2500,
      description: "Coton sergé, fermeture réglable. Taille unique.",
      couleurs: COULEURS_TEXTILE.filter(c => ["Blanc", "Noir", "Vert Sénégal", "Rouge", "Bleu nuit", "Sable"].includes(c.nom)),
      tailles: ["Unique"],
      vues: {
        front: { label: "Devant", zone: { x: 150, y: 118, w: 200, h: 180, std: { x: 168, y: 140, w: 164, h: 150 } },
          dessiner(ctx, c) {
            corps(ctx, "M90 330 Q86 112 250 104 Q414 112 410 330 Z", c, false);
            trait(ctx, "M250 104 L250 330 M170 120 Q150 220 160 330 M330 120 Q350 220 340 330", c);
            remplir(ctx, "M60 330 Q250 296 440 330 Q452 404 250 418 Q48 404 60 330 Z", ombre(c, -0.08), c);
            cercle(ctx, 250, 108, 9, ombre(c, -0.15));
          } }
      }
    },
    {
      id: "tote", nom: "Tote bag", categorie: "Accessoires", prix: 2000,
      description: "Toile de coton épaisse, anses longues. Le sac réutilisable pour le marché.",
      couleurs: [{ nom: "Naturel", hex: "#efe4cc" }, { nom: "Noir", hex: "#141414" }, { nom: "Blanc", hex: "#ffffff" }, { nom: "Vert Sénégal", hex: "#00853F" }],
      tailles: ["Unique"],
      vues: {
        front: { label: "Face A", zone: { x: 105, y: 250, w: 290, h: 280, std: { x: 125, y: 270, w: 250, h: 240 } },
          dessiner(ctx, c) { anses(ctx, c); corps(ctx, "M88 186 L412 186 L432 540 L68 540 Z", c, false); } },
        back: { label: "Face B", zone: { x: 105, y: 250, w: 290, h: 280, std: { x: 125, y: 270, w: 250, h: 240 } },
          dessiner(ctx, c) { anses(ctx, c); corps(ctx, "M88 186 L412 186 L432 540 L68 540 Z", c, false); } }
      }
    },
    {
      id: "coussin", nom: "Coussin", categorie: "Maison", prix: 4000,
      description: "45 × 45 cm, housse en toile de coton avec garnissage. Un cadeau qui marque.",
      couleurs: [{ nom: "Blanc", hex: "#ffffff" }, { nom: "Naturel", hex: "#efe4cc" }, { nom: "Noir", hex: "#141414" }, { nom: "Gris chiné", hex: "#a3a7ad" }, { nom: "Bleu ciel", hex: "#8ec5ee" }],
      tailles: ["45 × 45 cm"],
      vues: { front: { label: "Face", zone: { x: 60, y: 100, w: 380, h: 370, std: { x: 95, y: 125, w: 310, h: 310 } }, dessiner(ctx, c) { corps(ctx, "M 74 112 Q 160 98 250 104 Q 340 98 426 112 Q 440 200 434 304 Q 440 408 426 496 Q 340 510 250 504 Q 160 510 74 496 Q 60 408 66 304 Q 60 200 74 112 Z", c, false); } } }
    },
    {
      id: "coque", nom: "Coque de téléphone", categorie: "Accessoires", prix: 3000,
      description: "Coque rigide brillante, impression haute définition. Tous les iPhone de 11 à 17 Pro Max, Samsung, Tecno, Infinix, Redmi.",
      couleurs: [{ nom: "Blanc", hex: "#ffffff" }, { nom: "Noir", hex: "#141414" }, { nom: "Vert Sénégal", hex: "#00853F" }, { nom: "Rouge", hex: "#E31B23" }, { nom: "Bleu nuit", hex: "#1f2a44" }, { nom: "Rose", hex: "#f4b6c8" }, { nom: "Sable", hex: "#e6d5b3" }],
      libelleTaille: "Modèle",
      tailles: ["iPhone 11", "iPhone 12", "iPhone 13", "iPhone 13 Pro", "iPhone 14", "iPhone 14 Pro", "iPhone 14 Pro Max", "iPhone 15", "iPhone 15 Pro", "iPhone 15 Pro Max", "iPhone 16", "iPhone 16 Pro", "iPhone 16 Pro Max", "iPhone 17", "iPhone 17 Pro", "iPhone 17 Pro Max", "Samsung A15", "Samsung A25", "Samsung A35", "Samsung S24", "Tecno Spark 20", "Tecno Camon 30", "Infinix Hot 40", "Redmi Note 13", "Autre modèle"],
      vues: { front: { label: "Dos", zone: { x: 122, y: 150, w: 256, h: 372, std: { x: 132, y: 162, w: 236, h: 360 } },
        dessiner(ctx, c) {
          corps(ctx, "M 158 17 L 341 17 Q 388 17 388 64 L 388 499 Q 388 546 341 546 L 158 546 Q 111 546 111 499 L 111 64 Q 111 17 158 17 Z", c, false);
          remplir(ctx, "M 150 35 L 215 35 Q 237 35 237 57 L 237 129 Q 237 151 215 151 L 150 151 Q 128 151 128 129 L 128 57 Q 128 35 150 35 Z", "#1b1b1b", "#1b1b1b");
        } } }
    },
    {
      id: "mug", nom: "Mug céramique", categorie: "Maison", prix: 2500,
      description: "330 ml, compatible lave-vaisselle. Pour ton café Touba du matin.",
      couleurs: [{ nom: "Blanc", hex: "#ffffff" }, { nom: "Noir", hex: "#141414" }],
      tailles: ["330 ml"],
      vues: {
        front: { label: "Face", zone: { x: 66, y: 150, w: 240, h: 266 }, cylindre: { cx: 186, r: 149 },
          dessiner(ctx, c) {
            ctx.save(); ctx.lineWidth = 34; ctx.strokeStyle = c;
            ctx.beginPath(); ctx.ellipse(392, 320, 62, 90, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
            ctx.lineWidth = 2; ctx.strokeStyle = "rgba(0,0,0,.25)";
            ctx.beginPath(); ctx.ellipse(392, 320, 79, 107, 0, -Math.PI / 2, Math.PI / 2); ctx.stroke();
            ctx.restore();
            corps(ctx, "M118 150 L382 150 L376 470 Q374 506 338 506 L162 506 Q126 506 124 470 Z", c, false);
            remplir(ctx, "M118 150 Q250 176 382 150 Q250 128 118 150 Z", ombre(c, -0.2), c);
          } }
      }
    }
  ];

  // ---------- Helpers de dessin ----------
  function corps(ctx, d, couleur, plis = true) {
    const p = new Path2D(d);
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,.18)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 8;
    ctx.fillStyle = couleur; ctx.fill(p);
    ctx.restore();
    ctx.save(); ctx.clip(p);
    const g = ctx.createLinearGradient(0, 0, 500, 0);
    g.addColorStop(0, "rgba(0,0,0,.10)"); g.addColorStop(0.25, "rgba(255,255,255,.06)");
    g.addColorStop(0.75, "rgba(255,255,255,.03)"); g.addColorStop(1, "rgba(0,0,0,.12)");
    ctx.fillStyle = g; ctx.fillRect(0, 0, 500, 560);
    // Volume : lumière douce sur la poitrine, ombre en bas
    const r = ctx.createRadialGradient(230, 210, 10, 250, 260, 300);
    r.addColorStop(0, "rgba(255,255,255,.10)"); r.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = r; ctx.fillRect(0, 0, 500, 560);
    const b = ctx.createLinearGradient(0, 380, 0, 560);
    b.addColorStop(0, "rgba(0,0,0,0)"); b.addColorStop(1, "rgba(0,0,0,.07)");
    ctx.fillStyle = b; ctx.fillRect(0, 0, 500, 560);
    // Plis légers du tissu
    if (plis) {
    ctx.globalCompositeOperation = "multiply";
    ctx.strokeStyle = "rgba(0,0,0,.035)"; ctx.lineCap = "round";
    [[112, 196, 150, 268, 18], [388, 196, 350, 268, 18], [140, 500, 200, 470, 22], [360, 500, 300, 470, 22]].forEach(([x1, y1, x2, y2, l]) => {
      ctx.lineWidth = l; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2 + 8, (y1 + y2) / 2, x2, y2); ctx.stroke();
    });
    ctx.globalCompositeOperation = "source-over";
    }
    ctx.restore();
    ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = contour(couleur); ctx.stroke(p); ctx.restore();
  }
  function trait(ctx, d, couleur) {
    ctx.save(); ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.strokeStyle = contour(couleur); ctx.stroke(new Path2D(d)); ctx.restore();
  }
  function remplir(ctx, d, fill, couleur) {
    const p = new Path2D(d);
    ctx.save(); ctx.fillStyle = fill; ctx.fill(p);
    ctx.lineWidth = 2; ctx.strokeStyle = contour(couleur); ctx.stroke(p); ctx.restore();
  }
  function cercle(ctx, x, y, r, fill) { ctx.save(); ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  function anses(ctx, c) {
    ctx.save(); ctx.lineWidth = 16; ctx.strokeStyle = ombre(c, -0.1); ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(170, 196); ctx.bezierCurveTo(170, 20, 330, 20, 330, 196); ctx.stroke(); ctx.restore();
  }
  function lum(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  function contour(hex) { return lum(hex) > 0.5 ? "rgba(0,0,0,.28)" : "rgba(255,255,255,.22)"; }
  function ombre(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = v => Math.max(0, Math.min(255, Math.round(v + 255 * k)));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }

  window.SAMA_PRODUITS = produits;
  window.SAMA_TAILLES_ADULTE = TAILLES_ADULTE;
})();
