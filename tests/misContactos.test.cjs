const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RUTA_HTML = path.join(__dirname, '..', 'pages', 'misContactos.html');
const RUTA_CSS = path.join(__dirname, '..', 'styles', 'styles.css');
const RUTA_JS = path.join(__dirname, '..', 'JS', 'misContactos.js');
const RUTA_UTILS = path.join(__dirname, '..', 'JS', 'utils.js');

const html = fs.readFileSync(RUTA_HTML, 'utf8');
const css = fs.readFileSync(RUTA_CSS, 'utf8');
const js = fs.readFileSync(RUTA_JS, 'utf8');
const utils = fs.readFileSync(RUTA_UTILS, 'utf8');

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

test('misContactos.html usa la cabecera Figma y mantiene los ids que usa el JS', () => {
  assert.ok(html.includes('class="configuracion mis-contactos-pagina"'));
  assert.ok(html.includes('class="contactos-cabecera"'));
  assert.ok(html.includes('class="contactos-volver"'));
  assert.ok(html.includes('<h1 class="contactos-titulo">Mis contactos</h1>'));
  assert.ok(html.includes('class="contactos-bajada"'));
  assert.ok(!html.includes('containerPerfil'), 'ya no usa la cabecera legada');
  assert.ok(!html.includes('encabezadoBajada'), 'ya no usa la bajada legada');
  for (const id of [
    'toggleMisContactos',
    'mis-contactos-list',
    'toggleContactosManual',
    'mis-contactos-manuales-list',
    'form-agregar-contacto',
    'nombre-contacto',
    'telefono-contacto',
    'guardar-contacto',
    'cancelar-agregar-contacto',
    'toggleGoogleContactos',
    'google-contacts-list',
    'limiteContactosPlan',
    'confirm-modal',
    'confirm-message',
    'confirm-yes',
    'confirm-no',
    'info-modal',
    'info-message',
    'info-ok',
    'info-dont-show-again',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  assert.ok(html.includes('href="../pages/perfil.html"'));
});

test('los modales de la página usan el estilo navy compartido', () => {
  assert.ok(html.includes('class="modal-content modal-confirmacion"'));
  assert.ok(html.includes('class="modal-texto"'));
  assert.ok(html.includes('class="modal-btn cancelar"'));
  assert.ok(html.includes('class="modal-btn confirmar"'));
});

test('la página púrpura y las tarjetas navy tienen la estética Figma', () => {
  const pagina = reglaCss('.configuracion.mis-contactos-pagina');
  assert.match(pagina, /background-color:\s*var\(--color-fondo2\);/);
  const ficha = reglaCss('.mis-contactos-pagina .contacto-row');
  assert.match(ficha, /border-radius:\s*15px;/);
  assert.match(ficha, /background-color:\s*var\(--color-fondo\);/);
  const titulo = reglaCss('.mis-contactos-pagina .contactos-titulo');
  assert.match(titulo, /font-size:\s*24px;/);
  const nombre = reglaCss('.mis-contactos-pagina .contacto-nombre');
  assert.match(nombre, /font-size:\s*22px;/);
  assert.match(css, /\.mis-contactos-pagina \.accordion-header-activity\s*\{[^}]*border-radius:\s*15px;/);
});

test('el JS de contactos ya no arma estilos inline y usa las clases nuevas', () => {
  assert.ok(js.includes('className = "contacto-row"'));
  assert.ok(js.includes('className = "contacto-datos"'));
  assert.ok(js.includes('className = "contacto-nombre"'));
  assert.ok(js.includes('className = "contacto-telefono"'));
  assert.ok(js.includes('contacto-eliminar-btn'));
  assert.ok(js.includes('contactos-buscador'));
  assert.ok(js.includes('contactos-paginador'));
  assert.ok(!js.includes('row.style.'));
  assert.ok(!js.includes('searchInput.style.'));
  assert.ok(!js.includes('btn.style.'));
});

test('el render de contactos de Google (utils) usa las mismas clases', () => {
  assert.ok(utils.includes('className = "contacto-row"'));
  assert.ok(utils.includes('contactos-buscador'));
  assert.ok(utils.includes('contactos-paginador'));
  assert.ok(utils.includes('contactos-pagina-btn'));
  assert.ok(!utils.includes('Object.assign(refreshBtn.style'));
  assert.ok(!utils.includes('btn.style.backgroundColor'));
});

test('la tipografía usa la fuente de Figma (SF Pro Display) con Inter de fallback', () => {
  assert.match(
    css,
    /font-family:\s*-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter",/
  );
  assert.ok(html.includes('family=Inter'));
  const historial = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'historial.html'),
    'utf8'
  );
  assert.ok(historial.includes('family=Inter'));
  assert.ok(!historial.includes('family=Roboto'));
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
