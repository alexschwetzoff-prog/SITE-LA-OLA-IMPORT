import { Seccion } from '@/components/ui/Seccion';
import { SITE, adresseComplete, enlaceTelefono } from '@/lib/site';
import { IconoReloj, IconoSede } from '@/components/accueil/Iconos';

// Coordonnées de l'atelier. Sobre et professionnel : lignes de contact alignées, libellés discrets en capitales
// espacées (Inter), valeurs en gras sombre, trait de couleur au survol. Pas de gros liens soulignés ni de cartes alignées en rang.

function IconoTelefono(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" />
    </svg>
  );
}

function IconoCorreo(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  );
}

/** Coordonnées de l'atelier : téléphone, e-mail, adresse (Google Maps), horaires et raison sociale. */
export default function Contact({ titre = 'Parlons de votre projet', fond = 'blanc' }: { titre?: string; fond?: 'blanc' | 'perle' | 'bleu' }) {
  const tel = SITE.telefonos[0];
  const lignes = [
    { libelle: 'Téléphone', valeur: tel, href: enlaceTelefono(tel), externe: false, Icone: IconoTelefono },
    { libelle: 'E-mail', valeur: SITE.email, href: `mailto:${SITE.email}`, externe: false, Icone: IconoCorreo },
    { libelle: 'Atelier', valeur: adresseComplete(), href: SITE.direccion.mapaUrl, externe: true, Icone: IconoSede, note: 'Ouvrir dans Google Maps' },
  ];
  return (
    <Seccion id="contact" etiqueta="Contact" titulo={titre} fond={fond}>
      <div className="mt-8 grid overflow-hidden rounded-2xl bg-white shadow-carte ring-1 ring-marine/10 lg:grid-cols-[1.4fr_1fr]">
        <ul className="divide-y divide-marine/10">
          {lignes.map(({ libelle, valeur, href, externe, Icone, note }) => (
            <li key={libelle}>
              <a
                href={href}
                {...(externe ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group relative flex items-center gap-4 px-6 py-5 transition-colors duration-200 hover:bg-perle focus-visible:bg-perle sm:px-8"
              >
                <span className="absolute inset-y-0 left-0 w-1 origin-top scale-y-0 bg-gradient-to-b from-cyan-400 via-violet-600 to-fuchsia-500 transition-transform duration-300 group-hover:scale-y-100 group-focus-visible:scale-y-100 motion-reduce:transition-none" aria-hidden="true" />
                <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-marine text-white transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none">
                  <Icone className="h-5 w-5" />
                </span>
                <span className="min-w-0">
                  <span className="block font-sans text-[0.7rem] font-semibold tracking-[0.14em] text-ardoise uppercase">{libelle}</span>
                  <span className="mt-0.5 block font-sans text-base font-semibold break-words text-marine sm:text-lg">{valeur}</span>
                  {note && <span className="mt-0.5 block font-sans text-xs text-ardoise">{note}</span>}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="flex flex-col justify-center gap-5 bg-marine px-6 py-8 text-white sm:px-8">
          <div className="flex items-start gap-3">
            <IconoReloj className="mt-0.5 h-5 w-5 flex-none text-cyan-300" />
            <div>
              <p className="font-sans text-[0.7rem] font-semibold tracking-[0.14em] text-cyan-300 uppercase">Horaires</p>
              <p className="mt-1 font-sans text-sm text-white/90">{SITE.horario}</p>
            </div>
          </div>
          <div className="border-t border-white/15 pt-5">
            <p className="font-sans text-[0.7rem] font-semibold tracking-[0.14em] text-cyan-300 uppercase">Société</p>
            <p className="mt-1 font-sans text-base font-semibold">{SITE.titular.nombre}</p>
            <p className="font-sans text-sm text-white/75">Nom commercial : {SITE.nombre}</p>
          </div>
        </div>
      </div>
    </Seccion>
  );
}
