#!/usr/bin/env python3
"""Importa productos de las páginas-cartel del catálogo PDF (imagen plana) a partir de una especificación JSON.

Uso:  python3 -I scripts/catalogo/construir-poster.py <pdf> <spec.json> [--hoja DIR]

La spec la escribe una persona (o un agente) tras mirar el cartel renderizado a 2x (PNG 1225×1718 por página):
{
 "constante": "SACS_PRODUCTOS", "archivo_ts": "data/catalogo-sacs.ts", "archivo_precios": "scripts/catalogo/datos/precios-sacs.json",
 "orden_inicial": 400,
 "productos": [
  {"slug": "sacs-cordes-marine", "nombre": "Sacs cordes marine", "categoria": "bolsas", "tipo": "Sac de plage à anses en corde",
   "medidas": "46 × 34 × 12 cm", "personalizable": false, "tipoVariante": "diseno", "material": "Polyester (opcional)",
   "variantes": [
     {"nombre": "SC01", "pagina": 38, "caja": [x0, y0, x1, y1],   # píxeles del render 2x de esa página
      "modo": "ia",                                              
      "precio": 4.50, "lote": 6, "tramos": [[24, 4.50], [48, 4.20]],   # tramos opcionales [cantidad_minima, precio]; si hay, sustituyen a precio/lote
      "provisional": false, "nota": ""}
 ]}]}
Salida: public/productos/catalogo/<slug>/NN.webp (fondo blanco), el .ts de datos públicos (sin precios) y el JSON de precios.
Con --hoja DIR se escriben hojas de contacto (una por producto) para revisar los recortes a ojo."""
import json, sys
from pathlib import Path
from collections import OrderedDict
sys.path.insert(0, str(Path(__file__).parent))
from lib_catalogo import *
from PIL import Image, ImageDraw, ImageFont

pdf, specf = sys.argv[1], sys.argv[2]
hoja = sys.argv[sys.argv.index('--hoja') + 1] if '--hoja' in sys.argv else None
spec = json.load(open(specf))
P = Paginas(pdf, 2)
_sesion = None
def quitar_fondo(im):
    global _sesion
    from rembg import remove, new_session
    if _sesion is None: _sesion = new_session('isnet-general-use')
    return remove(im, session=_sesion)

def flood(im, tol=30):
    """Fondo casi uniforme (paneles crema o blancos del cartel): lo conectado a los bordes y parecido al color del borde pasa a transparente."""
    import cv2, numpy as np
    rgb = np.array(im.convert('RGB')); h, w = rgb.shape[:2]
    borde = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]]); ref = np.median(borde, axis=0)
    dist = np.abs(rgb.astype(int) - ref).max(axis=2)
    cand = (dist <= tol).astype(np.uint8)
    n, lab = cv2.connectedComponents(cand, connectivity=4)
    tocan = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fondo = np.isin(lab, list(tocan)) & (cand == 1)
    a = np.where(fondo, 0, 255).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    out = im.convert('RGBA'); out.putalpha(Image.fromarray(a)); return out

def grabcut(im):
    import cv2, numpy as np
    rgb = cv2.cvtColor(np.array(im.convert('RGB')), cv2.COLOR_RGB2BGR); h, w = rgb.shape[:2]
    m = np.zeros((h, w), np.uint8); r = (max(2, w // 25), max(2, h // 25), w - 2 * max(2, w // 25), h - 2 * max(2, h // 25))
    bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(rgb, m, r, bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    a = np.where((m == 1) | (m == 3), 255, 0).astype(np.uint8)
    out = im.convert('RGBA'); out.putalpha(Image.fromarray(a)); return out

def imagen(celda):
    pag, caja, modo = celda
    im = P.pagina(pag).crop(tuple(int(v) for v in caja)).convert('RGBA')
    if modo == 'rect': return im
    if modo.startswith('flood'):
        out = flood(im, int(modo.split(':')[1]) if ':' in modo else 30)
        a = out.getchannel('A'); 
        if sum(1 for v in a.get_flattened_data() if v > 24) / (a.size[0] * a.size[1]) < 0.06: print(f'  aviso: flood vacío p{pag} {caja}'); return im
        return out
    if modo == 'grabcut': return grabcut(im)
    out = quitar_fondo(im)
    a = out.getchannel('A'); cubierto = sum(1 for v in a.get_flattened_data() if v > 24) / (a.size[0] * a.size[1])
    if cubierto < 0.06:
        print(f'  aviso: recorte casi vacío en p{pag} {caja}; se usa el rectángulo'); return im
    return out

productos = OrderedDict()
for p in spec['productos']:
    vs = []
    for v in p['variantes']:
        celda = (v['pagina'], tuple(v['caja']), v.get('modo', 'ia'))
        tramos = v.get('tramos') or ([[v.get('lote') or 1, v['precio']]] if v.get('precio') is not None else [])
        vs.append(dict(nombre=v['nombre'], celda=celda, precio=(tramos[0][1] if tramos else None), lote=(tramos[0][0] if tramos else None),
                       tramos=tramos, provisional=bool(v.get('provisional') or v.get('nota'))))
    productos[p['slug']] = dict(slug=p['slug'], nombre=p['nombre'], categoria=p['categoria'], tipo=p['tipo'], medidas=p.get('medidas'),
                                personalizable=p.get('personalizable', False), tipoVariante=p.get('tipoVariante', 'diseno'), variantes=vs)

cab = f"""// {spec.get('titulo', 'Produits du catalogue La Ola Import')}
// Fichier GÉNÉRÉ par scripts/catalogo/construir-poster.py à partir d'une spec : ne pas modifier à la main.
// Données publiques : aucun prix ni lot (table `precios` de Supabase, comptes validés seulement).
// `provisional: true` : nom à confirmer.
import type {{ Producto }} from './catalogo';
"""
emitir(productos, imagen, spec['archivo_ts'], spec['constante'], cab, spec['archivo_precios'], spec.get('orden_inicial', 400))

# tramos adicionales (cantidad_minima > primera) al JSON de precios
extra = []
for p in productos.values():
    for v in p['variantes']:
        for q, pr in v['tramos'][1:]:
            extra.append(dict(slug=p['slug'], variante=v['nombre'], cantidad_minima=q, precio_ht=pr))
if extra:
    f = RAIZ / spec['archivo_precios']; cur = json.load(open(f)); cur += extra; json.dump(cur, open(f, 'w'), ensure_ascii=False, indent=1)
    print(len(extra), 'tramos extra')

if hoja:
    Path(hoja).mkdir(parents=True, exist_ok=True)
    f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    for p in productos.values():
        n = len(p['variantes']); cols = min(6, n); filas = (n + cols - 1) // cols
        sh = Image.new('RGB', (cols * 190, filas * 215), 'white'); d = ImageDraw.Draw(sh)
        for k, v in enumerate(p['variantes']):
            im = Image.open(RAIZ / 'public/productos/catalogo' / p['slug'] / f'{k + 1:02d}.webp').resize((190, 190))
            sh.paste(im, ((k % cols) * 190, (k // cols) * 215)); d.text(((k % cols) * 190 + 4, (k // cols) * 215 + 194), v['nombre'][:28], fill=(0, 0, 0), font=f)
        sh.save(Path(hoja) / f"{p['slug']}.png")
