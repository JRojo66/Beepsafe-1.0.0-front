const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RUTA_HTML = path.join(__dirname, '..', 'pages', 'invitacion.html');
const RUTA_CSS = path.join(__dirname, '..', 'styles', 'styles.css');
const RUTA_JS = path.join(__dirname, '..', 'JS', 'invitacion.js');

const html = fs.readFileSync(RUTA_HTML, 'utf8');
const css = fs.readFileSync(RUTA_CSS, 'utf8');
const js = fs.readFileSync(RUTA_JS, 'utf8');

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

function reglaCss(selector) {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const encontrado = css.match(new RegExp(`${escapado}\\s*\\{([\\s\\S]*?)\\}`));
  assert.ok(encontrado, `falta la regla ${selector}`);
  return encontrado[1];
}

test('invitacion.html usa la cabecera Figma y conserva los ids del editor', () => {
  assert.ok(html.includes('class="configuracion invitacion-pagina"'));
  assert.ok(html.includes('class="invitacion-cabecera"'));
  assert.ok(html.includes('class="invitacion-volver"'));
  assert.ok(html.includes('href="../pages/misMensajes.html"'));
  assert.ok(html.includes('<h1 class="invitacion-titulo">Invitación</h1>'));
  assert.ok(html.includes('class="invitacion-bajada"'));
  assert.ok(!html.includes('containerPerfil'), 'ya no usa la cabecera legada');
  assert.ok(!html.includes('encabezadoBajada'), 'ya no usa la bajada legada');
  for (const id of [
    'form-plantillas',
    'plantilla-registered',
    'plantilla-notRegistered',
    'guardar-plantillas-btn',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  assert.ok(html.includes('class="invitacion-campo"'));
  assert.ok(html.includes('type="module" src="../JS/invitacion.js"'));
});

test('el JS sigue tomando los mismos ids', () => {
  for (const id of [
    'plantilla-registered',
    'plantilla-notRegistered',
    'guardar-plantillas-btn',
  ]) {
    assert.ok(js.includes(id), `invitacion.js no referencia ${id}`);
  }
});

test('el editor queda en tarjetas navy con textareas y botón pill Figma', () => {
  const pagina = reglaCss('.configuracion.invitacion-pagina');
  assert.match(pagina, /background-color:\s*var\(--color-fondo2\);/);
  const campo = reglaCss('.invitacion-pagina .invitacion-campo');
  assert.match(campo, /border-radius:\s*15px;/);
  assert.match(campo, /background-color:\s*var\(--color-fondo\);/);
  const textarea = reglaCss('.invitacion-pagina .invitacion-editor-textarea');
  assert.match(textarea, /border-radius:\s*12px;/);
  assert.match(textarea, /min-height:\s*150px;/);
  const guardar = reglaCss('.invitacion-pagina .invitacion-guardar');
  assert.match(guardar, /border-radius:\s*999px;/);
  assert.match(guardar, /background-color:\s*var\(--color-principal\);/);
  const titulo = reglaCss('.invitacion-pagina .invitacion-titulo');
  assert.match(titulo, /font-size:\s*24px;/);
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
