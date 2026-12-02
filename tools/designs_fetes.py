"""
Designs typographiques « fêtes et famille » (fête des pères, des mères, couples).

  python3 tools/designs_fetes.py

Sortie : designs/fx-*.webp (2000 px, fond transparent) + designs/fx-*-m.webp (vignettes 400 px)
"""
import os, math
from PIL import Image, ImageDraw, ImageFont

ICI = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ICI, "..", "designs")
F = "/usr/share/fonts/truetype/google-fonts/ofl/"
ANTON = F + "anton/Anton-Regular.ttf"
ARCHIVO = F + "archivoblack/ArchivoBlack-Regular.ttf"
SCRIPT = F + "crimsontext/CrimsonText-BoldItalic.ttf"
SERIF = F + "cardo/Cardo-Bold.ttf"
S = 2000
VERT, OR, ROUGE, CREME, NOIR, ROSE = (10, 92, 54), (214, 170, 72), (228, 49, 43), (250, 240, 214), (20, 20, 20), (232, 92, 132)


def pol(chemin, t):
    return ImageFont.truetype(chemin, int(t))


def toile():
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    return im, ImageDraw.Draw(im)


def texte(d, xy, txt, f, fill, contour=0, couleur_contour=None, espace=0):
    """Texte centré (ancre mm), avec contour et espacement des lettres optionnels."""
    if not espace:
        d.text(xy, txt, font=f, fill=fill, anchor="mm", stroke_width=contour, stroke_fill=couleur_contour)
        return
    larg = [d.textlength(c, font=f) for c in txt]
    total = sum(larg) + espace * (len(txt) - 1)
    x = xy[0] - total / 2
    for c, l in zip(txt, larg):
        d.text((x + l / 2, xy[1]), c, font=f, fill=fill, anchor="mm", stroke_width=contour, stroke_fill=couleur_contour)
        x += l + espace


def ajuste(d, txt, chemin, largeur, tmax):
    """Plus grande taille de police pour que txt tienne dans largeur."""
    t = tmax
    while t > 20 and d.textlength(txt, font=pol(chemin, t)) > largeur:
        t -= 6
    return pol(chemin, t)


def coeur(d, cx, cy, r, fill):
    d.ellipse((cx - r, cy - r * 0.9, cx, cy + r * 0.1), fill=fill)
    d.ellipse((cx, cy - r * 0.9, cx + r, cy + r * 0.1), fill=fill)
    d.polygon([(cx - r * 0.97, cy - r * 0.25), (cx + r * 0.97, cy - r * 0.25), (cx, cy + r * 1.05)], fill=fill)


def etoile(d, cx, cy, R, fill, n=5, rot=-90, r=None):
    r = r or R * 0.42
    pts = [(cx + (R if i % 2 == 0 else r) * math.cos(math.radians(rot + i * 180 / n)),
            cy + (R if i % 2 == 0 else r) * math.sin(math.radians(rot + i * 180 / n))) for i in range(2 * n)]
    d.polygon(pts, fill=fill)


def couronne(d, cx, cy, l, fill):
    h = l * 0.6
    pts = [(cx - l / 2, cy + h / 2), (cx - l / 2, cy - h / 4), (cx - l / 4, cy + h / 8), (cx, cy - h / 2),
           (cx + l / 4, cy + h / 8), (cx + l / 2, cy - h / 4), (cx + l / 2, cy + h / 2)]
    d.polygon(pts, fill=fill)
    for x in (cx - l / 2, cx, cx + l / 2):
        y = cy - h / 4 if x != cx else cy - h / 2
        d.ellipse((x - l * 0.06, y - l * 0.12, x + l * 0.06, y), fill=fill)


def moustache(d, cx, cy, l, fill):
    for sens in (-1, 1):
        for i in range(40):
            t = i / 39
            x = cx + sens * t * l / 2
            y = cy + math.sin(t * math.pi) * l * 0.06 - (t ** 3) * l * 0.16
            r = l * (0.1 * (1 - t) + 0.025)
            d.ellipse((x - r, y - r * 0.8, x + r, y + r * 0.8), fill=fill)


def lauriers(d, cx, cy, R, fill, ouverture=60):
    for sens in (-1, 1):
        for k in range(9):
            a = math.radians(90 + sens * (ouverture + k * 13))
            x, y = cx + R * math.cos(a), cy + R * math.sin(a)
            feuille = Image.new("RGBA", (120, 60), (0, 0, 0, 0))
            ImageDraw.Draw(feuille).ellipse((0, 0, 119, 59), fill=fill)
            ang = math.degrees(a) + (90 if sens > 0 else -90) + sens * 25
            f2 = feuille.rotate(-ang, expand=True, resample=Image.BICUBIC)
            d._image.alpha_composite(f2, (int(x - f2.width / 2), int(y - f2.height / 2)))


def texte_arc(im, txt, f, rayon, fill, haut=True, cx=S / 2, cy=S / 2):
    d = ImageDraw.Draw(im)
    larg = [d.textlength(c, font=f) for c in txt]
    sens = 1 if haut else -1
    angle = math.radians(-90 if haut else 90) - sens * sum(larg) / rayon / 2
    for c, l in zip(txt, larg):
        a = angle + sens * l / rayon / 2
        b = Image.new("RGBA", (int(l) + 40, int(f.size * 1.6)), (0, 0, 0, 0))
        ImageDraw.Draw(b).text((b.width / 2, b.height / 2), c, font=f, fill=fill, anchor="mm")
        b = b.rotate(-(math.degrees(a) + (90 if haut else -90)), expand=True, resample=Image.BICUBIC)
        im.alpha_composite(b, (int(cx + rayon * math.cos(a) - b.width / 2), int(cy + rayon * math.sin(a) - b.height / 2)))
        angle += sens * l / rayon


# ---------------------------------------------------------------- designs
def je_taime_papa(principale=VERT, accent=ROUGE):
    im, d = toile()
    texte(d, (S / 2, 560), "Je t'aime", pol(SCRIPT, 330), principale)
    coeur(d, S / 2 + 640, 400, 85, accent)
    texte(d, (S / 2, 1060), "PAPA", ajuste(d, "PAPA", ANTON, 1500, 900), principale)
    d.rounded_rectangle((520, 1500, 1480, 1530), 15, fill=accent)
    texte(d, (S / 2, 1640), "LE MEILLEUR DU MONDE", pol(ARCHIVO, 82), principale, espace=10)
    return im


def je_taime_maman():
    im, d = toile()
    texte(d, (S / 2, 560), "Je t'aime", pol(SCRIPT, 330), ROSE)
    coeur(d, S / 2 + 640, 400, 85, OR)
    texte(d, (S / 2, 1060), "MAMAN", ajuste(d, "MAMAN", ANTON, 1650, 900), ROSE)
    d.rounded_rectangle((520, 1500, 1480, 1530), 15, fill=OR)
    texte(d, (S / 2, 1640), "MA REINE · MA FORCE", pol(ARCHIVO, 82), ROSE, espace=10)
    return im


def monsieur_parfait():
    im, d = toile()
    couronne(d, S / 2, 330, 300, OR)
    texte(d, (S / 2, 640), "Bonjour", pol(SCRIPT, 300), VERT)
    texte(d, (S / 2, 980), "MONSIEUR", ajuste(d, "MONSIEUR", ANTON, 1700, 520), NOIR)
    texte(d, (S / 2, 1420), "PARFAIT", ajuste(d, "PARFAIT", ANTON, 1700, 520), VERT)
    moustache(d, S / 2, 1830, 520, NOIR)
    return im


def madame_parfaite():
    im, d = toile()
    couronne(d, S / 2, 330, 300, OR)
    texte(d, (S / 2, 640), "Bonjour", pol(SCRIPT, 300), ROSE)
    texte(d, (S / 2, 980), "MADAME", ajuste(d, "MADAME", ANTON, 1700, 520), NOIR)
    texte(d, (S / 2, 1420), "PARFAITE", ajuste(d, "PARFAITE", ANTON, 1700, 520), ROSE)
    for i, x in enumerate((S / 2 - 160, S / 2, S / 2 + 160)):
        etoile(d, x, 1760, 70 if i == 1 else 50, OR)
    return im


def super_papa():
    im, d = toile()
    d.ellipse((260, 260, 1740, 1740), fill=VERT)
    d.ellipse((330, 330, 1670, 1670), outline=OR, width=22)
    etoile(d, S / 2, 640, 190, OR)
    texte(d, (S / 2, 960), "SUPER", pol(ANTON, 290), CREME)
    texte(d, (S / 2, 1265), "PAPA", pol(ANTON, 340), OR)
    texte_arc(im, "· LE HÉROS DE LA MAISON ·", pol(ARCHIVO, 60), 610, OR, haut=False)
    return im


def papa_heros():
    im, d = toile()
    pts = []
    for i in range(32):
        a = math.radians(i * 360 / 32)
        r = 900 if i % 2 == 0 else 690
        pts.append((S / 2 + r * math.cos(a), S / 2 + r * math.sin(a)))
    d.polygon(pts, fill=(253, 210, 63))
    d.polygon([(x + (x - S / 2) * -0.12, y + (y - S / 2) * -0.12) for x, y in pts], fill=ROUGE)
    texte(d, (S / 2, 760), "PAPA,", pol(ANTON, 330), CREME, contour=14, couleur_contour=NOIR)
    texte(d, (S / 2, 1150), "MON HÉROS", ajuste(d, "MON HÉROS", ANTON, 1200, 330), (253, 210, 63), contour=14, couleur_contour=NOIR)
    texte(d, (S / 2, 1420), "BIM ! BAM ! LOVE !", pol(ARCHIVO, 80), CREME, contour=6, couleur_contour=NOIR, espace=6)
    return im


def meilleur_papa():
    im, d = toile()
    lauriers(d, S / 2, 1000, 720, OR, ouverture=62)
    couronne(d, S / 2, 520, 260, OR)
    texte(d, (S / 2, 830), "MEILLEUR", pol(ANTON, 230), VERT)
    texte(d, (S / 2, 1110), "PAPA", pol(ANTON, 360), NOIR)
    texte(d, (S / 2, 1380), "DU MONDE", pol(ANTON, 200), VERT)
    texte(d, (S / 2, 1560), "certifié · 100 % garanti", pol(SCRIPT, 100), OR)
    return im


def papa_chargement():
    im, d = toile()
    texte(d, (S / 2, 620), "MODE PAPA", pol(ARCHIVO, 220), VERT, espace=8)
    d.rounded_rectangle((330, 860, 1670, 1100), 120, outline=NOIR, width=34)
    d.rounded_rectangle((380, 910, 1620, 1050), 75, fill=VERT)
    texte(d, (S / 2, 980), "100 %", pol(ANTON, 140), CREME)
    texte(d, (S / 2, 1300), "ACTIVÉ", pol(ANTON, 260), NOIR)
    texte(d, (S / 2, 1530), "patience · câlins · solutions à tout", pol(SCRIPT, 100), VERT)
    return im


def borom_ker():
    im, d = toile()
    d.polygon([(S / 2, 280), (1560, 900), (440, 900)], fill=VERT)
    d.rectangle((560, 880, 1440, 1360), fill=VERT)
    d.rectangle((900, 1080, 1100, 1360), fill=OR)
    etoile(d, S / 2, 640, 110, OR)
    texte(d, (S / 2, 1620), "BOROM KËR", ajuste(d, "BOROM KËR", ANTON, 1500, 330), NOIR)
    texte(d, (S / 2, 1860), "le chef de la maison", pol(SCRIPT, 120), VERT)
    return im


def monsieur():
    im, d = toile()
    moustache(d, S / 2, 640, 900, NOIR)
    texte(d, (S / 2, 1150), "MONSIEUR", ajuste(d, "MONSIEUR", ANTON, 1650, 460), NOIR)
    texte(d, (S / 2, 1480), "duo parfait · 2026", pol(SCRIPT, 120), OR)
    return im


def madame():
    im, d = toile()
    # lèvres
    d.pieslice((600, 560, 1400, 860), 0, 180, fill=ROUGE)
    d.polygon([(600, 712), (760, 560), (880, 540), (1000, 600), (1120, 540), (1240, 560), (1400, 712)], fill=ROUGE)
    d.line([(620, 712), (1000, 740), (1380, 712)], fill=(150, 20, 30), width=16)
    d.ellipse((760, 760, 900, 800), fill=(240, 110, 110))
    texte(d, (S / 2, 1150), "MADAME", ajuste(d, "MADAME", ANTON, 1650, 460), NOIR)
    texte(d, (S / 2, 1480), "duo parfait · 2026", pol(SCRIPT, 120), OR)
    return im


DESIGNS = {
    "fx-je-taime-papa": je_taime_papa, "fx-je-taime-maman": je_taime_maman,
    "fx-monsieur-parfait": monsieur_parfait, "fx-madame-parfaite": madame_parfaite,
    "fx-super-papa": super_papa, "fx-papa-heros": papa_heros, "fx-meilleur-papa": meilleur_papa,
    "fx-mode-papa": papa_chargement, "fx-borom-ker": borom_ker, "fx-monsieur": monsieur, "fx-madame": madame,
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for nom, f in DESIGNS.items():
        im = f()
        im = im.crop(im.getbbox())
        c = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        k = min((S - 120) / im.width, (S - 120) / im.height, 1.0)
        im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS)
        c.alpha_composite(im, ((S - im.width) // 2, (S - im.height) // 2))
        c.save(os.path.join(OUT, nom + ".webp"), "WEBP", quality=92, method=6)
        c.resize((400, 400), Image.LANCZOS).save(os.path.join(OUT, nom + "-m.webp"), "WEBP", quality=85, method=6)
        print(nom)
