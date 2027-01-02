const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(
  path.join(__dirname, '..', 'pages', 'marketplace.html'),
  'utf8'
);
const css = fs.readFileSync(
  path.join(__dirname, '..', 'styles', 'styles.css'),
  'utf8'
);
const js = fs.readFileSync(
  path.join(__dirname, '..', 'JS', 'marketplace.js'),
  'utf8'
);

const pruebas = [];
function test(nombre, fn) {
  pruebas.push([nombre, fn]);
}

test('marketplace.html declara las dos opciones Compro y Vendo', () => {
  for (const fragmento of [
    'id="tabCompro"',
    'id="tabVendo"',
    'id="panelCompro"',
    'id="panelVendo"',
    '>Compro<',
    '>Vendo<',
  ]) {
    assert.ok(html.includes(fragmento), `falta ${fragmento}`);
  }
});

test('Compro tiene filtros de actividad, descripcion y rango de precios', () => {
  for (const id of [
    'id="filtroActividad"',
    'id="filtroDescripcion"',
    'id="filtroPrecioDesde"',
    'id="filtroPrecioHasta"',
    'id="listaMarketplace"',
  ]) {
    assert.ok(html.includes(id), `falta ${id}`);
  }
});

test('Vendo tiene interesados, publicacion, moneda, precio minimo, 300 chars, mapa y alcance', () => {
  for (const fragmento of [
    'id="listaMisPublicaciones"',
    'id="formPublicar"',
    'id="marketplaceActividad"',
    'id="marketplaceEquipos"',
    'id="marketplaceMoneda"',
    'value="ARS" selected',
    'value="USD"',
    'id="marketplacePrecio"',
    'min="30000"',
    'id="marketplaceObservaciones"',
    'maxlength="300"',
    'id="marketplaceUbicacion"',
    'id="marketplaceMapa"',
    'https://www.google.com/maps',
    'id="marketplaceAlcance"',
    'value="mis_grupos"',
    'value="esta_actividad"',
    'value="todo_beepsafe"',
    'id="marketplacePublicar"',
  ]) {
    assert.ok(html.includes(fragmento), `falta ${fragmento}`);
  }
  assert.ok(html.includes("frame-src https://www.google.com https://maps.google.com"));
  assert.ok(html.includes("img-src 'self' https://res.cloudinary.com"));
});

test('Compro tiene dialogo con vendedor y Vendo eliminar publicacion con confirmacion', () => {
  for (const fragmento of [
    'id="modalEliminarPublicacion"',
    'id="botonConfirmarEliminarPublicacion"',
    'id="botonCancelarEliminarPublicacion"',
    'id="mensajeModalEliminarPublicacion"',
  ]) {
    assert.ok(html.includes(fragmento), `falta ${fragmento}`);
  }
  assert.ok(!html.includes('Interesados en mis equipos'), 'no queda la seccion de interesados');
  assert.ok(!html.includes('id="listaInteresados"'), 'no queda la lista de interesados');
  assert.ok(!html.includes('Vendedor: '), 'no se muestra el vendedor fijo en el HTML');
  assert.ok(!js.includes('Me interesa'), 'no queda el boton Me interesa');
  assert.ok(!js.includes('Ya te interesa'), 'no queda el boton Ya te interesa');
  for (const fragmento of [
    'Enviar un mensaje al vendedor',
    'Responder al vendedor',
    'Responder al comprador',
    'Eliminar publicación',
    'conversaciones',
    'miConversacion',
    '/mensajes',
    '/responder',
    'confirmarEliminarPublicacion',
  ]) {
    assert.ok(js.includes(fragmento), `falta ${fragmento} en marketplace.js`);
  }
});

test('marketplace.js publica, lista, filtra y registra interesados', () => {
  for (const fragmento of [
    '/api/marketplace',
    '/api/marketplace/mios',
    '/mensajes',
    'MARKETPLACE_MIN_ARS = 30000',
    'MARKETPLACE_MIN_USD = 20',
    'actualizarMapaMarketplace',
    'geolocation',
    'publicarEquipoMarketplace',
    'cargarPublicacionesMarketplace',
    'cargarInteresadosMarketplace',
  ]) {
    assert.ok(js.includes(fragmento), `falta ${fragmento}`);
  }
});

test('marketplace muestra el circulo rojo de mensajes sin leer en Vendo', () => {
  assert.ok(html.includes('id="tabVendoNoLeidos"'));
  assert.ok(html.includes('class="badge-no-leidos"'));
  assert.ok(html.includes('id="tabVendo"'));
  assert.ok(css.includes('.badge-no-leidos'));
  assert.match(css, /\.badge-no-leidos\s*\{[^}]*background-color:\s*#e53935;/s);
  assert.match(css, /\.badge-no-leidos\[hidden\]\s*\{[^}]*display:\s*none;/s);
  for (const fragmento of [
    '/api/marketplace/no-leidos',
    '/api/marketplace/leidos',
    'marcarNoLeidosMarketplaceLeidos',
    'actualizarBadgeNoLeidosMarketplace',
    'tabVendoNoLeidos',
  ]) {
    assert.ok(js.includes(fragmento), `falta ${fragmento} en marketplace.js`);
  }
  assert.match(css, /\.marketplace-mensaje\s*\{[^}]*font-size:\s*16px;/s);
  assert.match(css, /\.marketplace-mensaje-autor\s*\{[^}]*font-size:\s*14px;/s);
  assert.match(css, /\.marketplace-mensaje-texto\s*\{[^}]*font-size:\s*16px;/s);
});

test('la foto de una publicacion abre un visor a pantalla completa con volver', () => {
  for (const fragmento of [
    'id="visorFotoPublicacion"',
    'id="volverVisorFotoPublicacion"',
    'id="imagenVisorFotoPublicacion"',
    'class="visor-foto hidden"',
    'class="marketplace-visor-volver"',
  ]) {
    assert.ok(html.includes(fragmento), `falta ${fragmento} en marketplace.html`);
  }
  for (const fragmento of [
    'abrirVisorFotoPublicacion',
    'cerrarVisorFotoPublicacion',
    'inicializarVisorFotoPublicacion',
    'volverVisorFotoPublicacion',
    'marketplace-foto-boton',
  ]) {
    assert.ok(js.includes(fragmento), `falta ${fragmento} en marketplace.js`);
  }
  assert.ok(js.includes('crearFotoMarketplace(pub.equipoFoto, pub.equipo, true)'));
  assert.ok(css.includes('.marketplace-foto-boton'));
  assert.ok(css.includes('.marketplace-visor-volver'));
  assert.ok(css.includes('.visor-foto-imagen'));
});

test('marketplace tiene estilos Figma y el perfil suma el menu antes de Mi Cuenta', () => {
  assert.ok(css.includes('.configuracion.marketplace-pagina'));
  assert.ok(css.includes('.marketplace-tab.activo'));
  assert.ok(css.includes('.marketplace-map'));
  assert.ok(html.includes('id="marketplaceBloqueo"'));
  assert.ok(html.includes('Marketplace está disponible solo para usuarios Premium'));
  assert.ok(js.includes('verificarAccesoMarketplace'));
  assert.ok(js.includes('SOLO_PREMIUM') || js.includes('mostrarBloqueoMarketplace'));
  assert.ok(css.includes('.perfil-bloqueado'));
  const perfil = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'perfil.html'),
    'utf8'
  );
  const marketplace = perfil.indexOf('../pages/marketplace.html');
  const miCuenta = perfil.indexOf('../pages/premium.html');
  assert.ok(marketplace > -1 && miCuenta > marketplace, 'Marketplace va antes de Mi Cuenta');
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'imagenes', 'marketplace.svg')));
});

let pasados = 0;
for (const [nombre, fn] of pruebas) {
  try {
    fn();
    pasados += 1;
    console.log(`  ok ${pasados} - ${nombre}`);
  } catch (err) {
    console.error(`  FAIL ${pasados + 1} - ${nombre}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}
console.log(`\n${pasados}/${pruebas.length} tests OK`);
