#!/usr/bin/env python3
"""Mejora de las fotos de baja resolución del catálogo (las que salen de carteles o de miniaturas).

Por cada foto: fondo blanco puro (solo el fondo conectado con el borde, nunca el blanco del producto), quitar el ruido
de compresión sin borrar el detalle, un poco de contraste local y de viveza (sin mover el tono: los colores de las
variantes no cambian), ampliación con Lanczos y enfoque suave. Escribe la foto en su sitio y, si existe, su versión
`-800`. Uso: python3 -I scripts/fotos/mejorar-calidad.py LISTA.json [--vista DIR] [--solo TEXTO]
LISTA.json = rutas públicas (p. ej. /productos/catalogo/x/01.webp). Con --vista no escribe: deja «antes | después».
"""
import json, sys, os
import numpy as np
import cv2
from PIL import Image

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
PUB = os.path.join(RAIZ, 'public')
LADO_MAX = 1120   # las fotos pequeñas se amplían hasta aquí como mucho (x2)
BLANCO_MIN = 236  # un pixel del borde con min(R,G,B) >= esto cuenta como fondo (alto: no se come el blanco del producto)


def fondo_blanco(bgr):
    """Fondo conectado al borde y casi blanco -> 255 (con el borde suavizado)."""
    h, w = bgr.shape[:2]
    cercano = (bgr.min(axis=2) >= BLANCO_MIN).astype(np.uint8)
    # componentes conectados de 'cercano' que tocan el borde
    n, lab = cv2.connectedComponents(cercano, connectivity=4)
    borde = set(np.unique(np.concatenate([lab[0, :], lab[-1, :], lab[:, 0], lab[:, -1]]))) - {0}
    fondo = np.isin(lab, list(borde)).astype(np.uint8) if borde else np.zeros_like(cercano)
    # cerrar los agujeros pequeños del fondo (ruido) y suavizar el borde
    fondo = cv2.morphologyEx(fondo, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    alfa = cv2.GaussianBlur(fondo.astype(np.float32), (0, 0), 0.8)
    out = bgr.astype(np.float32) * (1 - alfa[..., None]) + 255.0 * alfa[..., None]
    return np.clip(out, 0, 255).astype(np.uint8), fondo


def mejorar(bgr):
    bgr, fondo = fondo_blanco(bgr)
    # ruido de compresión: suave, solo en luminancia y color por separado
    bgr = cv2.fastNlMeansDenoisingColored(bgr, None, 3, 4, 5, 15)
    # ampliar
    h, w = bgr.shape[:2]
    f = 2.0 if max(h, w) * 2 <= LADO_MAX + 40 else min(2.0, LADO_MAX / max(h, w))
    if f > 1.01:
        bgr = cv2.resize(bgr, None, fx=f, fy=f, interpolation=cv2.INTER_LANCZOS4)
        fondo = cv2.resize(fondo, (bgr.shape[1], bgr.shape[0]), interpolation=cv2.INTER_NEAREST)
    obj = fondo == 0
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB)
    L, A, B = cv2.split(lab)
    # productos claros (blancos, cremas): no se tocan niveles ni contraste local, se ensuciarían
    claro = obj.sum() > 500 and np.median(L[obj]) > 165
    # niveles automáticos suaves (solo sobre el objeto, con ganancia limitada)
    if obj.sum() > 500 and not claro:
        lo, hi = np.percentile(L[obj], [1, 99.5])
        if hi - lo > 40:
            lo = min(lo, 40.0) if lo < 40 else lo * 0.6
            ganancia = min(1.18, 235.0 / max(hi, 1))
            Lf = np.clip((L.astype(np.float32) - lo * 0.5) * 1.0, 0, 255)
            Lf = np.clip(Lf * ganancia, 0, 255)
            L = Lf.astype(np.uint8)
    # contraste local suave
    clahe = cv2.createCLAHE(clipLimit=1.4, tileGridSize=(6, 6))
    Lc = clahe.apply(L)
    if not claro:
        L = cv2.addWeighted(L, 0.6, Lc, 0.4, 0)
    # viveza: el tono (a, b) se estira un 8 % sin cambiar de signo
    A = np.clip((A.astype(np.float32) - 128) * (1.0 if claro else 1.08) + 128, 0, 255).astype(np.uint8)
    B = np.clip((B.astype(np.float32) - 128) * (1.0 if claro else 1.08) + 128, 0, 255).astype(np.uint8)
    out = cv2.cvtColor(cv2.merge([L, A, B]), cv2.COLOR_LAB2BGR)
    # enfoque suave (máscara de enfoque), sin tocar el fondo
    borroso = cv2.GaussianBlur(out, (0, 0), 1.3)
    nitido = cv2.addWeighted(out, 1.55, borroso, -0.55, 0)
    out = np.where(obj[..., None], nitido, out)
    # el fondo vuelve a blanco puro
    out[~obj] = 255
    return out


def procesar(ruta):
    p = os.path.join(PUB, ruta.lstrip('/'))
    img = cv2.imread(p, cv2.IMREAD_COLOR)
    if img is None:
        raise SystemExit('no se lee ' + p)
    return p, img, mejorar(img)


def guardar(p, out):
    im = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))
    im.save(p, quality=92, method=6)
    base, ext = os.path.splitext(p)
    p8 = base + '-800' + ext
    if os.path.exists(p8):
        w = 800
        h = round(im.height * w / im.width)
        im.resize((w, h), Image.LANCZOS).save(p8, quality=90, method=6)


if __name__ == '__main__':
    args = sys.argv[1:]
    lista = json.load(open(args[0]))
    vista = args[args.index('--vista') + 1] if '--vista' in args else None
    solo = args[args.index('--solo') + 1] if '--solo' in args else None
    if solo:
        lista = [r for r in lista if solo in r]
    if vista:
        os.makedirs(vista, exist_ok=True)
    for r in lista:
        p, antes, despues = procesar(r)
        if vista:
            a = cv2.resize(antes, (despues.shape[1], despues.shape[0]), interpolation=cv2.INTER_CUBIC)
            cv2.imwrite(os.path.join(vista, r.strip('/').replace('/', '__').replace('.webp', '.png')), np.hstack([a, despues]))
        else:
            guardar(p, despues)
            print('ok', r)
