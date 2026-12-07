'use client';

import { useActionState, useEffect, useRef } from 'react';
import { Boton } from '@/components/ui/Botones';
import { CasillaLegal } from '@/components/cuenta/Campo';
import { enviarContacto, type EstadoContacto } from '@/app/contact/acciones';
import { CAMPO_INICIO, CAMPO_TRAMPA } from '@/lib/solicitud/comun';
import Link from 'next/link';

const VACIO: EstadoContacto = { ok: false };
const entrada = 'mt-1 w-full rounded-xl border bg-white px-3 text-base text-marine focus-visible:ring-2 focus-visible:ring-bleu-600';

function Error({ id, texto }: { id: string; texto?: string }) {
  return texto ? (
    <p id={`${id}-error`} role="alert" className="mt-1 text-sm font-medium text-[#9a2f2f]">
      {texto}
    </p>
  ) : null;
}

/** Formulaire de contact : nom, email, téléphone et entreprise (facultatifs), message. */
export default function FormulaireContact() {
  const [estado, accion, pendiente] = useActionState(enviarContacto, VACIO);
  const inicio = useRef(0);
  useEffect(() => {
    inicio.current = Date.now();
  }, []);
  const e = estado.errores ?? {};
  const v = estado.valores ?? {};
  if (estado.ok) {
    return (
      <p role="status" className="rounded-2xl bg-white p-6 text-lg text-marine shadow-carte ring-1 ring-marine/5">
        Merci ! Votre message est bien parti. L’atelier vous répond directement.
      </p>
    );
  }
  const alEnviar = (fd: FormData) => {
    fd.set(CAMPO_INICIO, String(inicio.current));
    accion(fd);
  };
  const campo = (nombre: string, etiqueta: string, tipo = 'text', requerido = false, auto?: string) => (
    <div>
      <label htmlFor={`contacto-${nombre}`} className="block text-sm font-medium text-encre">
        {etiqueta}
        {requerido && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={`contacto-${nombre}`}
        name={nombre}
        type={tipo}
        autoComplete={auto}
        required={requerido}
        defaultValue={v[nombre]}
        aria-invalid={e[nombre] ? true : undefined}
        aria-describedby={e[nombre] ? `contacto-${nombre}-error` : undefined}
        className={`${entrada} min-h-11 ${e[nombre] ? 'border-[#9a2f2f]' : 'border-marine/20'}`}
      />
      <Error id={`contacto-${nombre}`} texto={e[nombre]} />
    </div>
  );
  return (
    <form action={alEnviar} noValidate className="grid gap-4 rounded-2xl bg-white p-6 shadow-carte ring-1 ring-marine/5 sm:grid-cols-2">
      {estado.mensaje && (
        <p role="alert" className="rounded-xl bg-[#fbeaea] px-4 py-3 text-sm font-medium text-[#7a2020] sm:col-span-2">
          {estado.mensaje}
        </p>
      )}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Ne pas remplir
          <input type="text" name={CAMPO_TRAMPA} tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {campo('nombre', 'Nom', 'text', true, 'name')}
      {campo('email', 'Email', 'email', true, 'email')}
      {campo('telefono', 'Téléphone', 'tel', false, 'tel')}
      {campo('empresa', 'Entreprise', 'text', false, 'organization')}
      <div className="sm:col-span-2">
        <label htmlFor="contacto-mensaje" className="block text-sm font-medium text-encre">
          Message<span aria-hidden="true"> *</span>
        </label>
        <textarea
          id="contacto-mensaje"
          name="mensaje"
          rows={5}
          required
          defaultValue={v.mensaje}
          aria-invalid={e.mensaje ? true : undefined}
          aria-describedby={e.mensaje ? 'contacto-mensaje-error' : undefined}
          className={`${entrada} py-2 ${e.mensaje ? 'border-[#9a2f2f]' : 'border-marine/20'}`}
        />
        <Error id="contacto-mensaje" texto={e.mensaje} />
      </div>
      <div className="sm:col-span-2">
        <CasillaLegal nombre="privacidad" error={e.privacidad} marcada={v.privacidad === 'on'}>
          J’ai lu la <Link href="/confidentialite" className="font-semibold text-bleu-600 underline underline-offset-4">politique de confidentialité</Link>.
        </CasillaLegal>
      </div>
      <div className="sm:col-span-2">
        <Boton type="submit" variante="principal" tamano="grande" disabled={pendiente}>
          {pendiente ? 'Envoi…' : 'Envoyer le message'}
        </Boton>
      </div>
    </form>
  );
}
