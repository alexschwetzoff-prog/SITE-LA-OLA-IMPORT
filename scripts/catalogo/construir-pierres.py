#!/usr/bin/env python3
"""Bracelets de pierres naturelles (páginas 67-70 del PDF): un producto por piedra, una variante por diámetro y nº de bolas.
Uso: python3 -I scripts/catalogo/construir-pierres.py <pdf>
Transcripción manual de los precios impresos (el texto del PDF está desordenado en estas páginas); índices = orden de lectura de las fotos."""
import sys
from collections import OrderedDict
from pathlib import Path
import pypdfium2 as pdfium
sys.path.insert(0, str(Path(__file__).parent))
from lib_catalogo import *

doc = pdfium.PdfDocument(sys.argv[1])
def fotos(n):
    ims = [t for t in imagenes_pagina(doc, n) if (t[0][2] - t[0][0]) < 300 and t[0][0] > -5]
    ims.sort(key=lambda t: (round(t[0][1] / 30), t[0][0]))
    return [t[1] for t in ims]
FOTOS = {n: fotos(n) for n in (67, 68, 69, 70)}

# (página, índice de foto, nombre del catálogo, tramos "diámetro:bolas:precio" separados por espacio, lote, nota)
PIEDRAS = [
 (67, 1, 'Brac œil de tigre – pierre de lave', '8et6::2.40', 5, ''),
 (67, 0, 'Brac œil de tigre – sodalite', '8et6::2.40', 5, ''),
 (67, 2, 'Bracelet agate mousse', '6:29:1.85 8:22:2.50 8:26:2.65', 5, ''),
 (67, 3, 'Bracelet amazonite', '6:29:1.90 8:22:2.25 8:26:2.35 10:19:2.90 10:21:3.05', 5, ''),
 (67, 4, 'Bracelet agate bleu', '6:29:1.90 8:22:2.25 8:24:2.35 10:19:2.60 10:21:2.80', 5, ''),
 (67, 5, 'Bracelet agate rose', '6:29:1.90 8:22:2.25 8:24:2.35 10:19:2.60 10:21:2.80', 5, ''),
 (67, 7, 'Bracelet aigue-marine', '6:29:2.10 8:22:2.50 8:24:2.60 10:19:3.10 10:21:3.20', 5, ''),
 (67, 8, 'Bracelet améthyste', '6:29:3.15 8:22:4.75 8:24:4.90 10:19:6.15 10:21:6.35', 5, ''),
 (67, 6, 'Bracelet aventurine', '6:29:1.90 8:22:2.40 8:24:2.50', 5, ''),
 (67, 11, 'Bracelet citrine', '6:29:3.15 8:22:4.15 8:24:4.60', 5, ''),
 (67, 9, 'Bracelet cornaline rubanée', '6:29:3.15 8:22:4.15 8:24:4.60', 5, ''),
 (67, 10, 'Bracelet faucon-taureau-tigre', '6:29:2.30 8:22:2.70 8:26:2.97', 5, ''),
 (68, 0, 'Bracelet hématite', '6:29:2.30 8:22:2.70 8:26:2.97', 5, ''),
 (68, 1, 'Bracelet howlite blanche', '6:29:1.90 8:22:2.30 8:24:2.40', 5, ''),
 (68, 2, 'Bracelet howlite bleu', '6:29:1.90 8:22:2.30 8:24:2.40', 5, ''),
 (68, 3, 'Bracelet jade de Birmanie', '8::7.15', 5, ''),
 (68, 4, 'Bracelet jaspe gris', '8:22:2.30 8:24:2.40', 5, ''),
 (68, 5, 'Bracelet jaspe impérial', '6:29:2.50 8:22:3.75 8:24:3.95', 5, ''),
 (68, 6, 'Bracelet jaspe océan', '6:29:1.90 8:22:2.40 8:24:2.50', 5, ''),
 (68, 7, 'Bracelet jaspe paysage', '6:29:1.90 8:22:2.40 8:24:2.50', 5, ''),
 (68, 8, 'Bracelet jaspe picasso', '8:22:2.40 8:24:2.50', 5, ''),
 (68, 9, 'Bracelet kunzite', '6:29:6.15 8:22:7.75 8:24:8.15', 5, ''),
 (68, 10, 'Bracelet labradorite', '6:29:5.25 8:22:4.75 8:24:4.90 10:19:6.15 10:21:6.35', 5, 'prix Ø6 (5,25 €) supérieur à Ø8 : à confirmer'),
 (68, 11, 'Bracelet lapis lazuli', '6:29:3.95 8:22:4.15 8:24:4.45', 5, ''),
 (69, 0, 'Bracelet mala crystal de roche', '8::3.75 10::4.75', 5, ''),
 (69, 1, 'Bracelet malachite', '8:22:12.50', 5, ''),
 (69, 2, 'Bracelet 7 chakras', '8:23:2.30', 5, ''),
 (69, 3, 'Bracelet obsidienne', '6:29:1.90 8:22:2.40 8:24:2.50 10:19:3.40 10:21:3.60', 5, ''),
 (69, 4, 'Bracelet œil de faucon', '6:29:3.15 8:22:4.20 8:24:4.45', 5, ''),
 (69, 5, 'Bracelet œil de taureau', '6:29:1.90 8:22:2.25 8:24:2.35', 5, ''),
 (69, 6, 'Bracelet œil de tigre avec perles ovales', 'XL:40:4.75', 5, ''),
 (69, 7, 'Bracelet œil de tigre et pierre de lave', '8:24:2.40 8:26:2.50', 5, ''),
 (69, 8, 'Bracelet pierre de lave', '8:22:2.15 8:25:2.40 10:19:2.55 10:21:2.75', 5, 'prix Ø10 imprimé « 2,550 € » : lu 2,55 €'),
 (69, 9, 'Bracelet pierre de lave Bouddha', '8:22:2.20 8:25:2.50 10:19:2.60 10:21:2.80', 5, ''),
 (69, 10, 'Bracelet pierre de lave 7 chakras', '::2.25', 5, ''),
 (69, 11, 'Bracelet pierre de lave 7 chakras Bouddha', '::2.25', 5, ''),
 (70, 0, 'Bracelet pierre de lune', '6:29:4.15 8:22:6.15 8:24:6.45', 5, ''),
 (70, 3, 'Bracelet pierre de lune (modèle 2)', '6:29:4.15 8:22:6.15 8:24:6.45', 5, 'doublon'),
 (70, 2, 'Bracelet protection hématite, œil de tigre, obsidienne', '6:29:2.25 8:24:2.75', 5, ''),
 (70, 1, 'Bracelet protection labradorite, obsidienne, œil de tigre', '8:24:2.85', 5, ''),
 (70, 4, 'Bracelet quartz rose 2', '6:29:1.90 8:22:2.40 8:24:2.50 10:19:3.60', 5, ''),
 (70, 5, 'Bracelet relaxation œil de tigre, sodalite, pierre de lave', '8:24:2.75 8:26:2.85', 5, ''),
 (70, 6, 'Bracelet rhodonite rose', '8::4.15', 5, ''),
 (70, 7, 'Bracelet sodalite Bouddha', '8:22:2.20', 5, ''),
 (70, 8, 'Bracelet sodalite', '8:23:2.25', 5, ''),
 (70, 9, 'Bracelet unakite', '8::2.40', 5, ''),
 (70, 10, 'Bracelet œil de tigre', '6:29:1.80 8:22:2.25 8:26:2.35 10:19:3.15 10:20:3.40', 5, ''),
 (70, 11, 'Bracelets mixt couleurs pierre de lave avec agates', '::2.40', 12, ''),
]
productos = OrderedDict()
for n, k, nombre, tramos, lote, nota in PIEDRAS:
    slug_ = slug(nombre)
    vs = []
    for t in tramos.split():
        d, b, pr = t.split(':')
        if d == 'XL': nom = f'{b} boules XL'
        elif d == '8et6': nom = 'Ø 8 et 6 mm'
        elif d: nom = f'Ø {d} mm' + (f' · {b} boules' if b else '')
        else: nom = 'Modèle unique'
        vs.append(dict(nombre=nom, celda=(n, k), precio=float(pr), lote=lote, provisional=bool(nota)))
    productos[slug_] = dict(slug=slug_, nombre=nombre, categoria='bracelets-pierres', tipo='Bracelet en pierre naturelle', medidas=None, variantes=vs)

cab = '''// Bracelets en pierres naturelles du catalogue La Ola Import (pages 66 à 69) : un modèle par pierre, une variante par diamètre.
// Fichier GÉNÉRÉ par scripts/catalogo/construir-pierres.py : ne pas modifier à la main.
// Données publiques : aucun prix ni lot (table `precios` de Supabase, comptes validés seulement).
import type { Producto } from './catalogo';
'''
emitir(productos, lambda c: FOTOS[c[0]][c[1]], 'data/bijoux-pierres.ts', 'PIERRES_PRODUCTOS', cab, 'scripts/catalogo/datos/precios-pierres.json', 300)
