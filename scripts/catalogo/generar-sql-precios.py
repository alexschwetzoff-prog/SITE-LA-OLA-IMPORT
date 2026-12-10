#!/usr/bin/env python3
"""Reúne scripts/catalogo/datos/precios-*.json y escribe supabase/precios-catalogo.sql (se pega en el SQL Editor de Supabase).
Precios HT y lotes tal cual figuran en el catálogo de La Ola Import. Repetible: usa upsert."""
import json, glob
from pathlib import Path
raiz = Path(__file__).resolve().parents[2]
filas = []
for f in sorted(glob.glob(str(raiz / 'scripts/catalogo/datos/precios-*.json'))):
    filas += json.load(open(f))
q = lambda s: "'" + s.replace("'", "''") + "'"
vals = ',\n'.join(f"  ({q(r['slug'])}, {q(r['variante']) if r.get('variante') else 'null'}, {r['cantidad_minima']}, {r['precio_ht']:.2f})" for r in filas)
sql = f"""-- Precios del catálogo La Ola Import 2027 (HT) y lotes mínimos. Generado por scripts/catalogo/generar-sql-precios.py ({len(filas)} filas).
-- Se puede ejecutar varias veces: actualiza lo que ya existe. Solo lo leen las cuentas validadas (RLS de `precios`).
insert into public.precios (producto_slug, variante, cantidad_minima, precio_ht) values
{vals}
on conflict (producto_slug, coalesce(variante, ''), cantidad_minima) do update set precio_ht = excluded.precio_ht, activo = true, actualizado_en = now();
"""
(raiz / 'supabase/precios-catalogo.sql').write_text(sql)
print(len(filas), 'filas')
