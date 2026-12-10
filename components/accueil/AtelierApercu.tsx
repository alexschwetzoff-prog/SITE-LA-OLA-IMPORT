import ParcoursEtapes from '@/components/accueil/ParcoursEtapes';
import { BotonEnlace, Flecha } from '@/components/ui/Botones';
import VideoBoucle from '@/components/ui/VideoBoucle';
import { Seccion } from '@/components/ui/Seccion';
import { ETAPES } from '@/data/equipe';

/** « Comment nous travaillons » en bref : les étapes et une vidéo B-roll réelle de la machine DTF à l'atelier. */
export default function AtelierApercu() {
  return (
    <Seccion id="comment-nous-travaillons" etiqueta="Comment nous travaillons" titulo="Votre idée, notre atelier, votre pièce." fond="bleu">
      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:items-center">
        <ParcoursEtapes etapes={ETAPES.slice(0, 4)} vertical />
        <VideoBoucle nom="atelier-dtf-accueil" description="Notre machine DTF imprime des motifs sur un film, dans l’atelier de Monteux." className="mx-auto max-w-[464px] shadow-carte" />
      </div>
      <div className="mt-8">
        <BotonEnlace href="/comment-nous-travaillons" variante="secundario">
          Découvrir notre atelier
          <Flecha />
        </BotonEnlace>
      </div>
    </Seccion>
  );
}
