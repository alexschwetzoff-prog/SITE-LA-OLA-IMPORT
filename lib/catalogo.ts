// Ayudas del catálogo para el servidor (fase 4): fotos por color, la colocación del diseño de ejemplo que dibuja el
// navegador (fase 4.2), «Combina con», conteos y los datos ya calculados que reciben las tarjetas y las fichas. Lee
// el índice de fotos y los 30 productos, así que los componentes de cliente no lo importan: reciben sus datos por
// props (`datosTarjeta`, `fotosPorColor`) y usan las ayudas puras de lib/producto.ts y lib/filtros.ts.

import fotosCatalogo from '@/data/fotos-catalogo.json';
import disenoNuevos from '@/data/diseno-nuevos.json';
import { CATEGORIAS } from '@/data/categorias';
import { PRODUCTOS, type Categoria, type Color, type Etiqueta, type Producto } from '@/data/catalogo';
import type { ColocacionDiseno } from '@/lib/diseno-ejemplo';
import { NOMBRE_ETIQUETA, colorPorDefecto, fotoPrincipal, sePersonaliza, textoMaterial, tieneEstudio } from './producto';

export * from './producto';
export * from './filtros';
export type { ColocacionDiseno } from '@/lib/diseno-ejemplo';

export const PRODUCTOS_ACTIVOS = PRODUCTOS.filter((p) => p.activo).sort((a, b) => a.orden - b.orden);

export function conteoPorCategoria(): Record<Categoria, number> {
  const conteo = Object.fromEntries(CATEGORIAS.map((c) => [c.id, 0])) as Record<Categoria, number>;
  for (const p of PRODUCTOS_ACTIVOS) conteo[p.categoria] += 1;
  return conteo;
}

/** Personnalisation d'exemple dessinée sur une photo : le motif « Votre logo ici » (tous les produits, Atomic 150 et
 * Austral compris : les fichiers de logo de l'ancienne marque ont été retirés). */
export type Ejemplo = 'tu-logo-aqui';

export interface FotosProducto {
  delante: string;
  detras?: string;
  /** Anchos publicados de cada lado, el grande primero (fase 4.4: 1200 y 800 px; lib/fotos.ts). */
  anchos?: number[];
  anchosDetras?: number[];
  real: boolean; // foto real de ese color por delante (si no, la foto base recoloreada)
  realDetras?: boolean; // lo mismo por detrás (fase 4.1: la trasera puede ser de otro color, como en Shura)
  ejemplo: Ejemplo | null;
  /** Dónde dibuja el navegador el diseño de ejemplo (fase 4.2); sin él, la foto se enseña limpia (o ya lo trae). */
  diseno?: ColocacionDiseno;
  disenoDetras?: ColocacionDiseno;
}

interface EntradaIndice {
  delante: string;
  detras?: string;
  anchos?: number[];
  anchosDetras?: number[];
  real?: boolean;
  realDetras?: boolean;
  ejemplo?: Ejemplo | null;
  diseno?: ColocacionDiseno;
  disenoDetras?: ColocacionDiseno;
}

// Índice escrito por scripts/fotos/preparar-fotos-catalogo.py (Atomic 150 y Austral) y
// scripts/fotos/preparar-fotos-productos.py (los otros 28): una foto limpia por producto, color y lado, y la colocación
// del diseño de ejemplo.
const INDICE = fotosCatalogo as unknown as Record<string, Record<string, EntradaIndice>>;

// Colocación del motivo « Votre logo ici » en los productos del catálogo PDF (scripts/fotos/colocar-logo-nuevos.py):
// [marca, x, y, ancho, giro] con x, y y ancho en fracción de la foto cuadrada; '*' vale para todos los colores.
const DISENO_NUEVOS = disenoNuevos as unknown as Record<string, Record<string, [ColocacionDiseno['marca'], number, number, number, number]>>;

function colocacionNueva(slug: string, color: string): ColocacionDiseno | undefined {
  const e = DISENO_NUEVOS[slug]?.[color] ?? DISENO_NUEVOS[slug]?.['*'];
  if (!e) return undefined;
  return { marca: e[0], x: e[1] * 1000, y: e[2] * 1000, ancho: e[3] * 1000, giro: e[4], lienzo: [1000, 1000] };
}

/**
 * Fotos con las que se enseña un producto en un color (decisión del equipo, 12/10/2026): la del índice, real si existe
 * foto de ese color y recoloreada si no, más la colocación del diseño de ejemplo. Si el color no está en el índice, la
 * foto real del color o la principal.
 */
export function fotosDe(p: Producto, color: Color = colorPorDefecto(p)): FotosProducto | undefined {
  const entrada = INDICE[p.slug]?.[color.nombre];
  const nueva = colocacionNueva(p.slug, color.nombre);
  if (entrada) {
    return {
      delante: entrada.delante,
      detras: entrada.detras,
      anchos: entrada.anchos,
      anchosDetras: entrada.detras ? entrada.anchosDetras : undefined,
      real: entrada.real ?? false,
      realDetras: entrada.detras ? (entrada.realDetras ?? false) : undefined,
      ejemplo: nueva ? 'tu-logo-aqui' : (entrada.ejemplo ?? null),
      diseno: nueva ?? entrada.diseno,
      disenoDetras: entrada.disenoDetras,
    };
  }
  if (color.fotoDelante) return { delante: color.fotoDelante, detras: color.fotoDetras, real: true, realDetras: color.fotoDetras ? true : undefined, ejemplo: nueva ? 'tu-logo-aqui' : null, diseno: nueva };
  const principal = fotoPrincipal(p);
  return principal ? { ...principal, real: false, ejemplo: null } : undefined;
}

/** Las fotos de cada color de un producto, por nombre de color (lo que recibe la ficha). */
export function fotosPorColor(p: Producto): Record<string, FotosProducto | undefined> {
  return Object.fromEntries(p.colores.map((c) => [c.nombre, fotosDe(p, c)]));
}

/** Couleur de la photo de base d'un produit (la réelle) : pour dire « Photo en … » quand la couleur choisie n'est pas simulée. */
export function colorDeLaFoto(p: Producto): Color | undefined {
  const indice = INDICE[p.slug];
  if (indice) {
    const real = p.colores.find((c) => indice[c.nombre]?.real);
    if (real) return real;
  }
  return p.colores.find((c) => c.porDefecto && c.fotoDelante) ?? p.colores.find((c) => c.fotoDelante);
}

/** Datos de una tarjeta de producto, calculados en el servidor para que la tarjeta (cliente) no cargue el catálogo. */
export interface ColorTarjeta {
  nombre: string;
  hex: string;
  hexSecundario?: string;
  fotos?: FotosProducto;
  /** Miniatura de la variante (solo productos de tipoVariante 'diseno'): la foto de ese diseño. */
  miniatura?: string;
}

export interface DatosTarjeta {
  slug: string;
  nombre: string;
  tipo: string;
  categoria: Categoria;
  destacado: boolean;
  etiquetas: Etiqueta[];
  chips: string[]; // nombres públicos de las etiquetas
  activo: boolean;
  orden: number;
  material: string;
  conEstudio: boolean;
  personalizable: boolean; // false : article de la boutique (non personnalisable)
  colores: ColorTarjeta[];
  colorInicial: string;
  tipoVariante: 'color' | 'diseno';
  /** Colocación del diseño común a los colores (las fotos de cada color solo la llevan cuando es distinta). */
  diseno?: { delante?: ColocacionDiseno; detras?: ColocacionDiseno };
}

function mismaColocacion(a?: ColocacionDiseno, b?: ColocacionDiseno): boolean {
  return a === b || (Boolean(a && b) && JSON.stringify(a) === JSON.stringify(b));
}

export function datosTarjeta(p: Producto): DatosTarjeta {
  const inicial = colorPorDefecto(p);
  const base = fotosDe(p, inicial);
  const diseno = base?.diseno || base?.disenoDetras ? { delante: base.diseno, detras: base.disenoDetras } : undefined;
  return {
    slug: p.slug,
    nombre: p.nombre,
    tipo: p.tipo,
    categoria: p.categoria,
    destacado: p.destacado,
    etiquetas: p.etiquetas,
    chips: p.etiquetas.map((e) => NOMBRE_ETIQUETA[e]),
    activo: p.activo,
    orden: p.orden,
    material: textoMaterial(p),
    conEstudio: tieneEstudio(p),
    personalizable: sePersonaliza(p),
    colores: p.colores.map((c) => {
      const fotos = fotosDe(p, c);
      if (fotos && diseno) {
        // la colocación común no se repite en cada color (solo los bicolores de Freya tienen otra base)
        if (mismaColocacion(fotos.diseno, diseno.delante)) delete fotos.diseno;
        if (mismaColocacion(fotos.disenoDetras, diseno.detras)) delete fotos.disenoDetras;
      }
      return { nombre: c.nombre, hex: c.hex, hexSecundario: c.hexSecundario, fotos, miniatura: p.tipoVariante === 'diseno' ? c.fotoDelante : undefined };
    }),
    colorInicial: inicial.nombre,
    tipoVariante: p.tipoVariante ?? 'color',
    diseno,
  };
}

const PREFERENCIA_COMBINA: Record<Categoria, Categoria[]> = {
  'camisetas-polos': ['camisetas-polos', 'sudaderas', 'gorras'],
  sudaderas: ['camisetas-polos', 'sudaderas', 'gorras'],
  gorras: ['camisetas-polos', 'sudaderas', 'bolsas'],
  bolsas: ['camisetas-polos', 'goodies', 'gorras'],
  goodies: ['goodies', 'couteaux', 'bolsas'],
  sombreros: ['sombreros', 'gorras', 'toallas-ponchos'],
  'toallas-ponchos': ['toallas-ponchos', 'sombreros', 'bolsas'],
  couteaux: ['couteaux', 'goodies', 'gorras'],
  'bracelets-pierres': ['bracelets-pierres', 'bracelets', 'bangles'],
  bracelets: ['bracelets', 'bracelets-pierres', 'boucles-oreilles'],
  'bracelets-cuir': ['bracelets-cuir', 'bracelets', 'bangles'],
  bangles: ['bangles', 'bracelets', 'boucles-oreilles'],
  'boucles-oreilles': ['boucles-oreilles', 'bangles', 'bracelets'],
  ceramique: ['ceramique', 'bolsas', 'goodies'],
  magnets: ['magnets', 'bolsas', 'goodies'],
  decoration: ['decoration', 'bolsas', 'goodies'],
  'attrape-reves': ['attrape-reves', 'bolsas', 'goodies'],
  eventails: ['eventails', 'bolsas', 'goodies'],
  cheveux: ['cheveux', 'bolsas', 'goodies'],
  parapluies: ['parapluies', 'bolsas', 'goodies'],
};

/** Tres productos relacionados: uno por categoría preferida, primero los destacados y luego el siguiente en orden. */
export function combinaCon(p: Producto, n = 3): Producto[] {
  const elegidos: Producto[] = [];
  for (const categoria of PREFERENCIA_COMBINA[p.categoria]) {
    const candidatos = PRODUCTOS_ACTIVOS.filter((x) => x.categoria === categoria && x.slug !== p.slug && !elegidos.includes(x));
    if (!candidatos.length) continue;
    const destacado = candidatos.find((x) => x.destacado);
    // en la misma categoría, el siguiente por orden (circular) para que no se repita siempre el mismo
    const siguiente = candidatos.find((x) => x.orden > p.orden) ?? candidatos[0];
    elegidos.push(categoria === p.categoria ? (p.destacado ? siguiente : (destacado ?? siguiente)) : (destacado ?? siguiente));
    if (elegidos.length >= n) break;
  }
  return elegidos.slice(0, n);
}
