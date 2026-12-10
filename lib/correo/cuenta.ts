import 'server-only';

// Emails del espacio cliente. Pasan todos por lib/correo/transporte.ts (Resend, Gmail o archivo local en pruebas), así que
// el proveedor se cambia con variables de entorno, sin tocar este archivo. Un fallo de envío NUNCA rompe la acción que lo
// provoca (registro, validación, pedido): se anota en el log del servidor y se sigue.
// Los emails de confirmación de cuenta y de recuperación de contraseña los envía Supabase Auth (plantillas y SMTP propios
// en el panel de Supabase: ver docs/ESPACIO-CLIENTE.md).
//   Al equipo:    cuenta nueva pendiente · pedido nuevo.
//   Al cliente:   cuenta validada · cuenta rechazada · pedido recibido.

import { PRODUCTOS } from '@/data/catalogo';
import { SITE } from '@/lib/site';
import { destinoEquipo, enviarCorreo, remitente } from './transporte';
import { escapar } from './plantillas';

export interface ResultadoCorreo {
  enviado: boolean;
  motivo?: 'error';
}

// Paleta del sitio (misma que lib/correo/plantillas.ts).
const C = { texto: '#00063D', suave: '#5A6785', linea: '#E3E6EE', caja: '#F8F9FA', boton: '#B809C6' };
const FUENTE = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

interface Bloque {
  titulo: string;
  parrafos: string[];
  /** Pares etiqueta/valor (se muestran en una caja). */
  datos?: [string, string][];
  /** Filas de tabla (líneas de pedido): [producto, cantidad, total]. */
  filas?: [string, string, string][];
  boton?: { texto: string; url: string };
  pie?: string;
}

function plantilla(b: Bloque): { html: string; texto: string } {
  const parrafos = b.parrafos.map((p) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.5;color:${C.texto}">${escapar(p)}</p>`).join('');
  const datos = b.datos?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;background:${C.caja};border:1px solid ${C.linea};border-radius:12px"><tbody>${b.datos
        .map(([k, v]) => `<tr><td style="padding:8px 14px;font-size:14px;color:${C.suave};width:42%;vertical-align:top">${escapar(k)}</td><td style="padding:8px 14px;font-size:14px;color:${C.texto};vertical-align:top">${escapar(v)}</td></tr>`)
        .join('')}</tbody></table>`
    : '';
  const filas = b.filas?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 18px;border-collapse:collapse"><tbody>${b.filas
        .map(([a, q, t]) => `<tr><td style="padding:8px 0;border-bottom:1px solid ${C.linea};font-size:14px;color:${C.texto}">${escapar(a)}</td><td style="padding:8px 8px;border-bottom:1px solid ${C.linea};font-size:14px;color:${C.suave};white-space:nowrap">${escapar(q)}</td><td style="padding:8px 0;border-bottom:1px solid ${C.linea};font-size:14px;color:${C.texto};text-align:right;white-space:nowrap">${escapar(t)}</td></tr>`)
        .join('')}</tbody></table>`
    : '';
  const boton = b.boton
    ? `<p style="margin:22px 0"><a href="${escapar(b.boton.url)}" style="display:inline-block;background:${C.boton};color:#ffffff;text-decoration:none;font-weight:600;font-size:16px;padding:12px 26px;border-radius:999px">${escapar(b.boton.texto)}</a></p>`
    : '';
  const pie = `<p style="margin:26px 0 0;font-size:13px;line-height:1.5;color:${C.suave}">${escapar(b.pie ?? `${SITE.nombre} · ${SITE.direccion.ciudad}`)}</p>`;
  const html = `<!doctype html><html lang="fr"><body style="margin:0;padding:24px 12px;background:#ffffff;font-family:${FUENTE}"><div style="max-width:560px;margin:0 auto"><h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:${C.texto}">${escapar(b.titulo)}</h1>${parrafos}${datos}${filas}${boton}${pie}</div></body></html>`;
  const texto = [
    b.titulo,
    '',
    ...b.parrafos,
    ...(b.datos ? ['', ...b.datos.map(([k, v]) => `${k} : ${v}`)] : []),
    ...(b.filas ? ['', ...b.filas.map(([a, q, t]) => `- ${a} · ${q} · ${t}`)] : []),
    ...(b.boton ? ['', `${b.boton.texto} : ${b.boton.url}`] : []),
    '',
    b.pie ?? `${SITE.nombre} · ${SITE.direccion.ciudad}`,
  ].join('\n');
  return { html, texto };
}

async function enviarSeguro(destino: { nombre?: string; email: string }, asunto: string, b: Bloque, responderA?: { nombre?: string; email: string }): Promise<ResultadoCorreo> {
  try {
    const { html, texto } = plantilla(b);
    await enviarCorreo({ para: destino, asunto, html, texto, deNombre: remitente().nombre, responderA });
    return { enviado: true };
  } catch (error) {
    console.error('[correo] No se pudo enviar «%s»:', asunto, error instanceof Error ? error.message : error);
    return { enviado: false, motivo: 'error' };
  }
}

const urlSitio = () => (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

// ------------------------------------------------------------------ al equipo

export interface DatosCuentaNueva {
  razonSocial: string;
  siret: string;
  email: string;
  contacto: string;
  telefono?: string | null;
  sector?: string | null;
}

/** Aviso interno: alguien se ha registrado (su email aún puede estar sin confirmar). */
export async function avisarEquipoCuentaNueva(d: DatosCuentaNueva): Promise<ResultadoCorreo> {
  return enviarSeguro(
    destinoEquipo(),
    `Nouvelle inscription professionnelle : ${d.razonSocial}`,
    {
      titulo: 'Nouveau compte professionnel à valider',
      parrafos: ['Une entreprise vient de s’inscrire. Son email doit d’abord être confirmé ; ensuite, validez ou rejetez le compte depuis l’espace d’administration.'],
      datos: [
        ['Raison sociale', d.razonSocial],
        ['SIRET', d.siret],
        ['Contact', d.contacto],
        ['Email', d.email],
        ['Téléphone', d.telefono || '—'],
        ['Secteur', d.sector || '—'],
      ],
      boton: { texto: 'Ouvrir l’administration', url: `${urlSitio()}/admin` },
    },
    { email: d.email, nombre: d.contacto },
  );
}

export interface DatosContactoCorreo {
  nombre: string;
  email: string;
  telefono?: string;
  empresa?: string;
  mensaje: string;
}

/** Aviso interno: mensaje recibido por el formulario de /contact (se responde directamente al remitente). */
export async function avisarEquipoContacto(d: DatosContactoCorreo): Promise<ResultadoCorreo> {
  return enviarSeguro(
    destinoEquipo(),
    `Message de contact : ${d.nombre}${d.empresa ? ` (${d.empresa})` : ''}`,
    {
      titulo: 'Nouveau message depuis le site',
      parrafos: [d.mensaje],
      datos: [
        ['Nom', d.nombre],
        ['Email', d.email],
        ['Téléphone', d.telefono || '—'],
        ['Entreprise', d.empresa || '—'],
      ],
      boton: { texto: 'Ouvrir les messages', url: `${urlSitio()}/admin/contacts` },
    },
    { email: d.email, nombre: d.nombre },
  );
}

export interface LineaCorreoPedido {
  slug: string;
  variante: string;
  talla: string;
  cantidad: number;
  totalHt: number;
}

export interface DatosPedidoCorreo {
  numero: string;
  lineas: LineaCorreoPedido[];
  subtotalHt: number;
  tasaIva: number;
  importeIva: number;
  totalTtc: number;
}

function filasPedido(lineas: LineaCorreoPedido[]): [string, string, string][] {
  return lineas.map((l) => {
    const nombre = PRODUCTOS.find((p) => p.slug === l.slug)?.nombre ?? l.slug;
    const detalle = [l.variante, l.talla && `taille ${l.talla}`].filter(Boolean).join(' · ');
    return [detalle ? `${nombre} (${detalle})` : nombre, `× ${l.cantidad}`, euros(l.totalHt)];
  });
}

/** Aviso interno: pedido nuevo (pendiente de pago). */
export async function avisarEquipoPedidoNuevo(p: DatosPedidoCorreo, cliente: { razonSocial: string; contacto: string; email: string; telefono?: string | null }): Promise<ResultadoCorreo> {
  return enviarSeguro(
    destinoEquipo(),
    `Nouvelle commande ${p.numero} — ${cliente.razonSocial}`,
    {
      titulo: `Nouvelle commande ${p.numero}`,
      parrafos: ['Une commande vient d’être enregistrée (en attente de paiement).'],
      datos: [
        ['Client', cliente.razonSocial],
        ['Contact', cliente.contacto],
        ['Email', cliente.email],
        ['Téléphone', cliente.telefono || '—'],
        ['Total HT', euros(p.subtotalHt)],
        [`TVA (${p.tasaIva} %)`, euros(p.importeIva)],
        ['Total TTC', euros(p.totalTtc)],
      ],
      filas: filasPedido(p.lineas),
      boton: { texto: 'Voir la commande', url: `${urlSitio()}/admin/commandes` },
    },
    { email: cliente.email, nombre: cliente.contacto },
  );
}

// ------------------------------------------------------------------ al cliente

export async function notificarCuentaValidada(destino: string, nombre?: string): Promise<ResultadoCorreo> {
  return enviarSeguro({ email: destino, nombre }, `Votre compte ${SITE.nombre} est validé`, {
    titulo: 'Votre compte professionnel est validé',
    parrafos: [
      `Bonjour${nombre ? ` ${nombre}` : ''},`,
      'Bonne nouvelle : votre compte a été validé. Vous pouvez maintenant consulter les prix, enregistrer vos produits favoris et passer commande depuis votre espace client.',
    ],
    boton: { texto: 'Accéder à mon espace client', url: `${urlSitio()}/compte` },
  });
}

export async function notificarCuentaRechazada(destino: string, nombre?: string, motivo?: string): Promise<ResultadoCorreo> {
  return enviarSeguro({ email: destino, nombre }, `Votre demande de compte ${SITE.nombre}`, {
    titulo: 'Votre demande de compte n’a pas pu être validée',
    parrafos: [
      `Bonjour${nombre ? ` ${nombre}` : ''},`,
      'Nous n’avons pas pu valider votre compte professionnel pour le moment.',
      ...(motivo ? [`Motif : ${motivo}`] : []),
      `Si vous pensez qu’il s’agit d’une erreur, répondez à cet email ou appelez-nous au ${SITE.telefonos[0]}.`,
    ],
  });
}

export async function notificarPedidoRecibido(destino: string, nombre: string | undefined, p: DatosPedidoCorreo): Promise<ResultadoCorreo> {
  return enviarSeguro({ email: destino, nombre }, `Votre commande ${p.numero}`, {
    titulo: `Nous avons bien reçu votre commande ${p.numero}`,
    parrafos: [
      `Bonjour${nombre ? ` ${nombre}` : ''},`,
      'Votre commande est enregistrée. Elle est en attente de paiement ; nous vous écrivons dès que le paiement est confirmé.',
    ],
    datos: [
      ['Total HT', euros(p.subtotalHt)],
      [`TVA (${p.tasaIva} %)`, euros(p.importeIva)],
      ['Total TTC', euros(p.totalTtc)],
    ],
    filas: filasPedido(p.lineas),
    boton: { texto: 'Voir mes commandes', url: `${urlSitio()}/compte/commandes` },
  });
}
