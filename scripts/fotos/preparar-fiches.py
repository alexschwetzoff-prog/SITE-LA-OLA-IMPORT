#!/usr/bin/env python3
"""Fotos de los productos nuevos (softshell, mug, sacoches, carnets, sacs à dos): recorte del fondo gris con rembg
(modelo u2net), producto centrado en un cuadrado blanco de 1120 px y mejora suave (ruido, nitidez).

Entrada: assets/productos/fiches/<slug>__<color>.png (capturas originales, pequeñas).
Salida:  public/productos/catalogo/<slug>/<color>.webp (cuadrada, fondo blanco puro).
Requiere: pip install rembg onnxruntime opencv-python-headless pillow numpy ; el modelo u2net.onnx en ~/.u2net/.
Uso: python3 -I scripts/fotos/preparar-fiches.py [--vista DIR] [--solo TEXTO]
"""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image
from rembg import remove, new_session

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ / 'assets' / 'productos' / 'fiches'
SALIDA = RAIZ / 'public' / 'productos' / 'catalogo'
LADO = 1120
RELLENO = 0.10  # margen blanco alrededor del producto (fracción del lado)


def preparar(ruta: Path, sesion):
    im = Image.open(ruta).convert('RGB')
    grande = im.resize((im.width * 3, im.height * 3), Image.LANCZOS)
    mascara = remove(grande, session=sesion, only_mask=True)
    a = np.array(mascara).astype(np.float32) / 255.0
    # borde limpio: se come un píxel (sin halo gris del fondo) y se suaviza
    a = cv2.erode((a * 255).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=1).astype(np.float32) / 255.0
    # el interior del producto es producto: zonas semitransparentes y huecos pequeños (bolsillo, cremallera) se rellenan;
    # los huecos grandes (el mosquetón de la taza) se respetan. El borde exterior no se toca.
    solido = (a > 0.12).astype(np.uint8)
    n, etiquetas, stats, _ = cv2.connectedComponentsWithStats(1 - solido, connectivity=4)
    borde = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]])))
    limite = 0.012 * solido.sum()
    for i in range(1, n):
        if i not in borde and stats[i, cv2.CC_STAT_AREA] < limite:
            solido[etiquetas == i] = 1
    nucleo = cv2.erode(solido, np.ones((9, 9), np.uint8))
    a[nucleo > 0] = 1.0
    a = cv2.GaussianBlur(a, (0, 0), 1.0)
    rgb = np.array(grande)
    # recorta al contorno del producto y lo centra en el cuadrado
    ys, xs = np.where(a > 0.5)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    h, w = a.shape
    k = LADO * (1 - 2 * RELLENO) / max(h, w)
    nw, nh = max(1, round(w * k)), max(1, round(h * k))
    rgb = cv2.resize(rgb, (nw, nh), interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_LANCZOS4)
    a = cv2.resize(a, (nw, nh), interpolation=cv2.INTER_LINEAR)
    # limpieza de ruido y nitidez suave, solo sobre el producto
    rgb = cv2.fastNlMeansDenoisingColored(rgb, None, 4, 6, 5, 15)
    rgb = cv2.bilateralFilter(rgb, 9, 14, 7)  # alisa las manchas de compresión de las zonas lisas sin tocar los bordes
    borroso = cv2.GaussianBlur(rgb, (0, 0), 1.4)
    rgb = cv2.addWeighted(rgb, 1.45, borroso, -0.45, 0)
    lienzo = np.full((LADO, LADO, 3), 255, np.float32)
    ox, oy = (LADO - nw) // 2, (LADO - nh) // 2
    zona = lienzo[oy:oy + nh, ox:ox + nw]
    zona[:] = rgb.astype(np.float32) * a[..., None] + 255.0 * (1 - a[..., None])
    return Image.fromarray(np.clip(lienzo, 0, 255).astype(np.uint8))


def principal():
    vista = sys.argv[sys.argv.index('--vista') + 1] if '--vista' in sys.argv else None
    sesion = new_session('u2net')
    solo = sys.argv[sys.argv.index('--solo') + 1] if '--solo' in sys.argv else ''
    for ruta in sorted(ORIGEN.glob('*__*.png')):
        if solo not in ruta.stem:
            continue
        slug, color = ruta.stem.split('__')
        img = preparar(ruta, sesion)
        if vista:
            Path(vista).mkdir(parents=True, exist_ok=True)
            img.save(Path(vista) / f'{slug}__{color}.png')
        else:
            destino = SALIDA / slug
            destino.mkdir(parents=True, exist_ok=True)
            img.save(destino / f'{color}.webp', 'WEBP', quality=92, method=6)
            print('ok', slug, color)


if __name__ == '__main__':
    principal()
