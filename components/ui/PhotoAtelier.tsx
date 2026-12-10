// Photo RÉELLE de l'atelier (public/media/atelier/<nom>-800.webp et -1600.webp, préparées par scripts/media/preparer-photos.py).
// Hors next/image (BASE-TECNICA : pas de seconde compression). Le cadrage suit le rapport demandé (object-cover).

interface Props {
  nom: string;
  alt: string;
  /** Largeur et hauteur d'origine du fichier 800, pour réserver la place (évite le saut de mise en page). */
  largeur: number;
  hauteur: number;
  /** Rapport CSS d'affichage, ex. « 16 / 10 ». */
  ratio?: string;
  /** Si le fichier 1600 n'existe pas (image d'origine plus petite), mettre false. */
  grande?: boolean;
  sizes?: string;
  className?: string;
}

export default function PhotoAtelier({ nom, alt, largeur, hauteur, ratio = '4 / 3', grande = true, sizes = '(min-width: 1024px) 560px, 92vw', className = '' }: Props) {
  const petite = `/media/atelier/${nom}-800.webp`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={petite}
      srcSet={grande ? `${petite} 800w, /media/atelier/${nom}-1600.webp 1600w` : undefined}
      sizes={grande ? sizes : undefined}
      alt={alt}
      width={largeur}
      height={hauteur}
      loading="lazy"
      decoding="async"
      style={{ aspectRatio: ratio }}
      className={`w-full rounded-2xl object-cover ${className}`}
    />
  );
}
