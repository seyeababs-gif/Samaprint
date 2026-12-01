"""
Génère les designs « Serigne Touba » à partir de la photo source (photos-source/serigne-touba.jpg).

  python3 tools/serigne_touba.py

Sortie : designs/st-*.webp (2000 px, fond transparent) + designs/st-*-m.webp (vignettes 400 px)
"""
import os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps, ImageEnhance

ICI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ICI, "..", "photos-source", "serigne-touba.jpg")
OUT = os.path.join(ICI, "..", "designs")
F = "/usr/share/fonts/truetype/google-fonts/ofl/"
CARDO = F + "cardo/Cardo-Bold.ttf"
ANTON = F + "anton/Anton-Regular.ttf"
S = 2000
OR = (214, 170, 72)
OR_CLAIR = (246, 222, 150)
VERT = (10, 92, 54)


def photo(taille):
    """Photo agrandie, débruitée et renforcée (contraste local)."""
    im = Image.open(SRC).convert("RGB")
    w, h = im.size
    c = min(w, h)
    im = im.crop(((w - c) // 2, (h - c) // 2, (w - c) // 2 + c, (h - c) // 2 + c))
    im = im.resize((taille, taille), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=6, percent=90, threshold=2))
    g = ImageOps.autocontrast(im.convert("L"), cutoff=1)
    return g


def duotone(g, sombre, clair, gamma=1.0):
    a = (np.asarray(g).astype(np.float32) / 255.0) ** gamma
    s, c = np.array(sombre, np.float32), np.array(clair, np.float32)
    rgb = s + (c - s) * a[..., None]
    return Image.fromarray(rgb.clip(0, 255).astype(np.uint8))


def police(chemin, t):
    return ImageFont.truetype(chemin, t)


def texte_centre(d, y, txt, fnt, fill, espace=0):
    if espace:
        largeurs = [d.textlength(ch, font=fnt) for ch in txt]
        total = sum(largeurs) + espace * (len(txt) - 1)
        x = (S - total) / 2
        for ch, lw in zip(txt, largeurs):
            d.text((x, y), ch, font=fnt, fill=fill)
            x += lw + espace
    else:
        w = d.textlength(txt, font=fnt)
        d.text(((S - w) / 2, y), txt, font=fnt, fill=fill)


def texte_cercle(img, txt, fnt, rayon, fill, depart=-90, sens=1, cx=S / 2, cy=S / 2):
    """Texte posé le long d'un cercle (sens=1 : en haut, lecture horaire)."""
    d = ImageDraw.Draw(img)
    largeurs = [d.textlength(ch, font=fnt) for ch in txt]
    total = sum(largeurs)
    angle = math.radians(depart) - sens * total / rayon / 2
    for ch, lw in zip(txt, largeurs):
        a = angle + sens * lw / rayon / 2
        bloc = Image.new("RGBA", (int(lw) + 40, fnt.size * 2), (0, 0, 0, 0))
        ImageDraw.Draw(bloc).text((20, fnt.size * 0.3), ch, font=fnt, fill=fill)
        rot = math.degrees(a) + 90 if sens == 1 else math.degrees(a) - 90
        bloc = bloc.rotate(-rot, resample=Image.BICUBIC, expand=True)
        x, y = cx + rayon * math.cos(a), cy + rayon * math.sin(a)
        img.alpha_composite(bloc, (int(x - bloc.width / 2), int(y - bloc.height / 2)))
        angle += sens * lw / rayon


def etoile(d, cx, cy, R, r, fill, n=8, rot=0):
    pts = []
    for i in range(n * 2):
        a = math.radians(rot + i * 180 / n)
        rr = R if i % 2 == 0 else r
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill)


def medaillon():
    """Médaillon doré : portrait sépia dans un cercle, couronne de texte, étoiles."""
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((60, 60, S - 60, S - 60), fill=OR + (255,))
    d.ellipse((90, 90, S - 90, S - 90), fill=(28, 22, 14, 255))
    d.ellipse((330, 330, S - 330, S - 330), fill=OR + (255,))
    por = duotone(photo(S - 700), (30, 20, 8), (252, 236, 196), 0.95)
    masque = Image.new("L", por.size, 0)
    ImageDraw.Draw(masque).ellipse((0, 0, por.width - 1, por.height - 1), fill=255)
    img.paste(por, (350, 350), masque)
    # Couronne de petits points
    for i in range(72):
        a = math.radians(i * 5)
        x, y = S / 2 + 905 * math.cos(a), S / 2 + 905 * math.sin(a)
        d.ellipse((x - 7, y - 7, x + 7, y + 7), fill=OR_CLAIR + (255,))
    f = police(CARDO, 120)
    texte_cercle(img, "SERIGNE TOUBA", f, 770, OR_CLAIR + (255,), -90, 1)
    texte_cercle(img, "KHADIMOU RASSOUL", police(CARDO, 96), 790, OR_CLAIR + (255,), 90, -1)
    for a in (180, 0):
        x = S / 2 + 770 * math.cos(math.radians(a))
        etoile(d, x, S / 2, 46, 20, OR_CLAIR + (255,))
    return img


def arche():
    """Portrait vert et or dans une arche (mihrab), motif géométrique, titre."""
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x0, x1, yb, yh = 380, S - 380, 1560, 150
    r = (x1 - x0) / 2

    def forme(dd, m, fill):
        dd.rectangle((x0 - m, yh + r - m * 0.2, x1 + m, yb + m), fill=fill)
        dd.ellipse((x0 - m, yh - m, x1 + m, yh + 2 * r + m), fill=fill)
        dd.polygon([(S / 2 - 120 - m, yh + 60), (S / 2, yh - 170 - m), (S / 2 + 120 + m, yh + 60)], fill=fill)

    forme(d, 46, OR + (255,))
    forme(d, 24, VERT + (255,))
    forme(d, 8, OR_CLAIR + (255,))
    por = duotone(photo(int(x1 - x0)), (6, 40, 24), (250, 232, 176), 0.9)
    masque = Image.new("L", (S, S), 0)
    forme(ImageDraw.Draw(masque), 0, 255)
    toile = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    toile.paste(por, (x0, yb - por.height))
    toile.paste(por.crop((0, 0, por.width, 2)).resize((por.width, max(1, yb - por.height - yh + 200))), (x0, yh - 200))
    img.paste(toile, (0, 0), masque)
    # Étoiles à 8 branches de part et d'autre
    for cx in (210, S - 210):
        for cy in (700, 1000, 1300):
            etoile(d, cx, cy, 58, 30, OR + (255,), rot=22.5)
    texte_centre(d, 1625, "SERIGNE TOUBA", police(CARDO, 190), OR + (255,), espace=8)
    texte_centre(d, 1840, "KHADIMOU RASSOUL", police(CARDO, 92), OR_CLAIR + (255,), espace=22)
    return img


def street():
    """Streetwear : carte sombre, portrait en trame de points crème (sérigraphie), gros titre."""
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    g = ImageOps.equalize(photo(1440))
    a = np.asarray(g.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32) / 255.0
    d.rounded_rectangle((200, 70, S - 200, 1610), radius=130, fill=(16, 16, 16, 255), outline=OR + (255,), width=18)
    pas = 13
    hd = ImageDraw.Draw(img)
    ox, oy = 280, 120
    for y in range(0, 1440, pas):
        for x in range(0, 1440, pas):
            v = a[min(y + pas // 2, 1439), min(x + pas // 2, 1439)] ** 0.9
            rr = pas * 0.62 * math.sqrt(v)
            if rr > 0.8:
                cx, cy = ox + x + pas / 2, oy + y + pas / 2
                hd.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=(246, 230, 190, 255))
    d.rectangle((150, 1560, S - 150, 1810), fill=OR + (255,))
    d.text((S / 2, 1690), "SERIGNE TOUBA", font=police(ANTON, 220), fill=(16, 16, 16, 255), anchor="mm")
    d.text((S / 2, 1900), "K H A D I M O U   R A S S O U L", font=police(ANTON, 92), fill=OR + (255,), anchor="mm")
    return img


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for nom, f in [("st-medaillon", medaillon), ("st-arche", arche), ("st-street", street)]:
        im = f()
        im.save(os.path.join(OUT, nom + ".webp"), "WEBP", quality=90, method=6)
        im.resize((400, 400), Image.LANCZOS).save(os.path.join(OUT, nom + "-m.webp"), "WEBP", quality=85, method=6)
        print(nom, os.path.getsize(os.path.join(OUT, nom + ".webp")) // 1024, "Ko")
