const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');
const paginas = path.join(__dirname, '..', 'pages');

let pasados = 0;
let total = 0;
function test(nombre, fn) {
  total += 1;
  try {
    fn();
    pasados += 1;
    console.log(`  ok ${total} - ${nombre}`);
  } catch (err) {
    console.error(`  FAIL ${total} - ${nombre}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

test('CSS define el caparazón móvil de 414px para PC', () => {
  assert.match(css, /@media \(min-width: 901px\)\s*\{/);
  assert.match(css, /body:not\(\.vista-pc-completa\)\s*\{[^}]*max-width:\s*414px;/s);
  assert.match(css, /body:not\(\.vista-pc-completa\)\s*\{[^}]*height:\s*min\(100dvh,\s*844px\);/s);
  assert.match(css, /body:not\(\.vista-pc-completa\)\s*\{[^}]*overflow-y:\s*auto;/s);
  assert.match(css, /body:not\(\.vista-pc-completa\) \.contenedor-padre2,\s*body:not\(\.vista-pc-completa\) \.contenedor-padre3\s*\{[^}]*width:\s*calc\(414px - 48px\);/s);
  assert.match(css, /body:not\(\.vista-pc-completa\) \.contenedor-padre2,\s*body:not\(\.vista-pc-completa\) \.contenedor-padre3\s*\{[^}]*bottom:\s*max\(24px,\s*calc\(100dvh - 844px \+ 24px\)\);/s);
  assert.match(css, /body:not\(\.vista-pc-completa\) \.logo\s*\{[^}]*width:\s*32%;/s);
});

test('Mis actividades/grupos quedan excluidas del caparazón móvil', () => {
  for (const archivo of ['misEquiposActividades.html', 'misGrupos.html', 'actividadGrupos.html', 'invitacion.html']) {
    const html = fs.readFileSync(path.join(paginas, archivo), 'utf8');
    assert.ok(html.includes('<body class="vista-pc-completa">'), `${archivo} debe excluirse`);
  }
});

test('el resto de las pantallas usa el caparazón móvil', () => {
  for (const archivo of ['iniciarDetener.html', 'perfil.html', 'premium.html', 'misContactos.html', 'misMensajes.html', 'historial.html', 'marketplace.html', 'crearCuenta.html', 'iniciarSesion.html', 'privacidad.html', 'terminos.html']) {
    const html = fs.readFileSync(path.join(paginas, archivo), 'utf8');
    assert.ok(!html.includes('vista-pc-completa'), `${archivo} no debe excluirse`);
  }
  const index = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.ok(!index.includes('vista-pc-completa'));
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
