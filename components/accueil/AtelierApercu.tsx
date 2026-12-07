import { BotonEnlace, Flecha } from '@/components/ui/Botones';
import VideoBoucle from '@/components/ui/VideoBoucle';
import { Seccion } from '@/components/ui/Seccion';
import { ETAPES } from '@/data/equipe';

/** « Comment nous travaillons » en bref : les étapes et une vidéo B-roll réelle de la machine DTF à l'atelier. */
export default function AtelierApercu() {
  return (
    <Seccion id="comment-nous-travaillons" etiqueta="Comment nous travaillons" titulo="Votre idée, notre atelier, votre pièce." fond="bleu">
      <div className="mt-8 grid gap-8 lg:grid-cols-2 lg:items-center">
        <ol className="space-y-4">
          {ETAPES.slice(0, 4).map((e, i) => (
            <li key={e.titre} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-marine font-display text-lg font-extrabold text-white">
                {i + 1}
              </span>
              <span>
                <span className="block font-display text-lg font-extrabold text-marine">{e.titre}</span>
                <span className="block text-ardoise">{e.texte}</span>
              </span>
            </li>
          ))}
        </ol>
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
