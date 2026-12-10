// Surfi révèle la nouvelle couleur sur la photo du produit. Au clic sur une pastille, il fait un tour rapide
// (1,5 s) en ellipse AUTOUR du produit, par-dessus lui : haut → droite → bas → retour. Il reste debout sur sa vague
// (miroir selon le sens de marche). Derrière lui, la nouvelle couleur se dévoile en secteur (part de camembert) :
// à la fin du tour, la photo est entièrement dans la nouvelle couleur.
//
// Technique :
//   - le trajet est un `offset-path` (ellipse calculée en px d'après le cadre) avec `offset-rotate: 0deg` (Surfi ne
//     tourne pas : il garde la tête en haut) ; on n'anime que `offset-distance` (pipeline de transform), `opacity` et
//     la variable CSS `--sens` (1 vers la droite, -1 vers la gauche : miroir de Surfi et de sa vague), dans une seule
//     boucle requestAnimationFrame qui pilote aussi le dévoilement (clip-path) : tout reste synchronisé ;
//   - la vague sous ses pieds ondule en CSS (transform seulement) ;
//   - onglet caché pendant l'animation → on termine aussitôt (changement direct) ;
//   - prefers-reduced-motion, interrupteur « Animation » coupé, ou image pas prête à temps → simple fondu de 150 ms ;
//   - le sprite (4 vues, 80 Ko) n'est chargé qu'au premier survol, focus ou appui sur une pastille ;
//   - un nouveau clic annule l'animation en cours (`cancelar`) et la nouvelle démarre aussitôt.
//
// La couche de la nouvelle photo naît masquée (`.surfi-capa-nueva`). Le studio (canvas) dessine le même dévoilement
// avec `poligonoBarrido` et `progresoCambio`. Toute la géométrie est relative à la taille du cadre.

export const SPRITE_SURFI = '/marca/surfi/surfi-rotation.webp';

export const DURACION_SURFI = {
  total: 1500, // un tour complet autour du produit : rapide (réglable ici)
  entrada: 180, // apparition (fondu)
  salida: 220, // disparition (fondu)
  fundido: 150, // mouvement réduit : fondu simple
  securite: 3000, // coupe-circuit absolu
} as const;

/** Fenêtre du dévoilement (ms depuis le début) : c'est la durée du tour. */
export const CAMBIO_SURFI = { inicio: 0, fin: DURACION_SURFI.total } as const;

/** Vues du sprite : 0 face, 1 trois-quarts, 2 profil (de côté, vers la droite), 3 dos. Face à l'entrée et à la sortie,
 * trois-quarts pendant les demi-tours, profil sur les rangs. */
const vueSelon = (ms: number, total: number, virage: boolean): number => (ms < 140 || ms > total - 140 ? 0 : virage ? 1 : 2);

const CLE_INTERRUPTEUR = 'laola:surfi';

/** Courbe douce : démarre et finit en douceur, vitesse presque régulière entre les deux (le tour est court). */
function douce(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return (1 - Math.cos(Math.PI * t)) / 2;
}

/** Avancement du tour (0 à 1) à `ms` du début : sert au studio pour dessiner le dévoilement. */
export function progresoCambio(ms: number): number {
  return douce((ms - CAMBIO_SURFI.inicio) / (CAMBIO_SURFI.fin - CAMBIO_SURFI.inicio));
}

/** Marge entre le bord du cadre et le trajet de Surfi (px). */
export function margeTrajet(largeur: number, hauteur: number): number {
  return Math.round(Math.min(largeur, hauteur) * 0.035);
}

/** Le tour : une ellipse centrée sur le produit (il passe PAR-DESSUS l'objet), parcourue dans le sens des aiguilles
 * d'une montre à partir du point le plus à gauche : haut → droite → bas → retour à gauche. */
function orbite(largeur: number, hauteur: number) {
  return { cx: largeur / 2, cy: hauteur * 0.52, rx: largeur * 0.34, ry: hauteur * 0.3 };
}

/** Trajet du tour (ellipse complète), pour `offset-path`. */
export function trajet(largeur: number, hauteur: number): string {
  const { cx, cy, rx, ry } = orbite(largeur, hauteur);
  return `M ${cx - rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 0 1 ${cx - rx} ${cy}`;
}

export interface EtatSurfi {
  /** 1 : Surfi va vers la droite ; -1 : vers la gauche. */
  sens: 1 | -1;
  /** Virage en cours (aux extrémités gauche et droite de l'ellipse). */
  virage: boolean;
}

/** Où en est Surfi à la fraction `p` (0 à 1) du tour : moitié haute vers la droite, moitié basse vers la gauche. */
export function etatSurfi(p: number, _largeur?: number, _hauteur?: number): EtatSurfi {
  const q = Math.max(0, Math.min(1, p));
  return { sens: q < 0.5 ? 1 : -1, virage: q < 0.07 || q > 0.93 || Math.abs(q - 0.5) < 0.07 };
}

/**
 * Partie déjà dévoilée à la fraction `p` du tour : un secteur (en part de camembert) qui part du centre et suit Surfi
 * autour du produit. À p = 1, c'est tout le cadre.
 */
export function poligonoBarrido(p: number, largeur: number, hauteur: number): [number, number][] {
  const W = largeur, H = hauteur;
  const q = Math.max(0, Math.min(1, p));
  if (q >= 1) return [[0, 0], [W, 0], [W, H], [0, H]];
  const { cx, cy, rx, ry } = orbite(W, H);
  const k = 4; // les rayons sortent largement du cadre
  const pts: [number, number][] = [[cx, cy]];
  const n = Math.max(2, Math.ceil(q * 48));
  for (let i = 0; i <= n; i++) {
    const t = Math.PI + 2 * Math.PI * q * (i / n);
    pts.push([cx + rx * Math.cos(t) * k, cy + ry * Math.sin(t) * k]);
  }
  return pts;
}

export function movimientoReducido(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** L'utilisateur a-t-il coupé l'animation avec l'interrupteur de la fiche ? */
export function surfiDesactive(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(CLE_INTERRUPTEUR) === 'off';
  } catch {
    return false;
  }
}

export function definirSurfi(actif: boolean) {
  try {
    if (actif) window.localStorage.removeItem(CLE_INTERRUPTEUR);
    else window.localStorage.setItem(CLE_INTERRUPTEUR, 'off');
  } catch {
    /* stockage indisponible : l'interrupteur ne sera pas mémorisé */
  }
  window.dispatchEvent(new Event(CLE_INTERRUPTEUR));
}

/** Abonnement pour useSyncExternalStore : l'interrupteur change (cet onglet ou un autre). */
export function abonnerSurfi(rappel: () => void): () => void {
  window.addEventListener(CLE_INTERRUPTEUR, rappel);
  window.addEventListener('storage', rappel);
  return () => {
    window.removeEventListener(CLE_INTERRUPTEUR, rappel);
    window.removeEventListener('storage', rappel);
  };
}

let prechargement: Promise<boolean> | null = null;

/** Charge et décode le sprite une seule fois (au premier survol / focus / appui sur une pastille). */
export function prechargerSurfi(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (!prechargement) {
    const img = new window.Image();
    img.src = SPRITE_SURFI;
    prechargement = img.decode().then(
      () => true,
      () => false,
    );
  }
  return prechargement;
}

/** Surfi prêt maintenant ? (décodé avant l'appel, ou dans les 150 ms qui suivent) */
async function pret(): Promise<boolean> {
  const delai = new Promise<boolean>((r) => window.setTimeout(() => r(false), 150));
  return Promise.race([prechargerSurfi(), delai]);
}

export interface Reveal {
  /** Coupe l'animation net (la nouvelle couche reste visible en entier) sans appeler `alFinal`. */
  cancelar: () => void;
}

/** Les éléments de components/producto/Surfi.tsx. */
export interface ElementosSurfi {
  /** Le conteneur qui suit le trajet (Surfi + sa vague). */
  voyageur: HTMLElement;
  /** La bande du sprite (4 vues côte à côte) que l'on décale pour changer de vue. */
  bande: HTMLElement;
}

interface Opciones {
  surfi: ElementosSurfi | null;
  /** Couche de la nouvelle photo : dévoilée en éventail. Optionnelle (le studio dessine dans son lienzo). */
  capa?: HTMLElement | null;
  reducido?: boolean;
  alFinal?: () => void;
}

/** Lance la révélation. Renvoie le contrôle pour l'annuler. */
export function revelar({ surfi, capa, reducido = movimientoReducido() || surfiDesactive(), alFinal }: Opciones): Reveal {
  const animaciones: Animation[] = [];
  const minuteurs: number[] = [];
  let image = 0;
  let viva = true;

  const limpiar = () => {
    for (const a of animaciones) a.cancel();
    animaciones.length = 0;
    for (const m of minuteurs) window.clearTimeout(m);
    if (image) cancelAnimationFrame(image);
    document.removeEventListener('visibilitychange', siCache);
    if (surfi) {
      surfi.voyageur.style.opacity = '';
      surfi.voyageur.style.offsetPath = '';
      surfi.voyageur.style.offsetDistance = '';
      surfi.voyageur.style.removeProperty('--sens');
      surfi.bande.style.transform = '';
    }
    if (capa) {
      capa.style.clipPath = '';
      capa.style.opacity = '';
    }
  };
  const terminar = () => {
    if (!viva) return;
    viva = false;
    alFinal?.();
    // nettoyage après que React a retiré l'ancienne couche, sinon la nouvelle « renaîtrait » masquée une image
    requestAnimationFrame(() => requestAnimationFrame(limpiar));
  };
  // onglet caché : les images ne défilent plus, on termine tout de suite
  function siCache() {
    if (document.hidden) {
      if (capa) capa.style.clipPath = 'none';
      terminar();
    }
  }
  const controle: Reveal = {
    cancelar: () => {
      viva = false;
      limpiar();
    },
  };

  const fondu = () => {
    if (capa && 'animate' in capa) {
      capa.style.clipPath = 'none';
      const a = capa.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DURACION_SURFI.fundido, easing: 'ease-out', fill: 'forwards' });
      animaciones.push(a);
      a.finished.then(terminar).catch(() => {});
    } else {
      minuteurs.push(window.setTimeout(terminar, DURACION_SURFI.fundido));
    }
  };

  if (reducido || !surfi || typeof CSS === 'undefined' || !CSS.supports('offset-path', 'path("M 0 0")')) {
    fondu();
    return controle;
  }

  void pret().then((ok) => {
    if (!viva) return;
    if (!ok) return fondu();
    const { voyageur, bande } = surfi;
    const cadre = voyageur.parentElement?.getBoundingClientRect();
    const W = cadre?.width || 300;
    const H = cadre?.height || W;
    voyageur.style.offsetPath = `path("${trajet(W, H)}")`;
    voyageur.style.offsetDistance = '0%';
    voyageur.style.setProperty('--sens', '1');
    document.addEventListener('visibilitychange', siCache);

    const T = DURACION_SURFI.total;
    const debut = performance.now();
    let vue = -1;
    let sens = 1;
    const pas = (maintenant: number) => {
      if (!viva) return;
      const ms = maintenant - debut;
      const p = progresoCambio(ms);
      // 1. le trajet et l'apparition / disparition
      voyageur.style.offsetDistance = `${(p * 100).toFixed(3)}%`;
      const o = Math.min(1, ms / DURACION_SURFI.entrada, (T - ms) / DURACION_SURFI.salida);
      voyageur.style.opacity = String(Math.max(0, o));
      // 2. le sens de marche (miroir) et la vue du sprite (on ne touche au style que quand ils changent)
      const etat = etatSurfi(p, W, H);
      if (etat.sens !== sens) {
        sens = etat.sens;
        voyageur.style.setProperty('--sens', String(sens));
      }
      const v = vueSelon(ms, T, etat.virage);
      if (v !== vue) {
        vue = v;
        bande.style.transform = `translateX(${-v * 25}%)`;
      }
      // 3. le dévoilement par bandes, derrière Surfi
      if (capa) {
        const pts = poligonoBarrido(p, W, H).map(([x, y]) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`);
        capa.style.clipPath = p >= 1 ? 'none' : `polygon(${pts.join(',')})`;
      }
      if (ms < T) image = requestAnimationFrame(pas);
      else terminar();
    };
    image = requestAnimationFrame(pas);
    minuteurs.push(window.setTimeout(() => {
      if (capa) capa.style.clipPath = 'none';
      terminar();
    }, DURACION_SURFI.securite)); // coupe-circuit
  });

  return controle;
}
