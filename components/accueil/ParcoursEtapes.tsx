'use client';

import Image from 'next/image';
import { useEffect, useRef } from 'react';
import Revele from '@/components/ui/Revele';

// Les étapes d'un projet sous forme de chemin : le tracé se remplit au fil du défilement, chaque pastille s'allume à
// son tour et Surfi se déplace jusqu'à l'étape en cours. Sans JS ou avec « réduire les animations », c'est une simple
// liste numérotée, toute visible. Le mouvement ne touche que transform et opacity (aucun décalage de mise en page).

interface Etape {
  readonly titre: string;
  readonly texte: string;
}

interface Props {
  etapes: readonly Etape[];
  /** Liste verticale à toutes les largeurs (à côté d'une vidéo, par exemple) au lieu de cinq colonnes dès md. */
  vertical?: boolean;
}

export default function ParcoursEtapes({ etapes, vertical = false }: Props) {
  const racine = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = racine.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const items = Array.from(el.querySelectorAll<HTMLElement>('.parcours-li'));
    const pastilles = items.map((li) => li.querySelector<HTMLElement>('.parcours-pastille')!);
    const actifs = items.map(() => false);

    const placerSurfi = () => {
      let courant = actifs.lastIndexOf(true);
      if (courant < 0) courant = 0;
      const cr = el.getBoundingClientRect();
      const pr = pastilles[courant].getBoundingClientRect();
      el.style.setProperty('--sx', `${Math.round(pr.left - cr.left + pr.width / 2 - 28)}px`);
      el.style.setProperty('--sy', `${Math.round(pr.top - cr.top - 60)}px`);
    };

    const appliquer = () => {
      items.forEach((li, i) => {
        li.dataset.actif = String(actifs[i]);
        pastilles[i].dataset.actif = String(actifs[i]);
      });
      placerSurfi();
    };

    // Une étape est « atteinte » quand elle est passée sous la ligne située à 60 % de l'écran (ou déjà dépassée).
    const obs = new IntersectionObserver(
      (entrees) => {
        for (const e of entrees) {
          const i = items.indexOf(e.target as HTMLElement);
          actifs[i] = e.isIntersecting || e.boundingClientRect.top < 0;
        }
        appliquer();
      },
      { rootMargin: '0px 0px -40% 0px' },
    );
    items.forEach((li) => obs.observe(li));
    actifs[0] = true;
    el.dataset.pret = '';
    appliquer();

    const ro = new ResizeObserver(placerSurfi);
    ro.observe(el);
    return () => {
      obs.disconnect();
      ro.disconnect();
      delete el.dataset.pret;
    };
  }, []);

  return (
    <div ref={racine} className={`parcours relative ${vertical ? 'mt-0 pt-12' : 'mt-8 pt-14'}`} data-vertical={vertical ? '' : undefined}>
      <div aria-hidden="true" className="parcours-surfi">
        <span>
          <Image src="/marca/surfi/surfi-face.webp" alt="" width={56} height={61} className="h-auto w-14" />
        </span>
      </div>
      <Revele as="ol" enfants className={vertical ? 'space-y-0' : 'space-y-0 md:grid md:grid-cols-5 md:gap-6'}>
        {etapes.map((e, i) => (
          <li
            key={e.titre}
            className={`parcours-li relative pb-6 pl-[4.5rem] ${vertical ? '' : 'md:pb-0 md:pl-0 md:pt-16'}`}
          >
            <span
              className={`parcours-pastille absolute top-0 left-0 flex h-12 w-12 items-center justify-center rounded-full bg-marine font-display text-xl font-extrabold text-white`}
            >
              <span className="sr-only">Étape </span>
              {i + 1}
            </span>
            <div className="parcours-carte rounded-2xl bg-white p-4 shadow-carte ring-1 ring-marine/5">
              <p aria-hidden="true" className="text-xs font-bold tracking-wide text-violet-600 uppercase">
                Étape {i + 1}
              </p>
              <h3 className="mt-1 font-display text-lg leading-snug font-extrabold text-marine">{e.titre}</h3>
              <p className="mt-1 text-sm text-ardoise">{e.texte}</p>
            </div>
          </li>
        ))}
      </Revele>
    </div>
  );
}
