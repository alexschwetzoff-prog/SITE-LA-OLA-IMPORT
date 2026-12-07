#!/usr/bin/env python3
"""Importa del catálogo PDF (páginas 64-87: cowboys, bijoux) productos, variantes, fotos limpias y precios.

Uso: python3 -I scripts/catalogo/construir-bijoux.py <pdf> <celdas.json>
Genera:  public/productos/catalogo/<slug>/NN.webp  (fondo blanco, sin referencias en el nombre de archivo)
         data/bijoux.ts                            (datos PÚBLICOS: sin precios ni lotes)
         scripts/catalogo/datos/precios-bijoux.json (precios y lotes → supabase/precios-catalogo.sql)
Los precios y lotes son los impresos en el catálogo; si falta uno se deja sin precio y se avisa."""
import json, re, sys
from collections import OrderedDict
from pathlib import Path
import pypdfium2 as pdfium
sys.path.insert(0, str(Path(__file__).parent))
from lib_catalogo import *

RAIZ = Path(__file__).resolve().parents[2]
pdf_path, celdas_path = sys.argv[1], sys.argv[2]
doc = pdfium.PdfDocument(pdf_path)
celdas = json.load(open(celdas_path))
IMG = {}
def imagen_de(c):
    n = c['pagina']
    if n not in IMG: IMG[n] = imagenes_pagina(doc, n)
    cx, cy = (c['bbox'][0] + c['bbox'][2]) / 2, (c['bbox'][1] + c['bbox'][3]) / 2
    mejor = min(IMG[n], key=lambda t: abs((t[0][0] + t[0][2]) / 2 - cx) + abs((t[0][1] + t[0][3]) / 2 - cy))
    return mejor[1]

TIPOS = {  # producto -> (nombre, categoria, tipo)
}
productos = OrderedDict()   # slug -> dict(nombre, categoria, tipo, medidas, variantes=[...])
def prod(slug, nombre, categoria, tipo, medidas=None):
    if slug not in productos:
        productos[slug] = dict(slug=slug, nombre=nombre, categoria=categoria, tipo=tipo, medidas=medidas, variantes=[])
    return productos[slug]

ACENTOS = [('Macrame','Macramé'),('macrame','macramé'),('Boheme','Bohème'),('Eventail','Éventail'),('Creole','Créole'),('amethyste','améthyste'),('Amethyste','Améthyste'),
           ('Coeur','Cœur'),('coeur','cœur'),('Oeil','Œil'),('oeil','œil'),('noeud','nœud'),('Aigue marine','Aigue-marine'),('rodhonite','rhodonite'),('Africaine','africaine'),('Étoile argenté','Étoile argentée')]
ARREGLOS = [('FUSHIA', 'Fuchsia'), ('FUSCHIA', 'Fuchsia'), ('FERMOIRE', 'fermoir'), ('LABRADORIRE', 'labradorite'), ('SODALTE', 'sodalite'),
            ('ASSOTIMENT', 'assortiment'), ('CRYSTALE', 'cristal'), ('Aigue marine', 'Aigue-marine')]
def bonito(s):
    s = re.sub(r'\s+', ' ', s).strip(' -')
    for a, b in ARREGLOS: s = re.sub(a, b, s, flags=re.I) if a.isupper() else s.replace(a, b)
    out = s.lower()
    out = re.sub(r'\b(ar\d+|bm\d+|bbm\d+|b\d+b?|e\d+|bc\d+)\b', lambda m: m.group(1).upper(), out)
    out = re.sub(r'\bn[°º](\d+)', r'n°\1', out)
    out = out[:1].upper() + out[1:]
    for a, b in ACENTOS: out = out.replace(a, b)
    return out

DIM = re.compile(r'((?:\(?[HlL]\)?\s*)?\d+(?:[.,]\d+)?\s*c?m?\s*[Xx]\s*(?:\(?[HlL]\)?\s*)?\d+(?:[.,]\d+)?\s*cm|Ø\s*\d+(?:[.,]\d+)?\s*cm|larg\s*\d+cm\s*X\s*H\d+cm|\d+(?:[.,]\d+)?\s*CM\s*X\s*\d+(?:[.,]\d+)?\s*CM)', re.I)
def sacar_dim(txt):
    m = DIM.findall(txt); d = [re.sub(r'\s+', ' ', x).replace('.', ',').replace('CM', 'cm').replace('X', '×').replace('x', '×') for x in m]
    return DIM.sub('', txt), (' · '.join(d) if d else None)

def anadir(slug, variante, c, precio, lote, provisional=False, medidas=None, nota=None):
    p = productos[slug]
    base, k = variante, 1
    while any(v['nombre'] == variante for v in p['variantes']):
        k += 1; variante = f'{base} b' if k == 2 else f'{base} {chr(96 + k)}'; provisional = True
    p['variantes'].append(dict(nombre=variante, celda=c, precio=precio, lote=lote, provisional=provisional, nota=nota))
    if medidas and not p.get('medidas'): p['medidas'] = medidas


avisos = []
def aviso(msg): avisos.append(msg)

# Celdas con maquetación irregular: índice en celdas.json -> (slug, nombre producto, categoría, tipo, variante, lote o None, nota)
CUIR = 'bracelets-cuir'
MANUAL = {
 189: ('bracelet-cuir-cordon-wrap', 'Bracelet cuir cordon wrap', CUIR, 'Bracelet cuir avec accessoires et boucle', 'Modèle unique', None, None),
 190: ('bracelet-cuir-croix-celtic', 'Bracelet cuir croix celtic', CUIR, 'Bracelet cuir avec nœud coulissant', 'Modèle unique', None, None),
 192: ('bracelets-cuir-feuille', 'Bracelets cuir en forme de feuille', CUIR, 'Bracelet cuir, ajustement bouton pression', 'Marron', 3, None),
 191: ('bracelets-cuir-feuille', 'Bracelets cuir en forme de feuille', CUIR, 'Bracelet cuir, ajustement bouton pression', 'Noir', 3, None),
 194: ('bracelets-cuir-feuille', 'Bracelets cuir en forme de feuille', CUIR, 'Bracelet cuir, ajustement bouton pression', 'Rouge', 3, None),
 193: ('bracelets-cuir-feuille', 'Bracelets cuir en forme de feuille', CUIR, 'Bracelet cuir, ajustement bouton pression', 'Assortiment de 12 pièces', 12, None),
 195: ('bracelets-cuir-force', 'Bracelets cuir force', CUIR, 'Bracelet cuir force', 'Avec boucle B03B', 6, None),
 196: ('bracelets-cuir-force', 'Bracelets cuir force', CUIR, 'Bracelet cuir force', 'Avec boucle B03', 6, None),
 197: ('bracelets-cuir-force', 'Bracelets cuir force', CUIR, 'Bracelet cuir force', 'B05', 5, None),
 198: ('bracelets-cuir-force', 'Bracelets cuir force', CUIR, 'Bracelet cuir force', 'Bleu marine avec boucle B05', 6, None),
 199: ('bracelets-cuir-force', 'Bracelets cuir force', CUIR, 'Bracelet cuir force', 'Rouge avec boucle B05', 6, None),
 200: ('bracelets-cuir-force', 'Bracelets cuir force', CUIR, 'Bracelet cuir force', 'B05 rouge double tour BC02', 6, None),
 201: ('bracelets-cuir-vintage', 'Bracelets cuir vintage', CUIR, 'Bracelet cuir avec anneau métallique et boucle', 'Marron (modèle long)', 6, 'doublon'),
 204: ('bracelets-cuir-vintage', 'Bracelets cuir vintage', CUIR, 'Bracelet cuir avec anneau métallique et boucle', 'Marron', 6, None),
 205: ('bracelets-cuir-vintage', 'Bracelets cuir vintage', CUIR, 'Bracelet cuir avec anneau métallique et boucle', 'Noir', 6, None),
 206: ('bracelets-cuir-vintage', 'Bracelets cuir vintage', CUIR, 'Bracelet cuir avec anneau métallique et boucle', 'Rouge', 6, None),
 202: ('bracelet-cuir-tete-de-mort', 'Bracelet cuir tête de mort', CUIR, 'Bracelet cuir avec boucle', 'Marron et noir', 6, None),
 203: ('bracelets-cuir-wrap', 'Bracelets cuir wrap', CUIR, 'Bracelet cuir wrap avec boucle', 'Marron avec boucle BC01', 6, None),
 207: ('bracelets-cuir-wrap', 'Bracelets cuir wrap', CUIR, 'Bracelet cuir wrap avec boucle', 'Noir avec boucle BC01', 6, None),
 216: ('bracelets-cuir-wrap', 'Bracelets cuir wrap', CUIR, 'Bracelet cuir wrap avec boucle', 'Noir avec boucle BC01 (modèle 2)', 6, 'doublon'),
 219: ('bracelets-cuir-wrap', 'Bracelets cuir wrap', CUIR, 'Bracelet cuir wrap avec boucle', 'Noir avec boucle BC01 (modèle 3)', 6, 'doublon'),
 208: ('bracelets-cuir-tresse', 'Bracelets en cuir tressé marron', CUIR, 'Bracelet en cuir tressé avec boucle', 'Avec boucle AR220', 12, None),
 217: ('bracelets-cuir-tresse', 'Bracelets en cuir tressé marron', CUIR, 'Bracelet en cuir tressé avec boucle', 'Avec boucle AR220 (modèle 2)', 12, 'doublon'),
 209: ('bracelets-rivet-vintage', 'Bracelets rivet vintage', CUIR, 'Bracelet rivet avec bouton pression', 'Modèle 1', 12, None),
 215: ('bracelets-rivet-vintage', 'Bracelets rivet vintage', CUIR, 'Bracelet rivet avec bouton pression', 'Modèle 2', 12, 'doublon'),
 218: ('bracelets-rivet-vintage', 'Bracelets rivet vintage', CUIR, 'Bracelet rivet avec bouton pression', 'Modèle 3', 12, 'doublon'),
 210: ('bracelets-cuir-manhattan', 'Bracelets en cuir vintage Manhattan', CUIR, 'Bracelet cuir, ajustement taille bouton pression', 'Marron clair', 6, None),
 211: ('bracelets-cuir-manhattan', 'Bracelets en cuir vintage Manhattan', CUIR, 'Bracelet cuir, ajustement taille bouton pression', 'Marron foncé', 6, None),
 212: ('bracelets-cuir-manhattan', 'Bracelets en cuir vintage Manhattan', CUIR, 'Bracelet cuir, ajustement taille bouton pression', 'Noir', 6, None),
 213: ('bracelets-cuir-manhattan', 'Bracelets en cuir vintage Manhattan', CUIR, 'Bracelet cuir, ajustement taille bouton pression', 'Noir (modèle 2)', 6, 'doublon'),
 214: ('bracelets-cuir-multirang', 'Bracelets cuir multirang clouté', CUIR, 'Bracelet cuir multirang clouté, 61 cm', 'Modèle unique', 6, None),
}
# Correcciones puntuales (índice -> campos). El texto del PDF se cortó o se dobló en estas celdas.
CORREGIR = {}
BO = 'boucles-oreilles'
MANUAL.update({
 271: ('boucles-e1307', 'Boucles d’oreilles E1307', BO, 'Boucles d’oreilles en laiton', 'Spirale laiton', 3, None),
 274: ('boucles-e1332', 'Boucles d’oreilles E1332', BO, 'Boucles d’oreilles en laiton', 'Spirale pierre laiton', 3, None),
 281: ('boucles-e1452', 'Boucles d’oreilles E1452', BO, 'Boucles d’oreilles en laiton', 'Laiton', 5, None),
 282: ('boucles-arbre-de-vie-spirale', 'Boucles d’oreilles arbre de vie spirale', BO, 'Boucles d’oreilles en laiton', 'Modèle unique', 6, None),
})
SALTAR = {280}                      # imagen solapada con la anterior, sin pie
PRECIO_FIJO = {}                    # (slug, variante) -> precio corregido de una errata evidente
LOTE_FIJO = {'AR70': 6}

SALTAR_P85 = {'E323_next'}
for i, c in enumerate(celdas):
    n = c['pagina']; c['i'] = i
    etiqueta, precio, lote, resto = analizar(re.sub(r'(\d)\.\.(\d)', r'\1.\2', c['texto']))
    t_up = etiqueta.upper()
    if n in (64, 65, 66) and 'COWBOY' in t_up:
        nombre = re.sub(r'\s*taille.*$', '', re.sub(r'^CHAPEAUX? COWBOY\s*', '', etiqueta, flags=re.I), flags=re.I)
        if 'ÉTOILE' in nombre.upper():
            prod('chapeau-cowboy-sherif-enfant', 'Cowboy shérif enfant', 'sombreros', 'Chapeau cowboy shérif enfant à étoile argentée', 'Taille 54')
            anadir('chapeau-cowboy-sherif-enfant', bonito(nombre), c, precio, lote)
        elif re.search(r'N[°º]', nombre):
            prod('chapeau-cowboy-daim', 'Cowboy en daim', 'sombreros', 'Chapeau cowboy effet daim, adulte et enfant', 'Tailles 58 et 54')
            anadir('chapeau-cowboy-daim', bonito(nombre), c, precio, lote)
        else:
            prod('chapeau-cowboy-enfant-paille', 'Cowboy enfant en paille', 'sombreros', 'Chapeau cowboy enfant en paille à étoile', 'Taille 54')
            anadir('chapeau-cowboy-enfant-paille', bonito(nombre), c, precio, lote)
        continue
    if i in SALTAR: continue
    if n < 71 or not c['texto'].strip() or re.fullmatch(r'\d+', c['texto'].strip()): continue
    if i in MANUAL:
        slug_, nom_, cat_, tipo_, var_, lote_, nota_ = MANUAL[i]
        prod(slug_, nom_, cat_, tipo_)
        anadir(slug_, var_, c, precio, lote_ if lote_ else lote, provisional=bool(nota_), nota=nota_)
        continue
    m = re.match(r'(BBM|BM)\s?0?(\d+)\s+(.*)', etiqueta)
    if m and n == 71:
        prod('bracelets-macrame', 'Bracelets macramé', 'bracelets-pierres', 'Bracelet macramé en pierre naturelle')
        rest = re.sub(r'\s*(?:Ø\s*)?\d+\s*mm.*$', '', m.group(3)).replace('BRACELET ', '').strip()
        mm = re.search(r'(\d)\s*mm', c['texto'])
        anadir('bracelets-macrame', 'BM%02d %s' % (int(m.group(2)), bonito(rest)) + (f' {mm.group(1)} mm' if mm else ''), c, precio, lote)
        continue
    m = re.match(r'(AR0*\d+)\s+(.*)', etiqueta)
    if m and n in (72, 73, 74):
        num_ = int(m.group(1)[2:])
        if num_ in (70, 71, 72, 73, 74): fam = ('bracelets-wrap', 'Bracelets wrap', 'Bracelet wrap en pierre')
        elif num_ == 76: fam = ('bracelets-stones', 'Bracelets stones multicolores', 'Bracelets stones')
        elif 77 <= num_ <= 84: fam = ('bracelets-elegance', 'Bracelets élégance', 'Bracelet ajustable en pierre naturelle')
        elif 86 <= num_ <= 91: fam = ('bracelets-nacre', 'Bracelets en nacre', 'Bracelet en nacre avec cordon tressé ajustable')
        elif 92 <= num_ <= 96: fam = ('bracelets-perles-culture', 'Bracelets en perles de culture', 'Bracelet en perles de culture')
        elif num_ == 98: fam = ('bracelet-vaijayanti', 'Bracelet perles porte-bonheur de vaijayanti', 'Bracelet avec cordon tressé ajustable')
        else: fam = ('bracelets-tisses', 'Bracelets ajustables tissés', 'Bracelets tissés main macramé')
        prod(fam[0], fam[1], 'bracelets', fam[2])
        txt, med = sacar_dim(m.group(2))
        anadir(fam[0], f'AR{num_:02d} ' + bonito(txt), c, precio, lote, medidas=med)
        continue
    m = re.match(r'(?:BANGLE\s+)?(B\d+)([bB]?)\b\s*(.*)$', etiqueta)
    if m and 75 <= n <= 79 and not t_up.startswith('BANGLE COEUR') and 'B053B' not in t_up:
        key, suf, rest = m.group(1), m.group(2), m.group(3)
        rest = re.sub(r'(LAITON|ARGENT)b$', r'\1 b', rest)
        if not rest and 'sylver' in resto.lower(): rest = 'Sylver'
        if suf: rest = (rest + ' b').strip()
        prod(f'bangle-{key.lower()}', f'Bangle {key}', 'bangles', 'Bangle en laiton ou plaqué argent')
        txt, med = sacar_dim(rest)
        anadir(f'bangle-{key.lower()}', bonito(txt) or 'Modèle unique', c, precio, lote, medidas=med)
        continue
    if t_up.startswith('BANGLE COEUR'):
        prod('bangle-coeur-laiton', 'Bangle cœur laiton', 'bangles', 'Bangle en laiton'); anadir('bangle-coeur-laiton', 'Modèle unique', c, precio, lote); continue
    if 'B053B' in t_up:
        prod('bangle-b053b', 'Bangle B053B', 'bangles', 'Bangle en laiton'); anadir('bangle-b053b', 'Laiton', c, precio, lote); continue
    m = re.match(r'(AR648|E\d+)\s*(.*)', etiqueta)
    if m and 83 <= n <= 87:
        key, rest = m.group(1), m.group(2)
        txt, med = sacar_dim(rest + ' ' + resto)
        txt = re.sub(r'\blot\b.*$', '', txt, flags=re.I).strip()
        prod(f'boucles-{key.lower()}', f'Boucles d’oreilles {key}', 'boucles-oreilles', 'Boucles d’oreilles en laiton')
        anadir(f'boucles-{key.lower()}', bonito(txt) or 'Modèle unique', c, precio, lote, medidas=med)
        continue
    aviso(f'SIN CLASIFICAR p{n} #{i}: {c["texto"][:90]} -> {precio} {lote}')

print('\n'.join(avisos))
print(len(productos), 'productos,', sum(len(p['variantes']) for p in productos.values()), 'variantes')
if '--ver' in sys.argv:
    for p in productos.values():
        print(p['slug'], '|', p['nombre'], '|', p['categoria'], '|', p['medidas'])
        for v in p['variantes']: print('    ', v['nombre'], v['precio'], v['lote'], '(?)' if v['provisional'] else '', '' if v['precio'] else '!!SIN PRECIO')

# ------------------------------------------------------------------ emisión
if '--emitir' in sys.argv:
    import shutil
    ordenes_viejos = {}
    for sl in ('chapeau-cowboy-daim', 'chapeau-cowboy-enfant-paille', 'chapeau-cowboy-sherif-enfant'):
        mo = re.search(r'slug: "%s",.*?orden: (\d+)' % sl, open(RAIZ / 'data/otros-productos.ts').read(), re.S)
        ordenes_viejos[sl] = int(mo.group(1)) if mo else 300
    precios, ts, orden = [], [], 200
    for p in productos.values():
        carpeta = RAIZ / 'public/productos/catalogo' / p['slug']
        if carpeta.exists(): shutil.rmtree(carpeta)
        carpeta.mkdir(parents=True)
        cols = []
        for k, v in enumerate(p['variantes'], 1):
            im = imagen_de(v['celda'])
            foto_limpia(im).save(carpeta / f'{k:02d}.webp', 'WEBP', quality=86, method=6)
            lote = v['lote']
            if lote is None:
                for pref, l in LOTE_FIJO.items():
                    if v['nombre'].startswith(pref + ' '): lote = l
            if v['precio'] is None: aviso(f'SIN PRECIO: {p["nombre"]} / {v["nombre"]}')
            else: precios.append(dict(slug=p['slug'], variante=v['nombre'], cantidad_minima=lote or 1, precio_ht=v['precio']))
            col = f'      {{ nombre: {json.dumps(v["nombre"], ensure_ascii=False)}, hex: \'{hex_dominante(im)}\', fotoDelante: \'/productos/catalogo/{p["slug"]}/{k:02d}.webp\''
            if k == 1: col += ', porDefecto: true'
            if v['provisional']: col += ', provisional: true'
            cols.append(col + ' },')
        o = ordenes_viejos.get(p['slug']) or orden
        if p['slug'] not in ordenes_viejos: orden += 1
        med = f'    medidas: {json.dumps(p["medidas"], ensure_ascii=False)},\n' if p['medidas'] else ''
        ts.append(f'''  {{
    slug: {json.dumps(p['slug'])},
    nombre: {json.dumps(p['nombre'], ensure_ascii=False)},
    categoria: '{p['categoria']}',
    tipo: {json.dumps(p['tipo'], ensure_ascii=False)},
{med}    destacado: false,
    etiquetas: [],
    posiciones: [],
    visor: 'ninguno',
    personalizable: false,
    tipoVariante: 'diseno',
    colores: [
''' + '\n'.join(cols) + f'''
    ],
    orden: {o},
    activo: true,
  }},''')
    cab = '''// Bijoux, bracelets et chapeaux cowboy du catalogue La Ola Import (pages 64 à 87) : un MODÈLE par fiche, une photo par variante.
// Fichier GÉNÉRÉ par scripts/catalogo/construir-bijoux.py : ne pas modifier à la main.
// Données publiques : aucun prix ni lot (ils sont dans la table `precios` de Supabase, visibles seulement par les comptes validés).
// `provisional: true` : nom à confirmer (doublon ou texte coupé dans le catalogue).
import type { Producto } from './catalogo';

export const BIJOUX_PRODUCTOS: Producto[] = [
'''
    (RAIZ / 'data/bijoux.ts').write_text(cab + '\n'.join(ts) + '\n];\n')
    (RAIZ / 'scripts/catalogo/datos').mkdir(exist_ok=True)
    json.dump(precios, open(RAIZ / 'scripts/catalogo/datos/precios-bijoux.json', 'w'), ensure_ascii=False, indent=1)
    print(len(precios), 'precios;', 'avisos:'); print('\n'.join(a for a in avisos if a.startswith('SIN PRECIO')))
