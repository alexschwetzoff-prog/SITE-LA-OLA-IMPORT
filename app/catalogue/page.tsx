import type { Metadata } from 'next';
import Link from 'next/link';
import Catalogo from '@/components/catalogo/Catalogo';
import { NoLoVes } from '@/components/catalogo/NoLoVes';
import { NotaPrecios } from '@/components/catalogo/NotaPrecios';
import { CATEGORIAS } from '@/data/categorias';
import { PRODUCTOS_ACTIVOS, datosTarjeta } from '@/lib/catalogo';

export const metadata: Metadata = {
  title: 'Catalogue : personnalisation et articles à revendre',
  description:
    'T-shirts, polos, sweats, casquettes, sacs, gourdes et goodies à personnaliser avec votre logo : l’atelier de La Ola Import, à Monteux (Vaucluse).',
  alternates: { canonical: '/catalogue' },
};

// Page statique : les 30 produits sont dans le HTML et les filtres s'appliquent dans le navigateur.
export const ensureStatic = 'navigation';

export default function PaginaCatalogo() {
  // Tout le catalogue : chaque carte indique « Personnalisable » ou « Article boutique » (prêt à revendre, sans personnalisation).
  const productos = PRODUCTOS_ACTIVOS;
  const conteo = Object.fromEntries(CATEGORIAS.map((c) => [c.id, productos.filter((p) => p.categoria === c.id).length])) as Record<(typeof CATEGORIAS)[number]['id'], number>;
  const categorias = CATEGORIAS.filter((c) => conteo[c.id] > 0);
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pt-28 pb-16 sm:px-6 lg:px-8 lg:pt-36">
      <nav aria-label="Fil d’Ariane" className="mb-4 text-sm text-ardoise">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="underline-offset-4 hover:text-marine hover:underline">
              Accueil
            </Link>
          </li>
          <li aria-hidden="true">›</li>
          <li aria-current="page" className="text-marine">
            Catalogue
          </li>
        </ol>
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-marine sm:text-5xl">Catalogue</h1>
          <p className="mt-3 text-lg text-ardoise">
            Tout notre catalogue au même endroit : les textiles et objets que nous personnalisons avec votre logo dans notre atelier de Monteux
            (étiquette « Personnalisable ») et les articles prêts à revendre, sans personnalisation (étiquette « Article boutique »). Les
            professionnels connectés voient les prix et commandent en ligne. Seulement les articles prêts à revendre ? Voir la{' '}
            <Link href="/boutique" className="font-semibold text-bleu-600 underline underline-offset-4 hover:text-indigo-700">boutique grossiste</Link>.
          </p>
        </div>
        <NotaPrecios className="max-w-md" />
      </div>
      <Catalogo productos={productos.map(datosTarjeta)} categorias={categorias} conteo={conteo} />
      <NoLoVes />
    </section>
  );
}
