// Images « Premium » : téléchargées une fois depuis le CDN Higgsfield, redimensionnées et mises en cache.
// PNG décodé / encodé en pur Node (zlib), sans aucune dépendance.
"use strict";
const fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

// Décode un PNG 8 bits (RGB, RGBA, gris, gris+alpha, palette), non entrelacé → RGBA
function decoder(buf) {
  if (!buf.subarray(0, 8).equals(SIG)) throw new Error("Pas un PNG");
  let pos = 8, w, h, prof, type, entrelace, idat = [], palette = null, trns = null;
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos), nom = buf.toString("ascii", pos + 4, pos + 8), data = buf.subarray(pos + 8, pos + 8 + len);
    if (nom === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); prof = data[8]; type = data[9]; entrelace = data[12]; }
    else if (nom === "PLTE") palette = data;
    else if (nom === "tRNS") trns = data;
    else if (nom === "IDAT") idat.push(data);
    else if (nom === "IEND") break;
    pos += 12 + len;
  }
  if (prof !== 8 || entrelace) throw new Error("PNG non pris en charge");
  const canaux = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!canaux) throw new Error("Type PNG inconnu");
  const brut = zlib.inflateSync(Buffer.concat(idat)), ligne = w * canaux, px = Buffer.alloc(ligne * h);
  for (let y = 0, p = 0; y < h; y++) {
    const filtre = brut[p++], o = y * ligne, prec = o - ligne;
    for (let x = 0; x < ligne; x++) {
      const v = brut[p++], a = x >= canaux ? px[o + x - canaux] : 0, b = y ? px[prec + x] : 0, c = y && x >= canaux ? px[prec + x - canaux] : 0;
      let r;
      switch (filtre) {
        case 0: r = v; break;
        case 1: r = v + a; break;
        case 2: r = v + b; break;
        case 3: r = v + ((a + b) >> 1); break;
        case 4: { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); r = v + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c); break; }
        default: throw new Error("Filtre PNG invalide");
      }
      px[o + x] = r & 255;
    }
  }
  const rgba = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const s = i * canaux, d = i * 4;
    if (type === 6) { rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = px[s + 3]; }
    else if (type === 2) { rgba[d] = px[s]; rgba[d + 1] = px[s + 1]; rgba[d + 2] = px[s + 2]; rgba[d + 3] = 255; }
    else if (type === 0) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]; rgba[d + 3] = 255; }
    else if (type === 4) { rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s]; rgba[d + 3] = px[s + 1]; }
    else { const k = px[s]; rgba[d] = palette[k * 3]; rgba[d + 1] = palette[k * 3 + 1]; rgba[d + 2] = palette[k * 3 + 2]; rgba[d + 3] = trns && k < trns.length ? trns[k] : 255; }
  }
  return { w, h, rgba };
}

function encoder({ w, h, rgba }) {
  const ligne = w * 4, brut = Buffer.alloc((ligne + 1) * h);
  for (let y = 0; y < h; y++) {
    const o = y * ligne, d = y * (ligne + 1);
    brut[d] = 4; // Paeth
    for (let x = 0; x < ligne; x++) {
      const a = x >= 4 ? rgba[o + x - 4] : 0, b = y ? rgba[o - ligne + x] : 0, c = y && x >= 4 ? rgba[o - ligne + x - 4] : 0;
      const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c);
      brut[d + 1 + x] = (rgba[o + x] - (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
    }
  }
  const morceau = (nom, data) => {
    const t = Buffer.alloc(4); t.writeUInt32BE(data.length);
    const nd = Buffer.concat([Buffer.from(nom, "ascii"), data]), crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(nd));
    return Buffer.concat([t, nd, crc]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([SIG, morceau("IHDR", ihdr), morceau("IDAT", zlib.deflateSync(brut, { level: 9 })), morceau("IEND", Buffer.alloc(0))]);
}

// Si l'image n'a aucune transparence, retire le fond blanc depuis les bords (remplissage par diffusion)
function retirerFondBlanc(img) {
  const { w, h, rgba } = img;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 250) return img;
  const vu = new Uint8Array(w * h), pile = [];
  const blanc = i => rgba[i * 4] > 232 && rgba[i * 4 + 1] > 232 && rgba[i * 4 + 2] > 232;
  for (let x = 0; x < w; x++) pile.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) pile.push(y * w, y * w + w - 1);
  while (pile.length) {
    const i = pile.pop();
    if (vu[i] || !blanc(i)) continue;
    vu[i] = 1; rgba[i * 4 + 3] = 0;
    const x = i % w;
    if (x > 0) pile.push(i - 1); if (x < w - 1) pile.push(i + 1);
    if (i >= w) pile.push(i - w); if (i < w * (h - 1)) pile.push(i + w);
  }
  return img;
}

// Recadre sur le contenu visible (marge 2 %) puis réduit par moyenne de zone (alpha prémultiplié)
function recadrer(img) {
  const { w, h, rgba } = img;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (rgba[(y * w + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return img;
  const m = Math.round(Math.max(x1 - x0, y1 - y0) * 0.02);
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(w - 1, x1 + m); y1 = Math.min(h - 1, y1 + m);
  const nw = x1 - x0 + 1, nh = y1 - y0 + 1, out = Buffer.alloc(nw * nh * 4);
  for (let y = 0; y < nh; y++) rgba.copy(out, y * nw * 4, ((y + y0) * w + x0) * 4, ((y + y0) * w + x1 + 1) * 4);
  return { w: nw, h: nh, rgba: out };
}

function reduire(img, max) {
  const { w, h, rgba } = img, k = Math.max(w, h) / max;
  if (k <= 1) return img;
  const nw = Math.max(1, Math.round(w / k)), nh = Math.max(1, Math.round(h / k)), out = Buffer.alloc(nw * nh * 4);
  for (let Y = 0; Y < nh; Y++) {
    const ya = Math.floor(Y * h / nh), yb = Math.max(ya + 1, Math.floor((Y + 1) * h / nh));
    for (let X = 0; X < nw; X++) {
      const xa = Math.floor(X * w / nw), xb = Math.max(xa + 1, Math.floor((X + 1) * w / nw));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
        const i = (y * w + x) * 4, al = rgba[i + 3];
        r += rgba[i] * al; g += rgba[i + 1] * al; b += rgba[i + 2] * al; a += al; n++;
      }
      const d = (Y * nw + X) * 4;
      if (a) { out[d] = Math.round(r / a); out[d + 1] = Math.round(g / a); out[d + 2] = Math.round(b / a); }
      out[d + 3] = Math.round(a / n);
    }
  }
  return { w: nw, h: nh, rgba: out };
}

const TAILLES = { g: 1200, m: 360 };
const ORIGINE = /^https:\/\/d8j0ntlcm91z4\.cloudfront\.net\/[\w\/.-]+\.(png|webp|jpe?g|mp4|glb)$/;

function creerPremium(dossierDonnees, listeDesigns) {
  const dossier = path.join(dossierDonnees, "premium");
  fs.mkdirSync(dossier, { recursive: true });
  const enCours = new Map();

  async function original(d) {
    const f = path.join(dossier, d.id + "-orig" + extension(d));
    if (fs.existsSync(f)) return fs.readFileSync(f);
    if (!ORIGINE.test(d.distant || "")) throw new Error("Source non autorisée");
    const r = await fetch(d.distant, { signal: AbortSignal.timeout(180000) });
    if (!r.ok) throw new Error("Téléchargement impossible (" + r.status + ")");
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 100) throw new Error("Fichier vide");
    const tmp = f + "." + crypto.randomBytes(4).toString("hex") + ".tmp";
    fs.writeFileSync(tmp, buf); fs.renameSync(tmp, f);
    return buf;
  }

  const extension = d => { const m = /\.(webp|jpe?g|mp4|glb)$/.exec(d.distant || ""); return m ? "." + m[1] : ".png"; };
  async function preparer(d) {
    const sortie = t => path.join(dossier, `${d.id}-${t}${extension(d)}`);
    if (Object.keys(TAILLES).every(t => fs.existsSync(sortie(t)))) return;
    const buf = await original(d);
    let img;
    try { img = recadrer(retirerFondBlanc(decoder(buf))); }
    catch (e) { for (const t of Object.keys(TAILLES)) fs.writeFileSync(sortie(t), buf); return; } // format exotique : on sert l'original
    for (const [t, max] of Object.entries(TAILLES)) {
      const tmp = sortie(t) + ".tmp";
      fs.writeFileSync(tmp, encoder(reduire(img, max))); fs.renameSync(tmp, sortie(t));
    }
  }

  function obtenir(id, taille) {
    const d = listeDesigns().find(x => x.id === id);
    if (!d) return Promise.resolve(null);
    if (extension(d) !== ".png") {
      // Photos, vidéos : servies telles quelles (déjà légères), téléchargées une seule fois
      const f = path.join(dossier, d.id + "-orig" + extension(d));
      if (fs.existsSync(f)) return Promise.resolve(f);
      if (!enCours.has(id)) enCours.set(id, original(d).finally(() => enCours.delete(id)));
      return enCours.get(id).then(() => (fs.existsSync(f) ? f : null));
    }
    const t = TAILLES[taille] ? taille : "g", f = path.join(dossier, `${id}-${t}${extension(d)}`);
    if (fs.existsSync(f)) return Promise.resolve(f);
    if (!enCours.has(id)) enCours.set(id, preparer(d).finally(() => enCours.delete(id)));
    return enCours.get(id).then(() => (fs.existsSync(f) ? f : null));
  }

  // Préchauffe le cache en arrière-plan, une image à la fois
  async function prechauffer() {
    for (const d of listeDesigns()) {
      try { await obtenir(d.id, "g"); await obtenir(d.id, "m"); } catch (e) { console.warn("Premium", d.id, ":", e.message); }
    }
  }
  return { obtenir, prechauffer };
}

module.exports = { creerPremium, decoder, encoder, reduire, recadrer, retirerFondBlanc };
