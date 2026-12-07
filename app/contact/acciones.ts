'use server';

// Formulario de contacto: valida (zod), aplica el antispam, guarda el mensaje en Supabase (tabla `contactos`) y avisa al
// equipo por email. Si el email falla, el mensaje ya está guardado y el visitante no ve ningún error.
import { headers } from 'next/headers';
import { avisarEquipoContacto } from '@/lib/correo/cuenta';
import { esquemaContacto } from '@/lib/contacto/esquema';
import { anotarEnvio, esRobot, ipDe, tiempoSuficiente } from '@/lib/solicitud/antispam';
import { supabaseConfigurado } from '@/lib/supabase/entorno';
import { crearClienteServidor } from '@/lib/supabase/servidor';

export interface EstadoContacto {
  ok: boolean;
  mensaje?: string;
  errores?: Record<string, string>;
  valores?: Record<string, string>;
}

export async function enviarContacto(_previo: EstadoContacto, fd: FormData): Promise<EstadoContacto> {
  if (esRobot(fd)) return { ok: true }; // el robot cree que ha funcionado
  const valores: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string' && !k.startsWith('$ACTION')) valores[k] = v;
  if (!tiempoSuficiente(fd)) return { ok: false, mensaje: 'Formulaire envoyé trop vite : réessayez dans quelques secondes.', valores };
  const limite = anotarEnvio(`contacto:${ipDe(await headers())}`);
  if (!limite.permitido) return { ok: false, mensaje: `Trop de tentatives. Réessayez dans ${limite.esperaMinutos ?? 10} minutes.`, valores };

  const r = esquemaContacto.safeParse({ ...Object.fromEntries(fd.entries()), privacidad: fd.get('privacidad') === 'on' });
  if (!r.success) {
    const errores: Record<string, string> = {};
    for (const i of r.error.issues) errores[String(i.path[0] ?? 'general')] ??= i.message;
    return { ok: false, errores, valores };
  }
  const d = r.data;

  let guardado = false;
  if (supabaseConfigurado()) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.from('contactos').insert({ nombre: d.nombre, email: d.email, telefono: d.telefono ?? null, empresa: d.empresa ?? null, mensaje: d.mensaje });
    guardado = !error;
    if (error) console.error('[contacto] No se pudo guardar el mensaje:', error.message);
  }
  const correo = await avisarEquipoContacto({ nombre: d.nombre, email: d.email, telefono: d.telefono, empresa: d.empresa, mensaje: d.mensaje });
  // Si no se pudo ni guardar ni enviar, el mensaje se perdería: se avisa al visitante.
  if (!guardado && !correo.enviado) {
    return { ok: false, mensaje: 'Impossible d’envoyer votre message pour le moment. Appelez-nous ou écrivez-nous sur WhatsApp.', valores };
  }
  return { ok: true };
}
