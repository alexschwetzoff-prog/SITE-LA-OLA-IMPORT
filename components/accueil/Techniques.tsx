import { BotonEnlace, Flecha } from '@/components/ui/Botones';
import Revele from '@/components/ui/Revele';
import { Seccion } from '@/components/ui/Seccion';
import { CTA } from '@/lib/site';

// Techniques de l'atelier (textes validés par le client : UV, DTF et sublimation, flocage avec machine DTF, gravure sur
// bois, aluminium et métal ; plastique déconseillé). Aucun délai, prix ni minimum.
const TECHNIQUES = [
  {
    titre: 'Impression UV',
    texte: 'Notre machine UV imprime directement sur l’objet, sans transfert, pour des couleurs nettes et des détails précis.',
    cle: 'uv',
    couleur: 'bg-cyan-400/15 text-cyan-700',
    barre: 'bg-cyan-400',
    points: ['Directement sur l’objet', 'Sans transfert', 'Couleurs nettes', 'Détails précis'],
    icone: <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1M12 8a4 4 0 100 8 4 4 0 000-8z" />,
  },
  {
    titre: 'DTF et sublimation',
    texte: 'Le DTF imprime votre visuel sur un film puis le transfère sur le textile. La sublimation fixe l’encre par la chaleur sur les supports adaptés.',
    cle: 'dtf',
    couleur: 'bg-bleu-600/10 text-bleu-600',
    barre: 'bg-bleu-600',
    points: ['Textile (DTF)', 'Transfert depuis un film', 'Sublimation sur supports adaptés', 'Encre fixée par la chaleur'],
    icone: <path d="M4 7h16v10H4zM4 11h16M9 7v10" />,
  },
  {
    titre: 'Flocage',
    texte: 'Un rendu velouté et en relief sur vos textiles, réalisé avec notre machine DTF.',
    cle: 'flocage',
    couleur: 'bg-violet-600/10 text-violet-600',
    barre: 'bg-violet-600',
    points: ['Textiles', 'Rendu velouté', 'Effet de relief', 'Machine DTF'],
    icone: <path d="M12 3c3 3 6 5 6 9a6 6 0 01-12 0c0-4 3-6 6-9zM12 21v-6" />,
  },
  {
    titre: 'Gravure',
    texte: 'Gravure sur tout type d’objet en bois, en aluminium ou en métal. Le plastique est déconseillé.',
    cle: 'gravure',
    couleur: 'bg-fuchsia-50 text-fuchsia-700',
    barre: 'bg-fuchsia-500',
    points: ['Bois', 'Aluminium', 'Métal', 'Plastique déconseillé'],
    icone: <path d="M4 20l4-1 11-11-3-3L5 16l-1 4zM14 7l3 3" />,
  },
];

export default function Techniques() {
  return (
    <Seccion
      id="techniques"
      etiqueta="Ce que nous faisons"
      titulo="Nos techniques de personnalisation"
      intro="Impression UV, DTF et sublimation, flocage, gravure : nous choisissons avec vous la technique qui convient à votre objet et à votre visuel."
      fond="perle"
    >
      <Revele as="ul" enfants className="mt-8 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TECHNIQUES.map((t) => (
          <li key={t.titre} className="tech relative overflow-hidden rounded-2xl bg-white shadow-carte ring-1 ring-marine/5">
            <span aria-hidden="true" className={`tech-barre absolute inset-x-0 top-0 h-1 ${t.barre}`} />
            <div className="p-5 pb-3">
              <span aria-hidden="true" className={`flex h-12 w-12 items-center justify-center rounded-full ${t.couleur}`}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`tech-icone tech-icone-${t.cle} h-6 w-6`}>
                  {t.icone}
                </svg>
              </span>
              <h3 className="mt-4 font-display text-xl font-extrabold text-marine">{t.titre}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ardoise">{t.texte}</p>
            </div>
            <details className="border-t border-marine/8">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-5 text-sm font-semibold text-bleu-600 marker:hidden hover:text-indigo-700">
                En un coup d’œil
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="tech-chevron h-4 w-4">
                  <path d="M5 8l5 5 5-5" />
                </svg>
              </summary>
              <ul className="tech-detail flex flex-wrap gap-2 px-5 pt-1 pb-5">
                {t.points.map((p) => (
                  <li key={p} className={`rounded-full px-3 py-1 text-xs font-semibold text-marine ring-1 ring-marine/10 ${t.couleur.split(' ')[0]}`}>
                    {p}
                  </li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </Revele>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <BotonEnlace href={CTA.href}>
          {CTA.etiqueta}
          <Flecha />
        </BotonEnlace>
        <p className="text-sm text-ardoise">Un doute sur la technique ? Décrivez-nous votre projet, nous vous conseillons.</p>
      </div>
    </Seccion>
  );
}
