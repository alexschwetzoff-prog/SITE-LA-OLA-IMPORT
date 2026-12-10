import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import SelectorEstadoAdmin from '@/components/cuenta/SelectorEstadoAdmin';
import { Pagina } from '@/components/ui/Pagina';
import { exigirAdmin } from '@/lib/cuenta/sesion';
import { crearClienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Messages · Administration', robots: { index: false, follow: false } };

interface Contacto { id: string; nombre: string; email: string; telefono: string | null; empresa: string | null; mensaje: string; estado: string; creado_en: string }

async function Mensajes() {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data } = await supabase.from('contactos').select('*').order('creado_en', { ascending: false });
  const mensajes = (data ?? []) as Contacto[];
  if (!mensajes.length) return <p className="mt-8 text-ardoise">Aucun message pour le moment.</p>;
  return (
    <ul className="mt-6 space-y-4">
      {mensajes.map((m) => (
        <li key={m.id} className="rounded-2xl bg-white p-5 shadow-carte ring-1 ring-marine/5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-extrabold text-marine">{m.nombre}{m.empresa ? ` · ${m.empresa}` : ''}</h3>
            <span className="text-sm text-ardoise">{new Date(m.creado_en).toLocaleString('fr-FR')}</span>
          </div>
          <p className="mt-1 text-sm">
            <a href={`mailto:${m.email}`} className="font-semibold text-bleu-600 underline underline-offset-4">{m.email}</a>
            {m.telefono ? <span className="text-marine"> · {m.telefono}</span> : null}
          </p>
          <p className="mt-3 text-marine whitespace-pre-wrap">{m.mensaje}</p>
          <div className="mt-3">
            <SelectorEstadoAdmin tipo="contacto" id={m.id} estado={m.estado} opciones={[{ valor: 'nuevo', texto: 'Nouveau' }, { valor: 'atendido', texto: 'Traité' }]} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function PaginaContactosAdmin() {
  return (
    <Pagina titulo="Messages" intro="Messages reçus par le formulaire de contact.">
      <p className="mt-4 text-sm">
        <Link href="/admin" className="font-semibold text-bleu-600 underline underline-offset-4">← Comptes</Link>
      </p>
      <Suspense fallback={<p className="mt-8 text-ardoise">Chargement…</p>}>
        <Mensajes />
      </Suspense>
    </Pagina>
  );
}
