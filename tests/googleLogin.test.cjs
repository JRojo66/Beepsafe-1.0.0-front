const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PAGES = path.join(__dirname, '..', 'pages');
const JS = path.join(__dirname, '..', 'JS');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');

const leerPagina = (nombre) => fs.readFileSync(path.join(PAGES, nombre), 'utf8');
const leerJs = (nombre) => fs.readFileSync(path.join(JS, nombre), 'utf8');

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

test('el login muestra el botón de Google y arma el OAuth con state=login', () => {
  const html = leerPagina('iniciarSesion.html');
  const js = leerJs('iniciarSesion.js');

  assert.ok(html.includes('id="googleLoginBtn"'));
  assert.ok(html.includes('Iniciar sesión con'));
  assert.ok(html.includes('class="google-login-btn"'));
  assert.ok(html.includes('class="auth-separador"'));
  assert.ok(html.includes('class="google-wordmark"'), 'palabra Google con el logo');
  assert.ok(html.includes('src="../imagenes/google-logo.svg"'));
  assert.ok(!html.includes('class="google-logo"'), 'sin la G a la izquierda');
  assert.ok(
    fs.existsSync(path.join(__dirname, '..', 'imagenes', 'google-logo.svg'))
  );
  assert.match(CSS, /\.auth-pagina \.google-login-btn \.google-wordmark\s*\{/);
  assert.match(
    CSS,
    /\.auth-pagina \.google-login-btn\s*\{[^}]*background-color:\s*var\(--color-fondo\);[^}]*color:\s*#ffffff;/
  );

  assert.ok(js.includes('googleLoginBtn'));
  assert.ok(js.includes('https://accounts.google.com/o/oauth2/v2/auth'));
  assert.ok(js.includes('openid email profile'));
  assert.ok(js.includes('state=login'));
  assert.ok(js.includes('pages/googleCallback.html'));
  assert.ok(js.includes('GOOGLE_CLIENT_ID'));
  assert.ok(js.includes('beepsafe_google_login'));
  assert.ok(js.includes('prompt=select_account'));
});

test('el callback distingue login de contactos y guarda token o pendiente de términos', () => {
  const js = leerJs('googleCallback.js');
  const html = leerPagina('googleCallback.html');

  assert.ok(js.includes('state") === "login"') || js.includes('get("state") === "login"'));
  assert.ok(js.includes('procesarLoginGoogle'));
  assert.ok(js.includes('/api/sessions/google'));
  assert.ok(js.includes('needsTerms'));
  assert.ok(js.includes('beepsafe_google_pending'));
  assert.ok(js.includes('aceptarTerminosGoogle.html'));
  assert.ok(js.includes('localStorage.setItem("token"'));
  assert.ok(js.includes('iniciarDetener.html'));
  assert.ok(js.includes('errorIniciarSesion.html?error='));
  assert.ok(js.includes('/api/google/contacts'), 'el flujo de contactos sigue');
  assert.ok(js.includes('procesarContactosGoogle'));
  assert.ok(html.includes('id="googleTitulo"'));
  assert.ok(html.includes('id="googleSubtitulo"'));
  assert.ok(html.includes('google-callback-pagina'));
});

test('la pantalla de aceptación de términos tiene checkboxes, teléfono y botón bloqueado', () => {
  const html = leerPagina('aceptarTerminosGoogle.html');
  const js = leerJs('aceptarTerminosGoogle.js');

  assert.ok(html.includes('class="auth-pagina auth-google"'));
  assert.ok(html.includes('id="formAceptarGoogle"'));
  assert.ok(html.includes('id="googleEmail"'));
  assert.ok(html.includes('id="campoTelefonoGoogle" class="campo" hidden'));
  assert.ok(html.includes('id="googlePhone"'));
  assert.ok(html.includes('id="googleAceptaTerminos"'));
  assert.ok(html.includes('id="googleAceptaPrivacidad"'));
  assert.ok(html.includes('href="../pages/terminos.html" target="_blank" rel="noopener"'));
  assert.ok(html.includes('href="../pages/privacidad.html" target="_blank" rel="noopener"'));
  assert.ok(html.includes('id="botonAceptarGoogle"'));
  assert.ok(/id="botonAceptarGoogle"[\s\S]*?disabled/.test(html));
  assert.ok(html.includes('type="module" src="../JS/aceptarTerminosGoogle.js"'));

  assert.ok(js.includes('/api/sessions/google/aceptar'));
  assert.ok(js.includes('aceptaTerminos: true'));
  assert.ok(js.includes('pendingToken: pendiente.pendingToken'));
  assert.ok(js.includes('pendiente.esNuevo'));
  assert.ok(js.includes('localStorage.setItem("token"'));
  assert.ok(js.includes('removeItem(CLAVE_PENDIENTE_GOOGLE)'));
  assert.ok(js.includes('window.location.href = "iniciarDetener.html"'));
  assert.ok(js.includes('Términos y Condiciones'));
  assert.ok(js.includes('esTelefonoLocalValido'));
});

test('no queda el texto "No vendemos tus datos" en los legales', () => {
  const privacidad = leerPagina('privacidad.html');
  const terminos = leerPagina('terminos.html');
  assert.ok(!privacidad.includes('No vendemos tus datos'));
  assert.ok(!terminos.includes('No vendemos tus datos'));
});

test('el CSS tiene el botón de Google, la pantalla de términos y el callback', () => {
  assert.match(CSS, /\.auth-pagina \.google-login-btn\s*\{/);
  assert.match(CSS, /\.auth-pagina \.auth-separador\s*\{/);
  assert.match(CSS, /\.auth-google \.auth-google-texto\s*\{/);
  assert.match(CSS, /\.auth-google \.campo\[hidden\]\s*\{[^}]*display:\s*none;/);
  assert.match(CSS, /\.google-callback-pagina \.google-callback-container\s*\{/);
});

test('el registro ofrece crear la cuenta con Google debajo de Crear Cuenta', () => {
  const html = leerPagina('crearCuenta.html');
  const js = leerJs('crearCuenta.js');

  assert.ok(html.includes('id="googleSignupBtn"'));
  assert.ok(html.includes('Creá una cuenta con'));
  assert.ok(html.includes('class="google-wordmark"'));
  assert.ok(html.includes('src="../imagenes/google-logo.svg"'));
  assert.ok(
    html.indexOf('id="botonRegistrar"') < html.indexOf('id="googleSignupBtn"'),
    'el botón de Google va debajo de Crear Cuenta'
  );
  assert.ok(js.includes('googleSignupBtn'));
  assert.ok(js.includes('https://accounts.google.com/o/oauth2/v2/auth'));
  assert.ok(js.includes('openid email profile'));
  assert.ok(js.includes('state=login'));
  assert.ok(js.includes('pages/googleCallback.html'));
  assert.ok(js.includes('GOOGLE_CLIENT_ID'));
  assert.match(
    CSS,
    /\.auth-registro \.google-login-btn \.google-wordmark\s*\{[^}]*height:\s*25px;/
  );
});

test('la landing tiene Creá una cuenta con Google debajo de Creá una cuenta', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const js = leerJs('googleLanding.js');

  assert.ok(html.includes('id="googleLandingBtn"'));
  assert.ok(html.includes('Creá una cuenta con'));
  assert.ok(html.includes('class="google-wordmark"'));
  assert.ok(html.includes('src="imagenes/google-logo.svg"'));
  assert.ok(
    html.indexOf('class="boton"') < html.indexOf('id="googleLandingBtn"'),
    'el botón de Google va debajo de Creá una cuenta'
  );
  assert.ok(html.includes('src="JS/googleLanding.js'));
  assert.ok(html.includes('src="JS/config.js"'));
  assert.ok(js.includes('googleLandingBtn'));
  assert.ok(js.includes('https://accounts.google.com/o/oauth2/v2/auth'));
  assert.ok(js.includes('openid email profile'));
  assert.ok(js.includes('state=login'));
  assert.ok(js.includes('pages/googleCallback.html'));
  assert.ok(js.includes('GOOGLE_CLIENT_ID'));
  assert.match(
    CSS,
    /\.landing-google-btn \.google-wordmark\s*\{[^}]*height:\s*27px;/
  );
});

test('el error de Google se muestra en la página de error de login', () => {
  const js = leerJs('errorIniciarSesion.js');
  assert.ok(js.includes('urlParams.get("error")'));
  assert.ok(js.includes('errorDisplay.textContent = errorParam'));
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
