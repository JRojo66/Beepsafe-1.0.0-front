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
  abrirPagoPremium,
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
  };
  const document = {
    getElementById: (id) => nodos[id] || null,
    createElement: (tag) => crearNodo({ tagName: String(tag).toUpperCase() }),
    addEventListener() {},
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
  return { ctx, ctxTest: ctx.__test, nodos, window, fetchLog };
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
  assert.ok(html.includes('<th scope="col">Límite</th>'));
  assert.ok(html.includes('<th scope="col">Uso</th>'));
  assert.ok(!html.includes('<th scope="col">Recurso</th>'));
  assert.ok(html.includes('El alta puede demorar hasta 24 hs.'));
  assert.ok(html.includes('id="precioPremium"'));
  assert.ok(html.includes('id="botonPasarPremium"'));
  assert.ok(html.includes('id="botonYaTransferi"'));
  assert.ok(html.includes('id="seccionAdminPremium"'));
  assert.ok(html.includes('../JS/premium.js'));
});

test('el precio muestra solo pesos por mes', () => {
  const t = crearContexto();
  t.ctxTest.mostrarPrecioPremium();
  assert.equal(t.nodos.precioPremium.textContent, '$4.999 por mes');
  assert.ok(!t.nodos.precioPremium.textContent.includes('u$s'));
  assert.equal(t.ctxTest.PRECIO_PREMIUM_ARS, 4999);
});

test('Mi Plan queda como última entrada del menú de Perfil', () => {
  const perfil = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'perfil.html'),
    'utf8'
  );
  const enlaces = [...perfil.matchAll(/<a href="([^"]+)" class="perfil">/g)].map(
    (coincidencia) => coincidencia[1]
  );
  assert.equal(enlaces[enlaces.length - 1], '../pages/premium.html');
  assert.ok(perfil.includes('<div class="opciones">Mi Plan</div>'));
  const actividad = perfil.indexOf('Actividad Grupos');
  const miPlan = perfil.indexOf('Mi Plan');
  assert.ok(actividad > -1 && miPlan > actividad);
  assert.ok(perfil.includes('Mi Historial'));

  const bloque = perfil.match(
    /<a href="\.\.\/pages\/premium\.html" class="perfil">([\s\S]*?)<\/a>/
  );
  assert.ok(bloque, 'falta el enlace de Mi Plan');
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
  assert.ok(textosDe(filas[1]).includes('2'));
  assert.ok(textosDe(filas[2]).includes('Mensajes del mes'));
  assert.ok(textosDe(filas[2]).includes('30'));
  assert.ok(textosDe(filas[2]).includes('4'));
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
  assert.ok(textosDe(filas[0]).includes('Ilimitado'));
  assert.ok(textosDe(filas[0]).includes('3'));
  assert.ok(textosDe(filas[1]).includes('10'));
  assert.ok(textosDe(filas[1]).includes('6'));
  assert.ok(textosDe(filas[2]).includes('200'));
  assert.ok(textosDe(filas[2]).includes('12'));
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

}

tests().finally(() => {
  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
});
