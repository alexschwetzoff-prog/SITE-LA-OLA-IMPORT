'use client';

import { useEffect, useRef, useState } from 'react';

// Vidéo B-roll de l'atelier : muette, en boucle, sans son. Elle ne se lance que lorsqu'elle est à l'écran, se met en pause
// quand elle en sort, et reste sur son image fixe si le visiteur a demandé à réduire les animations (prefers-reduced-motion).
// Fichiers : public/media/<nom>.mp4 et <nom>.jpg (affiche), préparés par scripts/media/preparer-videos.sh.

interface Props {
  /** Nom du fichier sans extension, dans public/media/. */
  nom: string;
  /** Description pour les lecteurs d'écran. */
  description: string;
  /** Rapport largeur / hauteur CSS, ex. « 4 / 5 ». */
  ratio?: string;
  className?: string;
}

export default function VideoBoucle({ nom, description, ratio = '4 / 5', className = '' }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [reduit, setReduit] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const maj = () => setReduit(mq.matches);
    maj();
    mq.addEventListener('change', maj);
    return () => mq.removeEventListener('change', maj);
  }, []);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (reduit) {
      video.pause();
      return;
    }
    const obs = new IntersectionObserver(
      ([entree]) => {
        if (entree.isIntersecting) void video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.25 },
    );
    obs.observe(video);
    return () => obs.disconnect();
  }, [reduit]);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={`/media/${nom}.jpg`}
      aria-label={description}
      style={{ aspectRatio: ratio }}
      className={`w-full rounded-2xl bg-perle object-cover ${className}`}
    >
      <source src={`/media/${nom}.mp4`} type="video/mp4" />
    </video>
  );
}
