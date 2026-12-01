// Collection « Sénégal » : religion, lutte, musique, cuisine, villes, nature, citoyenneté, wolof.
// Dessins vectoriels originaux (400 x 400). Aucune personne réelle n'est représentée.
(function () {
  const svg = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">${inner}</svg>`;
  const etoile = (cx, cy, R, r, n = 5, rot = -90) => {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = (rot + i * 180 / n) * Math.PI / 180, d = i % 2 ? r : R; p.push((cx + d * Math.cos(a)).toFixed(1) + "," + (cy + d * Math.sin(a)).toFixed(1)); }
    return p.join(" ");
  };
  const NOIR = "Arial Black, Impact, Helvetica, sans-serif", SERIF = "Georgia, 'Times New Roman', serif";
  const ciel = (n, seed = 3) => Array.from({ length: n }, (_, i) => {
    const x = 60 + ((i * 97 + seed * 31) % 280), y = 50 + ((i * 53 + seed * 17) % 140), r = 1 + (i % 3) * 0.6;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.5 + (i % 4) * 0.12}"/>`;
  }).join("");
  const croissant = (cx, cy, r, couleur, fond) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${couleur}"/><circle cx="${cx + r * 0.38}" cy="${cy - r * 0.18}" r="${r * 0.86}" fill="${fond}"/>`;

  const collection = [
    // ---------------- Religion ----------------
    { id: "touba", nom: "Touba, la ville sainte", createur: "SamaPrint Studio", prix: 1500, tags: ["Religion", "Villes", "Sénégal"], vitrine: "#ffffff",
      svg: svg(`<defs><linearGradient id="nuit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03261a"/><stop offset="1" stop-color="#0a5c36"/></linearGradient>
        <clipPath id="rond"><circle cx="200" cy="175" r="150"/></clipPath></defs>
        <g clip-path="url(#rond)"><rect x="40" y="20" width="320" height="320" fill="url(#nuit)"/>${ciel(22, 5)}
        ${croissant(292, 82, 22, "#f2c94c", "#05301f")}
        <g fill="#f2c94c">
          <path d="M120 262 Q150 196 180 262 Z M220 262 Q250 196 280 262 Z"/>
          <path d="M160 262 Q200 176 240 262 Z" fill="#e8b23a"/>
          ${[64, 336].map(x => `<rect x="${x - 6}" y="196" width="12" height="80"/><path d="M${x - 9} 198 L${x} 176 L${x + 9} 198 Z"/>`).join("")}
          ${[112, 288].map(x => `<rect x="${x - 7}" y="160" width="14" height="116"/><rect x="${x - 11}" y="186" width="22" height="5"/><path d="M${x - 10} 162 L${x} 136 L${x + 10} 162 Z"/>`).join("")}
          <rect x="190" y="74" width="20" height="200"/>
          ${[108, 150, 196].map(y => `<rect x="181" y="${y}" width="38" height="7" rx="2"/>`).join("")}
          <path d="M184 76 Q200 46 216 76 Z"/><rect x="198.5" y="30" width="3" height="20"/>
          ${croissant(200, 28, 7, "#f2c94c", "#03261a")}
          <rect x="44" y="262" width="312" height="44"/>
        </g>
        <g fill="#062e1c">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<path d="M${62 + i * 29} 306 L${62 + i * 29} 282 Q${73 + i * 29} 268 ${84 + i * 29} 282 L${84 + i * 29} 306 Z"/>`).join("")}</g>
        <rect x="40" y="306" width="320" height="40" fill="#f2c94c" opacity=".9"/></g>
        <circle cx="200" cy="175" r="150" fill="none" stroke="#f2c94c" stroke-width="5"/>
        <text x="200" y="368" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="42" fill="#0a5c36" letter-spacing="12">TOUBA</text>
        <text x="200" y="393" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="15" fill="#b8860b" letter-spacing="9">MAGAL</text>`) },

    { id: "tivaouane", nom: "Tivaouane, cité du Gamou", createur: "SamaPrint Studio", prix: 1500, tags: ["Religion", "Villes", "Sénégal"], vitrine: "#ffffff",
      svg: svg(`<defs><linearGradient id="cr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b3b5c"/><stop offset="1" stop-color="#1d6f8c"/></linearGradient>
        <clipPath id="arche"><path d="M60 330 L60 150 Q60 30 200 30 Q340 30 340 150 L340 330 Z"/></clipPath></defs>
        <g clip-path="url(#arche)"><rect x="50" y="20" width="300" height="320" fill="url(#cr)"/>${ciel(18, 9)}
        ${croissant(108, 86, 18, "#f6e7b0", "#0c3f60")}
        <g fill="#fdf7e6">
          <path d="M130 236 Q130 150 200 140 Q270 150 270 236 Z"/>
          <rect x="196" y="112" width="8" height="30"/>${croissant(200, 108, 8, "#fdf7e6", "#0c3f60")}
          ${[96, 304].map(x => `<rect x="${x - 9}" y="110" width="18" height="190"/><rect x="${x - 13}" y="150" width="26" height="6"/><rect x="${x - 13}" y="200" width="26" height="6"/><path d="M${x - 12} 112 Q${x} 82 ${x + 12} 112 Z"/><rect x="${x - 1.5}" y="72" width="3" height="16"/>`).join("")}
          <rect x="70" y="236" width="260" height="90"/>
        </g>
        <path d="M130 236 Q130 150 200 140" fill="none" stroke="#d8c58c" stroke-width="3"/>
        <g fill="#0c3f60">${[0, 1, 2, 3, 4].map(i => `<path d="M${92 + i * 46} 326 L${92 + i * 46} 284 Q${110 + i * 46} 258 ${128 + i * 46} 284 L${128 + i * 46} 326 Z"/>`).join("")}</g>
        <rect x="50" y="318" width="300" height="20" fill="#c9a227"/></g>
        <path d="M60 330 L60 150 Q60 30 200 30 Q340 30 340 150 L340 330 Z" fill="none" stroke="#c9a227" stroke-width="5"/>
        <text x="200" y="368" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="36" fill="#0b3b5c" letter-spacing="7">TIVAOUANE</text>
        <text x="200" y="393" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="15" fill="#c9a227" letter-spacing="9">GAMOU</text>`) },

    // ---------------- Renaissance / Dakar ----------------
    { id: "renaissance", nom: "Renaissance africaine", createur: "SamaPrint Studio", prix: 1500, tags: ["Villes", "Vintage", "Dakar"], vitrine: "#e6d5b3",
      svg: svg(`<defs><linearGradient id="aube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd23f"/><stop offset=".5" stop-color="#f28c28"/><stop offset="1" stop-color="#e4312b"/></linearGradient>
        <clipPath id="c"><circle cx="200" cy="170" r="140"/></clipPath></defs>
        <g clip-path="url(#c)"><rect x="60" y="30" width="280" height="280" fill="url(#aube)"/>
        <circle cx="200" cy="200" r="62" fill="#fff4c2"/>
        ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => { const a = (-180 + i * 15) * Math.PI / 180; return `<line x1="${200 + 70 * Math.cos(a)}" y1="${200 + 70 * Math.sin(a)}" x2="${200 + 150 * Math.cos(a)}" y2="${200 + 150 * Math.sin(a)}" stroke="#fff4c2" stroke-width="4" opacity=".5"/>`; }).join("")}
        <path d="M40 262 Q110 168 176 238 Q214 196 252 230 Q300 150 380 252 L380 340 L40 340 Z" fill="#141414"/>
        <rect x="292" y="168" width="10" height="34" fill="#141414"/><path d="M288 168 L306 168 L297 156 Z" fill="#141414"/>
        <path d="M302 172 L360 150 L360 190 Z" fill="#fff4c2" opacity=".55"/>
        ${[0, 1, 2, 3].map(i => `<rect x="40" y="${270 + i * 16}" width="340" height="${5 + i}" fill="#1d6f8c" opacity="${0.9 - i * 0.12}"/>`).join("")}</g>
        <circle cx="200" cy="170" r="140" fill="none" stroke="#141414" stroke-width="6"/>
        <text x="200" y="350" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="38" fill="#141414" letter-spacing="1">RENAISSANCE</text>
        <text x="200" y="382" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="22" fill="#e4312b">africaine · Dakar</text>`) },

    // ---------------- Lutte ----------------
    { id: "laamb", nom: "Laamb, lutte sénégalaise", createur: "Moussa N.", prix: 2000, tags: ["Sport", "Lutte", "Streetwear"], vitrine: "#ffffff",
      svg: svg(`<circle cx="200" cy="175" r="150" fill="#f28c28"/><circle cx="200" cy="175" r="150" fill="none" stroke="#141414" stroke-width="6"/>
        <ellipse cx="200" cy="306" rx="130" ry="16" fill="#c96a14"/>
        <g fill="#141414" stroke="#141414" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="148" cy="108" r="24" stroke="none"/>
          <path d="M120 140 Q150 124 182 140 L206 206 Q176 226 146 214 Z"/>
          <path d="M150 214 L132 300 M176 216 L190 300" stroke-width="26" fill="none"/>
          <path d="M178 150 Q218 150 236 178" stroke-width="18" fill="none"/>
          <path d="M126 150 Q110 190 148 206" stroke-width="18" fill="none"/>
          <circle cx="252" cy="108" r="24" stroke="none"/>
          <path d="M280 140 Q250 124 218 140 L194 206 Q224 226 254 214 Z"/>
          <path d="M250 214 L268 300 M224 216 L210 300" stroke-width="26" fill="none"/>
          <path d="M222 150 Q182 150 164 178" stroke-width="18" fill="none"/>
        </g>
        <path d="M144 212 Q176 228 206 206 L208 222 Q176 240 146 228 Z" fill="#ffd23f"/>
        <path d="M256 212 Q224 228 194 206 L192 222 Q224 240 254 228 Z" fill="#ffffff"/>
        ${[[118, 168], [282, 168], [140, 280], [260, 280]].map(([x, y]) => `<rect x="${x - 6}" y="${y - 4}" width="12" height="8" rx="2" fill="#e4312b"/>`).join("")}
        <text x="200" y="372" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="58" fill="#141414" letter-spacing="10">LAAMB</text>
        <text x="200" y="396" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="18" fill="#c96a14">bàkk · mbapatt · arène</text>`) },

    { id: "roi-arenes", nom: "Roi des arènes", createur: "SamaPrint Studio", prix: 1500, tags: ["Sport", "Lutte", "Typo"], vitrine: "#141414",
      svg: svg(`<path d="M120 120 L150 60 L180 110 L200 46 L220 110 L250 60 L280 120 Z" fill="#ffd23f" stroke="#141414" stroke-width="5" stroke-linejoin="round"/>
        ${[150, 200, 250].map((x, i) => `<circle cx="${x}" cy="${[60, 46, 60][i]}" r="8" fill="#e4312b" stroke="#141414" stroke-width="3"/>`).join("")}
        <rect x="120" y="120" width="160" height="18" fill="#ffd23f" stroke="#141414" stroke-width="5"/>
        <text x="200" y="214" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="74" fill="#fff" stroke="#141414" stroke-width="10" paint-order="stroke">ROI DES</text>
        <text x="200" y="296" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="78" fill="#ffd23f" stroke="#141414" stroke-width="10" paint-order="stroke">ARÈNES</text>
        <rect x="90" y="318" width="220" height="8" fill="#e4312b"/><text x="200" y="356" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="20" fill="#fff" letter-spacing="8">LAAMB · DAKAR</text>`) },

    // ---------------- Musique ----------------
    { id: "mbalax", nom: "Mbalax, le rythme du sabar", createur: "Ibrahima F.", prix: 1500, tags: ["Musique", "Culture"], vitrine: "#141414",
      svg: svg(`${[0, 1, 2, 3].map(i => `<path d="M${70 - i * 14} ${220 - i * 40} Q${40 - i * 14} 200 ${70 - i * 14} ${180 + i * 40}" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" opacity="${1 - i * 0.2}" transform="translate(0 -${i * 0})"/>`).join("")}
        ${[0, 1, 2, 3].map(i => `<path d="M${330 + i * 14} ${220 - i * 40} Q${360 + i * 14} 200 ${330 + i * 14} ${180 + i * 40}" fill="none" stroke="#ffd23f" stroke-width="5" stroke-linecap="round" opacity="${1 - i * 0.2}"/>`).join("")}
        ${[[130, 100, 1], [200, 70, 1.15], [270, 100, 1]].map(([x, y, k]) => `
          <path d="M${x - 34 * k} ${y} L${x + 34 * k} ${y} L${x + 20 * k} ${y + 190 * k} L${x - 20 * k} ${y + 190 * k} Z" fill="#c96a14" stroke="#141414" stroke-width="5" stroke-linejoin="round"/>
          <ellipse cx="${x}" cy="${y}" rx="${34 * k}" ry="${9 * k}" fill="#f3e3b8" stroke="#141414" stroke-width="5"/>
          ${[0, 1, 2, 3, 4].map(j => `<line x1="${x - 30 * k + j * 15 * k}" y1="${y + 8}" x2="${x - 18 * k + j * 9 * k}" y2="${y + 80 * k}" stroke="#141414" stroke-width="2.5"/>`).join("")}
          ${[0, 1, 2, 3, 4].map(j => `<rect x="${x - 22 * k + j * 10 * k}" y="${y + 78 * k}" width="${6 * k}" height="${14 * k}" rx="2" fill="#ffd23f" stroke="#141414" stroke-width="2"/>`).join("")}
          <path d="M${x - 26 * k} ${y + 130 * k} L${x + 26 * k} ${y + 130 * k}" stroke="#e4312b" stroke-width="${7 * k}"/>`).join("")}
        <line x1="230" y1="40" x2="300" y2="74" stroke="#141414" stroke-width="7" stroke-linecap="round"/>
        <text x="200" y="350" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="60" fill="#ffd23f" stroke="#141414" stroke-width="6" paint-order="stroke" letter-spacing="4">MBALAX</text>
        <text x="200" y="382" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="20" fill="#e4312b">le rythme du sabar</text>`) },

    // ---------------- Cuisine ----------------
    { id: "ceebu-jen", nom: "Ceebu jën", createur: "Awa D.", prix: 1000, tags: ["Cuisine", "Culture"], vitrine: "#ffffff",
      svg: svg(`<ellipse cx="200" cy="186" rx="162" ry="132" fill="#1d3557"/><ellipse cx="200" cy="180" rx="150" ry="120" fill="#f4f1ea"/>
        <ellipse cx="200" cy="182" rx="122" ry="94" fill="#e2672a"/>
        ${Array.from({ length: 90 }, (_, i) => `<ellipse cx="${100 + (i * 37) % 200}" cy="${110 + (i * 23) % 140}" rx="4" ry="2" fill="#f5a05a" transform="rotate(${(i * 47) % 180} ${100 + (i * 37) % 200} ${110 + (i * 23) % 140})"/>`).join("")}
        <path d="M120 176 Q190 128 262 172 Q192 214 120 176 Z" fill="#9b5b2e" stroke="#5a3214" stroke-width="3"/>
        <path d="M262 172 L298 146 L292 178 L300 204 Z" fill="#9b5b2e" stroke="#5a3214" stroke-width="3"/>
        <path d="M150 170 L156 182 M176 162 L182 178 M202 158 L208 176 M228 160 L232 176" stroke="#5a3214" stroke-width="3"/>
        <circle cx="140" cy="170" r="4" fill="#141414"/>
        <rect x="200" y="200" width="56" height="16" rx="8" fill="#f28c28" transform="rotate(-18 228 208)"/>
        <rect x="128" y="206" width="48" height="16" rx="8" fill="#f28c28" transform="rotate(14 152 214)"/>
        <circle cx="180" cy="238" r="22" fill="#6fb34a"/><path d="M164 236 Q180 222 196 236 M168 246 Q180 236 192 246" stroke="#3f7a26" stroke-width="3" fill="none"/>
        <ellipse cx="244" cy="128" rx="28" ry="14" fill="#4b2a5c" transform="rotate(-20 244 128)"/>
        <rect x="128" y="120" width="46" height="18" rx="7" fill="#f3e3b8" transform="rotate(-10 150 128)"/>
        <text x="200" y="356" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="52" fill="#e2672a" stroke="#141414" stroke-width="5" paint-order="stroke">CEEBU JËN</text>
        <text x="200" y="386" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="19" fill="#1d3557">le plat national</text>`) },

    { id: "attaya", nom: "Attaya, les trois normaux", createur: "Fatou S.", prix: 1000, tags: ["Cuisine", "Culture", "Wolof"], vitrine: "#e6d5b3",
      svg: svg(`<path d="M150 70 Q150 40 196 40 Q242 40 242 70 L254 150 Q256 176 196 176 Q136 176 138 150 Z" fill="#8d99ae" stroke="#141414" stroke-width="5"/>
        <path d="M242 96 Q300 88 318 132" fill="none" stroke="#141414" stroke-width="9" stroke-linecap="round"/>
        <path d="M150 90 Q118 98 126 132" fill="none" stroke="#141414" stroke-width="8"/>
        <ellipse cx="196" cy="40" rx="22" ry="7" fill="#141414"/><circle cx="196" cy="30" r="6" fill="#141414"/>
        <path d="M318 132 Q326 180 300 224" fill="none" stroke="#a0522d" stroke-width="4" opacity=".85"/>
        ${[[110, 1], [200, 1], [290, 1]].map(([x], i) => `
          <path d="M${x - 26} 226 L${x + 26} 226 L${x + 19} 300 L${x - 19} 300 Z" fill="#fff" fill-opacity=".35" stroke="#141414" stroke-width="5" stroke-linejoin="round"/>
          <path d="M${x - 24} ${246 + i * 4} L${x + 24} ${246 + i * 4} L${x + 19} 298 L${x - 19} 298 Z" fill="${["#7a3b12", "#9c5a1c", "#c48a3a"][i]}"/>
          <path d="M${x - 26} 228 Q${x - 18} 212 ${x - 6} 222 Q${x + 4} 206 ${x + 14} 220 Q${x + 26} 212 ${x + 26} 230 L${x + 25} 246 L${x - 25} 246 Z" fill="#f3e3b8" stroke="#141414" stroke-width="3"/>`).join("")}
        <text x="200" y="352" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="52" fill="#141414" letter-spacing="4">ATTAYA</text>
        <text x="200" y="384" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="19" fill="#7a3b12">lewel · naareel · ñetteel</text>`) },

    // ---------------- Dakar populaire ----------------
    { id: "car-rapide", nom: "Car rapide", createur: "Ibrahima F.", prix: 1500, tags: ["Villes", "Dakar", "Vintage"], vitrine: "#ffffff",
      svg: svg(`<path d="M50 120 L300 120 Q340 120 350 160 L362 214 L362 262 L50 262 Z" fill="#2a6fd6" stroke="#141414" stroke-width="6" stroke-linejoin="round"/>
        <path d="M50 120 L300 120 Q336 120 346 152 L50 152 Z" fill="#ffd23f" stroke="#141414" stroke-width="5"/>
        ${[0, 1, 2, 3, 4].map(i => `<rect x="${62 + i * 50}" y="162" width="40" height="40" rx="4" fill="#cfe8f7" stroke="#141414" stroke-width="4"/>`).join("")}
        <path d="M312 162 L340 162 L352 214 L312 214 Z" fill="#cfe8f7" stroke="#141414" stroke-width="4"/>
        <rect x="50" y="210" width="312" height="10" fill="#e4312b"/>
        ${Array.from({ length: 12 }, (_, i) => `<polygon points="${etoile(66 + i * 25, 238, 7, 3)}" fill="${["#ffd23f", "#fff", "#e4312b"][i % 3]}"/>`).join("")}
        <rect x="40" y="94" width="230" height="26" rx="4" fill="none" stroke="#141414" stroke-width="5"/>
        <path d="M70 94 L82 70 L130 70 L140 94 Z M170 94 L178 76 L230 76 L236 94 Z" fill="#e4312b" stroke="#141414" stroke-width="4"/>
        <path d="M34 130 L34 252 M34 150 L50 150 M34 180 L50 180 M34 210 L50 210 M34 240 L50 240" stroke="#141414" stroke-width="5"/>
        ${[110, 300].map(x => `<circle cx="${x}" cy="266" r="30" fill="#141414"/><circle cx="${x}" cy="266" r="12" fill="#8d99ae"/>`).join("")}
        <text x="180" y="146" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="20" fill="#141414">ALHAMDOULILAH</text>
        <text x="200" y="350" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="50" fill="#2a6fd6" stroke="#141414" stroke-width="5" paint-order="stroke">CAR RAPIDE</text>
        <text x="200" y="382" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="20" fill="#e4312b">Dakar · ndank ndank</text>`) },

    // ---------------- Villes & nature ----------------
    { id: "ndar", nom: "Ndar, Saint-Louis", createur: "Aminata B.", prix: 1500, tags: ["Villes", "Histoire", "Vintage"], vitrine: "#e6d5b3",
      svg: svg(`<rect x="40" y="60" width="320" height="220" rx="16" fill="#f6e7c8"/>
        <circle cx="300" cy="110" r="28" fill="#f28c28"/>
        <g fill="none" stroke="#1d3557" stroke-width="5">
          ${[0, 1, 2, 3, 4].map(i => `<path d="M${40 + i * 64} 200 Q${72 + i * 64} 150 ${104 + i * 64} 200"/>`).join("")}
          <line x1="40" y1="200" x2="360" y2="200"/><line x1="40" y1="210" x2="360" y2="210"/>
          ${Array.from({ length: 21 }, (_, i) => `<line x1="${40 + i * 16}" y1="200" x2="${40 + i * 16 + (i % 2 ? -8 : 8)}" y2="${200 - Math.max(0, 44 * Math.sin(((i * 16) % 64) / 64 * Math.PI))}" stroke-width="2.5"/>`).join("")}
          ${[0, 1, 2, 3, 4, 5].map(i => `<line x1="${40 + i * 64}" y1="210" x2="${40 + i * 64}" y2="250" stroke-width="7"/>`).join("")}
        </g>
        ${[0, 1, 2].map(i => `<path d="M40 ${248 + i * 11} q20 -8 40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0 t40 0" fill="none" stroke="#2a9df4" stroke-width="4"/>`).join("")}
        <path d="M110 238 Q150 252 190 238 L184 248 Q150 258 116 248 Z" fill="#e4312b"/>
        <rect x="40" y="60" width="320" height="220" rx="16" fill="none" stroke="#141414" stroke-width="6"/>
        <text x="200" y="352" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="74" fill="#1d3557" letter-spacing="10">NDAR</text>
        <text x="200" y="384" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="17" fill="#e4312b" letter-spacing="7">SAINT-LOUIS DU SÉNÉGAL</text>`) },

    { id: "lac-rose", nom: "Lac Rose", createur: "Awa D.", prix: 1000, tags: ["Nature", "Voyage"], vitrine: "#ffffff",
      svg: svg(`<defs><clipPath id="o"><ellipse cx="200" cy="180" rx="160" ry="140"/></clipPath><linearGradient id="l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9cc2"/><stop offset="1" stop-color="#e2558f"/></linearGradient></defs>
        <g clip-path="url(#o)"><rect x="40" y="40" width="320" height="300" fill="#ffe9c7"/>
        <circle cx="120" cy="104" r="26" fill="#ffd23f"/>
        <path d="M40 160 Q120 140 200 158 Q280 176 360 150 L360 340 L40 340 Z" fill="url(#l)"/>
        ${[0, 1, 2, 3].map(i => `<path d="M60 ${200 + i * 26} q30 -6 60 0 t60 0 t60 0 t60 0 t60 0" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>`).join("")}
        <path d="M232 158 L262 112 L292 158 Z M270 160 L300 120 L330 160 Z" fill="#fff" stroke="#e2558f" stroke-width="3"/>
        <path d="M120 236 Q170 254 220 236 L212 250 Q170 264 128 250 Z" fill="#141414"/><line x1="170" y1="246" x2="170" y2="206" stroke="#141414" stroke-width="4"/></g>
        <ellipse cx="200" cy="180" rx="160" ry="140" fill="none" stroke="#141414" stroke-width="6"/>
        <text x="200" y="358" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="52" fill="#e2558f" stroke="#141414" stroke-width="5" paint-order="stroke" letter-spacing="4">LAC ROSE</text>
        <text x="200" y="388" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="20" fill="#141414">Retba · Sénégal</text>`) },

    { id: "casamance", nom: "Casamance verte", createur: "Moussa N.", prix: 1500, tags: ["Nature", "Voyage", "Région"], vitrine: "#ffffff",
      svg: svg(`<circle cx="200" cy="172" r="150" fill="#0a5c36"/>
        <circle cx="270" cy="110" r="30" fill="#ffd23f"/>
        <path d="M50 230 Q200 200 350 230 L350 330 L50 330 Z" fill="#1d6f8c"/>
        ${[0, 1, 2].map(i => `<path d="M60 ${250 + i * 18} q25 -8 50 0 t50 0 t50 0 t50 0 t50 0 t50 0" fill="none" stroke="#8ec5ee" stroke-width="3"/>`).join("")}
        <path d="M150 232 Q140 160 150 70" fill="none" stroke="#3b2412" stroke-width="12" stroke-linecap="round"/>
        ${[[-60, 40], [-30, 20], [10, 10], [40, 30], [70, 55]].map(([dx, dy]) => `<path d="M150 74 Q${150 + dx / 2} ${74 - 30 + dy / 2} ${150 + dx} ${74 + dy}" fill="none" stroke="#6fb34a" stroke-width="10" stroke-linecap="round"/>`).join("")}
        <path d="M250 234 Q248 180 256 130" fill="none" stroke="#3b2412" stroke-width="9" stroke-linecap="round"/>
        ${[[-44, 30], [-20, 14], [14, 10], [40, 30]].map(([dx, dy]) => `<path d="M256 134 Q${256 + dx / 2} ${110 + dy / 2} ${256 + dx} ${134 + dy}" fill="none" stroke="#9bd36a" stroke-width="8" stroke-linecap="round"/>`).join("")}
        <path d="M110 286 Q170 302 230 286 L222 298 Q170 312 118 298 Z" fill="#ffd23f"/>
        <circle cx="200" cy="172" r="150" fill="none" stroke="#141414" stroke-width="6"/>
        <text x="200" y="360" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="38" fill="#0a5c36" letter-spacing="2">CASAMANCE</text>
        <text x="200" y="390" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="19" fill="#1d6f8c">Ziguinchor · Cap Skirring</text>`) },

    // ---------------- Citoyenneté ----------------
    { id: "devise", nom: "Un Peuple, Un But, Une Foi", createur: "SamaPrint Studio", prix: 0, tags: ["Citoyenneté", "Sénégal", "Typo"], vitrine: "#ffffff",
      svg: svg(`<polygon points="${etoile(200, 82, 54, 22)}" fill="#00853F" stroke="#141414" stroke-width="4" stroke-linejoin="round"/>
        <rect x="60" y="150" width="93" height="10" fill="#00853F"/><rect x="153" y="150" width="94" height="10" fill="#FDEF42"/><rect x="247" y="150" width="93" height="10" fill="#E31B23"/>
        <text x="200" y="218" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="46" fill="#141414" letter-spacing="1">UN PEUPLE</text>
        <text x="200" y="276" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="50" fill="#00853F" letter-spacing="2">UN BUT</text>
        <text x="200" y="334" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="50" fill="#E31B23" letter-spacing="2">UNE FOI</text>
        <rect x="60" y="356" width="280" height="4" fill="#141414"/><text x="200" y="388" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="18" fill="#141414">République du Sénégal · 1960</text>`) },

    { id: "ma-voix", nom: "Ma voix compte", createur: "SamaPrint Studio", prix: 0, tags: ["Citoyenneté", "Typo"], vitrine: "#ffffff",
      svg: svg(`<rect x="110" y="150" width="180" height="150" rx="10" fill="#1d3557" stroke="#141414" stroke-width="6"/>
        <rect x="150" y="146" width="100" height="12" rx="4" fill="#141414"/>
        <g transform="rotate(-8 200 110)"><rect x="160" y="40" width="80" height="112" rx="4" fill="#fff" stroke="#141414" stroke-width="5"/>
        <rect x="170" y="54" width="20" height="40" fill="#00853F"/><rect x="190" y="54" width="20" height="40" fill="#FDEF42"/><rect x="210" y="54" width="20" height="40" fill="#E31B23"/>
        <path d="M176 120 L192 136 L226 102" fill="none" stroke="#00853F" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>
        <text x="200" y="240" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="30" fill="#fff">221</text>
        <text x="200" y="350" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="38" fill="#141414">MA VOIX COMPTE</text>
        <text x="200" y="382" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="19" fill="#00853F">je suis citoyen, je vote</text>`) },

    // ---------------- Wolof ----------------
    { id: "ku-mun", nom: "Ku muñ, muñ kheewel", createur: "Fatou S.", prix: 1000, tags: ["Wolof", "Typo", "Proverbe"], vitrine: "#141414",
      svg: svg(`<rect x="70" y="70" width="260" height="260" rx="20" fill="none" stroke="#ffd23f" stroke-width="5"/>
        ${[0, 1, 2, 3, 4, 5, 6].map(i => `<circle cx="${100 + i * 33}" cy="100" r="9" fill="${["#e4312b", "#ffd23f", "#0a7c45"][i % 3]}"/><circle cx="${100 + i * 33}" cy="300" r="9" fill="${["#0a7c45", "#ffd23f", "#e4312b"][i % 3]}"/>`).join("")}
        <text x="200" y="176" text-anchor="middle" font-family="${NOIR}" font-weight="900" font-size="50" fill="#ffd23f">KU MUÑ</text>
        <text x="200" y="248" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-weight="700" font-size="44" fill="#fff">muñ kheewel</text>
        <text x="200" y="372" text-anchor="middle" font-family="${SERIF}" font-style="italic" font-size="19" fill="#ffd23f">qui patiente sera récompensé</text>`) }
  ];

  collection.forEach(d => { d.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(d.svg); d.collection = "Sénégal"; });
  // La collection passe en tête de la marketplace
  window.SAMA_DESIGNS.unshift(...collection);
})();
