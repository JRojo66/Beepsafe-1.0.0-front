const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RUTA_HTML = path.join(__dirname, '..', 'pages', 'perfil.html');
const RUTA_CSS = path.join(__dirname, '..', 'styles', 'styles.css');
const RUTA_JS = path.join(__dirname, '..', 'JS', 'perfil.js');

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

test('perfil.html usa la página scopeada y la cabecera Figma con ilustración', () => {
  assert.ok(html.includes('<body class="perfil-pagina">'));
  assert.ok(html.includes('class="perfil-ilustracion"'));
  assert.ok(html.includes('src="../imagenes/IlustracionWindsurf.png"'));
  assert.ok(html.includes('id="nombre" class="saludoPerfil"'));
  assert.ok(!html.includes('windsurf_fondo_azul.jpg'), 'no usa el JPG que ya no existe');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'imagenes', 'IlustracionWindsurf.png')));
});

test('el menú conserva los accesos y suma el de Mis equipos', () => {
  const enlaces = [...html.matchAll(/<a href="([^"]+)" class="perfil">/g)].map(
    (coincidencia) => coincidencia[1]
  );
  assert.deepEqual(enlaces, [
    '../pages/misContactos.html',
    '../pages/misGrupos.html',
    '../pages/misMensajes.html',
    '../pages/misEquiposActividades.html',
    '../pages/historial.html',
    '../pages/actividadGrupos.html',
    '../pages/premium.html',
  ]);
  for (const texto of ['Mis contactos', 'Mis grupos', 'Mis mensajes', 'Mis equipos', 'Mi Historial', 'Actividad Grupos', 'Mi Cuenta']) {
    assert.ok(html.includes(`<div class="opciones">${texto}</div>`), `falta ${texto}`);
  }
  assert.ok(html.includes('class="containerPerfil"'));
  assert.ok(html.includes('<div>></div>'));
});

test('el menú se ve como paneles púrpura apilados con esquinas superiores de 24px', () => {
  const panel = reglaCss('.perfil-pagina .container-desplegable > .perfil');
  assert.match(panel, /border-radius:\s*24px 24px 0 0;/);
  assert.match(panel, /background-color:\s*var\(--color-fondo2\);/);
  assert.match(panel, /height:\s*90px;/);
  const texto = reglaCss(
    '.perfil-pagina .container-desplegable > .perfil > .containerPerfil > .opciones'
  );
  assert.match(texto, /font-size:\s*24px;/);
  const nombre = reglaCss('.perfil-pagina .saludoPerfil');
  assert.match(nombre, /font-size:\s*48px;/);
  assert.match(nombre, /font-weight:\s*700;/);
  const breaks = reglaCss('.perfil-pagina .container-desplegable > .break');
  assert.match(breaks, /display:\s*none;/);
});

test('el nav inferior es una píldora blanca con la mitad activa turquesa', () => {
  assert.ok(html.includes('class="contenedor-padre3"'));
  assert.ok(html.includes('class="enlaceDiv"'));
  assert.ok(html.includes('class="iniciob"'));
  assert.ok(html.includes('class="miPerfilb"'));
  assert.ok(html.includes('class="nav-icono"'));
  assert.ok(html.includes('aria-current="page"'));
  const nav = reglaCss('.perfil-pagina .contenedor-padre3');
  assert.match(nav, /position:\s*fixed;/);
  assert.match(nav, /bottom:\s*24px;/);
  assert.match(nav, /height:\s*56px;/);
  assert.match(nav, /border-radius:\s*28px;/);
  assert.match(nav, /background-color:\s*#ffffff;/);
  assert.match(
    css,
    /\.perfil-pagina \.contenedor-padre3 \.miPerfilb\s*\{[^}]*background-color:\s*var\(--color-principal\);/
  );
  const icono = reglaCss('.perfil-pagina .contenedor-padre3 .nav-icono');
  assert.match(icono, /stroke:\s*var\(--color-fondo\);/);
});

test('perfil.js pinta el nombre con textContent y sin innerHTML', () => {
  assert.ok(js.includes('textContent'));
  assert.ok(!js.includes('innerHTML'));
  assert.ok(js.includes('toUpperCase()'));
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
