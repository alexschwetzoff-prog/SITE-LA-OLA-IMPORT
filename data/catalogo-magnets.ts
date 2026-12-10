// Magnets, souvenirs et petits sacs du catalogue La Ola Import (pages 25 à 36)
// Fichier GÉNÉRÉ par scripts/catalogo/construir-poster.py à partir d'une spec : ne pas modifier à la main.
// Données publiques : aucun prix ni lot (table `precios` de Supabase, comptes validés seulement).
// `provisional: true` : nom à confirmer.
import type { Producto } from './catalogo';

export const MAGNETS_PRODUCTOS: Producto[] = [
  {
    slug: "petit-sac-marin-enfant",
    nombre: "Petits sacs marins enfants",
    categoria: 'bolsas',
    tipo: "Petit sac de plage enfant à anses en corde",
    medidas: "28 × 13 × 5 cm",
    destacado: false,
    etiquetas: [],
    posiciones: [],
    visor: 'ninguno',
    personalizable: false,
    tipoVariante: 'diseno',
    colores: [
      { nombre: "B001", hex: '#B4BEC6', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/01.webp', porDefecto: true },
      { nombre: "B002", hex: '#353C64', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/02.webp' },
      { nombre: "B003", hex: '#E3BDAF', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/03.webp' },
      { nombre: "B004", hex: '#A3888B', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/04.webp' },
      { nombre: "B005", hex: '#C396A1', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/05.webp' },
      { nombre: "B006", hex: '#BE8D97', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/06.webp' },
      { nombre: "B007", hex: '#C1ACAA', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/07.webp' },
      { nombre: "B008", hex: '#9FC2C0', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/08.webp' },
      { nombre: "B009", hex: '#82B8C7', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/09.webp' },
      { nombre: "B042", hex: '#ADBECC', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/10.webp' },
      { nombre: "B043", hex: '#63A9CD', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/11.webp', provisional: true },
      { nombre: "B044", hex: '#BE9FAA', fotoDelante: '/productos/catalogo/petit-sac-marin-enfant/12.webp' },
    ],
    orden: 1330,
    activo: true,
  },
];
