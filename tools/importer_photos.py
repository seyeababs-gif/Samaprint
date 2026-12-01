"""
Convertit des photos de produits BLANCS détourés (PNG transparent) en mockups SamaPrint.

  python3 tools/importer_photos.py            # tous les fichiers de photos-source/
  python3 tools/importer_photos.py tshirt-front

Entrée  : photos-source/{produit}-{vue}.png (produit blanc, fond transparent, vue de face)
Sortie  : mockups/{produit}-{vue}.webp (1000 x 1120)
          RVB = carte de lumière (128 = tissu « neutre ») appliquée en hard-light,
          alpha = silhouette. Le site recolore ainsi le produit dans toutes les couleurs.
"""
import os, sys, glob
import numpy as np
from PIL import Image
from scipy import ndimage

ICI = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(ICI, "..", "photos-source"), os.path.join(ICI, "..", "mockups")
W, H = 1000, 1120
# Taille maximale occupée par le produit (garde une marge pour l'ombre portée)
CADRE = {"casquette": (900, 900), "mug": (860, 980), "coussin": (860, 900)}

def convertir(nom):
    im = Image.open(os.path.join(SRC, nom + ".png")).convert("RGBA")
    a = np.asarray(im).astype(np.float32)
    alpha = a[..., 3] / 255.0
    ys, xs = np.where(alpha > 0.03)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    im = im.crop((x0, y0, x1, y1))
    produit = nom.rsplit("-", 1)[0]
    mw, mh = CADRE.get(produit, (930, 1060))
    k = min(mw / im.width, mh / im.height)
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    toile = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    toile.paste(im, ((W - im.width) // 2, (H - im.height) // 2 + 4), im)
    a = np.asarray(toile).astype(np.float32)
    rgb, alpha = a[..., :3] / 255.0, a[..., 3] / 255.0
    lum = 0.299 * rgb[..., 0] + 0.587 * rgb[..., 1] + 0.114 * rgb[..., 2]
    # Référence : la luminosité « normale » du tissu (70e centile de l'intérieur)
    interieur = ndimage.binary_erosion(alpha > 0.95, iterations=12)
    ref = np.percentile(lum[interieur], 70)
    l = lum / ref
    g = np.where(l <= 1, 127.5 * l, 127.5 + 127.5 * np.clip((l - 1) * 2.2, 0, 1))
    g = np.clip(g, 0, 255).astype(np.uint8)
    sortie = Image.merge("RGBA", [Image.fromarray(g)] * 3 + [Image.fromarray(np.clip(alpha * 255, 0, 255).astype(np.uint8))])
    os.makedirs(OUT, exist_ok=True)
    f = os.path.join(OUT, nom + ".webp")
    sortie.save(f, "WEBP", quality=90, method=6)
    print(f"  {nom}.webp  {os.path.getsize(f) // 1024} Ko  (réf. lumière {ref:.2f})")

if __name__ == "__main__":
    noms = sys.argv[1:] or [os.path.basename(p)[:-4] for p in sorted(glob.glob(os.path.join(SRC, "*.png")))]
    for n in noms: convertir(n)
