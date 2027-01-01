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
  assert.ok(html.includes('src="../imagenes/deportes/generico_m.png"'));
  assert.ok(html.includes('id="nombre" class="saludoPerfil"'));
  assert.ok(!html.includes('windsurf_fondo_azul.jpg'), 'no usa el JPG que ya no existe');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'imagenes', 'deportes', 'generico_m.png')));
  assert.ok(html.includes('JS/iconoAleatorio.js'), 'carga el helper compartido de icono');
  assert.ok(html.indexOf('JS/iconoAleatorio.js') < html.indexOf('JS/perfil.js'));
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
    '../pages/marketplace.html',
    '../pages/premium.html',
  ]);
  for (const texto of ['Mis contactos', 'Mis grupos', 'Mis mensajes', 'Mis equipos', 'Mi Historial', 'Actividad Grupos', 'Marketplace', 'Mi Cuenta']) {
    assert.ok(html.includes(`<div class="opciones">${texto}</div>`), `falta ${texto}`);
  }
  assert.ok(html.includes('class="containerPerfil"'));
  assert.ok(html.includes('<div>></div>'));
});

test('el menú se ve como paneles púrpura apilados con esquinas superiores de 24px', () => {
  const panel = reglaCss('.perfil-pagina .container-desplegable > .perfil');
  assert.match(panel, /border-radius:\s*24px 24px 0 0;/);
  assert.match(panel, /background-color:\s*var\(--color-fondo2\);/);
  assert.match(panel, /height:\s*58px;/);
  const texto = reglaCss(
    '.perfil-pagina .container-desplegable > .perfil > .containerPerfil > .opciones'
  );
  assert.match(texto, /font-size:\s*24px;/);
  const nombre = reglaCss('.perfil-pagina .saludoPerfil');
  assert.match(nombre, /font-size:\s*40px;/);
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
  assert.match(
    css,
    /\.contenedor-padre2,\s*\.contenedor-padre3\s*\{[^}]*position:\s*fixed;[^}]*bottom:\s*24px;[^}]*height:\s*56px;[^}]*border-radius:\s*28px;[^}]*background-color:\s*#ffffff;/
  );
  assert.match(
    css,
    /\.contenedor-padre3 \.miPerfilb\s*\{[^}]*background-color:\s*var\(--color-principal\);/
  );
  assert.match(
    css,
    /\.contenedor-padre3 \.nav-icono\s*\{[^}]*stroke:\s*var\(--color-fondo\);/
  );
});

test('Inicio y Mi Cuenta comparten exactamente el mismo nav Figma que Perfil', () => {
  const inicio = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'iniciarDetener.html'),
    'utf8'
  );
  const cuenta = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  for (const archivo of [inicio, cuenta]) {
    assert.ok(archivo.includes('class="contenedor-padre2"'));
    assert.ok(archivo.includes('class="nav-icono"'));
    assert.ok(archivo.includes('class="botonInicio"'));
    assert.ok(archivo.includes('class="botonPerfil"'));
    assert.ok(archivo.includes('>Mi perfil<'));
    assert.ok(!archivo.includes('imagenHome'));
    assert.ok(!archivo.includes('imagenPerfil'));
  }
  assert.match(
    css,
    /\.contenedor-padre2 \.inicio,\s*\.contenedor-padre2 \.miPerfil,\s*\.contenedor-padre3 \.iniciob,\s*\.contenedor-padre3 \.miPerfilb\s*\{/
  );
  assert.match(
    css,
    /\.contenedor-padre2 \.inicio,\s*\.contenedor-padre3 \.miPerfilb\s*\{[^}]*background-color:\s*var\(--color-principal\);/
  );
});

test('perfil.js pinta el nombre con textContent y sin innerHTML', () => {
  assert.ok(js.includes('textContent'));
  assert.ok(!js.includes('innerHTML'));
  assert.ok(js.includes('toUpperCase()'));
});

test('perfil muestra el circulo rojo de mensajes sin leer de Marketplace', () => {
  assert.ok(html.includes('id="perfilMarketplaceNoLeidos"'));
  assert.ok(html.includes('class="badge-no-leidos"'));
  assert.ok(js.includes('actualizarNoLeidosMarketplacePerfil'));
  assert.ok(js.includes('/api/marketplace/no-leidos'));
  assert.ok(css.includes('.badge-no-leidos'));
  assert.match(css, /\.badge-no-leidos\s*\{[^}]*background-color:\s*#e53935;/s);
});

test('el nav inferior muestra el circulo de no leidos en Mi perfil', () => {
  const inicio = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'iniciarDetener.html'),
    'utf8'
  );
  const cuenta = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  for (const archivo of [inicio, html, cuenta]) {
    assert.ok(archivo.includes('id="perfilNavNoLeidos"'));
    assert.ok(archivo.includes('data-perfil-nav-no-leidos'));
    assert.ok(archivo.includes('nav-badge-no-leidos'));
  }
  assert.ok(js.includes('perfilNavNoLeidos'));
  for (const archivo of [inicio, cuenta]) {
    assert.ok(archivo.includes('JS/noLeidosPerfilNav.js'));
  }
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'JS', 'noLeidosPerfilNav.js')));
  assert.ok(css.includes('.nav-icono-contenedor'));
  assert.ok(css.includes('.nav-badge-no-leidos'));
});

test('perfil.js elige el icono guardado por Inicio y cae al aleatorio compartido', () => {
  assert.ok(js.includes('actualizarIconoPerfil(data)'));
  assert.ok(js.includes('beepsafe_icono_actual'));
  assert.ok(js.includes('iconoDeporteCompartido.elegir'));
  const inicio = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'iniciarDetener.html'),
    'utf8'
  );
  assert.ok(inicio.includes('JS/iconoAleatorio.js'));
  assert.ok(inicio.indexOf('JS/iconoAleatorio.js') < inicio.indexOf('JS/iniciarDetener.js'));
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
