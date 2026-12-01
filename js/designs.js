// Galerie de designs : motifs originaux en SVG (400 x 400).
// "createur" = exemples fictifs pour la marketplace ; remplace-les par tes vrais créateurs.
(function () {
  const svg = (inner, vb = "0 0 400 400") =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="400" height="400">${inner}</svg>`;

  function etoile(cx, cy, R, r, n = 5, rot = -90) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = (rot + (i * 180) / n) * Math.PI / 180, rad = i % 2 ? r : R;
      pts.push((cx + rad * Math.cos(a)).toFixed(1) + "," + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return pts.join(" ");
  }

  const designs = [

    // ---------- Pack « Streetwear Sénégal » ----------
    { id: "sunugaal", nom: "Sunu Gaal", createur: "SamaPrint Studio", prix: 1500, tags: ["Sport", "Sénégal", "Streetwear"],
      svg: svg(`<defs><clipPath id="c"><circle cx="200" cy="170" r="130"/></clipPath><path id="a" d="M70 170 A130 130 0 0 1 330 170"/></defs>
        <g clip-path="url(#c)"><rect x="60" y="30" width="280" height="300" fill="#ffd23f"/>
        ${[0,1,2,3,4].map(i => `<rect x="60" y="${170 + i * 22}" width="280" height="${10 + i * 2}" fill="#e4312b"/>`).join("")}
        <circle cx="200" cy="168" r="58" fill="#f28c28"/>
        <path d="M86 236 Q200 290 314 236 L298 262 Q200 300 102 262 Z" fill="#0a5c36"/>
        <path d="M96 248 Q200 292 304 248" stroke="#ffd23f" stroke-width="7" fill="none"/>
        <path d="M196 238 L196 120 L262 226 Z" fill="#fff"/></g>
        <circle cx="200" cy="170" r="130" fill="none" stroke="#141414" stroke-width="8"/>
        <text font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="34" fill="#141414" letter-spacing="6"><textPath href="#a" startOffset="50%" text-anchor="middle">SUNU GAAL</textPath></text>
        <text x="200" y="352" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="44" fill="#141414">ALLEZ LES LIONS</text>`) },
    { id: "varsity221", nom: "Dakar 221 Varsity", createur: "SamaPrint Studio", prix: 1500, tags: ["Ville", "Typo", "Streetwear"],
      svg: svg(`<defs><path id="a" d="M60 170 Q200 70 340 170"/></defs>
        <text font-family="Georgia, serif" font-weight="900" font-size="64" fill="#0a5c36" stroke="#ffd23f" stroke-width="3" paint-order="stroke" letter-spacing="4"><textPath href="#a" startOffset="50%" text-anchor="middle">DAKAR</textPath></text>
        <text x="200" y="300" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="150" fill="#ffd23f" stroke="#0a5c36" stroke-width="10" paint-order="stroke">221</text>
        <text x="200" y="300" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="150" fill="none" stroke="#141414" stroke-width="2.5">221</text>
        <text x="200" y="350" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="18" fill="#141414" letter-spacing="10">EST. SÉNÉGAL</text>
        <polygon points="${etoile(70, 330, 14, 6)}" fill="#e4312b"/><polygon points="${etoile(330, 330, 14, 6)}" fill="#e4312b"/>`) },
    { id: "teranga-sunset", nom: "Teranga Sunset", createur: "Awa D.", prix: 1500, tags: ["Nature", "Vintage", "Sénégal"],
      svg: svg(`<defs><clipPath id="s"><circle cx="200" cy="160" r="120"/></clipPath><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset=".55" stop-color="#f28c28"/><stop offset="1" stop-color="#e4312b"/></linearGradient></defs>
        <g clip-path="url(#s)"><rect x="70" y="30" width="260" height="260" fill="url(#g)"/>
        ${[0,1,2,3,4,5].map(i => `<rect x="70" y="${178 + i * 20}" width="260" height="${4 + i * 2.2}" fill="#fff"/>`).join("")}
        <path d="M150 290 L156 214 Q132 186 98 178 L100 170 Q140 178 160 204 L162 160 Q148 132 126 118 L132 112 Q156 130 170 152 Q184 124 210 112 L214 120 Q190 136 180 164 L184 204 Q204 178 246 170 L248 178 Q212 190 192 222 L196 290 Z" fill="#141414"/></g>
        <text x="200" y="340" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="56" fill="#141414" letter-spacing="3">TERANGA</text>
        <text x="200" y="372" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="20" fill="#e4312b">pays de l'hospitalité</text>`) },
    { id: "made-in-sn", nom: "Made in Sénégal", createur: "SamaPrint Studio", prix: 1000, tags: ["Sénégal", "Badge"],
      svg: svg(`<defs><path id="h" d="M80 200 A120 120 0 0 1 320 200"/><path id="b" d="M70 200 A130 130 0 0 0 330 200"/></defs>
        <circle cx="200" cy="200" r="168" fill="#141414"/><circle cx="200" cy="200" r="156" fill="none" stroke="#ffd23f" stroke-width="3" stroke-dasharray="2 8"/>
        <circle cx="200" cy="200" r="96" fill="#fff"/>
        <rect x="128" y="150" width="48" height="100" fill="#00853F"/><rect x="176" y="150" width="48" height="100" fill="#FDEF42"/><rect x="224" y="150" width="48" height="100" fill="#E31B23"/>
        <polygon points="${etoile(200, 200, 20, 8)}" fill="#00853F"/>
        <text font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="34" fill="#fff" letter-spacing="5"><textPath href="#h" startOffset="50%" text-anchor="middle">MADE IN</textPath></text>
        <text font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="34" fill="#fff" letter-spacing="5" dy="26"><textPath href="#b" startOffset="50%" text-anchor="middle">SÉNÉGAL</textPath></text>`) },
    { id: "kora", nom: "Kora", createur: "Ibrahima F.", prix: 1500, tags: ["Musique", "Culture", "Ligne"],
      svg: svg(`<g fill="none" stroke="#141414" stroke-width="6" stroke-linecap="round">
        <line x1="200" y1="30" x2="200" y2="250"/><circle cx="200" cy="290" r="78" fill="#c9a227" stroke="#141414"/>
        <ellipse cx="200" cy="290" rx="46" ry="58" fill="#f3e3b8" stroke-width="4"/>
        ${[-36,-27,-18,-9,9,18,27,36].map(dx => `<line x1="${200 + dx * .6}" y1="70" x2="${200 + dx}" y2="300" stroke-width="2"/>`).join("")}
        <path d="M168 300 L232 300" stroke-width="5"/><path d="M180 40 L220 40" stroke-width="8"/></g>
        <text x="200" y="395" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="30" fill="#141414">la musique des griots</text>`) },
    { id: "jamm-neon", nom: "Jàmm néon", createur: "Fatou S.", prix: 1000, tags: ["Wolof", "Typo", "Streetwear"],
      svg: svg(`<defs><filter id="n" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5"/></filter></defs>
        ${[["JÀMM", 150, "#ff2d87"], ["JÀMM", 250, "#2a9df4"], ["JÀMM", 350, "#ffd23f"]].map(([t, y, c]) => `
          <text x="200" y="${y}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="104" fill="none" stroke="${c}" stroke-width="7" filter="url(#n)">${t}</text>
          <text x="200" y="${y}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="104" fill="none" stroke="${c}" stroke-width="4">${t}</text>`).join("")}`) },
    { id: "afro-vagues", nom: "Vagues de l'Atlantique", createur: "Aminata B.", prix: 1000, tags: ["Mer", "Motif", "Vintage"],
      svg: svg(`<defs><clipPath id="r"><rect x="60" y="60" width="280" height="280" rx="140"/></clipPath></defs>
        <g clip-path="url(#r)"><rect x="60" y="60" width="280" height="280" fill="#1d3557"/>
        <circle cx="270" cy="130" r="38" fill="#ffd23f"/>
        ${[0,1,2,3,4,5,6,7].map(i => `<path d="M40 ${190 + i * 22} q25 -16 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 t50 0" stroke="${["#2a9df4","#8ec5ee","#fff"][i % 3]}" stroke-width="7" fill="none" stroke-linecap="round"/>`).join("")}</g>
        <rect x="60" y="60" width="280" height="280" rx="140" fill="none" stroke="#141414" stroke-width="6"/>
        <text x="200" y="385" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="30" fill="#141414" letter-spacing="8">ATLANTIQUE</text>`) },
    { id: "lion-geo", nom: "Lion géométrique", createur: "Moussa N.", prix: 2000, tags: ["Sport", "Animaux", "Streetwear"],
      svg: svg((() => {
        // Crinière en éventail de triangles + visage en facettes
        const cx = 200, cy = 190, cols = ["#f28c28", "#e4312b", "#c9a227", "#ffd23f"];
        let g = "";
        for (let i = 0; i < 24; i++) {
          const a0 = (i / 24) * Math.PI * 2, a1 = ((i + 1) / 24) * Math.PI * 2, R = i % 2 ? 165 : 140;
          g += `<polygon points="${cx},${cy} ${(cx + R * Math.cos(a0)).toFixed(1)},${(cy + R * Math.sin(a0)).toFixed(1)} ${(cx + 120 * Math.cos(a1)).toFixed(1)},${(cy + 120 * Math.sin(a1)).toFixed(1)}" fill="${cols[i % 4]}"/>`;
        }
        g += `<polygon points="200,92 270,140 282,214 240,290 200,304 160,290 118,214 130,140" fill="#ffd23f"/>
          <polygon points="200,92 270,140 200,170" fill="#f9e07a"/><polygon points="200,92 130,140 200,170" fill="#f2c94c"/>
          <polygon points="130,140 118,214 168,196" fill="#e8b23a"/><polygon points="270,140 282,214 232,196" fill="#f2c94c"/>
          <polygon points="168,196 160,290 200,304 200,236" fill="#e8b23a"/><polygon points="232,196 240,290 200,304 200,236" fill="#f9d65c"/>
          <polygon points="150,182 178,176 172,194" fill="#141414"/><polygon points="250,182 222,176 228,194" fill="#141414"/>
          <polygon points="186,232 214,232 200,252" fill="#141414"/><path d="M200 252 L200 270 M200 270 L184 280 M200 270 L216 280" stroke="#141414" stroke-width="4" fill="none" stroke-linecap="round"/>`;
        return g + `<text x="200" y="388" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="40" fill="#141414" letter-spacing="10">GAÏNDÉ</text>`;
      })()) },
    { id: "drapeau", nom: "Drapeau du Sénégal", createur: "SamaPrint", prix: 0, tags: ["Sénégal", "Sport"],
      svg: svg(`<rect x="20" y="80" width="120" height="240" fill="#00853F"/><rect x="140" y="80" width="120" height="240" fill="#FDEF42"/><rect x="260" y="80" width="120" height="240" fill="#E31B23"/><polygon points="${etoile(200, 200, 46, 18)}" fill="#00853F"/>`) },
    { id: "lions", nom: "Allez les Lions", createur: "SamaPrint", prix: 0, tags: ["Sport", "Sénégal"],
      svg: svg(`<polygon points="${etoile(200, 175, 140, 105, 14)}" fill="#c97a1e"/><circle cx="200" cy="175" r="92" fill="#f2b234"/><circle cx="168" cy="160" r="10" fill="#222"/><circle cx="232" cy="160" r="10" fill="#222"/><polygon points="184,190 216,190 200,212" fill="#5a2d0c"/><path d="M200 212 Q186 232 170 226 M200 212 Q214 232 230 226" stroke="#5a2d0c" stroke-width="5" fill="none" stroke-linecap="round"/><text x="200" y="372" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="48" fill="#00853F">GAÏNDÉ</text>`) },
    { id: "baobab", nom: "Baobab au coucher du soleil", createur: "Awa D.", prix: 1000, tags: ["Nature"],
      svg: svg(`<circle cx="200" cy="200" r="170" fill="#f7a21b"/><circle cx="200" cy="200" r="120" fill="#fbc531"/><rect x="30" y="300" width="340" height="12" rx="6" fill="#3b2412"/><path d="M178 304 L186 236 Q152 196 104 184 L108 172 Q160 184 188 220 L192 166 Q172 128 142 110 L150 101 Q182 124 202 158 Q222 118 258 102 L264 111 Q228 132 214 168 L218 222 Q248 186 300 176 L304 188 Q256 202 226 244 L230 304 Z" fill="#3b2412"/><g fill="#3b2412"><circle cx="100" cy="178" r="22"/><circle cx="140" cy="104" r="22"/><circle cx="266" cy="104" r="24"/><circle cx="306" cy="180" r="22"/><circle cx="200" cy="140" r="18"/></g>`) },
    { id: "teranga", nom: "Teranga", createur: "Moussa N.", prix: 1000, tags: ["Typo", "Sénégal"],
      svg: svg(`<text x="200" y="215" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="84" fill="#141414" letter-spacing="2">Teranga</text><rect x="60" y="240" width="93" height="10" fill="#00853F"/><rect x="153" y="240" width="94" height="10" fill="#FDEF42"/><rect x="247" y="240" width="93" height="10" fill="#E31B23"/><text x="200" y="290" text-anchor="middle" font-family="Arial" font-size="20" fill="#555" letter-spacing="6">HOSPITALITÉ</text>`) },
    { id: "dakar221", nom: "Dakar 221", createur: "Fatou S.", prix: 1000, tags: ["Ville", "Typo"],
      svg: svg(`<circle cx="200" cy="200" r="170" fill="none" stroke="#1f2a44" stroke-width="14"/><circle cx="200" cy="200" r="150" fill="none" stroke="#1f2a44" stroke-width="3"/><text x="200" y="196" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="76" fill="#1f2a44">DAKAR</text><text x="200" y="270" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="64" fill="#E31B23">221</text><polygon points="${etoile(110, 105, 14, 6)}" fill="#E31B23"/><polygon points="${etoile(290, 105, 14, 6)}" fill="#E31B23"/>`) },
    { id: "wax", nom: "Motif wax", createur: "Aminata B.", prix: 1500, tags: ["Wax", "Motif"],
      svg: svg((() => {
        let s = `<rect width="400" height="400" rx="30" fill="#1f2a44"/>`;
        const cols = ["#f7a21b", "#E31B23", "#00853F", "#FDEF42"];
        for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
          const cx = 50 + x * 100, cy = 50 + y * 100, c = cols[(x + y) % 4], c2 = cols[(x + y + 2) % 4];
          s += `<circle cx="${cx}" cy="${cy}" r="44" fill="${c}"/><circle cx="${cx}" cy="${cy}" r="30" fill="#1f2a44"/><circle cx="${cx}" cy="${cy}" r="18" fill="${c2}"/><circle cx="${cx}" cy="${cy}" r="6" fill="#fff"/>`;
        }
        return s;
      })()) },
    { id: "pirogue", nom: "Pirogue de Soumbédioune", createur: "Ibrahima F.", prix: 1500, tags: ["Mer", "Nature"],
      svg: svg(`<path d="M30 220 Q200 300 370 220 L340 262 Q200 320 60 262 Z" fill="#E31B23"/><path d="M44 240 Q200 306 356 240" stroke="#FDEF42" stroke-width="10" fill="none"/><path d="M52 254 Q200 316 348 254" stroke="#00853F" stroke-width="8" fill="none"/><path d="M30 220 Q10 196 4 172 Q24 196 46 208 Z M370 220 Q390 196 396 172 Q376 196 354 208 Z" fill="#1f2a44"/><path d="M196 222 L196 80 L280 210 Z" fill="#fff" stroke="#1f2a44" stroke-width="4"/><g stroke="#1d8fd0" stroke-width="8" fill="none" stroke-linecap="round"><path d="M20 330 Q60 310 100 330 T180 330 T260 330 T340 330 T400 320"/><path d="M0 362 Q40 342 80 362 T160 362 T240 362 T320 362 T400 352"/></g>`) },
    { id: "jamm", nom: "Jàmm rekk", createur: "Awa D.", prix: 1000, tags: ["Typo", "Wolof"],
      svg: svg(`<text x="200" y="190" text-anchor="middle" font-family="Brush Script MT, cursive" font-size="110" fill="#00853F">Jàmm</text><text x="200" y="290" text-anchor="middle" font-family="Brush Script MT, cursive" font-size="96" fill="#E31B23">rekk</text>`) },
    { id: "ndank", nom: "Ndank ndank", createur: "Moussa N.", prix: 1000, tags: ["Typo", "Wolof"],
      svg: svg(`<text x="200" y="170" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="70" fill="#141414">NDANK</text><text x="200" y="250" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="70" fill="none" stroke="#141414" stroke-width="3">NDANK</text><text x="200" y="300" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" fill="#555">mooy japp golo ci ñaay</text>`) },
    { id: "mbokk", nom: "Mbokk (famille)", createur: "Fatou S.", prix: 1000, tags: ["Famille", "Événement"],
      svg: svg(`<path d="M200 330 C80 250 40 180 80 120 C120 66 180 84 200 130 C220 84 280 66 320 120 C360 180 320 250 200 330 Z" fill="#E31B23"/><text x="200" y="210" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="52" fill="#fff">MBOKK</text>`) },
    { id: "goree", nom: "Silhouette de Gorée", createur: "Ibrahima F.", prix: 1500, tags: ["Ville", "Histoire"],
      svg: svg(`<rect x="0" y="0" width="400" height="400" rx="200" fill="#fde7c2"/><g fill="#7a1f2b"><rect x="60" y="210" width="90" height="90"/><rect x="150" y="180" width="110" height="120"/><rect x="260" y="230" width="80" height="70"/><polygon points="150,180 205,140 260,180"/><rect x="186" y="230" width="38" height="70" fill="#fde7c2"/><rect x="80" y="230" width="16" height="22" fill="#fde7c2"/><rect x="114" y="230" width="16" height="22" fill="#fde7c2"/><rect x="282" y="248" width="16" height="20" fill="#fde7c2"/></g><path d="M30 300 L370 300" stroke="#1d8fd0" stroke-width="8"/><path d="M40 320 Q80 308 120 320 T200 320 T280 320 T360 320" stroke="#1d8fd0" stroke-width="5" fill="none"/>`) },
    { id: "tabaski", nom: "Tabaski Mubarak", createur: "Aminata B.", prix: 1000, tags: ["Événement", "Fête"],
      svg: svg(`<path d="M250 60 A140 140 0 1 0 250 340 A110 110 0 1 1 250 60 Z" fill="#00853F"/><polygon points="${etoile(290, 140, 30, 12)}" fill="#FDEF42"/><text x="200" y="380" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="40" fill="#141414">Tabaski Mubarak</text>`) }
  ];

  designs.forEach(d => { d.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.svg); });
  window.SAMA_DESIGNS = designs;
})();
