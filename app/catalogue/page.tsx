import type { Metadata } from 'next';
import Link from 'next/link';
import Catalogo from '@/components/catalogo/Catalogo';
import { NoLoVes } from '@/components/catalogo/NoLoVes';
import { NotaPrecios } from '@/components/catalogo/NotaPrecios';
import { CATEGORIAS } from '@/data/categorias';
import { PRODUCTOS_ACTIVOS, datosTarjeta, sePersonaliza } from '@/lib/catalogo';

export const metadata: Metadata = {
  title: 'Personnalisation : textiles et objets à votre logo',
  description:
    'T-shirts, polos, sweats, casquettes, sacs, gourdes et goodies à personnaliser avec votre logo : l’atelier de La Ola Import, à Monteux (Vaucluse).',
  alternates: { canonical: '/catalogue' },
};

// Page statique : les 30 produits sont dans le HTML et les filtres s'appliquent dans le navigateur.
export const ensureStatic = 'navigation';

export default function PaginaCatalogo() {
  // Seulement les produits qu'on personnalise ; les articles prêts à revendre sont dans la Boutique grossiste.
  const productos = PRODUCTOS_ACTIVOS.filter(sePersonaliza);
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
            Personnalisation
          </li>
        </ol>
      </nav>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-marine sm:text-5xl">Personnalisation</h1>
          <p className="mt-3 text-lg text-ardoise">
            Textiles et objets que nous personnalisons avec votre logo dans notre atelier de Monteux. Choisissez un article ; les professionnels connectés
            voient les prix et commandent en ligne. Vous cherchez des articles prêts à revendre (chapeaux, serviettes…) ? Voir la{' '}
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
