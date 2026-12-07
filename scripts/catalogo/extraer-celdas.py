#!/usr/bin/env python3
"""Extrae del PDF del catálogo (páginas con capa de texto) cada foto con su pie de texto.
Uso: python3 -I scripts/catalogo/extraer-celdas.py <pdf> <primera> <ultima> <salida.json>
Salida: lista de celdas {pagina, bbox, texto} (el texto bajo cada foto, tal cual). El PDF y la salida son internos."""
import sys, json, pdfplumber
pdf_path, a, b, out = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
celdas = []
with pdfplumber.open(pdf_path) as pdf:
    for n in range(a, b + 1):
        pg = pdf.pages[n - 1]
        ims = [im for im in pg.images if (im['x1'] - im['x0']) < 300 and (im['bottom'] - im['top']) < 300 and im['x0'] > -5]
        words = pg.extract_words(keep_blank_chars=False, use_text_flow=False)
        # filas de fotos: agrupa por `top` aproximado
        ims.sort(key=lambda i: (round(i['top'] / 40), i['x0']))
        for im in ims:
            cx0, cx1 = im['x0'] - 14, im['x1'] + 14
            tops = sorted({round(o['top']) for o in ims if o['top'] > im['bottom'] + 20})
            limite = (tops[0] - 4) if tops else pg.height
            ws = [w for w in words if cx0 <= (w['x0'] + w['x1']) / 2 <= cx1 and im['bottom'] - 6 <= w['top'] < limite]
            ws.sort(key=lambda w: (round(w['top']), w['x0']))
            texto = ' '.join(w['text'] for w in ws)
            celdas.append({'pagina': n, 'bbox': [round(im['x0'], 1), round(im['top'], 1), round(im['x1'], 1), round(im['bottom'], 1)], 'texto': texto})
json.dump(celdas, open(out, 'w'), ensure_ascii=False, indent=1)
print(len(celdas), 'celdas')
