const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RUTA_SCRIPT = path.join(__dirname, '..', 'JS', 'crearCuenta.js');
const RUTA_HTML = path.join(__dirname, '..', 'pages', 'crearCuenta.html');
const RUTA_CSS = path.join(__dirname, '..', 'styles', 'styles.css');
const FUENTE = fs.readFileSync(RUTA_SCRIPT, 'utf8');
const EXPORTS = `;globalThis.__test = {
  actualizarEstadoBotonRegistrar, isValidEmail, isValidLocalPhone,
};`;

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

async function testAsync(nombre, fn) {
  total += 1;
  try {
    await fn();
    pasados += 1;
    console.log(`  ok ${total} - ${nombre}`);
  } catch (err) {
    console.error(`  FAIL ${total} - ${nombre}`);
    console.error(`    ${err.message}`);
    process.exitCode = 1;
  }
}

function crearNodo(extra = {}) {
  const clases = new Set();
  const nodo = {
    textContent: '',
    value: '',
    checked: false,
    disabled: false,
    hidden: false,
    hijos: [],
    atributos: {},
    listeners: {},
    addEventListener(tipo, fn) {
      (this.listeners[tipo] ||= []).push(fn);
    },
    setAttribute(nombre, valor) {
      this.atributos[nombre] = String(valor);
    },
    getAttribute(nombre) {
      return this.atributos[nombre] ?? null;
    },
    classList: {
      add: (...cs) => cs.forEach((c) => clases.add(c)),
      remove: (...cs) => cs.forEach((c) => clases.delete(c)),
      contains: (c) => clases.has(c),
    },
    disparar(tipo, evento) {
      return Promise.all(
        (this.listeners[tipo] || []).map((fn) => fn(evento))
      );
    },
  };
  let nombreClase = '';
  Object.defineProperty(nodo, 'className', {
    get: () => nombreClase,
    set: (valor) => {
      nombreClase = String(valor);
      clases.clear();
      nombreClase
        .split(/\s+/)
        .filter(Boolean)
        .forEach((clase) => clases.add(clase));
    },
  });
  return Object.assign(nodo, extra);
}

function crearContexto(opciones = {}) {
  const nodos = {
    registroForm: crearNodo({ tagName: 'FORM' }),
    name: crearNodo({ tagName: 'INPUT', value: '' }),
    email: crearNodo({ tagName: 'INPUT', value: '' }),
    phone: crearNodo({ tagName: 'INPUT', value: '' }),
    password: crearNodo({ tagName: 'INPUT', value: '' }),
    password2: crearNodo({ tagName: 'INPUT', value: '' }),
    nameError: crearNodo(),
    emailError: crearNodo(),
    phoneError: crearNodo(),
    passwordError: crearNodo(),
    password2Error: crearNodo(),
    terminosError: crearNodo(),
    aceptaTerminos: crearNodo({
      tagName: 'INPUT',
      type: 'checkbox',
      checked: false,
    }),
    aceptaPrivacidad: crearNodo({
      tagName: 'INPUT',
      type: 'checkbox',
      checked: false,
    }),
    botonRegistrar: crearNodo({
      tagName: 'BUTTON',
      disabled: true,
      className: 'boton-deshabilitado',
    }),
  };
  const document = {
    getElementById: (id) => nodos[id] || null,
    querySelectorAll: () => [],
  };
  const window = {
    location: {
      search: '',
      href: '',
    },
  };
  const fetchLog = [];
  const fetchImpl =
    opciones.fetch ||
    (async () => ({
      ok: true,
      status: 200,
      json: async () => ({ payload: 'ok' }),
    }));
  const ctx = {
    ROOT_URL: 'http://back.test',
    window,
    document,
    URLSearchParams,
    fetch: async (url, init) => {
      fetchLog.push({ url: String(url), init });
      return fetchImpl(String(url), init);
    },
    console: { error: () => {}, warn: () => {}, log: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(FUENTE + EXPORTS, ctx, { filename: 'crearCuenta.js' });
  return { ctx, ctxTest: ctx.__test, nodos, window, fetchLog };
}

function completarFormulario(t) {
  t.nodos.name.value = 'Ana';
  t.nodos.email.value = 'ana@test.com';
  t.nodos.phone.value = '1134567890';
  t.nodos.password.value = 'secreta';
  t.nodos.password2.value = 'secreta';
}

async function cambiarCheckbox(nodo, checked) {
  nodo.checked = checked;
  await nodo.disparar('change');
}

function eventoSubmit() {
  return { preventDefault() {} };
}

function respuestaOk(json) {
  return { ok: true, status: 200, json: async () => json };
}

async function tests() {
test('crearCuenta.html declara checkboxes obligatorios con links y botón inicial deshabilitado', () => {
  const html = fs.readFileSync(RUTA_HTML, 'utf8');
  assert.ok(html.includes('id="aceptaTerminos"'));
  assert.ok(html.includes('id="aceptaPrivacidad"'));
  assert.ok(html.includes('class="checkbox-label"'));
  assert.ok(html.includes('class="checkbox-input"'));
  assert.ok(
    html.includes(
      'href="../pages/terminos.html" target="_blank" rel="noopener"'
    )
  );
  assert.ok(
    html.includes(
      'href="../pages/privacidad.html" target="_blank" rel="noopener"'
    )
  );
  assert.ok(html.includes('Acepto los Términos y Condiciones'));
  assert.ok(html.includes('Acepto la Política de Privacidad'));
  assert.ok(/id="aceptaTerminos"[^>]*\brequired\b/.test(html));
  assert.ok(/id="aceptaPrivacidad"[^>]*\brequired\b/.test(html));
  assert.ok(!/id="aceptaTerminos"[^>]*\bchecked\b/.test(html));
  assert.ok(!/id="aceptaPrivacidad"[^>]*\bchecked\b/.test(html));
  assert.ok(html.includes('id="botonRegistrar"'));
  assert.ok(html.includes('class="boton-deshabilitado"'));
  assert.ok(html.includes('disabled>Crear Cuenta</button>'));

  const css = fs.readFileSync(RUTA_CSS, 'utf8');
  assert.match(css, /\.checkbox-label\s*\{/);
  assert.match(css, /\.checkbox-input\s*\{/);
  assert.match(css, /\.boton-deshabilitado/);
  assert.match(css, /opacity:\s*0\.5;/);
  assert.match(css, /cursor:\s*not-allowed;/);
});

await testAsync('el botón arranca deshabilitado y sigue a ambos checkboxes', async () => {
  const t = crearContexto();
  const boton = t.nodos.botonRegistrar;

  assert.equal(t.nodos.aceptaTerminos.checked, false);
  assert.equal(t.nodos.aceptaPrivacidad.checked, false);
  assert.equal(boton.disabled, true);
  assert.ok(boton.classList.contains('boton-deshabilitado'));

  await cambiarCheckbox(t.nodos.aceptaTerminos, true);
  assert.equal(boton.disabled, true);
  assert.ok(boton.classList.contains('boton-deshabilitado'));

  await cambiarCheckbox(t.nodos.aceptaPrivacidad, true);
  assert.equal(boton.disabled, false);
  assert.ok(!boton.classList.contains('boton-deshabilitado'));

  await cambiarCheckbox(t.nodos.aceptaPrivacidad, false);
  assert.equal(boton.disabled, true);
  assert.ok(boton.classList.contains('boton-deshabilitado'));

  await cambiarCheckbox(t.nodos.aceptaPrivacidad, true);
  await cambiarCheckbox(t.nodos.aceptaTerminos, false);
  assert.equal(boton.disabled, true);
  assert.ok(boton.classList.contains('boton-deshabilitado'));

  await cambiarCheckbox(t.nodos.aceptaTerminos, true);
  assert.equal(boton.disabled, false);
  assert.ok(!boton.classList.contains('boton-deshabilitado'));
});

await testAsync('el submit no envía si faltan los términos o la privacidad', async () => {
  const t = crearContexto();
  completarFormulario(t);

  await t.nodos.registroForm.disparar('submit', eventoSubmit());

  assert.equal(t.fetchLog.length, 0);
  assert.ok(
    t.nodos.terminosError.textContent.includes(
      'Debés aceptar los Términos y Condiciones y la Política de Privacidad.'
    )
  );
});

await testAsync('el submit de registro envía aceptaTerminos true y redirige al éxito', async () => {
  let post = null;
  const t = crearContexto({
    fetch: async (url, init) => {
      post = { url, init };
      return respuestaOk({ payload: 'ok' });
    },
  });
  completarFormulario(t);
  await cambiarCheckbox(t.nodos.aceptaTerminos, true);
  await cambiarCheckbox(t.nodos.aceptaPrivacidad, true);

  await t.nodos.registroForm.disparar('submit', eventoSubmit());

  assert.ok(post);
  assert.equal(post.url, 'http://back.test/api/sessions/register');
  assert.equal(post.init.method, 'POST');
  assert.deepEqual(JSON.parse(post.init.body), {
    name: 'Ana',
    email: 'ana@test.com',
    phone: '1134567890',
    password: 'secreta',
    aceptaTerminos: true,
  });
  assert.equal(t.window.location.href, 'cuentaCreadaExitosamente.html');
});

await testAsync('un error de términos del back se muestra en el error existente', async () => {
  const mensaje = 'Debés aceptar los Términos y Condiciones.';
  const t = crearContexto({
    fetch: async () => ({
      ok: false,
      status: 400,
      json: async () => ({ payload: mensaje }),
    }),
  });
  completarFormulario(t);
  await cambiarCheckbox(t.nodos.aceptaTerminos, true);
  await cambiarCheckbox(t.nodos.aceptaPrivacidad, true);

  await t.nodos.registroForm.disparar('submit', eventoSubmit());

  assert.equal(
    t.window.location.href,
    `errorCrearCuenta.html?error=${encodeURIComponent(mensaje)}`
  );
});
}

tests().finally(() => {
  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
});
