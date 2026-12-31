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
  inicializarModalEliminarUsuario, inicializarModalEliminarGrupo,
  inicializarModalEliminarCuenta, abrirModalEliminarCuenta, confirmarEliminarCuenta,
  inicializarSeccionesAdminPremium, alternarUsuariosAdmin, alternarGruposAdmin,
  cargarGruposAdminPremium, buscarGruposAdminPremium, confirmarEliminarGrupo,
  alternarIconoSexoCuenta, normalizarIconoSexoCuenta,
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
    iconoMasculino: crearNodo({ tagName: 'INPUT', type: 'checkbox', checked: false }),
    iconoFemenino: crearNodo({ tagName: 'INPUT', type: 'checkbox', checked: false }),
    formDatosCuenta: crearNodo({ tagName: 'FORM' }),
    botonGuardarDatos: crearNodo({ tagName: 'BUTTON' }),
    mensajeDatosCuenta: crearNodo(),
    passwordActual: crearNodo({ tagName: 'INPUT', value: '' }),
    passwordNueva: crearNodo({ tagName: 'INPUT', value: '' }),
    passwordNueva2: crearNodo({ tagName: 'INPUT', value: '' }),
    toggleUsuariosAdmin: crearNodo({
      tagName: 'BUTTON',
      atributos: { 'aria-expanded': 'false' },
    }),
    contenidoUsuariosAdmin: crearNodo({ hidden: true }),
    buscarUsuariosAdmin: crearNodo({ tagName: 'INPUT', value: '' }),
    botonBuscarUsuariosAdmin: crearNodo({ tagName: 'BUTTON' }),
    listaUsuariosAdmin: crearNodo({ tagName: 'UL' }),
    estadoUsuariosAdmin: crearNodo(),
    modalEliminarUsuario: crearNodo({ className: 'modal hidden' }),
    mensajeModalEliminarUsuario: crearNodo(),
    botonCerrarModalEliminarUsuario: crearNodo({ tagName: 'BUTTON' }),
    botonCancelarEliminarUsuario: crearNodo({ tagName: 'BUTTON' }),
    botonConfirmarEliminarUsuario: crearNodo({ tagName: 'BUTTON' }),
    toggleGruposAdmin: crearNodo({
      tagName: 'BUTTON',
      atributos: { 'aria-expanded': 'false' },
    }),
    contenidoGruposAdmin: crearNodo({ hidden: true }),
    buscarGruposAdmin: crearNodo({ tagName: 'INPUT', value: '' }),
    botonBuscarGruposAdmin: crearNodo({ tagName: 'BUTTON' }),
    listaGruposAdmin: crearNodo({ tagName: 'UL' }),
    estadoGruposAdmin: crearNodo(),
    modalEliminarGrupo: crearNodo({ className: 'modal hidden' }),
    mensajeModalEliminarGrupo: crearNodo(),
    botonCerrarModalEliminarGrupo: crearNodo({ tagName: 'BUTTON' }),
    botonCancelarEliminarGrupo: crearNodo({ tagName: 'BUTTON' }),
    botonConfirmarEliminarGrupo: crearNodo({ tagName: 'BUTTON' }),
    botonEliminarMiCuenta: crearNodo({ tagName: 'BUTTON' }),
    estadoEliminarCuenta: crearNodo(),
    modalEliminarCuenta: crearNodo({ className: 'modal hidden' }),
    mensajeModalEliminarCuenta: crearNodo(),
    botonCerrarModalEliminarCuenta: crearNodo({ tagName: 'BUTTON' }),
    botonCancelarEliminarCuenta: crearNodo({ tagName: 'BUTTON' }),
    botonConfirmarEliminarCuenta: crearNodo({ tagName: 'BUTTON' }),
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
  const store = new Map([['token', opciones.token ?? 'tok-plan']]);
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
      getItem: (clave) => (store.has(clave) ? store.get(clave) : null),
      setItem: (clave, valor) => {
        store.set(clave, String(valor));
      },
      removeItem: (clave) => {
        store.delete(clave);
      },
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
    store,
    documentListeners,
    dispararDocumento,
  };
}

async function expandirUsuariosAdmin(t) {
  t.ctxTest.inicializarSeccionesAdminPremium();
  await t.nodos.toggleUsuariosAdmin.disparar('click');
}

async function expandirGruposAdmin(t) {
  t.ctxTest.inicializarSeccionesAdminPremium();
  await t.nodos.toggleGruposAdmin.disparar('click');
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
  assert.ok(html.includes('<h1 class="premium-cabecera-titulo">Mi Cuenta</h1>'));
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

test('Mi Cuenta incluye la pregunta del ícono con dos checkboxes', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  assert.ok(html.includes('¿Cómo querés que se vea tu ícono?'));
  assert.ok(html.includes('id="iconoMasculino"'));
  assert.ok(html.includes('id="iconoFemenino"'));
  assert.ok(html.includes('Masculino'));
  assert.ok(html.includes('Femenino'));
});

await testAsync('cambiar el ícono en Mi Cuenta hace PATCH con iconoSexo y actualiza localStorage', async () => {
  let patch = null;
  const t = crearContexto({
    fetch: async (url, init) => {
      if (
        url.endsWith('/api/users/me') &&
        (!init || !init.method || init.method === 'GET')
      ) {
        return respuestaOk({
          name: 'Ana',
          email: 'ana@test.com',
          phone: '+5491151227864',
          iconoSexo: 'masculino',
        });
      }
      if (url.endsWith('/api/users/me') && init.method === 'PATCH') {
        patch = { url, init };
        const cambios = JSON.parse(init.body);
        return respuestaOk({
          name: 'Ana',
          email: 'ana@test.com',
          phone: '+5491151227864',
          iconoSexo: cambios.iconoSexo,
        });
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });

  await t.ctxTest.cargarDatosCuentaPremium();
  assert.equal(t.nodos.iconoMasculino.checked, true);
  assert.equal(t.nodos.iconoFemenino.checked, false);

  t.nodos.iconoFemenino.checked = true;
  t.ctxTest.alternarIconoSexoCuenta(t.nodos.iconoFemenino);
  assert.equal(t.nodos.iconoMasculino.checked, false, 'son excluyentes');

  await t.ctxTest.guardarDatosCuenta({ preventDefault() {} });

  assert.ok(patch);
  assert.equal(patch.url, 'http://back.test/api/users/me');
  assert.equal(patch.init.method, 'PATCH');
  assert.deepEqual(JSON.parse(patch.init.body), { iconoSexo: 'femenino' });
  assert.equal(t.nodos.mensajeDatosCuenta.textContent, 'Datos actualizados.');
  assert.equal(t.store.get('beepsafe_icono_sexo:ana@test.com'), 'femenino');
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
  await expandirUsuariosAdmin(t);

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
  await expandirUsuariosAdmin(t);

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
  await expandirUsuariosAdmin(t);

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
  await expandirUsuariosAdmin(t);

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
  assert.equal(filas.length, 7);
  assert.ok(textosDe(filas[0]).includes('Grupos'));
  assert.ok(textosDe(filas[0]).includes('1'));
  assert.ok(textosDe(filas[1]).includes('Contactos'));
  assert.ok(textosDe(filas[1]).includes('3'));
  assert.ok(textosDe(filas[1]).includes('10'));
  assert.ok(textosDe(filas[2]).includes('Mensajes del mes'));
  assert.ok(textosDe(filas[2]).includes('30'));
  assert.ok(textosDe(filas[2]).includes('200'));
  assert.ok(textosDe(filas[3]).includes('Mensajes de prueba'));
  assert.ok(textosDe(filas[3]).includes('1'));
  assert.ok(textosDe(filas[3]).includes('5'));
  assert.ok(textosDe(filas[4]).includes('Fotos'));
  assert.ok(textosDe(filas[5]).includes('Historial'));
  assert.ok(textosDe(filas[5]).includes('30 días'));
  assert.ok(textosDe(filas[6]).includes('Marketplace'));
  assert.ok(textosDe(filas[6]).includes('No'));
  assert.ok(textosDe(filas[6]).includes('Sí'));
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
  assert.ok(textosDe(filas[3]).includes('Mensajes de prueba'));
  assert.ok(textosDe(filas[3]).includes('5'));
  assert.ok(textosDe(filas[5]).includes('Completo'));
  assert.ok(textosDe(filas[6]).includes('Marketplace'));
  assert.ok(textosDe(filas[6]).includes('Sí'));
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
  await expandirUsuariosAdmin(t);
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
  await expandirUsuariosAdmin(t);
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
  await expandirUsuariosAdmin(t);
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

test('premium.html declara secciones colapsables y modal para eliminar grupo', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  assert.ok(html.includes('id="toggleUsuariosAdmin"'));
  assert.ok(html.includes('aria-expanded="false"'));
  assert.ok(html.includes('aria-controls="contenidoUsuariosAdmin"'));
  assert.ok(
    html.includes(
      'id="contenidoUsuariosAdmin" class="premium-seccion-contenido" hidden'
    )
  );
  assert.ok(html.includes('id="toggleGruposAdmin"'));
  assert.ok(html.includes('aria-controls="contenidoGruposAdmin"'));
  assert.ok(
    html.includes(
      'id="contenidoGruposAdmin" class="premium-seccion-contenido" hidden'
    )
  );
  assert.ok(html.includes('id="buscarGruposAdmin"'));
  assert.ok(html.includes('id="botonBuscarGruposAdmin"'));
  assert.ok(html.includes('id="listaGruposAdmin"'));
  assert.ok(html.includes('id="estadoGruposAdmin"'));
  assert.ok(html.includes('id="modalEliminarGrupo"'));
  assert.ok(html.includes('>Eliminar grupo</h2>'));
  assert.ok(html.includes('id="mensajeModalEliminarGrupo"'));
  assert.ok(html.includes('id="botonCancelarEliminarGrupo"'));
  assert.ok(html.includes('id="botonConfirmarEliminarGrupo"'));
  assert.ok(html.includes('class="premium-seccion-toggle"'));
  assert.ok(html.includes('premium-seccion-chevron'));
});

await testAsync('Usuarios arranca colapsado y se expande cargando la lista', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/usuarios?')) {
        return respuestaOk({
          usuarios: [
            {
              id: 'u1',
              usuario: 'Ana',
              email: 'ana@test.com',
              plan: 'premium',
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  assert.equal(t.nodos.contenidoUsuariosAdmin.hidden, true);
  assert.equal(t.nodos.toggleUsuariosAdmin.getAttribute('aria-expanded'), 'false');
  assert.ok(!t.fetchLog.some((llamada) => llamada.url.includes('/usuarios?')));

  t.ctxTest.inicializarSeccionesAdminPremium();
  await t.nodos.toggleUsuariosAdmin.disparar('click');

  assert.equal(t.nodos.contenidoUsuariosAdmin.hidden, false);
  assert.equal(t.nodos.toggleUsuariosAdmin.getAttribute('aria-expanded'), 'true');
  const getUsuarios = t.fetchLog.find((llamada) =>
    llamada.url.includes('/api/plan/usuarios?')
  );
  assert.ok(getUsuarios);
  assert.equal(
    getUsuarios.url,
    'http://back.test/api/plan/usuarios?token=tok-plan&q='
  );
  assert.ok(
    textosDe(t.nodos.listaUsuariosAdmin.hijos[0]).includes('ana@test.com')
  );

  await t.nodos.toggleUsuariosAdmin.disparar('click');
  assert.equal(t.nodos.contenidoUsuariosAdmin.hidden, true);
  assert.equal(t.nodos.toggleUsuariosAdmin.getAttribute('aria-expanded'), 'false');
});

await testAsync('error 409 al eliminar reabre Usuarios si estaba colapsado', async () => {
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
      if (url.includes('/api/plan/usuarios?')) {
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
  await expandirUsuariosAdmin(t);
  t.ctxTest.inicializarModalEliminarUsuario();

  const fila = t.nodos.listaUsuariosAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const botonEliminar = buscarPorClase(fila, 'premium-boton-eliminar');
  await botonEliminar.disparar('click');
  await t.nodos.toggleUsuariosAdmin.disparar('click');
  assert.equal(t.nodos.contenidoUsuariosAdmin.hidden, true);

  await t.nodos.botonConfirmarEliminarUsuario.disparar('click');

  assert.equal(t.nodos.contenidoUsuariosAdmin.hidden, false);
  assert.equal(t.nodos.toggleUsuariosAdmin.getAttribute('aria-expanded'), 'true');
  assert.equal(t.nodos.estadoUsuariosAdmin.textContent, errorBackend);
  const filas = t.nodos.listaUsuariosAdmin.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(filas.length, 1);
});

await testAsync('Grupos arranca colapsado y carga lista al expandir con buscador', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (url.includes('/api/plan/grupos')) {
        if (url.includes('q=zzz')) return respuestaOk({ grupos: [] });
        return respuestaOk({
          grupos: [
            {
              id: 'g1',
              nombre: 'Equipo Azul',
              owner: '+5491151227864',
              integrantes: 3,
              administradores: 2,
            },
            {
              id: 'g2',
              nombre: 'Familia',
              owner: '+5491151227865',
              integrantes: 1,
              administradores: 1,
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();

  assert.equal(t.nodos.contenidoGruposAdmin.hidden, true);
  assert.equal(t.nodos.toggleGruposAdmin.getAttribute('aria-expanded'), 'false');
  assert.ok(!t.fetchLog.some((llamada) => llamada.url.includes('/plan/grupos')));

  t.ctxTest.inicializarSeccionesAdminPremium();
  await t.nodos.toggleGruposAdmin.disparar('click');

  assert.equal(t.nodos.contenidoGruposAdmin.hidden, false);
  assert.equal(t.nodos.toggleGruposAdmin.getAttribute('aria-expanded'), 'true');
  const getGrupos = t.fetchLog.find((llamada) =>
    llamada.url.includes('/api/plan/grupos?')
  );
  assert.ok(getGrupos);
  assert.equal(
    getGrupos.url,
    'http://back.test/api/plan/grupos?token=tok-plan&q='
  );
  const filas = t.nodos.listaGruposAdmin.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(filas.length, 2);
  assert.ok(textosDe(filas[0]).includes('Equipo Azul'));
  assert.ok(
    textosDe(filas[0]).some((texto) => texto.includes('+5491151227864'))
  );
  assert.ok(
    textosDe(filas[0]).some((texto) => texto.includes('3 integrantes'))
  );
  assert.ok(
    textosDe(filas[0]).some((texto) => texto.includes('2 administradores'))
  );
  assert.ok(buscarPorClase(filas[0], 'premium-boton-eliminar'));

  t.nodos.buscarGruposAdmin.value = 'zzz';
  await t.ctxTest.buscarGruposAdminPremium();
  assert.ok(
    t.fetchLog.some((llamada) =>
      llamada.url.endsWith('/api/plan/grupos?token=tok-plan&q=zzz')
    )
  );
  assert.equal(t.nodos.listaGruposAdmin.hijos.length, 1);
  assert.equal(
    t.nodos.listaGruposAdmin.hijos[0].textContent,
    'No hay grupos para mostrar.'
  );

  await t.nodos.toggleGruposAdmin.disparar('click');
  assert.equal(t.nodos.contenidoGruposAdmin.hidden, true);
  assert.equal(t.nodos.toggleGruposAdmin.getAttribute('aria-expanded'), 'false');
});

await testAsync('Eliminar grupo pide confirmación, hace DELETE y quita la fila', async () => {
  let deleteReq = null;
  const planAdmin = { ...planFree(), esAdmin: true };
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (
        url.includes('/api/plan/grupos/') &&
        init &&
        init.method === 'DELETE'
      ) {
        deleteReq = { url, init };
        return respuestaOk({ ok: true });
      }
      if (url.includes('/api/plan/grupos')) {
        return respuestaOk({
          grupos: [
            {
              id: 'g1',
              nombre: 'Equipo Azul',
              owner: '+5491151227864',
              integrantes: 3,
              administradores: 2,
            },
            {
              id: 'g2',
              nombre: 'Familia',
              owner: '+5491151227865',
              integrantes: 1,
              administradores: 1,
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();
  await expandirGruposAdmin(t);
  t.ctxTest.inicializarModalEliminarGrupo();

  const fila = t.nodos.listaGruposAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const botonEliminar = buscarPorClase(fila, 'premium-boton-eliminar');
  await botonEliminar.disparar('click');

  assert.equal(t.nodos.modalEliminarGrupo.classList.contains('hidden'), false);
  assert.equal(
    t.nodos.mensajeModalEliminarGrupo.textContent,
    '\u00bfEliminar el grupo Equipo Azul? Se borrar\u00e1n tambi\u00e9n sus mensajes.'
  );

  await t.nodos.botonCancelarEliminarGrupo.disparar('click');
  assert.equal(t.nodos.modalEliminarGrupo.classList.contains('hidden'), true);
  assert.equal(deleteReq, null);

  await botonEliminar.disparar('click');
  await t.nodos.botonConfirmarEliminarGrupo.disparar('click');

  assert.ok(deleteReq);
  assert.equal(
    deleteReq.url,
    'http://back.test/api/plan/grupos/g1?token=tok-plan'
  );
  assert.equal(deleteReq.init.method, 'DELETE');
  assert.equal(deleteReq.init.headers.Authorization, 'Bearer tok-plan');
  assert.equal(t.nodos.modalEliminarGrupo.classList.contains('hidden'), true);
  const restantes = t.nodos.listaGruposAdmin.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(restantes.length, 1);
  assert.ok(!textosDe(restantes[0]).includes('Equipo Azul'));
  assert.ok(textosDe(restantes[0]).includes('Familia'));
  assert.equal(t.nodos.estadoGruposAdmin.textContent, 'Grupo eliminado.');
});

await testAsync('error al eliminar grupo se muestra inline y conserva la fila', async () => {
  const planAdmin = { ...planFree(), esAdmin: true };
  const errorBackend = 'No autorizado';
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/plan/pagos')) return respuestaOk({ pagos: [] });
      if (
        url.includes('/api/plan/grupos/') &&
        init &&
        init.method === 'DELETE'
      ) {
        return {
          ok: false,
          status: 403,
          json: async () => ({ error: errorBackend }),
        };
      }
      if (url.includes('/api/plan/grupos')) {
        return respuestaOk({
          grupos: [
            {
              id: 'g1',
              nombre: 'Equipo Azul',
              owner: '+5491151227864',
              integrantes: 3,
              administradores: 2,
            },
          ],
        });
      }
      return respuestaOk(planAdmin);
    },
  });
  await t.ctxTest.cargarPlanPremium();
  await expandirGruposAdmin(t);
  t.ctxTest.inicializarModalEliminarGrupo();

  const fila = t.nodos.listaGruposAdmin.hijos.find((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  const botonEliminar = buscarPorClase(fila, 'premium-boton-eliminar');
  await botonEliminar.disparar('click');
  await t.nodos.botonConfirmarEliminarGrupo.disparar('click');

  assert.equal(t.nodos.modalEliminarGrupo.classList.contains('hidden'), true);
  assert.equal(t.nodos.estadoGruposAdmin.textContent, errorBackend);
  const filas = t.nodos.listaGruposAdmin.hijos.filter((hijo) =>
    hijo.classList.contains('premium-pago-item')
  );
  assert.equal(filas.length, 1);
  assert.ok(textosDe(filas[0]).includes('Equipo Azul'));
});

test('premium.html declara boton y modal para eliminar mi cuenta', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'premium.html'),
    'utf8'
  );
  for (const fragmento of [
    'id="botonEliminarMiCuenta"',
    'id="estadoEliminarCuenta"',
    'id="modalEliminarCuenta"',
    'id="tituloModalEliminarCuenta"',
    'id="mensajeModalEliminarCuenta"',
    'id="botonCerrarModalEliminarCuenta"',
    'id="botonCancelarEliminarCuenta"',
    'id="botonConfirmarEliminarCuenta"',
    'Eliminar mi cuenta',
  ]) {
    assert.ok(html.includes(fragmento), `falta ${fragmento}`);
  }
});

await testAsync('Eliminar mi cuenta pide confirmacion, hace DELETE y cierra sesion', async () => {
  let llamada = null;
  const t = crearContexto({
    fetch: async (url, init) => {
      if (String(url) === 'http://back.test/api/users/me' && init.method === 'DELETE') {
        llamada = { url, init };
        return respuestaOk({ ok: true });
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  t.window.location = { href: '' };
  t.ctxTest.inicializarModalEliminarCuenta();

  await t.nodos.botonEliminarMiCuenta.disparar('click');
  assert.equal(
    t.nodos.modalEliminarCuenta.classList.contains('hidden'),
    false,
    'el boton abre la confirmacion'
  );
  assert.ok(llamada === null, 'todavia no se hizo el DELETE');

  await t.nodos.botonConfirmarEliminarCuenta.disparar('click');
  assert.ok(llamada, 'se hizo el DELETE');
  assert.equal(llamada.init.headers.Authorization, 'Bearer tok-plan');
  assert.equal(t.nodos.modalEliminarCuenta.classList.contains('hidden'), true);
  assert.equal(t.store.has('token'), false, 'limpia el token local');
  assert.equal(t.window.location.href, 'iniciarSesion.html');
});

await testAsync('si eliminar mi cuenta falla muestra el error y no cierra sesion', async () => {
  const errorBackend =
    'Sos el único administrador de 1 grupo(s). Asigná otro administrador o borrá esos grupos antes de eliminar tu cuenta.';
  const t = crearContexto({
    fetch: async () => ({
      ok: false,
      status: 409,
      json: async () => ({ error: errorBackend }),
    }),
  });
  t.window.location = { href: '' };
  t.ctxTest.inicializarModalEliminarCuenta();
  await t.nodos.botonEliminarMiCuenta.disparar('click');
  await t.nodos.botonConfirmarEliminarCuenta.disparar('click');

  assert.equal(t.nodos.modalEliminarCuenta.classList.contains('hidden'), true);
  assert.equal(t.nodos.estadoEliminarCuenta.textContent, errorBackend);
  assert.equal(t.store.has('token'), true, 'no borra la sesion local');
  assert.equal(t.window.location.href, '');
});

await testAsync('cancelar la eliminacion de cuenta cierra el modal sin llamar al backend', async () => {
  let llamadas = 0;
  const t = crearContexto({
    fetch: async () => {
      llamadas += 1;
      return respuestaOk({ ok: true });
    },
  });
  t.ctxTest.inicializarModalEliminarCuenta();
  await t.nodos.botonEliminarMiCuenta.disparar('click');
  await t.nodos.botonCancelarEliminarCuenta.disparar('click');

  assert.equal(t.nodos.modalEliminarCuenta.classList.contains('hidden'), true);
  assert.equal(llamadas, 0);
});

}

tests().finally(() => {
  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
});
