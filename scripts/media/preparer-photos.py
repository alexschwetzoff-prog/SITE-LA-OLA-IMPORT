#!/usr/bin/env python3
"""Prépare les photos réelles de l'atelier (recadrages, WebP 1600 et 800 px) dans public/media/atelier/.
Usage : python3 scripts/media/preparer-photos.py <dossier-des-photos> (fichiers 54.jpg … 60.jpg, voir MAPPAGE).
Les originaux restent hors du dépôt. La photo 56 montre, sur l'étagère du haut, un produit d'une autre marque : elle n'est
publiée QUE recadrée sur les étagères du bas (CADRES['showroom']). Ne jamais publier 56 en entier."""
import sys
from pathlib import Path
from PIL import Image, ImageOps

SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[2] / 'public' / 'media' / 'atelier'
OUT.mkdir(parents=True, exist_ok=True)

# nom -> (fichier source, cadre (gauche, haut, droite, bas) ou None pour l'image entière)
CADRES = {
    'atelier-vue': ('57.jpg', None),
    'atelier-bureau': ('54.jpg', None),
    'imprimantes': ('55.jpg', None),
    'impression-uv': ('58.jpg', (0, 470, 900, 1145)),            # 4:3 sur les étiquettes en cours d'impression
    'showroom': ('56.jpg', (0, 780, 1198, 1600)),                # étagères du bas : souvenirs, objets, stylos
    'eventails-magnets': ('57.jpg', (150, 330, 850, 855)),       # 4:3
    'coffrets-stylos': ('60.jpg', (200, 0, 1400, 900)),          # 4:3
    'stylo-bambou': ('59.jpg', (0, 420, 900, 1095)),             # 4:3
}

for nom, (fichier, cadre) in CADRES.items():
    im = ImageOps.exif_transpose(Image.open(SRC / fichier)).convert('RGB')
    if cadre:
        im = im.crop(cadre)
    for largeur in (1600, 800):
        if im.width < largeur and largeur != 800:
            continue
        w = min(largeur, im.width)
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(OUT / f'{nom}-{largeur}.webp', 'WEBP', quality=80, method=6)
    print(nom, im.size)
