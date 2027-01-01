const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const codigo = fs.readFileSync(
  path.join(__dirname, '..', 'JS', 'noLeidosPerfilNav.js'),
  'utf8'
);

let pasados = 0;
let total = 0;
async function test(nombre, fn) {
  total += 1;
  try {
    await fn();
    pasados += 1;
    console.log(`  ok ${total} - ${nombre}`);
  } catch (err) {
    console.error(`  FAIL ${total} - ${nombre}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

function crearBadge() {
  return {
    textContent: '',
    hidden: true,
    attributes: {},
    setAttribute(clave, valor) {
      this.attributes[clave] = valor;
    },
    removeAttribute(clave) {
      delete this.attributes[clave];
    },
  };
}

function crearContexto(respuestaFetch) {
  const badge = crearBadge();
  const contexto = {
    window: {},
    ROOT_URL: 'https://api.test',
    localStorage: { getItem: () => 'token' },
    fetch: async () => respuestaFetch(),
    document: {
      readyState: 'complete',
      querySelectorAll: (selector) =>
        selector === '[data-perfil-nav-no-leidos]' ? [badge] : [],
      querySelector: (selector) =>
        selector === '[data-perfil-nav-no-leidos]' ? badge : null,
      getElementById: () => null,
      addEventListener: () => {},
    },
  };
  vm.runInNewContext(codigo, contexto);
  return { badge, api: contexto.window.noLeidosPerfilNav };
}

async function main() {
  await test('muestra la cantidad de mensajes sin leer en el nav Mi perfil', async () => {
    const { badge } = crearContexto(() => ({
      ok: true,
      json: async () => ({ noLeidos: 3 }),
    }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(badge.textContent, '3');
    assert.equal(badge.hidden, false);
    assert.match(badge.attributes['aria-label'], /3 mensajes sin leer/);
  });

  await test('oculta el circulo cuando no hay mensajes sin leer o falla la consulta', async () => {
    const { badge, api } = crearContexto(() => ({
      ok: false,
      json: async () => ({}),
    }));
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(badge.hidden, true);
    api.mostrar(2);
    assert.equal(badge.hidden, false);
    api.mostrar(0);
    assert.equal(badge.hidden, true);
    assert.equal(badge.textContent, '');
  });

  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
}

main();
