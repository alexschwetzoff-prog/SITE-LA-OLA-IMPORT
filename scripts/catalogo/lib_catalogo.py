"""Utilidades comunes para importar el catálogo PDF (interno: el PDF no se sube a git)."""
import re, json, unicodedata
import pypdfium2 as pdfium

PRECIO = re.compile(r'(\d+(?:[.,]\d{1,3})?)\s*(?:€{1,2}|ht)', re.I)

def slug(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', '-', s).strip('-')
    return s

def num(s):
    return round(float(s.replace(',', '.')), 2)

def analizar(texto):
    """Devuelve (etiqueta, precio, lote, resto) a partir del pie de una celda."""
    t = re.sub(r'\s+\d{2}$', '', texto.strip())  # número de página suelto al final
    m = PRECIO.search(t)
    if not m:
        return t, None, None, ''
    etiqueta = t[:m.start()].strip(' -')
    resto = t[m.end():].strip()
    precio = num(m.group(1))
    lot = re.search(r'(?:lot|paquet|coussinet|assortiment|assotiment)\s*(?:de|d’|d\')?\s*(\d+)\s*(?:pcs|cm)?(?:\s*par couleur)?', texto, re.I)
    lote = int(lot.group(1)) if lot else None
    return etiqueta, precio, lote, resto

class Paginas:
    def __init__(self, pdf, escala=3):
        self.pdf = pdfium.PdfDocument(pdf); self.escala = escala; self.cache = {}
    def pagina(self, n):
        if n not in self.cache:
            self.cache[n] = self.pdf[n - 1].render(scale=self.escala).to_pil().convert('RGB')
        return self.cache[n]
    def recorte(self, n, bbox, margen=1):
        im = self.pagina(n); e = self.escala
        x0, y0, x1, y1 = bbox
        return im.crop((int((x0 - margen) * e), int((y0 - margen) * e), int((x1 + margen) * e), int((y1 + margen) * e)))


# ---------------------------------------------------------------- fotos limpias (imagen original + transparencia)
import pypdfium2.raw as _raw
from PIL import Image

def imagenes_pagina(doc, n):
    """Imágenes incrustadas de una página: lista de (bbox [x0, top, x1, bottom] en pt, imagen RGBA)."""
    pg = doc[n - 1]; alto = pg.get_height(); res = []
    for o in pg.get_objects(filter=[_raw.FPDF_PAGEOBJ_IMAGE]):
        x0, yb, x1, yt = o.get_bounds()
        try:
            res.append(([x0, alto - yt, x1, alto - yb], o.get_bitmap(render=True).to_pil().convert('RGBA')))
        except Exception:
            pass
    return res

def foto_limpia(im, lado=560, ampliar=6.0, aire=0.06):
    """Pone la foto sobre blanco, recorta al producto y la centra en un lienzo cuadrado (sin inventar detalle)."""
    fondo = Image.new('RGBA', im.size, (255, 255, 255, 255)); fondo.alpha_composite(im)
    a = im.getchannel('A').point(lambda v: 255 if v > 24 else 0)
    caja = a.getbbox() or (0, 0, im.size[0], im.size[1])
    rgb = fondo.convert('RGB').crop(caja)
    w, h = rgb.size
    k = min(ampliar, lado * (1 - 2 * aire) / max(w, h))
    rgb = rgb.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    from PIL import ImageFilter
    rgb = rgb.filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=2))
    lienzo = Image.new('RGB', (lado, lado), (255, 255, 255))
    lienzo.paste(rgb, ((lado - rgb.size[0]) // 2, (lado - rgb.size[1]) // 2))
    return lienzo

def hex_dominante(im):
    px = [p for p in im.convert('RGBA').getdata() if p[3] > 128 and not (p[0] > 235 and p[1] > 235 and p[2] > 235)]
    if not px:
        return '#BDBDBD'
    r = sum(p[0] for p in px) // len(px); g = sum(p[1] for p in px) // len(px); b = sum(p[2] for p in px) // len(px)
    return '#%02X%02X%02X' % (r, g, b)


# ---------------------------------------------------------------- emisión común de datos TS + fotos + precios
import shutil
from pathlib import Path as _P
RAIZ = _P(__file__).resolve().parents[2]

def emitir(productos, imagen_de, archivo_ts, constante, cabecera, archivo_precios, orden_inicial, tipo_variante='diseno'):
    """productos: dict slug -> {slug, nombre, categoria, tipo, medidas, variantes:[{nombre, celda, precio, lote, provisional}]}."""
    precios, ts, orden = [], [], orden_inicial
    for p in productos.values():
        carpeta = RAIZ / 'public/productos/catalogo' / p['slug']
        if carpeta.exists(): shutil.rmtree(carpeta)
        carpeta.mkdir(parents=True)
        cols, cache = [], {}
        for k, v in enumerate(p['variantes'], 1):
            clave = id(v['celda']) if not isinstance(v['celda'], (tuple, str)) else v['celda']
            if clave not in cache:
                im = imagen_de(v['celda'])
                nombre_f = f'{len(cache) + 1:02d}.webp'
                foto_limpia(im).save(carpeta / nombre_f, 'WEBP', quality=86, method=6)
                cache[clave] = (nombre_f, hex_dominante(im))
            nombre_f, hx = cache[clave]
            if v['precio'] is None: print('SIN PRECIO:', p['nombre'], '/', v['nombre'])
            else: precios.append(dict(slug=p['slug'], variante=v['nombre'], cantidad_minima=v['lote'] or 1, precio_ht=v['precio']))
            col = f"      {{ nombre: {json.dumps(v['nombre'], ensure_ascii=False)}, hex: '{hx}', fotoDelante: '/productos/catalogo/{p['slug']}/{nombre_f}'"
            if k == 1: col += ', porDefecto: true'
            if v.get('provisional'): col += ', provisional: true'
            cols.append(col + ' },')
        med = f"    medidas: {json.dumps(p['medidas'], ensure_ascii=False)},\n" if p.get('medidas') else ''
        ts.append(f"""  {{
    slug: {json.dumps(p['slug'])},
    nombre: {json.dumps(p['nombre'], ensure_ascii=False)},
    categoria: '{p['categoria']}',
    tipo: {json.dumps(p['tipo'], ensure_ascii=False)},
{med}    destacado: false,
    etiquetas: [],
    posiciones: [],
    visor: 'ninguno',
    personalizable: {'true' if p.get('personalizable') else 'false'},
    tipoVariante: '{p.get('tipoVariante', tipo_variante)}',
    colores: [
""" + '\n'.join(cols) + f"""
    ],
    orden: {p.get('orden') or orden},
    activo: true,
  }},""")
        orden += 1
    (RAIZ / archivo_ts).write_text(cabecera + f'\nexport const {constante}: Producto[] = [\n' + '\n'.join(ts) + '\n];\n')
    (RAIZ / 'scripts/catalogo/datos').mkdir(exist_ok=True)
    json.dump(precios, open(RAIZ / archivo_precios, 'w'), ensure_ascii=False, indent=1)
    print(len(productos), 'productos;', len(precios), 'precios')
