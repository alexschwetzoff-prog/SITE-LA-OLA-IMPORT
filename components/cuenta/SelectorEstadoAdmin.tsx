'use client';

import { useState, useTransition } from 'react';
import { cambiarEstadoPedido, marcarContacto } from '@/lib/cuenta/acciones-admin';

/** Cambio de estado de un pedido o de un mensaje desde el panel de administración. */
export default function SelectorEstadoAdmin({ tipo, id, estado, opciones }: { tipo: 'pedido' | 'contacto'; id: string; estado: string; opciones: { valor: string; texto: string }[] }) {
  const [pendiente, empezar] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-marine">
        <span className="sr-only">Statut</span>
        <select
          defaultValue={estado}
          disabled={pendiente}
          onChange={(e) => {
            const valor = e.target.value;
            setError(null);
            empezar(async () => {
              const r = tipo === 'pedido' ? await cambiarEstadoPedido({ id, estado: valor }) : await marcarContacto({ id, estado: valor });
              if (!r.ok) setError(r.mensaje ?? 'Erreur');
            });
          }}
          className="min-h-10 rounded-xl border border-marine/20 bg-white px-3 text-sm"
        >
          {opciones.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <span role="alert" className="text-sm font-medium text-[#9a2f2f]">
          {error}
        </span>
      )}
    </div>
  );
}
