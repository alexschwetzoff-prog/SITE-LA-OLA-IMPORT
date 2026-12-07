// Chapeaux complémentaires (articles de l'affiche absents du site)
// Fichier GÉNÉRÉ par scripts/catalogo/construir-poster.py à partir d'une spec : ne pas modifier à la main.
// Données publiques : aucun prix ni lot (table `precios` de Supabase, comptes validés seulement).
// `provisional: true` : nom à confirmer.
import type { Producto } from './catalogo';

export const EXISTANTS_PRODUCTOS: Producto[] = [
  {
    slug: "panama-blanc-ajoure",
    nombre: "Panama blanc et ajouré",
    categoria: 'sombreros',
    tipo: "Chapeau style panama",
    destacado: false,
    etiquetas: [],
    posiciones: [],
    visor: 'ninguno',
    personalizable: false,
    tipoVariante: 'color',
    colores: [
      { nombre: "Blanc", hex: '#C3B7B4', fotoDelante: '/productos/catalogo/panama-blanc-ajoure/01.webp', porDefecto: true, provisional: true },
      { nombre: "Crème ajouré", hex: '#CCB799', fotoDelante: '/productos/catalogo/panama-blanc-ajoure/02.webp', provisional: true },
    ],
    orden: 1500,
    activo: true,
  },
  {
    slug: "borsalino-creme",
    nombre: "Borsalino crème",
    categoria: 'sombreros',
    tipo: "Borsalino",
    destacado: false,
    etiquetas: [],
    posiciones: [],
    visor: 'ninguno',
    personalizable: false,
    tipoVariante: 'color',
    colores: [
      { nombre: "Crème", hex: '#D5C2AB', fotoDelante: '/productos/catalogo/borsalino-creme/01.webp', porDefecto: true, provisional: true },
    ],
    orden: 1501,
    activo: true,
  },
];
