'use client';

import { useEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from 'react';

// Apparition douce au défilement. Sans JS, ou avec « réduire les animations », le contenu reste affiché tel quel : le
// masquage n'est posé qu'après l'hydratation, et seulement sur ce qui est encore sous la ligne de flottaison. Seuls
// opacity et transform bougent (aucun décalage de mise en page). `enfants` fait entrer les enfants directs en cascade.

interface Props {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Retard en ms (apparition de l'élément, ou départ de la cascade). */
  delai?: number;
  /** Cascade sur les enfants directs plutôt que sur l'élément lui-même. */
  enfants?: boolean;
}

export default function Revele({ children, as: Tag = 'div', className, delai = 0, enfants = false }: Props) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92) return; // déjà à l'écran : rien à révéler
    el.dataset.revele = 'attente';
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.revele = 'vu';
          obs.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const style = { '--d': `${delai}ms` } as CSSProperties;
  return (
    <Tag ref={ref} className={className} style={style} data-revele-mode={enfants ? 'enfants' : 'bloc'}>
      {children}
    </Tag>
  );
}
