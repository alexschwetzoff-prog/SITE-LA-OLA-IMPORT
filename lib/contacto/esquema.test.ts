import assert from 'node:assert/strict';
import { test } from 'node:test';
import { esquemaContacto } from './esquema';

const base = { nombre: 'Marie', email: 'marie@exemple.fr', mensaje: 'Bonjour, une question.', privacidad: true };

test('contacto: acepta un mensaje válido y limpia los opcionales vacíos', () => {
  const r = esquemaContacto.safeParse({ ...base, telefono: '  ', empresa: '' });
  assert.equal(r.success, true);
  if (r.success) {
    assert.equal(r.data.telefono, undefined);
    assert.equal(r.data.empresa, undefined);
  }
});

test('contacto: exige email válido, mensaje y la casilla de privacidad', () => {
  assert.equal(esquemaContacto.safeParse({ ...base, email: 'no-es-un-email' }).success, false);
  assert.equal(esquemaContacto.safeParse({ ...base, mensaje: 'hi' }).success, false);
  assert.equal(esquemaContacto.safeParse({ ...base, privacidad: false }).success, false);
  assert.equal(esquemaContacto.safeParse({ ...base, nombre: '   ' }).success, false);
});
