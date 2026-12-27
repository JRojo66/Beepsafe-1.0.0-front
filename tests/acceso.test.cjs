const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const PAGES = path.join(__dirname, '..', 'pages');
const CSS = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');

function leer(nombre) {
  return fs.readFileSync(path.join(PAGES, nombre), 'utf8');
}

function reglaCss(selector) {
  const escapado = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const encontrado = CSS.match(new RegExp(`${escapado}\\s*\\{([\\s\\S]*?)\\}`));
  assert.ok(encontrado, `falta la regla ${selector}`);
  return encontrado[1];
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
    console.error(`  FAIL ${total} - ${nombre}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

test('login usa la página de acceso con logo, textos Figma y modal navy', () => {
  const html = leer('iniciarSesion.html');
  assert.ok(html.includes('<body class="auth-pagina auth-login">'));
  assert.ok(html.includes('placeholder="Correo electrónico"'));
  assert.ok(html.includes('placeholder="Contraseña"'));
  assert.ok(html.includes('>Iniciar sesión</span>'));
  assert.ok(html.includes('¿Te olvidaste tu contraseña?'));
  assert.ok(html.includes('id="resetPasswordLink"'));
  assert.ok(html.includes('class="modal-content modal-confirmacion"'));
  assert.ok(html.includes('id="confirm-message" class="modal-texto"'));
  assert.ok(html.includes('class="modal-btn cancelar"'));
  assert.ok(html.includes('class="modal-btn confirmar"'));
  for (const id of ['email', 'password', 'emailError', 'passwordError', 'spinner']) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  assert.ok(html.includes('data-target="password"'));
});

test('registro mantiene términos, ícono y el botón bloqueado que esperan los tests', () => {
  const html = leer('crearCuenta.html');
  assert.ok(html.includes('<body class="auth-pagina auth-registro">'));
  assert.ok(html.includes('id="aceptaTerminos"'));
  assert.ok(html.includes('id="aceptaPrivacidad"'));
  assert.ok(html.includes('id="iconoMasculino"'));
  assert.ok(html.includes('id="iconoFemenino"'));
  assert.ok(html.includes('id="botonRegistrar"'));
  assert.ok(html.includes('disabled>Crear Cuenta</button>'));
  assert.ok(html.includes('¿Cómo querés que se vea tu ícono?'));
});

test('recuperar contraseña carga utils como módulo y conserva el token oculto', () => {
  const html = leer('passwordResetForm.html');
  const js = fs.readFileSync(
    path.join(__dirname, '..', 'JS', 'passwordResetForm.js'),
    'utf8'
  );
  assert.ok(html.includes('<body class="auth-pagina auth-reset">'));
  assert.ok(html.includes('id="resetPasswordForm"'));
  assert.ok(html.includes('id="newPassword"'));
  assert.ok(html.includes('id="token"'));
  assert.ok(html.includes('<script type="module" src="../JS/passwordResetForm.js"></script>'));
  assert.ok(!html.includes('src="../JS/utils.js"'), 'utils.js se importa como módulo');
  assert.ok(js.startsWith('import { showToast, showConfirmOkOnly } from "./utils.js";'));
  assert.ok(html.includes('class="modal-content modal-confirmacion"'));
});

test('resultado y errores usan el logo azul oscuro y conservan sus ids', () => {
  const ok = leer('cuentaCreadaExitosamente.html');
  const errCrear = leer('errorCrearCuenta.html');
  const errLogin = leer('errorIniciarSesion.html');
  for (const html of [ok, errCrear, errLogin]) {
    assert.ok(html.includes('../imagenes/logo beepsafe fondo azul oscuro.png'));
    assert.ok(!html.includes('Logo BeepSafe fondo negro.JPG'));
  }
  assert.ok(ok.includes('class="success-container"'));
  assert.ok(ok.includes('class="login-link"'));
  assert.ok(errCrear.includes('id="errorMessageDisplay"'));
  assert.ok(errLogin.includes('id="errorMessageDisplay"'));
  assert.ok(errCrear.includes('../JS/errorCrearCuenta.js'));
  assert.ok(errLogin.includes('../JS/errorIniciarSesion.js'));
});

test('el CSS de acceso tiene el layout Figma y los estilos de resultado', () => {
  const auth = reglaCss('body.auth-pagina');
  assert.match(auth, /flex-direction:\s*column;/);
  assert.match(auth, /background-color:\s*var\(--color-fondo\);/);
  const logo = reglaCss('.auth-pagina .logo2');
  assert.match(logo, /width:\s*92px;/);
  const form = reglaCss('.auth-pagina .formulario');
  assert.match(form, /width:\s*min\(100% - 48px, 320px\);/);
  assert.match(
    CSS,
    /\.auth-pagina \.campo input\[type="email"\][\s\S]*?\{[\s\S]*?border-bottom:\s*1px solid var\(--color-principal\);/
  );
  const boton = reglaCss('.auth-pagina .iniciarSesion2');
  assert.match(boton, /background-color:\s*var\(--color-principal\);/);
  assert.match(boton, /border-radius:\s*20px;/);
  assert.match(
    CSS,
    /\.cuenta-creada-body \.success-container,\s*\.cuenta-creada-body \.error-container\s*\{[^}]*border-radius:\s*20px;[^}]*background-color:\s*var\(--color-fondo2\);/
  );
  const icono = reglaCss('.cuenta-creada-body .success-icon');
  assert.match(icono, /color:\s*var\(--color-principal\);/);
});

test('el registro entra en una pantalla y se distribuye en el alto', () => {
  assert.match(CSS, /\.auth-pagina \.error-message:empty\s*\{[^}]*display:\s*none;/);
  const campo = reglaCss('.auth-registro .campo');
  assert.match(campo, /margin:\s*0;/);
  const logo = reglaCss('.auth-registro .logo2');
  assert.match(logo, /width:\s*80px;/);
  assert.match(
    CSS,
    /\.auth-registro \.campo input\[type="password"\]\s*\{[^}]*height:\s*38px;/
  );
  const boton = reglaCss('.auth-registro button[type="submit"]');
  assert.match(boton, /min-height:\s*54px;/);
  const form = reglaCss('.auth-registro form');
  assert.match(form, /display:\s*flex;/);
  assert.match(form, /flex:\s*1 1 auto;/);
  const formulario = reglaCss('.auth-registro .formulario');
  assert.match(formulario, /flex:\s*1 1 auto;/);
  assert.match(formulario, /justify-content:\s*space-evenly;/);
});

console.log(`\n${pasados}/${total} tests OK`);
if (pasados !== total) process.exitCode = 1;
