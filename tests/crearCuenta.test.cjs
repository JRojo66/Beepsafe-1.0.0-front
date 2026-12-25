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
  CLAVE_BORRADOR_REGISTRO, DURACION_BORRADOR_REGISTRO_MS,
  guardarBorradorRegistro, restaurarBorradorRegistro, limpiarBorradorRegistro,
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
    iconoMasculino: crearNodo({
      tagName: 'INPUT',
      type: 'checkbox',
      checked: false,
    }),
    iconoFemenino: crearNodo({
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
  const datosLocales = new Map(
    Object.entries(opciones.localStorageInicial || {})
  );
  const localStorage = {
    getItem: (clave) =>
      datosLocales.has(String(clave)) ? datosLocales.get(String(clave)) : null,
    setItem: (clave, valor) => {
      datosLocales.set(String(clave), String(valor));
    },
    removeItem: (clave) => {
      datosLocales.delete(String(clave));
    },
    clear: () => datosLocales.clear(),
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
    localStorage,
    URLSearchParams,
    fetch: async (url, init) => {
      fetchLog.push({ url: String(url), init });
      return fetchImpl(String(url), init);
    },
    console: { error: () => {}, warn: () => {}, log: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(FUENTE + EXPORTS, ctx, { filename: 'crearCuenta.js' });
  return {
    ctx,
    ctxTest: ctx.__test,
    nodos,
    window,
    fetchLog,
    localStorage,
    datosLocales,
  };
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

await testAsync('al cargar con borrador precarga campos, checkboxes y habilita el botón', async () => {
  const clave = 'beepsafe_borrador_registro';
  const guardadoEn = Date.now() - 1000;
  const t = crearContexto({
    localStorageInicial: {
      [clave]: JSON.stringify({
        name: 'Ana',
        email: 'ana@test.com',
        phone: '1134567890',
        password: 'secreta',
        password2: 'secreta',
        aceptaTerminos: true,
        aceptaPrivacidad: true,
        guardadoEn,
      }),
    },
  });

  assert.equal(t.nodos.name.value, 'Ana');
  assert.equal(t.nodos.email.value, 'ana@test.com');
  assert.equal(t.nodos.phone.value, '1134567890');
  assert.equal(t.nodos.password.value, '');
  assert.equal(t.nodos.password2.value, '');
  assert.equal(t.nodos.aceptaTerminos.checked, true);
  assert.equal(t.nodos.aceptaPrivacidad.checked, true);
  assert.equal(t.nodos.botonRegistrar.disabled, false);
  assert.ok(!t.nodos.botonRegistrar.classList.contains('boton-deshabilitado'));
  const guardado = JSON.parse(t.localStorage.getItem(clave));
  assert.equal(guardado.name, 'Ana');
  assert.equal(guardado.email, 'ana@test.com');
  assert.equal(guardado.phone, '1134567890');
  assert.equal(guardado.aceptaTerminos, true);
  assert.equal(guardado.aceptaPrivacidad, true);
  assert.equal(guardado.guardadoEn, guardadoEn);
  assert.ok(!Object.prototype.hasOwnProperty.call(guardado, 'password'));
  assert.ok(!Object.prototype.hasOwnProperty.call(guardado, 'password2'));
});

await testAsync('al escribir o cambiar los campos se guarda el borrador en localStorage', async () => {
  const clave = 'beepsafe_borrador_registro';
  const t = crearContexto();

  assert.ok(/localStorage/.test(FUENTE));
  assert.ok(!/sessionStorage/.test(FUENTE));
  assert.ok(
    FUENTE.includes('const CAMPOS_BORRADOR_TEXTO = ["name", "email", "phone"];')
  );
  assert.equal(t.ctxTest.CLAVE_BORRADOR_REGISTRO, clave);
  assert.equal(t.ctxTest.DURACION_BORRADOR_REGISTRO_MS, 10 * 60 * 1000);

  t.nodos.name.value = 'Ana';
  await t.nodos.name.disparar('input');
  t.nodos.email.value = 'ana@test.com';
  await t.nodos.email.disparar('change');
  t.nodos.phone.value = '1134567890';
  await t.nodos.phone.disparar('input');
  t.nodos.password.value = 'secreta';
  await t.nodos.password.disparar('input');
  t.nodos.password2.value = 'secreta';
  await t.nodos.password2.disparar('input');
  t.nodos.aceptaTerminos.checked = true;
  await t.nodos.aceptaTerminos.disparar('change');
  t.nodos.aceptaPrivacidad.checked = true;
  await t.nodos.aceptaPrivacidad.disparar('change');

  const raw = t.localStorage.getItem(clave);
  assert.ok(raw);
  const borrador = JSON.parse(raw);
  assert.equal(borrador.name, 'Ana');
  assert.equal(borrador.email, 'ana@test.com');
  assert.equal(borrador.phone, '1134567890');
  assert.ok(!Object.prototype.hasOwnProperty.call(borrador, 'password'));
  assert.ok(!Object.prototype.hasOwnProperty.call(borrador, 'password2'));
  assert.equal(borrador.aceptaTerminos, true);
  assert.equal(borrador.aceptaPrivacidad, true);
  assert.equal(typeof borrador.guardadoEn, 'number');
  assert.ok(Date.now() - borrador.guardadoEn < 60000);
  assert.equal(t.nodos.botonRegistrar.disabled, false);
});

await testAsync('un borrador de más de 10 minutos se descarta y no restaura contraseñas', async () => {
  const clave = 'beepsafe_borrador_registro';
  const guardadoEn = Date.now() - (10 * 60 * 1000 + 60000);
  const t = crearContexto({
    localStorageInicial: {
      [clave]: JSON.stringify({
        name: 'Viejo',
        email: 'viejo@test.com',
        phone: '1134567890',
        password: 'vieja',
        password2: 'vieja',
        aceptaTerminos: true,
        aceptaPrivacidad: true,
        guardadoEn,
      }),
    },
  });

  assert.equal(t.nodos.name.value, '');
  assert.equal(t.nodos.email.value, '');
  assert.equal(t.nodos.phone.value, '');
  assert.equal(t.nodos.password.value, '');
  assert.equal(t.nodos.password2.value, '');
  assert.equal(t.nodos.aceptaTerminos.checked, false);
  assert.equal(t.nodos.aceptaPrivacidad.checked, false);
  assert.equal(t.nodos.botonRegistrar.disabled, true);
  assert.ok(t.nodos.botonRegistrar.classList.contains('boton-deshabilitado'));
  assert.equal(t.localStorage.getItem(clave), null);
});

await testAsync('el registro exitoso limpia el borrador de localStorage', async () => {
  const clave = 'beepsafe_borrador_registro';
  const t = crearContexto({
    fetch: async () => respuestaOk({ payload: 'ok' }),
  });
  completarFormulario(t);
  await t.nodos.name.disparar('input');
  await cambiarCheckbox(t.nodos.aceptaTerminos, true);
  await cambiarCheckbox(t.nodos.aceptaPrivacidad, true);
  assert.ok(t.localStorage.getItem(clave));

  await t.nodos.registroForm.disparar('submit', eventoSubmit());

  assert.equal(t.localStorage.getItem(clave), null);
  assert.equal(t.window.location.href, 'cuentaCreadaExitosamente.html');
});

test('crearCuenta.html muestra la pregunta del ícono con dos checkboxes', () => {
  const html = fs.readFileSync(RUTA_HTML, 'utf8');
  assert.ok(html.includes('¿Cómo querés que se vea tu ícono?'));
  assert.ok(html.includes('id="iconoMasculino"'));
  assert.ok(html.includes('id="iconoFemenino"'));
  assert.ok(html.includes('Masculino'));
  assert.ok(html.includes('Femenino'));
  const css = fs.readFileSync(RUTA_CSS, 'utf8');
  assert.match(css, /\.icono-sexo-opciones\s*\{/);
});

await testAsync('los checkboxes del ícono son excluyentes y viajan en el registro', async () => {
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

  await cambiarCheckbox(t.nodos.iconoMasculino, true);
  assert.equal(t.nodos.iconoMasculino.checked, true);
  assert.equal(t.nodos.iconoFemenino.checked, false);

  await cambiarCheckbox(t.nodos.iconoFemenino, true);
  assert.equal(t.nodos.iconoFemenino.checked, true);
  assert.equal(t.nodos.iconoMasculino.checked, false);

  await t.nodos.registroForm.disparar('submit', eventoSubmit());

  const body = JSON.parse(post.init.body);
  assert.equal(body.iconoSexo, 'femenino');
  assert.equal(t.window.location.href, 'cuentaCreadaExitosamente.html');
});

await testAsync('el borrador guarda y restaura la elección del ícono', async () => {
  const t = crearContexto();
  await cambiarCheckbox(t.nodos.iconoMasculino, true);
  t.nodos.name.value = 'Ana';
  await t.nodos.name.disparar('input');
  const guardado = JSON.parse(t.localStorage.getItem('beepsafe_borrador_registro'));
  assert.equal(guardado.iconoMasculino, true);
  assert.equal(guardado.iconoFemenino, false);

  const t2 = crearContexto({
    localStorageInicial: {
      beepsafe_borrador_registro: t.localStorage.getItem('beepsafe_borrador_registro'),
    },
  });
  assert.equal(t2.nodos.iconoMasculino.checked, true);
  assert.equal(t2.nodos.iconoFemenino.checked, false);
});
}

tests().finally(() => {
  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
});
