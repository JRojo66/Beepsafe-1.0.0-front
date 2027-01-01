const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');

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

test('la home describe la app y enlaza privacidad y terminos', () => {
  assert.ok(html.includes('class="landing-descripcion"'));
  assert.ok(html.includes('BeepSafe te ayuda a avisar a tus contactos y grupos'));
  assert.ok(html.includes('href="pages/privacidad.html"'));
  assert.ok(html.includes('href="pages/terminos.html"'));
  assert.ok(html.includes('>Política de Privacidad<'));
  assert.ok(html.includes('>Términos y Condiciones<'));
});

test('los links legales de la home no rompen el estilo del boton', () => {
  assert.ok(css.includes('.landing-descripcion'));
  assert.ok(css.includes('.landing-legal'));
  assert.match(css, /\.landing-legal a\s*\{[^}]*display:\s*inline;/s);
  assert.match(css, /\.landing-legal a\s*\{[^}]*color:\s*var\(--color-principal\);/s);
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
