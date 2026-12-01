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
    { id: "drapeau", nom: "Drapeau du Sénégal", createur: "SamaPrint", prix: 0, tags: ["Sénégal", "Sport"],
      svg: svg(`<rect x="20" y="80" width="120" height="240" fill="#00853F"/><rect x="140" y="80" width="120" height="240" fill="#FDEF42"/><rect x="260" y="80" width="120" height="240" fill="#E31B23"/><polygon points="${etoile(200, 200, 46, 18)}" fill="#00853F"/>`) },
    { id: "lions", nom: "Allez les Lions", createur: "SamaPrint", prix: 0, tags: ["Sport", "Sénégal"],
      svg: svg(`<polygon points="${etoile(200, 175, 140, 105, 14)}" fill="#c97a1e"/><circle cx="200" cy="175" r="92" fill="#f2b234"/><circle cx="168" cy="160" r="10" fill="#222"/><circle cx="232" cy="160" r="10" fill="#222"/><polygon points="184,190 216,190 200,212" fill="#5a2d0c"/><path d="M200 212 Q186 232 170 226 M200 212 Q214 232 230 226" stroke="#5a2d0c" stroke-width="5" fill="none" stroke-linecap="round"/><text x="200" y="372" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="48" fill="#00853F">GAÏNDÉ</text>`) },
    { id: "baobab", nom: "Baobab au coucher du soleil", createur: "Awa D.", prix: 1000, tags: ["Nature"],
      svg: svg(`<circle cx="200" cy="200" r="170" fill="#f7a21b"/><circle cx="200" cy="200" r="120" fill="#fbc531"/><rect x="30" y="300" width="340" height="12" rx="6" fill="#3b2412"/><path d="M178 304 L186 236 Q152 196 104 184 L108 172 Q160 184 188 220 L192 166 Q172 128 142 110 L150 101 Q182 124 202 158 Q222 118 258 102 L264 111 Q228 132 214 168 L218 222 Q248 186 300 176 L304 188 Q256 202 226 244 L230 304 Z" fill="#3b2412"/><g fill="#3b2412"><circle cx="100" cy="178" r="22"/><circle cx="140" cy="104" r="22"/><circle cx="266" cy="104" r="24"/><circle cx="306" cy="180" r="22"/><circle cx="200" cy="140" r="18"/></g>`) },
    { id: "teranga", nom: "Teranga", createur: "Moussa N.", prix: 1000, tags: ["Typo", "Sénégal"],
      svg: svg(`<text x="200" y="215" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="84" fill="#141414" letter-spacing="2">Teranga</text><rect x="60" y="240" width="93" height="10" fill="#00853F"/><rect x="153" y="240" width="94" height="10" fill="#FDEF42"/><rect x="247" y="240" width="93" height="10" fill="#E31B23"/><text x="200" y="290" text-anchor="middle" font-family="Arial" font-size="20" fill="#555" letter-spacing="6">HOSPITALITÉ</text>`) },
    { id: "dakar221", nom: "Dakar 221", createur: "Fatou S.", prix: 1000, tags: ["Ville", "Typo"],
      svg: svg(`<circle cx="200" cy="200" r="170" fill="none" stroke="#1f2a44" stroke-width="14"/><circle cx="200" cy="200" r="150" fill="none" stroke="#1f2a44" stroke-width="3"/><text x="200" y="196" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="76" fill="#1f2a44">DAKAR</text><text x="200" y="270" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="64" fill="#E31B23">221</text><polygon points="${etoile(110, 105, 14, 6)}" fill="#E31B23"/><polygon points="${etoile(290, 105, 14, 6)}" fill="#E31B23"/>`) },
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
      svg: svg(`<text x="200" y="170" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="70" fill="#141414">NDANK</text><text x="200" y="250" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="70" fill="none" stroke="#141414" stroke-width="3">NDANK</text><text x="200" y="300" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" fill="#555">mooy japp golo ci ñaay</text>`) },
    { id: "mbokk", nom: "Mbokk (famille)", createur: "Fatou S.", prix: 1000, tags: ["Famille", "Événement"],
      svg: svg(`<path d="M200 330 C80 250 40 180 80 120 C120 66 180 84 200 130 C220 84 280 66 320 120 C360 180 320 250 200 330 Z" fill="#E31B23"/><text x="200" y="210" text-anchor="middle" font-family="Arial Black, Arial" font-weight="900" font-size="52" fill="#fff">MBOKK</text>`) },
    { id: "goree", nom: "Silhouette de Gorée", createur: "Ibrahima F.", prix: 1500, tags: ["Ville", "Histoire"],
      svg: svg(`<rect x="0" y="0" width="400" height="400" rx="200" fill="#fde7c2"/><g fill="#7a1f2b"><rect x="60" y="210" width="90" height="90"/><rect x="150" y="180" width="110" height="120"/><rect x="260" y="230" width="80" height="70"/><polygon points="150,180 205,140 260,180"/><rect x="186" y="230" width="38" height="70" fill="#fde7c2"/><rect x="80" y="230" width="16" height="22" fill="#fde7c2"/><rect x="114" y="230" width="16" height="22" fill="#fde7c2"/><rect x="282" y="248" width="16" height="20" fill="#fde7c2"/></g><path d="M30 300 L370 300" stroke="#1d8fd0" stroke-width="8"/><path d="M40 320 Q80 308 120 320 T200 320 T280 320 T360 320" stroke="#1d8fd0" stroke-width="5" fill="none"/>`) },
    { id: "tabaski", nom: "Tabaski Mubarak", createur: "Aminata B.", prix: 1000, tags: ["Événement", "Fête"],
      svg: svg(`<path d="M250 60 A140 140 0 1 0 250 340 A110 110 0 1 1 250 60 Z" fill="#00853F"/><polygon points="${etoile(290, 140, 30, 12)}" fill="#FDEF42"/><text x="200" y="380" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="40" fill="#141414">Tabaski Mubarak</text>`) }
  ];

  designs.forEach(d => { d.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.svg); });
  window.SAMA_DESIGNS = designs;
})();
