import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { PRODUCTOS } from '@/data/catalogo';
import SelectorEstadoAdmin from '@/components/cuenta/SelectorEstadoAdmin';
import { Pagina } from '@/components/ui/Pagina';
import { exigirAdmin } from '@/lib/cuenta/sesion';
import { crearClienteServidor } from '@/lib/supabase/servidor';

export const metadata: Metadata = { title: 'Commandes · Administration', robots: { index: false, follow: false } };

const ESTADOS = [
  { valor: 'pendiente_pago', texto: 'En attente de paiement' },
  { valor: 'pagado', texto: 'Payée' },
  { valor: 'en_preparacion', texto: 'En préparation' },
  { valor: 'enviado', texto: 'Expédiée' },
  { valor: 'entregado', texto: 'Livrée' },
  { valor: 'cancelado', texto: 'Annulée' },
];
const euros = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

interface Linea { producto_slug: string; variante: string; talla: string; cantidad: number; precio_unitario_ht: number; total_linea_ht: number }
interface Pedido {
  id: string; numero: string; estado: string; subtotal_ht: number; tasa_iva: number; importe_iva: number; total_ttc: number; creado_en: string;
  datos_facturacion: Record<string, string | null>; lineas_pedido: Linea[];
}

async function Pedidos() {
  await exigirAdmin();
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from('pedidos')
    .select('id, numero, estado, subtotal_ht, tasa_iva, importe_iva, total_ttc, creado_en, datos_facturacion, lineas_pedido(producto_slug, variante, talla, cantidad, precio_unitario_ht, total_linea_ht)')
    .order('creado_en', { ascending: false });
  const pedidos = (data ?? []) as unknown as Pedido[];
  if (!pedidos.length) return <p className="mt-8 text-ardoise">Aucune commande pour le moment.</p>;
  return (
    <ul className="mt-6 space-y-4">
      {pedidos.map((p) => {
        const f = p.datos_facturacion;
        return (
          <li key={p.id} className="rounded-2xl bg-white p-5 shadow-carte ring-1 ring-marine/5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold text-marine">{p.numero}</h3>
              <span className="text-sm text-ardoise">{new Date(p.creado_en).toLocaleString('fr-FR')}</span>
            </div>
            <p className="mt-1 text-sm text-marine">
              {f.razon_social ?? '—'} · {f.nombre_contacto} {f.apellidos_contacto} · {f.email ?? ''} {f.telefono ? `· ${f.telefono}` : ''}
            </p>
            <p className="text-sm text-ardoise">{[f.direccion_facturacion, f.codigo_postal, f.ciudad].filter(Boolean).join(', ')}</p>
            <ul className="mt-3 divide-y divide-marine/10 text-sm text-marine">
              {p.lineas_pedido.map((l, i) => (
                <li key={i} className="flex justify-between gap-3 py-1.5">
                  <span>
                    {l.cantidad} × {PRODUCTOS.find((x) => x.slug === l.producto_slug)?.nombre ?? l.producto_slug}
                    {l.variante ? ` (${l.variante})` : ''}
                    {l.talla ? ` · taille ${l.talla}` : ''}
                  </span>
                  <span className="whitespace-nowrap">{euros(Number(l.total_linea_ht))} HT</span>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-sm text-marine">
              Total HT {euros(Number(p.subtotal_ht))} · TVA {p.tasa_iva} % {euros(Number(p.importe_iva))} · <strong>{euros(Number(p.total_ttc))} TTC</strong>
            </p>
            <div className="mt-3">
              <SelectorEstadoAdmin tipo="pedido" id={p.id} estado={p.estado} opciones={ESTADOS} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function PaginaPedidosAdmin() {
  return (
    <Pagina titulo="Commandes" intro="Toutes les commandes des comptes professionnels.">
      <p className="mt-4 text-sm">
        <Link href="/admin" className="font-semibold text-bleu-600 underline underline-offset-4">← Comptes</Link>
      </p>
      <Suspense fallback={<p className="mt-8 text-ardoise">Chargement…</p>}>
        <Pedidos />
      </Suspense>
    </Pagina>
  );
}
