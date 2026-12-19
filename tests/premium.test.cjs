const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RUTA_SCRIPT = path.join(__dirname, '..', 'JS', 'premium.js');
const FUENTE = fs.readFileSync(RUTA_SCRIPT, 'utf8');
const EXPORTS = `;globalThis.__test = {
  MERCADO_PAGO_LINK, PRECIO_PREMIUM_ARS, mostrarPrecioPremium,
  cargarPlanPremium, cargarPagosPremium,
  registrarPagoPremium, activarPremium, inicializarPremium,
  abrirPagoPremium, cargarDatosCuentaPremium, guardarDatosCuenta,
  cambiarPasswordPremium, cargarUsuariosAdminPremium,
  buscarUsuariosAdminPremium, cambiarPlanUsuarioAdmin,
  inicializarModalEliminarUsuario,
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
    hidden: false,
    disabled: false,
    href: '',
    scope: '',
    style: {},
    hijos: [],
    atributos: {},
    listeners: {},
    _html: '',
    addEventListener(tipo, fn) {
      (this.listeners[tipo] ||= []).push(fn);
    },
    appendChild(hijo) {
      this.hijos.push(hijo);
      return hijo;
    },
    setAttribute(nombre, valor) {
      this.atributos[nombre] = String(valor);
    },
    getAttribute(nombre) {
      return this.atributos[nombre] ?? null;
    },
    get innerHTML() {
      return this._html;
    },
    set innerHTML(valor) {
      this._html = String(valor);
      if (this._html === '') this.hijos = [];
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
    estadoPremium: crearNodo(),
    planActualPremium: crearNodo(),
    vencimientoPremium: crearNodo(),
    precioPremium: crearNodo(),
    tablaLimitesPremium: crearNodo({ tagName: 'TBODY' }),
    botonPasarPremium: crearNodo({ tagName: 'BUTTON' }),
    botonYaTransferi: crearNodo({ tagName: 'BUTTON' }),
    mensajePagoPremium: crearNodo(),
    seccionAdminPremium: crearNodo({ hidden: true }),
    listaPagosPremium: crearNodo({ tagName: 'UL' }),
    estadoAdminPremium: crearNodo(),
    cuentaNombre: crearNodo({ tagName: 'INPUT', value: '' }),
    cuentaApellido: crearNodo({ tagName: 'INPUT', value: '' }),
    cuentaEmail: crearNodo({ tagName: 'INPUT', value: '' }),
    cuentaTelefono: crearNodo({ tagName: 'INPUT', value: '' }),
    formDatosCuenta: crearNodo({ tagName: 'FORM' }),
    botonGuardarDatos: crearNodo({ tagName: 'BUTTON' }),
    mensajeDatosCuenta: crearNodo(),
    passwordActual: crearNodo({ tagName: 'INPUT', value: '' }),
    passwordNueva: crearNodo({ tagName: 'INPUT', value: '' }),
    passwordNueva2: crearNodo({ tagName: 'INPUT', value: '' }),
    buscarUsuariosAdmin: crearNodo({ tagName: 'INPUT', value: '' }),
    botonBuscarUsuariosAdmin: crearNodo({ tagName: 'BUTTON' }),
    listaUsuariosAdmin: crearNodo({ tagName: 'UL' }),
    estadoUsuariosAdmin: crearNodo(),
    modalEliminarUsuario: crearNodo({ className: 'modal hidden' }),
    mensajeModalEliminarUsuario: crearNodo(),
    botonCerrarModalEliminarUsuario: crearNodo({ tagName: 'BUTTON' }),
    botonCancelarEliminarUsuario: crearNodo({ tagName: 'BUTTON' }),
    botonConfirmarEliminarUsuario: crearNodo({ tagName: 'BUTTON' }),
    formPassword: crearNodo({ tagName: 'FORM' }),
    botonCambiarPassword: crearNodo({ tagName: 'BUTTON' }),
    mensajePassword: crearNodo(),
  };
  const documentListeners = {};
  const document = {
    getElementById: (id) => nodos[id] || null,
    createElement: (tag) => crearNodo({ tagName: String(tag).toUpperCase() }),
    addEventListener(tipo, fn) {
      (documentListeners[tipo] ||= []).push(fn);
    },
    body: crearNodo(),
  };
  const window = {
    addEventListener() {},
    open: (...args) => {
      window.abiertas.push(args);
      return null;
    },
    abiertas: [],
  };
  const fetchLog = [];
  const fetchImpl =
    opciones.fetch ||
    (async () => {
      throw new Error('fetch no configurado');
    });
  const ctx = {
    ROOT_URL: 'http://back.test',
    window,
    document,
    localStorage: {
      getItem: (clave) =>
        clave === 'token' ? opciones.token ?? 'tok-plan' : null,
    },
    fetch: async (url, init) => {
      fetchLog.push({ url: String(url), init });
      return fetchImpl(String(url), init);
    },
    Intl,
    console: { error: () => {}, warn: () => {}, log: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(FUENTE + EXPORTS, ctx, { filename: 'premium.js' });
  const dispararDocumento = async (tipo, evento) => {
    for (const fn of documentListeners[tipo] || []) await fn(evento);
  };
  return {
    ctx,
    ctxTest: ctx.__test,
    nodos,
    window,
    fetchLog,
    documentListeners,
    dispararDocumento,
  };
}

function respuestaOk(json) {
  return { ok: true, status: 200, json: async () => json };
}

function buscarPorClase(nodo, clase) {
  if (!nodo) return null;
  if (nodo.classList && nodo.classList.contains(clase)) return nodo;
  for (const hijo of nodo.hijos || []) {
    const encontrado = buscarPorClase(hijo, clase);
    if (encontrado) return encontrado;
  }
  return null;
}

function textosDe(nodo) {
  const textos = [];
  (function recorrer(actual) {
    if (!actual) return;
    if (typeof actual.textContent === 'string' && actual.textContent !== '') {
      textos.push(actual.textContent);
    }
    for (const hijo of actual.hijos || []) recorrer(hijo);
  })(nodo);
  return textos;
}

function planFree() {
  return {
    plan: 'free',
    vigenteHasta: null,
    limites: {
      grupos: 1,
      contactos: 3,
      mensajesMes: 30,
      fotos: 0,
      historialDias: 30,
    },
    uso: { grupos: 1, contactos: 2, mensajesMes: 4, fotos: 0 },
    historialDias: 30,
    esAdmin: false,
  };
}

async function tests() {
test('premium.html declara plan, límites, aviso y pago', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  assert.ok(html.includes('id="planActualPremium"'));
  assert.ok(html.includes('id="tablaLimitesPremium"'));
  assert.ok(html.includes('<th scope="col">Gratis</th>'));
  assert.ok(html.includes('<th scope="col">Premium</th>'));
  assert.ok(!html.includes('<th scope="col">Recurso</th>'));
  assert.ok(html.includes('El alta puede demorar hasta 24 hs.'));
  assert.ok(html.includes('id="precioPremium"'));
  assert.ok(html.includes('id="botonPasarPremium"'));
  assert.ok(html.includes('id="botonYaTransferi"'));
  assert.ok(html.includes('id="seccionAdminPremium"'));
  assert.ok(html.includes('id="buscarUsuariosAdmin"'));
  assert.ok(html.includes('id="botonBuscarUsuariosAdmin"'));
  assert.ok(html.includes('id="listaUsuariosAdmin"'));
  assert.ok(html.includes('id="estadoUsuariosAdmin"'));
  assert.ok(
    html.includes('placeholder="Buscar por nombre, email o teléfono"')
  );
  assert.ok(html.includes('id="formDatosCuenta"'));
  assert.ok(html.includes('id="cuentaNombre"'));
  assert.ok(html.includes('id="cuentaApellido"'));
  assert.ok(html.includes('id="cuentaEmail"'));
  assert.ok(html.includes('id="cuentaTelefono"'));
  assert.ok(html.includes('id="formPassword"'));
  assert.ok(html.includes('id="passwordActual"'));
  assert.ok(html.includes('id="passwordNueva"'));
  assert.ok(html.includes('<title>Mi Cuenta</title>'));
  assert.ok(html.includes('<div class="opciones">Mi Cuenta</div>'));
  assert.ok(html.includes('../JS/premium.js'));
});

test('el precio muestra solo pesos por mes', () => {
  const t = crearContexto();
  t.ctxTest.mostrarPrecioPremium();
  assert.equal(t.nodos.precioPremium.textContent, '$4.999 por mes');
  assert.ok(!t.nodos.precioPremium.textContent.includes('u$s'));
  assert.equal(t.ctxTest.PRECIO_PREMIUM_ARS, 4999);
});

test('Mi Cuenta queda como última entrada del menú de Perfil', () => {
  const perfil = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'perfil.html'),
    'utf8'
  );
  const enlaces = [...perfil.matchAll(/<a href="([^"]+)" class="perfil">/g)].map(
    (coincidencia) => coincidencia[1]
  );
  assert.equal(enlaces[enlaces.length - 1], '../pages/premium.html');
  assert.ok(perfil.includes('<div class="opciones">Mi Cuenta</div>'));
  assert.ok(!perfil.includes('Mi Plan'));
  const actividad = perfil.indexOf('Actividad Grupos');
  const miCuenta = perfil.indexOf('Mi Cuenta');
  assert.ok(actividad > -1 && miCuenta > actividad);
  assert.ok(perfil.includes('Mi Historial'));

  const bloque = perfil.match(
    /<a href="\.\.\/pages\/premium\.html" class="perfil">([\s\S]*?)<\/a>/
  );
  assert.ok(bloque, 'falta el enlace de Mi Cuenta');
  assert.ok(bloque[1].includes('class="containerPerfil"'));
  assert.ok(bloque[1].includes('class="opciones"'));
  assert.ok(bloque[1].includes('<div>></div>'));
  const css = fs.readFileSync(
    path.join(__dirname, '..', 'styles', 'styles.css'),
    'utf8'
  );
  assert.match(
    css,
    /\.container-desplegable > \.perfil > \.containerPerfil > img\s*\{[^}]*width:\s*44px;[^}]*height:\s*44px;[^}]*object-fit:\s*contain;/
  );
});

await testAsync('el formulario de datos precarga y guarda solo los cambios', async () => {
  let patch = null;
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.endsWith('/api/users/me') && (!init || !init.method || init.method === 'GET')) {
        return respuestaOk({
          userJWT: {
            name: 'Ana',
            lastName: 'Perez',
            email: 'ana@test.com',
            phone: '+5491151227864',
          },
        });
      }
      if (url.endsWith('/api/users/me') && init.method === 'PATCH') {
        patch = { url, init };
        return respuestaOk({
          name: 'Ana Nueva',
          lastName: 'Perez',
          email: 'ana@test.com',
          phone: '+5491151227864',
        });
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });

  await t.ctxTest.cargarDatosCuentaPremium();
  assert.equal(t.nodos.cuentaNombre.value, 'Ana');
  assert.equal(t.nodos.cuentaApellido.value, 'Perez');
  assert.equal(t.nodos.cuentaEmail.value, 'ana@test.com');
  assert.equal(t.nodos.cuentaTelefono.value, '+5491151227864');

  t.nodos.cuentaNombre.value = 'Ana Nueva';
  await t.ctxTest.guardarDatosCuenta({ preventDefault() {} });

  assert.ok(patch);
  assert.equal(patch.url, 'http://back.test/api/users/me');
  assert.equal(patch.init.method, 'PATCH');
  assert.equal(patch.init.headers.Authorization, 'Bearer tok-plan');
  assert.deepEqual(JSON.parse(patch.init.body), { name: 'Ana Nueva' });
  assert.equal(t.nodos.mensajeDatosCuenta.textContent, 'Datos actualizados.');
});

await testAsync('un 409 al guardar datos muestra el error inline', async () => {
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.endsWith('/api/users/me') && (!init || !init.method || init.method === 'GET')) {
        return respuestaOk({
          userJWT: {
            name: 'Ana',
            lastName: 'Perez',
            email: 'ana@test.com',
            phone: '+5491151227864',
          },
        });
      }
      if (url.endsWith('/api/users/me') && init.method === 'PATCH') {
        return {
          ok: false,
          status: 409,
          json: async () => ({
            error: 'Ese nombre de usuario ya está en uso',
          }),
        };
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });

  await t.ctxTest.cargarDatosCuentaPremium();
  t.nodos.cuentaNombre.value = 'Nombre repetido';
  await t.ctxTest.guardarDatosCuenta({ preventDefault() {} });

  assert.equal(
    t.nodos.mensajeDatosCuenta.textContent,
    'Ese nombre de usuario ya está en uso'
  );
});

await testAsync('cambiar contraseña hace PATCH con actual y nueva', async () => {
  let patch = null;
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.endsWith('/api/users/me/password') && init.method === 'PATCH') {
        patch = { url, init };
        return respuestaOk({ message: 'Contraseña actualizada' });
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });

  t.nodos.passwordActual.value = 'Actual123';
  t.nodos.passwordNueva.value = 'Nueva1234';
  t.nodos.passwordNueva2 = { value: 'Nueva1234' };
  await t.ctxTest.cambiarPasswordPremium({ preventDefault() {} });

  assert.ok(patch);
  assert.equal(patch.url, 'http://back.test/api/users/me/password');
  assert.equal(patch.init.method, 'PATCH');
  assert.equal(patch.init.headers.Authorization, 'Bearer tok-plan');
  assert.deepEqual(JSON.parse(patch.init.body), {
    actual: 'Actual123',
    nueva: 'Nueva1234',
  });
  assert.equal(t.nodos.mensajePassword.textContent, 'Contraseña actualizada');
  assert.equal(t.nodos.passwordActual.value, '');
  assert.equal(t.nodos.passwordNueva.value, '');
});

await testAsync('admin carga y busca usuarios con q', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios/plan')) return respuestaOk({});
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana Perez',
              email: 'ana@test.com',
              phone: '+5491151227864',
              plan: 'premium',
            },
            {
              id: 'u2',
              usuario: 'Beto',
              email: 'beto@test.com',
              plan: 'free',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  const lista = t.nodos.listaUsuariosAdmin;
  const filas = lista.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(filas.length, 2);
  assert.ok(textosDe(filas[0]).includes('Ana Perez'));
  assert.ok(textosDe(filas[0]).includes('ana@test.com'));
  assert.ok(textosDe(filas[0]).includes('Premium'));
  assert.ok(textosDe(filas[1]).includes('Beto'));
  assert.ok(textosDe(filas[1]).includes('Gratis'));
  const switchPremium = buscarPorClase(filas[0], 'premium-switch');
  const switchGratis = buscarPorClase(filas[1], 'premium-switch');
  assert.equal(switchPremium.getAttribute('role'), 'switch');
  assert.equal(switchPremium.getAttribute('aria-checked'), 'true');
  assert.equal(switchPremium.getAttribute('aria-label'), 'Cambiar plan de ana@test.com');
  assert.equal(switchGratis.getAttribute('aria-checked'), 'false');
  assert.equal(
    t.fetchLog.find((l) => l.url.includes('/api/plan/usuarios?')).url,
    'http://back.test/api/plan/usuarios?token=tok-plan&q='
  );

  t.nodos.buscarUsuariosAdmin.value = 'ana';
  await t.ctxTest.buscarUsuariosAdminPremium();
  assert.ok(
    t.fetchLog.some((l) => l.url.endsWith('/api/plan/usuarios?token=tok-plan&q=ana'))
  );
});

await testAsync('admin cambia el plan al opuesto y actualiza la etiqueta', async () => {
  let post = null;
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios/plan') && init.method === 'POST') {
        post = { url, init };
        return respuestaOk({ ok: true, email: 'ana@test.com', plan: 'premium' });
      }
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana',
              email: 'ana@test.com',
              plan: 'free',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const switchPlan = buscarPorClase(fila, 'premium-switch');
  await switchPlan.disparar('click');

  assert.ok(post);
  assert.equal(
    post.url,
    'http://back.test/api/plan/usuarios/plan?token=tok-plan'
  );
  assert.equal(post.init.method, 'POST');
  assert.deepEqual(JSON.parse(post.init.body), {
    email: 'ana@test.com',
    plan: 'premium',
  });
  assert.equal(switchPlan.getAttribute('aria-checked'), 'true');
  assert.ok(textosDe(fila).includes('Premium'));
  assert.equal(t.nodos.estadoUsuariosAdmin.textContent, 'Plan actualizado.');
  assert.equal(switchPlan.disabled, false);
});

await testAsync('el switch se deshabilita mientras el cambio está en vuelo', async () => {
  let resolverCambio = null;
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios/plan') && init.method === 'POST') {
        return new Promise((resolver) => {
          resolverCambio = resolver;
        });
      }
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            { id: 'u1', usuario: 'Ana', email: 'ana@test.com', plan: 'free' },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const switchPlan = buscarPorClase(fila, 'premium-switch');
  const pendiente = switchPlan.disparar('click');
  assert.equal(switchPlan.disabled, true);
  resolverCambio(respuestaOk({ ok: true, plan: 'premium' }));
  await pendiente;

  assert.equal(switchPlan.disabled, false);
  assert.equal(switchPlan.getAttribute('aria-checked'), 'true');
});

await testAsync('admin revierte el switch si el cambio de plan falla', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios/plan') && init.method === 'POST') {
        return {
          ok: false,
          status: 400,
          json: async () => ({ error: 'No autorizado' }),
        };
      }
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana',
              email: 'ana@test.com',
              plan: 'free',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const switchPlan = buscarPorClase(fila, 'premium-switch');
  await switchPlan.disparar('click');

  assert.equal(switchPlan.getAttribute('aria-checked'), 'false');
  assert.ok(textosDe(fila).includes('Gratis'));
  assert.equal(t.nodos.estadoUsuariosAdmin.textContent, 'No autorizado');
  assert.equal(switchPlan.disabled, false);
});

test('premium.html incluye el nav inferior fijo Inicio / Perfil', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  assert.ok(html.includes('class="contenedor-padre2"'));
  assert.ok(html.includes('class="flex-container2"'));
  assert.ok(html.includes('href="../pages/iniciarDetener.html" class="botonInicio"'));
  assert.ok(html.includes('href="../pages/perfil.html" class="enlaceDiv"'));
  assert.ok(html.includes('class="botonPerfil"'));
  const css = fs.readFileSync(
    path.join(__dirname, '..', 'styles', 'styles.css'),
    'utf8'
  );
  assert.match(css, /\.premium-pagina\s*\{[^}]*padding-bottom:\s*130px;/);
  assert.match(
    css,
    /\.contenedor-padre2,\s*\.contenedor-padre3\s*\{[^}]*position:\s*fixed;[^}]*bottom:\s*24px;[^}]*height:\s*76px;/
  );
});

await testAsync('renderiza plan, límites y uso actuales', async () => {
  const t = crearContexto({
    fetch: async () => respuestaOk(planFree()),
  });
  await t.ctxTest.cargarPlanPremium();

  assert.equal(t.nodos.planActualPremium.textContent, 'Free');
  const filas = t.nodos.tablaLimitesPremium.hijos;
  assert.equal(filas.length, 5);
  assert.ok(textosDe(filas[0]).includes('Grupos'));
  assert.ok(textosDe(filas[0]).includes('1'));
  assert.ok(textosDe(filas[1]).includes('Contactos'));
  assert.ok(textosDe(filas[1]).includes('3'));
  assert.ok(textosDe(filas[1]).includes('10'));
  assert.ok(textosDe(filas[2]).includes('Mensajes del mes'));
  assert.ok(textosDe(filas[2]).includes('30'));
  assert.ok(textosDe(filas[2]).includes('200'));
  assert.ok(textosDe(filas[3]).includes('Fotos'));
  assert.ok(textosDe(filas[4]).includes('Historial'));
  assert.ok(textosDe(filas[4]).includes('30 días'));
  assert.equal(
    t.fetchLog[0].url,
    'http://back.test/api/plan?token=tok-plan'
  );
});

await testAsync('en Premium muestra Ilimitado y Completo', async () => {
  const planPremium = {
    plan: 'premium',
    vigenteHasta: null,
    limites: {
      grupos: null,
      contactos: 10,
      mensajesMes: 200,
      fotos: 30,
      historialDias: null,
    },
    uso: { grupos: 3, contactos: 6, mensajesMes: 12, fotos: 5 },
    historialDias: null,
    esAdmin: false,
  };
  const t = crearContexto({
    fetch: async () => respuestaOk(planPremium),
  });
  await t.ctxTest.cargarPlanPremium();

  const filas = t.nodos.tablaLimitesPremium.hijos;
  assert.ok(textosDe(filas[0]).includes('Ilimitados'));
  assert.ok(textosDe(filas[0]).includes('1'));
  assert.ok(textosDe(filas[1]).includes('10'));
  assert.ok(textosDe(filas[1]).includes('10'));
  assert.ok(textosDe(filas[2]).includes('200'));
  assert.ok(textosDe(filas[2]).includes('200'));
  assert.ok(textosDe(filas[4]).includes('Completo'));
});

await testAsync('la sección admin aparece solo con esAdmin y lista pagos', async () => {
  const planAdmin = {
    ...planFree(),
    esAdmin: true,
  };
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/plan/pagos')) {
        return respuestaOk({
          pagos: [
            {
              _id: 'p1',
              usuario: 'Ana',
              email: 'ana@test.com',
              referencia: 'MP-1',
              creadoEn: '2026-05-18T10:00:00.000Z',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  assert.equal(t.nodos.seccionAdminPremium.hidden, false);
  const item = buscarPorClase(t.nodos.listaPagosPremium, 'premium-pago-item');
  assert.ok(item);
  assert.ok(textosDe(item).includes('Ana'));
  assert.ok(textosDe(item).includes('ana@test.com'));
  assert.ok(textosDe(item).includes('Referencia: MP-1'));
});

await testAsync('Ya transferí postea y muestra el mensaje del backend', async () => {
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pago') && init.method === 'POST') {
        return respuestaOk({
          ok: true,
          mensaje: 'El alta puede demorar hasta 24 hs.',
        });
      }
      return respuestaOk(planFree());
    },
  });
  await t.ctxTest.cargarPlanPremium();
  t.nodos.botonYaTransferi.addEventListener('click', t.ctxTest.registrarPagoPremium);
  await t.nodos.botonYaTransferi.disparar('click');

  const post = t.fetchLog.find((llamada) => llamada.url.includes('/pago'));
  assert.ok(post);
  assert.equal(post.init.method, 'POST');
  assert.equal(post.init.headers.Authorization, 'Bearer tok-plan');
  assert.equal(
    t.nodos.mensajePagoPremium.textContent,
    'El alta puede demorar hasta 24 hs.'
  );
});

test('Pasar a Premium abre el link configurado', () => {
  const t = crearContexto();
  t.nodos.botonPasarPremium.addEventListener('click', t.ctxTest.abrirPagoPremium);
  t.nodos.botonPasarPremium.disparar('click');
  assert.equal(t.window.abiertas.length, 1);
  assert.equal(t.window.abiertas[0][0], t.ctxTest.MERCADO_PAGO_LINK);
});

test('premium.html incluye el modal compartido para eliminar usuario', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  assert.ok(html.includes('id="modalEliminarUsuario"'));
  assert.ok(html.includes('class="modal hidden"'));
  assert.ok(html.includes('class="modal-content modal-confirmacion"'));
  assert.ok(html.includes('id="tituloModalEliminarUsuario"'));
  assert.ok(html.includes('>Eliminar usuario</h2>'));
  assert.ok(html.includes('id="mensajeModalEliminarUsuario"'));
  assert.ok(html.includes('id="botonCerrarModalEliminarUsuario"'));
  assert.ok(html.includes('id="botonCancelarEliminarUsuario"'));
  assert.ok(html.includes('id="botonConfirmarEliminarUsuario"'));
});

await testAsync('admin elimina un usuario y saca su fila de la lista', async () => {
  let post = null;
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios/eliminar') && init.method === 'POST') {
        post = { url, init };
        return respuestaOk({ ok: true });
      }
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana',
              email: 'ana@test.com',
              plan: 'premium',
            },
            {
              id: 'u2',
              usuario: 'Beto',
              email: 'beto@test.com',
              plan: 'free',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();
  t.ctxTest.inicializarModalEliminarUsuario();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const acciones = buscarPorClase(fila, 'premium-usuario-acciones');
  const botonEliminar = buscarPorClase(fila, 'premium-boton-eliminar');
  assert.ok(acciones);
  assert.ok(botonEliminar);
  assert.equal(botonEliminar.textContent, 'Eliminar');
  assert.ok(acciones.classList.contains('premium-pago-acciones'));

  await botonEliminar.disparar('click');
  assert.equal(t.nodos.modalEliminarUsuario.classList.contains('hidden'), false);
  assert.equal(
    t.nodos.mensajeModalEliminarUsuario.textContent,
    '\u00bfEliminar a ana@test.com? Esta acci\u00f3n no se puede deshacer.'
  );

  await t.nodos.botonConfirmarEliminarUsuario.disparar('click');

  assert.ok(post);
  assert.equal(
    post.url,
    'http://back.test/api/plan/usuarios/eliminar?token=tok-plan'
  );
  assert.equal(post.init.method, 'POST');
  assert.equal(post.init.headers.Authorization, 'Bearer tok-plan');
  assert.deepEqual(JSON.parse(post.init.body), { email: 'ana@test.com' });
  assert.equal(t.nodos.modalEliminarUsuario.classList.contains('hidden'), true);
  const restantes = t.nodos.listaUsuariosAdmin.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(restantes.length, 1);
  assert.ok(!textosDe(restantes[0]).includes('ana@test.com'));
  assert.ok(textosDe(restantes[0]).includes('beto@test.com'));
  assert.equal(t.nodos.estadoUsuariosAdmin.textContent, 'Usuario eliminado.');
});

await testAsync('admin muestra inline el error del backend al eliminar usuario', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const errorBackend = 'El usuario es creador de grupos.';
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios/eliminar') && init.method === 'POST') {
        return {
          ok: false,
          status: 409,
          json: async () => ({ error: errorBackend }),
        };
      }
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana',
              email: 'ana@test.com',
              plan: 'free',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();
  t.ctxTest.inicializarModalEliminarUsuario();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const botonEliminar = buscarPorClase(fila, 'premium-boton-eliminar');
  await botonEliminar.disparar('click');
  await t.nodos.botonConfirmarEliminarUsuario.disparar('click');

  assert.equal(t.nodos.modalEliminarUsuario.classList.contains('hidden'), true);
  assert.equal(t.nodos.estadoUsuariosAdmin.textContent, errorBackend);
  const filas = t.nodos.listaUsuariosAdmin.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(filas.length, 1);
  assert.ok(textosDe(filas[0]).includes('ana@test.com'));
});

await testAsync('el modal de eliminar cierra sin POST con Cancelar, X, backdrop o Escape', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana',
              email: 'ana@test.com',
              plan: 'free',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();
  t.ctxTest.inicializarModalEliminarUsuario();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const botonEliminar = buscarPorClase(fila, 'premium-boton-eliminar');
  const modal = t.nodos.modalEliminarUsuario;

  await botonEliminar.disparar('click');
  await t.nodos.botonCancelarEliminarUsuario.disparar('click');
  assert.equal(modal.classList.contains('hidden'), true);

  await botonEliminar.disparar('click');
  await t.nodos.botonCerrarModalEliminarUsuario.disparar('click');
  assert.equal(modal.classList.contains('hidden'), true);

  await botonEliminar.disparar('click');
  await modal.disparar('click', { target: modal });
  assert.equal(modal.classList.contains('hidden'), true);

  await botonEliminar.disparar('click');
  await t.dispararDocumento('keydown', { key: 'Escape' });
  assert.equal(modal.classList.contains('hidden'), true);

  assert.ok(
    !t.fetchLog.some((llamada) => llamada.url.includes('/usuarios/eliminar'))
  );
});

}

tests().finally(() => {
  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
});
