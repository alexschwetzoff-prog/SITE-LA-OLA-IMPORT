#!/usr/bin/env python3
"""Colocación del motivo « Votre logo ici » sobre los productos personalizables del catálogo PDF.

Escribe data/diseno-nuevos.json: { slug: { "*" | nombre-de-color: [marca, x, y, ancho, giro] } } con x, y (centro) y
ancho en fracción de la foto (cuadrada) y giro en grados (antihorario). lib/catalogo.ts lo aplica a las fotos que no
tienen colocación en data/fotos-catalogo.json. `--vista DIR` dibuja una hoja de control en DIR/hoja-NN.png.
Uso: python3 -I scripts/fotos/colocar-logo-nuevos.py [--vista /tmp/vista]
"""
import json, sys, re
from pathlib import Path
from PIL import Image, ImageDraw

RAIZ = Path(__file__).resolve().parents[2]
L = 'tu-logo-aqui'          # motivo en dos líneas, casi cuadrado
LIN = 'tu-logo-aqui-linea'  # una sola línea, para objetos alargados

# marca, x, y, ancho, giro
ESPECIFICACION = {
    'davos': {'*': [LIN, 0.504, 0.585, 0.22, 90]},
    'uldon': {'*': [L, 0.345, 0.53, 0.15, -8]},
    'roldi': {'*': [LIN, 0.40, 0.62, 0.20, 42]},
    'zora': {'*': [LIN, 0.452, 0.506, 0.30, 27]},
    'luxor': {'Cuir recyclé · rectangulaire': [LIN, 0.63, 0.45, 0.27, -27], 'Cuir recyclé · rond': [L, 0.41, 0.62, 0.17, 0]},
    'couteau-multifonction-noir': {'*': [LIN, 0.66, 0.58, 0.27, -33]},
    'couteau-multifonction-bois': {'*': [LIN, 0.245, 0.64, 0.17, 35]},
    'couteau-kaide': {'*': [LIN, 0.36, 0.52, 0.24, 42]},
    'stylo-bambou': {'*': [LIN, 0.50, 0.52, 0.22, 90]},
    'stylo-aluminium': {'*': [LIN, 0.49, 0.50, 0.20, 90]},
    'casquette-trucker-personnalisable-dtf': {'*': [L, 0.43, 0.43, 0.17, 8]},
    'gourde-isotherme-500ml': {'*': [L, 0.50, 0.58, 0.20, 0]},
    'sacs-caisse-cordon': {'*': [L, 0.50, 0.60, 0.34, 0]},
    # 2ª tanda: solo los objetos cuya foto tiene una zona lisa. Los demás (sacs, thermos, coffrets, carnets...) ya muestran
    # un motivo impreso de ejemplo en la foto: poner encima « votre logo ici » quedaría mal.
    # Productos de las fichas técnicas (softshell, mug, sacoche, porte-documents, carnet, bloc-notes, sac à dos)
    'antartida': {'*': [L, 0.36, 0.33, 0.11, 0]},
    'gilet-softshell': {'*': [L, 0.61, 0.36, 0.10, 0]},
    'parka-haute-visibilite': {'*': [L, 0.60, 0.72, 0.14, 0]},
    'gilet-securite': {'*': [L, 0.66, 0.33, 0.11, 0]},
    'polo-haute-visibilite': {'*': [L, 0.41, 0.35, 0.10, 0]},
    'sac-a-dos-poches': {'*': [L, 0.50, 0.37, 0.18, 0]},
    'bermuda-haute-visibilite': {'*': [L, 0.72, 0.32, 0.12, 0]},
    'ulan': {'*': [L, 0.64, 0.31, 0.12, 0]},
    'nasik': {'*': [L, 0.64, 0.56, 0.20, 0]},
    'kalmar': {'*': [L, 0.50, 0.62, 0.26, 0]},
    'sona': {'*': [L, 0.50, 0.70, 0.30, 0]},
    'ledo': {'*': [L, 0.42, 0.52, 0.20, 0]},
    'sac-a-dos-urbain': {'*': [L, 0.50, 0.40, 0.20, 0]},
}

def principal():
    out = RAIZ / 'data' / 'diseno-nuevos.json'
    out.write_text(json.dumps(ESPECIFICACION, ensure_ascii=False, indent=1) + '\n')
    print('escrito', out)

if __name__ == '__main__':
    principal()
