"""
Générateur de mockups réalistes SamaPrint.

Produit pour chaque produit/vue une image WebP 1000x1120 :
  - RVB : carte de lumière en niveaux de gris (128 = neutre) appliquée en "hard-light"
          sur la couleur du tissu → volume, plis, coutures, texture de la maille ;
  - Alpha : silhouette du produit.
Le navigateur recolore le produit dans n'importe quelle couleur et applique la même
lumière sur le design imprimé, qui suit ainsi les plis du tissu.

Usage : python3 tools/mockups.py   (écrit dans mockups/)
Les coordonnées sont exprimées dans l'espace 500 x 560 de l'atelier.
"""
import math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

W, H, S = 500, 560, 2            # espace logique, facteur de sortie
OW, OH = W * S, H * S
SS = 2                           # sur-échantillonnage pour l'anticrénelage
RNG = np.random.default_rng(221)
SORTIE = os.path.join(os.path.dirname(__file__), "..", "mockups")

# ---------------------------------------------------------------- chemins
def chemin(d, pas=28):
    """Convertit un chemin SVG simple (M L Q C Z absolus) en polygones."""
    tok = re.findall(r"[MLQCZ]|-?\d+(?:\.\d+)?", d)
    polys, pts, i, cmd, cur = [], [], 0, None, (0, 0)
    while i < len(tok):
        t = tok[i]
        if t in "MLQCZ":
            cmd = t; i += 1
            if cmd == "Z":
                if pts: polys.append(pts); pts = []
                continue
        n = lambda k: float(tok[i + k])
        if cmd == "M":
            if pts: polys.append(pts)
            cur = (n(0), n(1)); pts = [cur]; i += 2; cmd = "L"
        elif cmd == "L":
            cur = (n(0), n(1)); pts.append(cur); i += 2
        elif cmd == "Q":
            c, e = (n(0), n(1)), (n(2), n(3))
            for k in range(1, pas + 1):
                u = k / pas
                pts.append(((1-u)**2*cur[0] + 2*(1-u)*u*c[0] + u*u*e[0], (1-u)**2*cur[1] + 2*(1-u)*u*c[1] + u*u*e[1]))
            cur = e; i += 4
        elif cmd == "C":
            c1, c2, e = (n(0), n(1)), (n(2), n(3)), (n(4), n(5))
            for k in range(1, pas + 1):
                u = k / pas
                pts.append(tuple((1-u)**3*a + 3*(1-u)**2*u*b + 3*(1-u)*u*u*c + u**3*f for a, b, c, f in zip(cur, c1, c2, e)))
            cur = e; i += 6
    if pts: polys.append(pts)
    return polys

def masque(d=None, ellipses=(), soustraire=None):
    """Masque anticrénelé (float 0..1) à la résolution de sortie."""
    f = S * SS
    im = Image.new("L", (W * f, H * f), 0)
    dr = ImageDraw.Draw(im)
    if d:
        for p in chemin(d): dr.polygon([(x * f, y * f) for x, y in p], fill=255)
    for (cx, cy, rx, ry) in ellipses:
        dr.ellipse([(cx - rx) * f, (cy - ry) * f, (cx + rx) * f, (cy + ry) * f], fill=255)
    if soustraire:
        for p in chemin(soustraire): dr.polygon([(x * f, y * f) for x, y in p], fill=0)
    im = im.resize((OW, OH), Image.LANCZOS)
    return np.asarray(im, dtype=np.float32) / 255.0

def traits(lignes, largeur=1.0, pas=24):
    """Rastérise des polylignes/courbes (liste de chemins SVG ouverts) → image float."""
    f = S * SS
    im = Image.new("L", (W * f, H * f), 0)
    dr = ImageDraw.Draw(im)
    for d in lignes:
        for p in chemin(d, pas):
            dr.line([(x * f, y * f) for x, y in p], fill=255, width=max(1, int(largeur * f)), joint="curve")
    im = im.resize((OW, OH), Image.LANCZOS)
    return np.asarray(im, dtype=np.float32) / 255.0

def flou(a, s): return ndimage.gaussian_filter(a, s * S)
def bruit(echelle, amp=1.0):
    n = RNG.standard_normal((OH, OW)).astype(np.float32)
    n = ndimage.gaussian_filter(n, echelle * S)
    return n / (n.std() + 1e-6) * amp

# ---------------------------------------------------------------- textures
def maille():
    """Jersey : fines colonnes verticales + grain."""
    x = np.arange(OW, dtype=np.float32)[None, :]
    y = np.arange(OH, dtype=np.float32)[:, None]
    col = np.sin(x * 2 * math.pi / 2.6 + bruit(3, 0.6)) * 0.5
    rang = np.sin(y * 2 * math.pi / 3.4) * 0.25
    return col * (0.6 + 0.4 * rang) + RNG.standard_normal((OH, OW)).astype(np.float32) * 0.35

def pique():
    x = np.arange(OW, dtype=np.float32)[None, :]; y = np.arange(OH, dtype=np.float32)[:, None]
    return np.sin(x * 2 * math.pi / 4.2) * np.sin(y * 2 * math.pi / 4.2) * 0.9 + RNG.standard_normal((OH, OW)).astype(np.float32) * 0.3

def toile():
    x = np.arange(OW, dtype=np.float32)[None, :]; y = np.arange(OH, dtype=np.float32)[:, None]
    t = np.sin(x * 2 * math.pi / 5.0) * np.sign(np.sin(y * 2 * math.pi / 10.0)) + np.sin(y * 2 * math.pi / 5.0) * np.sign(np.sin(x * 2 * math.pi / 10.0))
    return t * 0.45 + bruit(0.6, 0.35)

def serge():
    x = np.arange(OW, dtype=np.float32)[None, :]; y = np.arange(OH, dtype=np.float32)[:, None]
    return np.sin((x + y) * 2 * math.pi / 4.0) * 0.7 + RNG.standard_normal((OH, OW)).astype(np.float32) * 0.25

def cotes(masque_zone, vertical=True, periode=3.2):
    x = np.arange(OW, dtype=np.float32)[None, :]; y = np.arange(OH, dtype=np.float32)[:, None]
    s = np.sin((x if vertical else y) * 2 * math.pi / (periode * S))
    return s * masque_zone

# ---------------------------------------------------------------- éclairage
LUM = np.array([-0.38, -0.58, 0.72], dtype=np.float32); LUM /= np.linalg.norm(LUM)

def eclairer(m, h, sombre=None, texture=None, tex_amp=0.035, relief=1.5, bord=34, brillance=0.0, cylindre=False):
    """Calcule la carte de lumière (1 = neutre) à partir du masque et de la hauteur."""
    gy, gx = np.gradient(h * relief)
    nz = np.ones_like(h)
    n = np.stack([-gx, -gy, nz], 0); n /= np.linalg.norm(n, axis=0, keepdims=True)
    diff = np.clip((n * LUM[:, None, None]).sum(0), 0, 1)
    plat = LUM[2]
    l = 0.30 + 0.70 * diff / plat
    # Reflet doux sur les crêtes : rend les plis visibles même sur tissu noir
    l += 0.12 * np.clip(diff / plat - 0.99, 0, None) + 0.04 * np.clip(flou(h, 4) - flou(h, 16), 0, None) / 6
    # Occlusion ambiante : les creux reçoivent moins de lumière
    ao = np.clip(flou(h, 10) - h, 0, None)
    l -= np.clip(ao * 0.018, 0, 0.35)
    # Le tissu s'arrondit vers les bords de la silhouette
    dist = ndimage.distance_transform_edt(m > 0.5) / S
    l *= 0.72 + 0.28 * (1 - np.exp(-dist / bord))
    # Lumière légèrement plus forte en haut
    l *= (1.04 - 0.08 * (np.arange(OH, dtype=np.float32)[:, None] / OH))
    if cylindre is not False:
        cx, r = cylindre
        x = (np.arange(OW, dtype=np.float32)[None, :] / S - cx) / r
        x = np.clip(x, -1, 1)
        nzc = np.sqrt(np.clip(1 - x ** 2, 0, 1))
        dc = np.clip(-0.45 * x + 0.85 * nzc, 0, 1)
        l = l * (0.35 + 0.75 * dc)
        spec = np.exp(-((x + 0.42) / 0.07) ** 2) * 0.55 + np.exp(-((x - 0.62) / 0.05) ** 2) * 0.18
        l = l + spec * brillance
    if texture is not None: l *= 1 + texture * tex_amp
    if sombre is not None: l *= 1 - sombre
    return l

def gris(l):
    """Lumière → valeur hard-light (128 neutre ; < 128 assombrit, > 128 éclaircit)."""
    g = np.where(l <= 1, 127.5 * l, 127.5 + 127.5 * np.clip((l - 1) * 1.6, 0, 1))
    return np.clip(g, 0, 255)

def sauver(nom, m, l):
    g = gris(l).astype(np.uint8)
    a = np.clip(m * 255, 0, 255).astype(np.uint8)
    im = Image.merge("RGBA", [Image.fromarray(g)] * 3 + [Image.fromarray(a)])
    os.makedirs(SORTIE, exist_ok=True)
    chemin_f = os.path.join(SORTIE, nom + ".webp")
    im.save(chemin_f, "WEBP", quality=88, method=6)
    print(f"  {nom}.webp  {os.path.getsize(chemin_f) // 1024} Ko")

def plis(liste, h):
    """Ajoute des plis : (chemin, largeur, amplitude). Amplitude < 0 = creux."""
    for d, larg, amp in liste:
        t = traits([d], 1.2)
        h += flou(t, larg) * amp * (larg * 7.5)
    return h

def couture(liste, prof=2.2, piqures=True):
    """Coutures : léger creux + points de piqûre."""
    t = traits(liste, 1.0)
    c = -flou(t, 0.9) * prof
    if piqures:
        x = np.arange(OW)[None, :]; y = np.arange(OH)[:, None]
        pts = ((np.sin(x * 2 * math.pi / (3.2 * S)) + np.sin(y * 2 * math.pi / (3.2 * S))) > 0.6).astype(np.float32)
        c -= flou(t, 0.5) * pts * 1.6
    return c

# ================================================================ PRODUITS
def tshirt(vue):
    corps = ("M 182 46 Q 250 {c} 318 46 Q 354 58 392 68 Q 438 118 472 178 L 420 214 Q 406 204 396 194 "
             "Q 392 360 398 528 Q 250 538 102 528 Q 108 360 104 194 Q 94 204 80 214 L 28 178 Q 62 118 108 68 Q 146 58 182 46 Z")
    devant = vue == "front"
    m = masque(corps.format(c=108 if devant else 64))
    interieur = masque("M 182 46 Q 250 108 318 46 Q 250 66 182 46 Z") if devant else masque("M 186 46 Q 250 60 314 46 Q 250 52 186 46 Z")
    col = masque("M 176 48 Q 250 124 324 48 L 318 46 Q 250 106 182 46 Z" if devant else "M 178 48 Q 250 76 322 48 L 316 46 Q 250 62 184 46 Z")
    h = flou(m, 16) * 34 + bruit(70, 1.4) + bruit(18, 0.12)
    h = plis([
        ("M 398 202 Q 372 222 344 238", 7, 1.3), ("M 102 202 Q 128 222 156 238", 7, 1.3),
        ("M 396 196 Q 380 250 372 300", 9, -1.0), ("M 104 196 Q 120 250 128 300", 9, -1.0),
        ("M 330 66 Q 316 110 300 140", 9, 0.9), ("M 170 66 Q 184 110 200 140", 9, 0.9),
        ("M 166 380 Q 160 450 156 524", 12, 1.4), ("M 336 388 Q 344 456 348 524", 12, 1.2),
        ("M 250 440 Q 254 486 256 530", 10, -0.9), ("M 212 470 Q 206 500 204 528", 7, 0.8),
        ("M 430 104 Q 448 146 452 190", 8, 1.0), ("M 70 104 Q 52 146 48 190", 8, 1.0),
        ("M 408 150 Q 426 180 430 206", 6, -0.8), ("M 92 150 Q 74 180 70 206", 6, -0.8),
    ], h)
    h += couture(["M 392 68 Q 398 130 396 194", "M 108 68 Q 102 130 104 194",          # emmanchures
                  "M 42 170 L 88 202", "M 458 170 L 412 202",                          # ourlets de manches
                  "M 104 514 Q 250 524 396 514"], 2.0)                                # ourlet bas
    h += couture(["M 182 46 Q 354 58 392 68" if False else "M 318 46 Q 354 58 392 68", "M 182 46 Q 146 58 108 68"], 1.2, False)
    h += col * 3 + cotes(col, True, 2.4) * 0.8
    manches = masque("M 392 68 Q 438 118 472 178 L 420 214 Q 406 204 396 194 Q 398 130 392 68 Z") + masque("M 108 68 Q 62 118 28 178 L 80 214 Q 94 204 104 194 Q 102 130 108 68 Z")
    h -= flou(manches, 3) * 6
    sombre = interieur * 0.42 + manches * 0.05
    l = eclairer(m, h, sombre, maille(), 0.03)
    sauver(f"tshirt-{vue}", m, l)

def polo(vue):
    corps = ("M 182 46 Q 250 {c} 318 46 Q 352 56 388 66 Q 432 116 464 174 L 416 206 Q 404 198 394 190 "
             "Q 390 360 396 528 Q 250 538 104 528 Q 110 360 106 190 Q 96 198 84 206 L 36 174 Q 68 116 112 66 Q 148 56 182 46 Z")
    devant = vue == "front"
    m = masque(corps.format(c=64))
    h = flou(m, 16) * 34 + bruit(70, 1.4) + bruit(18, 0.12)
    h = plis([
        ("M 394 198 Q 368 218 340 232", 7, 2.0), ("M 106 198 Q 132 218 160 232", 7, 2.0),
        ("M 168 380 Q 162 450 158 524", 12, 1.3), ("M 334 388 Q 342 456 346 524", 12, 1.2),
        ("M 426 104 Q 442 146 446 188", 8, 0.9), ("M 74 104 Q 58 146 54 188", 8, 0.9),
    ], h)
    h += couture(["M 388 66 Q 394 130 394 190", "M 112 66 Q 106 130 106 190", "M 50 166 L 92 196", "M 450 166 L 408 196",
                  "M 106 514 Q 250 524 394 514"], 2.0)
    sombre = np.zeros_like(m)
    if devant:
        pied = masque("M 178 46 Q 250 26 322 46 L 318 60 Q 250 44 182 60 Z")
        gauche = masque("M 178 50 L 226 122 L 250 98 L 236 54 Z")
        droite = masque("M 322 50 L 274 122 L 250 98 L 264 54 Z")
        patte = masque("M 238 96 L 262 96 L 262 196 L 238 196 Z")
        interieur = masque("M 236 54 Q 250 46 264 54 L 250 96 Z")
        h += pied * 3 + patte * 2.5 + flou(gauche, 1.2) * 7 + flou(droite, 1.2) * 7
        h += couture(["M 238 96 L 238 196 L 262 196 L 262 96"], 1.6, False)
        for by in (128, 164):
            b = masque(ellipses=[(250, by, 5, 5)])
            h += flou(b, 0.6) * 3; sombre += b * 0.12
        sombre += interieur * 0.45
        # ombre portée du col
        ombre = flou(np.clip(gauche + droite, 0, 1), 4) * (1 - np.clip(gauche + droite, 0, 1))
        sombre += np.roll(ombre, 6 * S, 0) * 0.35
        h += cotes(pied, True, 2.2) * 0.6
    else:
        pied = masque("M 178 46 Q 250 26 322 46 L 322 62 Q 250 44 178 62 Z")
        h += flou(pied, 1) * 5 + cotes(pied, True, 2.2) * 0.6
        sombre += np.roll(flou(pied, 3) * (1 - pied), 5 * S, 0) * 0.3
    l = eclairer(m, h, sombre, pique(), 0.04)
    sauver(f"polo-{vue}", m, l)

HOODIE = ("M 168 84 Q 128 94 100 108 Q 62 200 44 330 Q 32 420 26 474 L 24 510 L 76 514 L 80 478 Q 94 360 110 224 "
          "Q 108 380 112 498 L 112 534 L 388 534 L 388 498 Q 392 380 390 224 Q 406 360 420 478 L 424 514 L 476 510 "
          "L 474 474 Q 468 420 456 330 Q 438 200 400 108 Q 372 94 332 84 Z")

def hoodie(vue):
    devant = vue == "front"
    if devant:
        capuche = "M 160 88 Q 150 14 250 10 Q 350 14 340 88 Q 300 126 250 154 Q 200 126 160 88 Z"
    else:
        capuche = "M 172 86 Q 156 22 250 16 Q 344 22 328 86 Q 334 172 250 198 Q 166 172 172 86 Z"
    m_corps = masque(HOODIE)
    m_cap = masque(capuche)
    m = np.clip(m_corps + m_cap, 0, 1)
    h = flou(m_corps, 16) * 34 + bruit(70, 1.4) + bruit(18, 0.12)
    h = plis([
        ("M 110 230 Q 140 250 160 262", 8, 2.0), ("M 390 230 Q 360 250 340 262", 8, 2.0),
        ("M 60 260 Q 70 330 66 420", 10, 1.4), ("M 440 260 Q 430 330 434 420", 10, 1.4),
        ("M 42 440 Q 56 452 74 456", 5, -1.2), ("M 458 440 Q 444 452 426 456", 5, -1.2),
        ("M 36 400 Q 52 410 70 412", 5, 1.0), ("M 464 400 Q 448 410 430 412", 5, 1.0),
        ("M 170 300 Q 164 400 160 496", 12, 1.2), ("M 330 300 Q 338 400 342 496", 12, 1.2),
    ], h)
    bande = masque("M 112 498 L 388 498 L 388 534 L 112 534 Z")
    poignets = masque("M 26 478 L 80 480 L 76 514 L 24 510 Z") + masque("M 474 478 L 420 480 L 424 514 L 476 510 Z")
    h += cotes(np.clip(bande + poignets, 0, 1), True, 2.6) * 1.0
    h += couture(["M 112 498 L 388 498", "M 26 476 L 80 478", "M 474 476 L 420 478",
                  "M 100 108 Q 108 160 110 224", "M 400 108 Q 392 160 390 224"], 2.2)
    sombre = np.zeros_like(m)
    if devant:
        interieur = masque("M 184 86 Q 188 38 250 34 Q 312 38 316 86 Q 298 118 250 148 Q 202 118 184 86 Z")
        h += flou(m_cap - interieur * 0.9, 3) * 14
        sombre += interieur * 0.5
        poche = "M 168 384 L 332 384 Q 352 424 364 472 L 136 472 Q 148 424 168 384 Z"
        mp = masque(poche)
        h += flou(mp, 1.4) * 3
        h += couture([poche.replace(" Z", "")], 1.8)
        # ombre de la poche
        sombre += np.roll(flou(mp, 2) * (1 - mp), 3 * S, 0) * 0.25
        cord = traits(["M 236 150 Q 232 210 230 262", "M 264 150 Q 268 212 270 264"], 2.4)
        h += flou(cord, 1) * 6; sombre += cord * 0.08
        bout = masque(ellipses=[(230, 266, 3.5, 7), (270, 268, 3.5, 7)])
        h += bout * 4; sombre += bout * 0.18
    else:
        h += flou(m_cap, 5) * 7 + couture(["M 250 18 L 250 196"], 2.0)
        sombre += np.roll(flou(m_cap, 4) * (1 - m_cap), 7 * S, 0) * 0.3
    l = eclairer(m, h, sombre, maille(), 0.03)
    sauver(f"hoodie-{vue}", m, l)

def casquette():
    calotte = "M 96 330 Q 88 120 250 104 Q 412 120 404 330 Q 250 300 96 330 Z"
    visiere = "M 70 322 Q 250 286 430 322 C 426 362 330 392 250 394 C 170 392 74 362 70 322 Z"
    mc, mv = masque(calotte), masque(visiere)
    m = np.clip(mc + mv, 0, 1)
    h = flou(mc, 26) * 70 + bruit(60, 0.6)
    # panneaux
    h += couture(["M 250 106 Q 252 220 250 316", "M 250 108 Q 178 150 160 326", "M 250 108 Q 322 150 340 326"], 2.6, False)
    # visière : surface légèrement bombée + surpiqûres parallèles au bord
    hv = flou(mv, 6) * 12
    h = np.where(mv > 0.5, hv + 40, h)
    h += couture(["M 96 332 Q 250 352 404 332", "M 108 342 Q 250 368 392 342", "M 124 352 Q 250 382 376 352"], 0.9, True)
    sombre = np.zeros_like(m)
    # ombre de la visière sur le bas de la calotte et liseré clair du bord avant
    sombre += np.roll(flou(mv, 5) * (1 - mv) * mc, -8 * S, 0) * 0.30
    bouton = masque(ellipses=[(250, 104, 12, 7)])
    h += flou(bouton, 0.8) * 5
    m = np.clip(m + bouton, 0, 1)
    sombre += masque(ellipses=[(188, 176, 4, 4), (312, 176, 4, 4)]) * 0.35
    l = eclairer(m, h, sombre, serge(), 0.03, bord=34)
    sauver("casquette-front", m, l)

def tote(vue):
    sac = "M 88 192 Q 250 186 412 192 Q 422 360 432 542 Q 250 548 68 542 Q 78 360 88 192 Z"
    anse = traits(["M 160 196 Q 150 30 250 28 Q 350 30 340 196"], 22)
    anse_arr = traits(["M 172 194 Q 166 44 250 42 Q 334 44 328 194"], 20)
    ms = masque(sac)
    m = np.clip(ms + anse + anse_arr * 0.999, 0, 1)
    h = flou(ms, 14) * 20 + bruit(60, 1.2) + bruit(16, 0.15)
    h = plis([("M 120 260 Q 124 400 118 530", 14, 1.2), ("M 380 270 Q 376 400 384 530", 14, 1.0),
              ("M 250 470 Q 260 500 262 540", 10, -0.8)], h)
    h += flou(anse, 0.8) * 3 + flou(anse_arr, 0.8) * 1.5
    h += couture(["M 160 196 Q 150 30 250 28 Q 350 30 340 196"], 0.8, True) * 0
    h += couture(["M 90 214 Q 250 208 410 214"], 1.8)
    for x in (160, 340):
        h += couture([f"M {x-12} 198 L {x+12} 198 L {x+12} 226 L {x-12} 226 Z", f"M {x-12} 198 L {x+12} 226", f"M {x+12} 198 L {x-12} 226"], 1.0, False)
    sombre = anse_arr * (1 - anse) * 0.30
    sombre += flou(anse, 3) * (1 - anse) * ms * 0.2
    l = eclairer(m, h, sombre, toile(), 0.035, bord=12)
    sauver(f"tote-{vue}", m, l)

def mug():
    corps = "M 120 150 L 380 150 L 380 480 Q 380 510 350 510 L 150 510 Q 120 510 120 480 Z"
    mc = masque(corps)
    anse_ext = masque(ellipses=[(386, 322, 76, 104)])
    anse_int = masque(ellipses=[(386, 322, 46, 72)])
    x = np.arange(OW)[None, :] / S
    anse = np.clip(anse_ext - anse_int, 0, 1) * (x > 372)
    haut = masque(ellipses=[(250, 150, 130, 20)])
    m = np.clip(mc + anse + haut, 0, 1)
    h = flou(anse, 6) * 10
    interieur = masque(ellipses=[(250, 151, 120, 15)])
    sombre = interieur * 0.38 + flou(mc, 1) * 0
    l = eclairer(m, h, sombre, None, 0, bord=4, brillance=1.0, cylindre=(250, 130))
    # Anse : volume propre + reflet
    la = eclairer(anse, flou(anse, 5) * 30, None, None, 0, bord=6)
    l = np.where(anse > 0.01, la * 0.9 + 0.1 * np.exp(-(((x - 440) / 6) ** 2)), l)
    # Bord supérieur brillant
    bord = np.clip(haut - interieur, 0, 1)
    l = l + bord * 0.25
    sauver("mug-front", m, l)


FEMME = ("M 192 52 Q 250 {c} 308 52 Q 340 60 370 72 Q 404 108 426 156 L 386 180 Q 376 172 368 164 "
         "Q 350 250 366 330 Q 380 430 376 526 Q 250 538 124 526 Q 120 430 134 330 Q 150 250 132 164 Q 124 172 114 180 L 74 156 Q 96 108 130 72 Q 160 60 192 52 Z")
def tshirt_femme(vue):
    devant = vue == "front"
    m = masque(FEMME.format(c=118 if devant else 70))
    interieur = masque("M 192 52 Q 250 118 308 52 Q 250 72 192 52 Z") if devant else masque("M 196 52 Q 250 66 304 52 Q 250 58 196 52 Z")
    col = masque("M 186 54 Q 250 132 314 54 L 308 52 Q 250 116 192 52 Z" if devant else "M 188 54 Q 250 80 312 54 L 306 52 Q 250 68 194 52 Z")
    h = flou(m, 15) * 32 + bruit(70, 1.3) + bruit(18, 0.12)
    h = plis([("M 366 176 Q 344 196 322 206", 6, 1.2), ("M 134 176 Q 156 196 178 206", 6, 1.2),
              ("M 186 400 Q 180 460 176 524", 11, 1.2), ("M 316 404 Q 322 462 326 524", 11, 1.1),
              ("M 250 300 Q 252 360 250 420", 14, 0.7)], h)
    h += couture(["M 370 72 Q 372 120 368 164", "M 130 72 Q 128 120 132 164", "M 84 150 L 120 174", "M 416 150 L 380 174", "M 124 512 Q 250 522 376 512"], 1.8)
    h += col * 3 + cotes(col, True, 2.2) * 0.7
    l = eclairer(m, h, interieur * 0.42, maille(), 0.03)
    sauver(f"tshirt-femme-{vue}", m, l)

LONGUES = ("M 182 46 Q 250 {c} 318 46 Q 354 58 392 68 Q 430 160 450 300 Q 462 400 470 470 L 474 506 L 424 512 L 418 476 "
           "Q 404 360 396 230 Q 392 380 398 528 Q 250 538 102 528 Q 108 380 104 230 Q 96 360 82 476 L 76 512 L 26 506 L 30 470 Q 38 400 50 300 Q 70 160 108 68 Q 146 58 182 46 Z")
def manches_longues(vue):
    devant = vue == "front"
    m = masque(LONGUES.format(c=108 if devant else 64))
    interieur = masque("M 182 46 Q 250 108 318 46 Q 250 66 182 46 Z") if devant else masque("M 186 46 Q 250 60 314 46 Q 250 52 186 46 Z")
    col = masque("M 176 48 Q 250 124 324 48 L 318 46 Q 250 106 182 46 Z" if devant else "M 178 48 Q 250 76 322 48 L 316 46 Q 250 62 184 46 Z")
    h = flou(m, 16) * 34 + bruit(70, 1.4) + bruit(18, 0.12)
    h = plis([("M 104 236 Q 128 252 150 262", 7, 1.4), ("M 396 236 Q 372 252 350 262", 7, 1.4),
              ("M 64 260 Q 72 330 68 420", 10, 1.3), ("M 436 260 Q 428 330 432 420", 10, 1.3),
              ("M 44 430 Q 58 442 76 446", 5, -1.0), ("M 456 430 Q 442 442 424 446", 5, -1.0),
              ("M 166 380 Q 160 450 156 524", 12, 1.3), ("M 336 388 Q 344 456 348 524", 12, 1.2)], h)
    poignets = masque("M 30 478 L 80 482 L 76 512 L 26 506 Z") + masque("M 470 478 L 420 482 L 424 512 L 474 506 Z")
    h += cotes(np.clip(poignets, 0, 1), True, 2.4) * 0.9
    h += couture(["M 392 68 Q 398 150 396 230", "M 108 68 Q 102 150 104 230", "M 30 476 L 80 480", "M 470 476 L 420 480", "M 102 514 Q 250 524 398 514"], 2.0)
    h += col * 3 + cotes(col, True, 2.4) * 0.8
    l = eclairer(m, h, interieur * 0.42, maille(), 0.03)
    sauver(f"manches-longues-{vue}", m, l)

DEBARDEUR = "M 196 40 Q 250 {c} 304 40 L 330 40 Q 334 122 382 170 Q 392 360 398 528 Q 250 538 102 528 Q 108 360 118 170 Q 166 122 170 40 Z"
def debardeur(vue):
    devant = vue == "front"
    m = masque(DEBARDEUR.format(c=124 if devant else 76))
    interieur = masque("M 196 40 Q 250 124 304 40 Q 250 62 196 40 Z") if devant else masque("M 198 40 Q 250 70 302 40 Q 250 50 198 40 Z")
    bord = traits(["M 196 40 Q 250 124 304 40" if devant else "M 196 40 Q 250 76 304 40", "M 330 40 Q 334 122 382 170", "M 170 40 Q 166 122 118 170"], 7) * m
    h = flou(m, 15) * 30 + bruit(70, 1.3) + bruit(18, 0.12)
    h = plis([("M 380 176 Q 362 200 350 230", 7, 1.0), ("M 120 176 Q 138 200 150 230", 7, 1.0),
              ("M 168 380 Q 162 450 158 524", 12, 1.3), ("M 334 388 Q 342 456 346 524", 12, 1.2)], h)
    h += flou(bord, 0.8) * 2.5 + cotes(bord, False, 2.2) * 0.5
    h += couture(["M 104 514 Q 250 524 396 514"], 2.0)
    l = eclairer(m, h, interieur * 0.42, maille(), 0.03)
    sauver(f"debardeur-{vue}", m, l)

def coussin():
    d = "M 74 112 Q 160 98 250 104 Q 340 98 426 112 Q 440 200 434 304 Q 440 408 426 496 Q 340 510 250 504 Q 160 510 74 496 Q 60 408 66 304 Q 60 200 74 112 Z"
    m = masque(d)
    h = flou(m, 40) * 120 + bruit(60, 1.0)
    # pincements aux coins
    h = plis([("M 74 112 Q 100 140 120 160", 8, -1.6), ("M 426 112 Q 400 140 380 160", 8, -1.6),
              ("M 74 496 Q 100 468 120 448", 8, -1.6), ("M 426 496 Q 400 468 380 448", 8, -1.6),
              ("M 250 104 Q 252 130 250 150", 7, -0.8), ("M 250 504 Q 248 478 250 458", 7, -0.8)], h)
    passepoil = traits([d.replace(" Z", "")], 5) * m
    h += flou(passepoil, 0.9) * 6
    l = eclairer(m, h, None, toile(), 0.03, bord=30)
    sauver("coussin-front", m, l)

def rect_arrondi(x0, y0, x1, y1, r):
    return (f"M {x0 + r} {y0} L {x1 - r} {y0} Q {x1} {y0} {x1} {y0 + r} L {x1} {y1 - r} Q {x1} {y1} {x1 - r} {y1} "
            f"L {x0 + r} {y1} Q {x0} {y1} {x0} {y1 - r} L {x0} {y0 + r} Q {x0} {y0} {x0 + r} {y0} Z")

def coque():
    """Coque de téléphone vue de dos : coque recolorable, bloc photo sombre, reflet brillant."""
    m = masque(rect_arrondi(128, 28, 372, 532, 44))
    module = masque(rect_arrondi(146, 46, 252, 152, 28))
    lentilles = masque(ellipses=[(176, 76, 19, 19), (222, 76, 19, 19), (176, 122, 19, 19)])
    flash = masque(ellipses=[(222, 122, 8, 8)])
    # Relief : rebord arrondi de la coque + bloc photo en saillie
    dist = ndimage.distance_transform_edt(m > 0.5) / S
    h = np.clip(dist / 9, 0, 1) ** 0.6 * 14 + flou(module, 2) * 6
    l = eclairer(m, h, None, None, 0, relief=1.2, bord=10)
    # Bloc photo : noir laqué (indépendant de la couleur), lentilles avec reflets
    l = np.where(module > 0.5, 0.16 + 0.10 * flou(module, 3), l)
    yy, xx = np.mgrid[0:OH, 0:OW].astype(np.float32) / S
    for (cx, cy) in [(176, 76), (222, 76), (176, 122)]:
        r = np.hypot(xx - cx, yy - cy)
        anneau = np.exp(-((r - 16) / 2.2) ** 2) * 0.55
        reflet = np.exp(-(((xx - cx + 6) / 4) ** 2 + ((yy - cy + 6) / 4) ** 2)) * 0.9
        l = np.where(r < 19, 0.05 + anneau + reflet, l)
    l = l + flash * 0.9
    # Reflet brillant en diagonale (vernis de la coque)
    diag = (xx * 0.55 + yy) / 560
    l = l + m * (1 - module) * (np.exp(-((diag - 0.42) / 0.05) ** 2) * 0.18 + np.exp(-((diag - 0.55) / 0.02) ** 2) * 0.10)
    sauver("coque-front", m, l)

if __name__ == "__main__":
    print("Génération des mockups…")
    taches = {"tshirt-front": lambda: tshirt("front"), "tshirt-back": lambda: tshirt("back"),
              "polo-front": lambda: polo("front"), "polo-back": lambda: polo("back"),
              "hoodie-front": lambda: hoodie("front"), "hoodie-back": lambda: hoodie("back"),
              "casquette-front": casquette, "tote-front": lambda: tote("front"), "tote-back": lambda: tote("back"),
              "mug-front": mug,
              "tshirt-femme-front": lambda: tshirt_femme("front"), "tshirt-femme-back": lambda: tshirt_femme("back"),
              "manches-longues-front": lambda: manches_longues("front"), "manches-longues-back": lambda: manches_longues("back"),
              "debardeur-front": lambda: debardeur("front"), "debardeur-back": lambda: debardeur("back"),
              "coussin-front": coussin, "coque-front": coque}
    for nom in (sys.argv[1:] or taches): taches[nom]()
    print("Terminé.")
