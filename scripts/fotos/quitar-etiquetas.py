#!/usr/bin/env python3
"""Quita la etiqueta de marca del interior del cuello (prendas de las fichas nuevas) antes del recorte.

Entrada: assets/productos/fiches-brutas/<slug>__<color>.png (capturas originales, con etiqueta).
Salida:  assets/productos/fiches/<slug>__<color>.png (sin etiqueta; es lo que lee preparar-fiches.py).
Detecta el rectángulo de la etiqueta (zona de alto contraste dentro del cuello) y lo rellena con inpainting + grano.
Uso: python3 -I scripts/fotos/quitar-etiquetas.py [--solo TEXTO]
"""
import sys
from pathlib import Path
import cv2
import numpy as np

RAIZ = Path(__file__).resolve().parents[2]
ORIGEN = RAIZ / 'assets' / 'productos' / 'fiches-brutas'
SALIDA = RAIZ / 'assets' / 'productos' / 'fiches'


def caja_etiqueta(im):
    h, w = im.shape[:2]
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)
    diff = np.abs(im.astype(np.float32) - cv2.medianBlur(im, 21).astype(np.float32)).max(2)
    ys, xs = np.where(g < 235)
    y0, x0, x1 = ys.min(), xs.min(), xs.max()
    alto = ys.max() - y0
    ventana = np.zeros(g.shape, np.uint8)
    ventana[y0:y0 + int(0.28 * alto), x0 + int(0.30 * (x1 - x0)):x0 + int(0.72 * (x1 - x0))] = 1
    m = ((diff > 45) & (ventana > 0)).astype(np.uint8)
    m = cv2.dilate(m, np.ones((3, 3), np.uint8), iterations=2)
    n, _, st, _ = cv2.connectedComponentsWithStats(m)
    mejor = None
    for k in range(1, n):
        a = st[k, 4]
        if 60 < a < 2500 and 8 < st[k, 2] < 60 and 8 < st[k, 3] < 80 and (mejor is None or a > st[mejor, 4]):
            mejor = k
    return None if mejor is None else tuple(int(v) for v in st[mejor, :4])


def limpiar(im, slug=''):
    if slug.startswith('blouson'):
        return None  # sin etiqueta visible
    if slug.startswith('sac-a-dos-poches'):
        h, w = im.shape[:2]  # marca vertical impresa en el lateral derecho, abajo
        caja = (int(0.725 * w), int(0.70 * h), int(0.05 * w), int(0.09 * h))
    else:
        caja = caja_etiqueta(im)
    if caja is None:
        return None
    x, y, bw, bh = caja
    mascara = np.zeros(im.shape[:2], np.uint8)
    mascara[max(0, y - 5):y + bh + 6, max(0, x - 5):x + bw + 20] = 255  # margen; +20 a la derecha: lengüeta negra
    rell = cv2.inpaint(im, mascara, 6, cv2.INPAINT_TELEA)
    # grano parecido al del forro, para que el parche no quede liso
    anillo = cv2.dilate(mascara, np.ones((25, 25), np.uint8)) - mascara
    sigma = float(np.std(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY)[anillo > 0] .astype(np.float32) - cv2.GaussianBlur(cv2.cvtColor(im, cv2.COLOR_BGR2GRAY), (0, 0), 2)[anillo > 0]))
    ruido = np.random.default_rng(1).normal(0, min(sigma, 6), im.shape[:2]).astype(np.float32)
    suave = cv2.GaussianBlur(mascara, (0, 0), 2).astype(np.float32) / 255.0
    sal = rell.astype(np.float32) + (ruido * suave)[..., None]
    return np.clip(sal, 0, 255).astype(np.uint8)


if __name__ == '__main__':
    solo = sys.argv[sys.argv.index('--solo') + 1] if '--solo' in sys.argv else ''
    for ruta in sorted(ORIGEN.glob('*__*.png')):
        if solo not in ruta.stem:
            continue
        im = cv2.imread(str(ruta))
        sal = limpiar(im, ruta.stem.split('__')[0])
        if sal is None:
            print('sin etiqueta', ruta.name)
            sal = im
        cv2.imwrite(str(SALIDA / ruta.name), sal)
        print('ok', ruta.name)
