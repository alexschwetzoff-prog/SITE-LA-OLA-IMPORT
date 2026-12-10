-- Formulario de contacto de /contact y estados de seguimiento de los pedidos.

-- 1. Contactos: cualquiera puede ENVIAR un mensaje (con límites de tamaño); solo un admin los lee y los marca.
create table public.contactos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 1 and 120),
  email text not null check (char_length(email) between 3 and 200),
  telefono text check (telefono is null or char_length(telefono) <= 40),
  empresa text check (empresa is null or char_length(empresa) <= 160),
  mensaje text not null check (char_length(mensaje) between 5 and 4000),
  estado text not null default 'nuevo' check (estado in ('nuevo', 'atendido')),
  creado_en timestamptz not null default now()
);
alter table public.contactos enable row level security;
revoke all on public.contactos from anon, authenticated;
grant insert (nombre, email, telefono, empresa, mensaje) on public.contactos to anon, authenticated;
grant select on public.contactos to authenticated;
grant update (estado) on public.contactos to authenticated;
create policy contactos_enviar on public.contactos for insert to anon, authenticated with check (estado = 'nuevo');
create policy contactos_admin_leer on public.contactos for select to authenticated using (public.es_admin());
create policy contactos_admin_marcar on public.contactos for update to authenticated using (public.es_admin()) with check (public.es_admin());

-- 2. Estados de seguimiento del pedido (además de pendiente_pago, pagado y cancelado).
alter table public.pedidos drop constraint if exists pedidos_estado_check;
alter table public.pedidos add constraint pedidos_estado_check
  check (estado in ('borrador', 'pendiente_pago', 'pagado', 'en_preparacion', 'enviado', 'entregado', 'cancelado'));
