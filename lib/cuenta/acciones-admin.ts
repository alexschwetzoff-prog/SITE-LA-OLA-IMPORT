'use server';

// Server Actions del panel de administración: validar o rechazar cuentas. Solo rol 'admin' (comprobado aquí y en la RLS).
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { notificarCuentaRechazada, notificarCuentaValidada } from '@/lib/correo/cuenta';
import { crearClienteServidor } from '@/lib/supabase/servidor';
import { obtenerSesion } from './sesion';

export interface ResultadoAdmin {
  ok: boolean;
  mensaje?: string;
}

async function comoAdmin() {
  const s = await obtenerSesion();
  return s && s.perfil.rol === 'admin' ? s : null;
}

export async function validarCuenta(entrada: unknown): Promise<ResultadoAdmin> {
  const r = z.object({ id: z.uuid() }).safeParse(entrada);
  if (!r.success) return { ok: false, mensaje: 'Compte inconnu.' };
  if (!(await comoAdmin())) return { ok: false, mensaje: 'Accès réservé aux administrateurs.' };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('perfiles').update({ estado: 'validada', motivo_rechazo: null }).eq('id', r.data.id).select('id, email, nombre_contacto').maybeSingle();
  if (error || !data) return { ok: false, mensaje: 'Impossible de valider ce compte.' };
  await notificarCuentaValidada(data.email, data.nombre_contacto);
  revalidatePath('/admin');
  return { ok: true };
}

export async function rechazarCuenta(entrada: unknown): Promise<ResultadoAdmin> {
  const r = z.object({ id: z.uuid(), motivo: z.string().trim().max(300).optional() }).safeParse(entrada);
  if (!r.success) return { ok: false, mensaje: 'Compte inconnu.' };
  if (!(await comoAdmin())) return { ok: false, mensaje: 'Accès réservé aux administrateurs.' };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('perfiles').update({ estado: 'rechazada', motivo_rechazo: r.data.motivo || null }).eq('id', r.data.id).select('id, email, nombre_contacto').maybeSingle();
  if (error || !data) return { ok: false, mensaje: 'Impossible de rejeter ce compte.' };
  await notificarCuentaRechazada(data.email, data.nombre_contacto, r.data.motivo);
  revalidatePath('/admin');
  return { ok: true };
}

const ESTADOS_PEDIDO = ['pendiente_pago', 'pagado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'] as const;

export async function cambiarEstadoPedido(entrada: unknown): Promise<ResultadoAdmin> {
  const r = z.object({ id: z.uuid(), estado: z.enum(ESTADOS_PEDIDO) }).safeParse(entrada);
  if (!r.success) return { ok: false, mensaje: 'Commande ou statut inconnu.' };
  if (!(await comoAdmin())) return { ok: false, mensaje: 'Accès réservé aux administrateurs.' };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('pedidos').update({ estado: r.data.estado }).eq('id', r.data.id).select('id').maybeSingle();
  if (error || !data) return { ok: false, mensaje: 'Impossible de changer le statut.' };
  revalidatePath('/admin/commandes');
  return { ok: true };
}

export async function marcarContacto(entrada: unknown): Promise<ResultadoAdmin> {
  const r = z.object({ id: z.uuid(), estado: z.enum(['nuevo', 'atendido']) }).safeParse(entrada);
  if (!r.success) return { ok: false, mensaje: 'Message inconnu.' };
  if (!(await comoAdmin())) return { ok: false, mensaje: 'Accès réservé aux administrateurs.' };
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.from('contactos').update({ estado: r.data.estado }).eq('id', r.data.id).select('id').maybeSingle();
  if (error || !data) return { ok: false, mensaje: 'Impossible de mettre à jour le message.' };
  revalidatePath('/admin/contacts');
  return { ok: true };
}
