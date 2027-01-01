const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RUTA = path.join(__dirname, '..', 'JS', 'iconoAleatorio.js');
const codigo = fs.readFileSync(RUTA, 'utf8');
const imagenes = path.join(__dirname, '..', 'imagenes');

function crearContexto(random, datosCompartidos) {
  const datos = datosCompartidos || new Map();
  const contexto = {
    window: {},
    Math: { floor: Math.floor, random: () => random },
    localStorage: {
      getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
      setItem: (clave, valor) => datos.set(clave, String(valor)),
    },
  };
  vm.runInNewContext(codigo, contexto);
  return { api: contexto.window.iconoDeporteCompartido, datos };
}

let pasados = 0;
let total = 0;
function test(nombre, fn) {
  total += 1;
  try {
    fn();
    pasados += 1;
    console.log(`  ok ${total} - ${nombre}`);
  } catch (err) {
    console.error(`  FAIL ${total} - ${nombre}\n    ${err.message}`);
    process.exitCode = 1;
  }
}

test('el aleatorio es estable entre llamadas y páginas', () => {
  const a = crearContexto(0.37);
  const b = crearContexto(0.91, a.datos);
  const primera = a.api.elegir('m');
  const repetida = b.api.elegir('m');
  assert.equal(primera, repetida);
  assert.equal(a.api.elegir('m'), primera);
});

test('respeta la variante femenina del mismo deporte', () => {
  const { api } = crearContexto(0.37);
  const masculino = api.elegir('m');
  const femenino = api.elegir('f');
  assert.equal(femenino, masculino.replace('_m.png', '_f.png'));
});

test('variante adapta el icono guardado al sexo preferido', () => {
  const { api } = crearContexto(0.37);
  assert.equal(api.variante('deportes/kayak_m.png', 'f'), 'deportes/kayak_f.png');
  assert.equal(api.variante('deportes/kayak_f.png', 'm'), 'deportes/kayak_m.png');
  assert.equal(api.variante('deportes/generico_m.png', 'f'), 'deportes/generico_m.png');
});

test('todos los iconos aleatorios existen en imagenes/deportes', () => {
  const { api } = crearContexto(0.5);
  assert.ok(api.imagenes.length >= 20);
  for (const par of api.imagenes) {
    for (const archivo of par) {
      assert.ok(fs.existsSync(path.join(imagenes, archivo)), `falta ${archivo}`);
    }
  }
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
