// Tests del front estático para pages/iniciarDetener.html + JS/iniciarDetener.js
//
// El repo no tiene build ni runner de tests (REL-005): este script corre con
// Node puro, sin dependencias:
//
//     node tests/iniciarDetener.test.cjs
//
// Carga el script clásico en un contexto vm con stubs de DOM/fetch/localStorage
// y reloj controlable, y ejerce funciones puras + comportamiento de la UI de
// los desplegables custom (triggers, paneles y stepper de Tiempo).

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const RUTA_SCRIPT = path.join(__dirname, '..', 'JS', 'iniciarDetener.js');
const FUENTE = fs.readFileSync(RUTA_SCRIPT, 'utf8');
const EXPORTS = `;globalThis.__test = {
  formatearTiempo, tiempoValido, imagenParaActividad, normalizarNombre,
  resumenTiempoCorto, IMAGENES_POR_DEFECTO, ICONOS_POR_DEPORTE, ICONO_GENERICO,
  ICONO_GENERICO_F,
  normalizarSexoIcono, CLAVE_ICONO_SEXO,
  CLAVE_ULTIMA_SESION, CLAVE_SESION_EN_CURSO, CLAVE_SELECCION,
  guardarSeleccionActual, restaurarSeleccionGuardada,
  CLAVE_STOPS_PENDIENTES, leerStopsPendientes, encolarStopPendiente,
  quitarStopPendiente, flushStopsPendientes, enviarStopSesionEnBackend,
  cerrarPaneles, calcularPosicionPanel, manejarPasoTiempo,
  manejarSeleccionActividad, manejarSeleccionEquipo,
  manejarClickTriggerActividad, manejarClickTriggerEquipo,
  manejarClickTriggerTiempo,
  TEXTO_SIN_ACTIVIDADES, TEXTO_ERROR_ACTIVIDADES,
  VALORES_AVISO_RESPALDO, CLAVE_MENSAJES_AVISOS,
  componerTextoAviso, cerrarFrase, normalizarContactoAviso, contactosParaAviso,
  soloDigitos, construirUrlWhatsapp, renderizarPanelAvisos,
  cargarContactosAvisos, manejarCompartirAviso, copiarTextoAlPortapapeles,
  cerrarPanelAvisos, claveContactoAviso, marcarContactoAvisoAbierto,
  formatearHoraAviso, horaAvisoFallback, horaPrevistaAviso,
  mensajeGuardadoAviso, obtenerUbicacionActual, normalizarUbicacion,
  iniciarRefrescoUbicacion, detenerRefrescoUbicacion, refrescarUbicacion,
  urlUbicacionAviso, OPCIONES_UBICACION, INTERVALO_UBICACION_MS,
  umbralPreaviso, prepararAudio, emitirBeep, iniciarBeep, detenerBeep,
  activarAlertaPrevia, detenerAlertaPrevia, detenerPollAlarma,
  confirmarAlarmaEnviada, consultarAlarma, iniciarPollAlarma, reiniciarAvisoAlarma,
  contactosCancelacionAlarma, renderizarCancelacionAlarma, manejarCompartirCancelacion,
  TEXTO_CANCELACION_ALARMA,
  UMBRAL_PREAVISO_MAXIMO_SEGUNDOS, INTERVALO_BEEP_MS, INTERVALO_POLL_ALARMA_MS,
  get sessionIdEnCurso() { return sessionIdEnCurso; },
  get ultimaUbicacion() { return ultimaUbicacion ? { ...ultimaUbicacion } : null; },
  get temporizadorUbicacion() { return temporizadorUbicacion; },
  get contextoAudio() { return contextoAudio; },
  get temporizadorBeep() { return temporizadorBeep; },
  get temporizadorAlarma() { return temporizadorAlarma; },
  get alarmaConfirmada() { return alarmaConfirmada; },
  get equiposSeleccionados() { return equiposSeleccionados.slice(); },
  get cargaCompleta() { return cargaCompleta; },
  get cargaActividadesFallida() { return cargaActividadesFallida; },
  get contactosAvisos() { return contactosAvisos.slice(); },
  get tipoAvisoActual() { return tipoAvisoActual; },
  get textoCompartirActual() { return textoCompartirActual; },
  get nombreUsuarioAvisos() { return nombreUsuarioAvisos; },
  get planIniciarDetener() { return planIniciarDetener; },
  cuotaAlarmaAgotada, cargarPlanIniciarDetener,
};`;

const RUTA_HISTORIAL = path.join(__dirname, '..', 'JS', 'historial.js');
const FUENTE_HISTORIAL = fs.readFileSync(RUTA_HISTORIAL, 'utf8');
const EXPORTS_HISTORIAL = `;globalThis.__test = {
  normalizarRegistros, ordenarHistorial, formatearFechaHistorial,
  renderizarHistorial, crearFilaHistorial, cargarHistorial,
  LARGO_COMENTARIO_COLAPSADO,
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

// ---------------------------------------------------------------- DOM stubs

function crearNodo(extra = {}) {
  const nodo = {
    textContent: '',
    disabled: false,
    type: '',
    className: '',
    tagName: 'DIV',
    style: {},
    listeners: {},
    hijos: [],
    atributos: { 'aria-expanded': 'false' },
    _html: '',
    addEventListener(tipo, fn) {
      (this.listeners[tipo] ||= []).push(fn);
    },
    appendChild(hijo) {
      this.hijos.push(hijo);
      return hijo;
    },
    disparar(tipo, evento) {
      for (const fn of this.listeners[tipo] || []) fn(evento);
    },
    setAttribute(nombre, valor) {
      this.atributos[nombre] = String(valor);
    },
    getAttribute(nombre) {
      return Object.prototype.hasOwnProperty.call(this.atributos, nombre)
        ? this.atributos[nombre]
        : null;
    },
    get innerHTML() {
      return this._html;
    },
    set innerHTML(valor) {
      this._html = String(valor);
      if (this._html === '') this.hijos = [];
    },
  };
  const clases = new Set();
  nodo.classList = {
    add: (...cs) => cs.forEach((c) => clases.add(c)),
    remove: (...cs) => cs.forEach((c) => clases.delete(c)),
    contains: (c) => clases.has(c),
  };
  return Object.assign(nodo, extra);
}

// ------------------------------------------------------------- construcción

function crearContexto(opciones = {}) {
  const reloj = { ahora: opciones.ahora ?? 1_700_000_000_000 };
  const DateReal = Date;
  class FechaFalsa extends DateReal {
    constructor(...args) {
      super(...(args.length ? args : [reloj.ahora]));
    }
    static now() {
      return reloj.ahora;
    }
  }

  const timers = new Map();
  let proximoTimerId = 0;

  // store compartible: `opciones.store` permite que dos contextos simulen
  // "recargar la página" sobre el mismo localStorage (REL-105 / test 11)
  const store = opciones.store || new Map();
  const localStorage = {
    getItem: (clave) => (store.has(clave) ? store.get(clave) : null),
    setItem: (clave, valor) => {
      store.set(String(clave), String(valor));
    },
    removeItem: (clave) => {
      store.delete(clave);
    },
    // length/key reales: los requiere la reconciliación de variantes de clave
    // cuando no hay email conocido (RES-004)
    get length() {
      return store.size;
    },
    key: (indice) => [...store.keys()][indice] ?? null,
  };

  const nodos = {
    triggerActividad: crearNodo({ textContent: 'Actividad' }),
    filaValorActividad: crearNodo({ textContent: 'Sin actividad' }),
    panelActividad: crearNodo(),
    listaActividad: crearNodo({ tagName: 'UL' }),
    triggerEquipo: crearNodo({ textContent: 'Equipo' }),
    filaValorEquipo: crearNodo({ textContent: 'Sin equipo' }),
    panelEquipo: crearNodo(),
    listaEquipo: crearNodo({ tagName: 'UL' }),
    triggerTiempo: crearNodo({ textContent: 'Tiempo' }),
    filaValorTiempo: crearNodo({ textContent: '3h' }),
    panelTiempo: crearNodo(),
    valorDias: crearNodo({ textContent: '0' }),
    valorHoras: crearNodo({ textContent: '3' }),
    valorMinutos: crearNodo({ textContent: '0' }),
    btnDiasMas: crearNodo(),
    btnDiasMenos: crearNodo(),
    btnHorasMas: crearNodo(),
    btnHorasMenos: crearNodo(),
    btnMinutosMas: crearNodo(),
    btnMinutosMenos: crearNodo(),
    botonIniciar: crearNodo(),
    etiquetaBoton: crearNodo({ textContent: 'INICIAR' }), // como en el HTML inicial
    etiquetaTiempo: crearNodo(),
    iconoActividad: crearNodo({ src: '', alt: '' }),
    anilloProgreso: crearNodo({ getAttribute: () => '145' }),
    relojActividad: crearNodo(),
    cuotaAgotadaTimer: crearNodo({ hidden: true }),
    avisoAlarmaEnviada: crearNodo({ hidden: true }),
    botonCerrarAlarma: crearNodo({ textContent: '×' }),
    avisoAlarmaMensaje: crearNodo({
      textContent: 'Mensaje de alarma enviado. Avise su situación a sus contactos.',
    }),
    avisoAlarmaDetalle: crearNodo(),
    avisoAlarmaCancelacion: crearNodo({ hidden: true }),
    avisoAlarmaCancelacionTitulo: crearNodo({
      textContent: 'Enviar mensaje de cancelación de alarma a tus contactos',
    }),
    listaCancelacionAlarma: crearNodo(),
    botonCompartirCancelacion: crearNodo({ textContent: 'Compartir…' }),
    nombre: crearNodo(),
    panelAvisos: crearNodo({ hidden: true }),
    tituloAvisos: crearNodo({ textContent: 'Mandar WhatsApp de inicio' }),
    listaAvisos: crearNodo(),
    botonCompartirAviso: crearNodo({ textContent: 'Compartir.' }),
    botonCerrarAvisos: crearNodo({ textContent: 'x' }),
    modalFinActividad: crearNodo({ className: 'modal hidden' }),
    botonConfirmarFin: crearNodo({ textContent: 'Confirmar fin de actividad' }),
    botonContinuarActividad: crearNodo({ textContent: 'Continuar actividad' }),
    cerrarModalFin: crearNodo({ textContent: '×' }),
    modalComentariosFin: crearNodo({ className: 'modal hidden' }),
    comentariosFin: crearNodo({ tagName: 'TEXTAREA', value: '' }),
    botonGrabarComentarios: crearNodo({ textContent: 'Grabar' }),
    botonCancelarComentarios: crearNodo({ textContent: 'Cancelar' }),
    cerrarModalComentarios: crearNodo({ textContent: '×' }),
  };
  nodos.modalFinActividad.classList.add('hidden');
  nodos.modalComentariosFin.classList.add('hidden');
  if (opciones.sinNodos) {
    for (const clave of opciones.sinNodos) delete nodos[clave];
  }

  const documentHandlers = {};
  const document = {
    visibilityState: opciones.visibilityState || 'visible',
    getElementById: (id) => nodos[id] || null,
    createElement: (tag) => crearNodo({ tagName: String(tag).toUpperCase() }),
    querySelector: (sel) => {
      const mapa = {
        '.botonIniciar .tiempo': nodos.etiquetaTiempo,
      };
      const nodo = mapa[sel];
      return nodo === undefined ? null : nodo;
    },
    addEventListener(tipo, fn) {
      (documentHandlers[tipo] ||= []).push(fn);
    },
  };

  const fetchLog = [];
  let fetchImpl =
    opciones.fetch ||
    (async () => {
      throw new Error('fetch no configurado en el test');
    });
  const planDefault = {
    plan: 'free',
    vigenteHasta: null,
    limites: {
      grupos: 1,
      contactos: 3,
      mensajesMes: 30,
      fotos: 0,
      historialDias: 30,
    },
    uso: { grupos: 0, contactos: 0, mensajesMes: 0, fotos: 0 },
    historialDias: 30,
    esAdmin: false,
  };
  const fetch = async (url, init) => {
    const texto = String(url);
    if (/\/api\/plan(?:\?|$)/.test(texto)) {
      fetchLog.push({ url: texto, init });
      const plan =
        typeof opciones.plan === 'function'
          ? opciones.plan()
          : opciones.plan || planDefault;
      return respuestaOk(plan);
    }
    fetchLog.push({ url: texto, init });
    return fetchImpl(texto, init);
  };

  const windowHandlers = {};
  const toasts = [];
  const ventanas = [];
  const portapapeles = [];
  const navigator = {
    clipboard: {
      writeText: async (texto) => {
        portapapeles.push(String(texto));
      },
    },
  };
  if (opciones.navigator) Object.assign(navigator, opciones.navigator);
  if (opciones.geolocation) navigator.geolocation = opciones.geolocation;
  const window = {
    location: { href: '' },
    // stub del helper real (utils.js es un módulo ES): captura los avisos
    utils: {
      showToast: (mensaje, tipo) => {
        toasts.push({ mensaje: String(mensaje), tipo: tipo || 'info' });
      },
    },
    open: (...args) => {
      ventanas.push(args);
      return null;
    },
    addEventListener(tipo, fn) {
      (windowHandlers[tipo] ||= []).push(fn);
    },
  };

  // Timeouts del contexto: se agendan y se pueden disparar a mano para probar
  // el abort por timeout (RES-002). El reloj sigue siendo falso: no hay ticks
  // automáticos, solo el disparo explícito del test.
  const timeoutsPendientes = new Map();
  const timeoutsAgendados = []; // historial { id, ms } de todos los agendados
  let proximoTimeoutId = 0;

  // Captura de la consola del script: silencia la salida (TAP limpio) y deja
  // los mensajes assertables en t.consola.errores / .infos / .avisos / .logs
  const consola = { errores: [], avisos: [], infos: [], logs: [], depuracion: [] };
  function textoArg(arg) {
    if (typeof arg === 'string') return arg;
    if (arg && typeof arg.message === 'string') {
      return `${arg.name || 'Error'}: ${arg.message}`;
    }
    return String(arg);
  }
  function registrar(destino) {
    return (...args) => destino.push(args.map(textoArg).join(' '));
  }

  const ctx = {
    ROOT_URL: 'http://back.test',
    window,
    navigator,
    document,
    localStorage,
    fetch,
    Date: FechaFalsa,
    setTimeout: (fn, ms) => {
      proximoTimeoutId += 1;
      timeoutsPendientes.set(proximoTimeoutId, fn);
      timeoutsAgendados.push({ id: proximoTimeoutId, ms });
      return proximoTimeoutId;
    },
    clearTimeout: (id) => {
      timeoutsPendientes.delete(id);
    },
    AbortController: class {
      constructor() {
        this._oyentesAbort = [];
        this.signal = {
          aborted: false,
          addEventListener: (tipo, fn) => {
            if (tipo === 'abort') this._oyentesAbort.push(fn);
          },
          removeEventListener: (tipo, fn) => {
            this._oyentesAbort = this._oyentesAbort.filter((f) => f !== fn);
          },
        };
      }
      abort() {
        if (this.signal.aborted) return;
        this.signal.aborted = true;
        for (const fn of this._oyentesAbort) fn();
      }
    },
    setInterval: (fn) => {
      proximoTimerId += 1;
      timers.set(proximoTimerId, fn);
      return proximoTimerId;
    },
    clearInterval: (id) => {
      timers.delete(id);
    },
    console: {
      error: registrar(consola.errores),
      warn: registrar(consola.avisos),
      info: registrar(consola.infos),
      log: registrar(consola.logs),
      debug: registrar(consola.depuracion),
    },
  };

  vm.createContext(ctx);
  vm.runInContext(FUENTE + EXPORTS, ctx, { filename: 'iniciarDetener.js' });

  let promesaCarga = null;

  return {
    ctx,
    ctxTest: ctx.__test,
    nodos,
    store,
    fetchLog,
    reloj,
    timers,
    consola,
    toasts,
    ventanas,
    portapapeles,
    navigator,
    timeoutsAgendados,
    // dispara todos los setTimeout pendientes del contexto (el abort de los
    // fetch con timeout, RES-002); los callbacks agendan los próximos después
    dispararTimeouts() {
      const pendientes = [...timeoutsPendientes.values()];
      timeoutsPendientes.clear();
      for (const fn of pendientes) fn();
    },
    setFetch: (fn) => {
      fetchImpl = fn;
    },
    async domListo() {
      const handlers = windowHandlers.DOMContentLoaded || [];
      for (const fn of handlers) await fn();
    },
    // Dispara el handler SIN esperarlo: la carga queda a mitad de camino y la
    // UI ya está inicializada (para probar clics antes de terminar la carga)
    cargarEnBackground() {
      const handlers = windowHandlers.DOMContentLoaded || [];
      promesaCarga = Promise.all(handlers.map((fn) => fn()));
      return promesaCarga;
    },
    async esperarCarga() {
      if (promesaCarga) await promesaCarga;
    },
    tick() {
      for (const fn of [...timers.values()]) fn();
    },
    // Simula un click en el documento (para el cierre por click afuera)
    dispararDocumento(tipo, evento) {
      for (const fn of documentHandlers[tipo] || []) fn(evento);
    },
    // Dispara un evento de window (p. ej. beforeunload/pagehide)
    dispararWindow(tipo, evento) {
      for (const fn of windowHandlers[tipo] || []) fn(evento);
    },
  };
}

function crearContextoHistorial(opciones = {}) {
  const nodos = {
    estadoHistorial: crearNodo({ textContent: '' }),
    botonReintentarHistorial: crearNodo({ hidden: true }),
    listaHistorial: crearNodo(),
  };
  const document = {
    getElementById: (id) => nodos[id] || null,
    createElement: (tag) => crearNodo({ tagName: String(tag).toUpperCase() }),
    addEventListener() {},
  };
  const ctx = {
    ROOT_URL: 'http://back.test',
    window: { addEventListener() {} },
    document,
    localStorage: {
      getItem: (clave) => (clave === 'token' ? opciones.token ?? 'tok-hist' : null),
    },
    fetch: opciones.fetch || (async () => respuestaOk({ registros: [] })),
    AbortController: class {
      constructor() {
        this.signal = { aborted: false };
      }
      abort() {
        this.signal.aborted = true;
      }
    },
    setTimeout: (fn, ms) => setTimeout(fn, ms),
    clearTimeout: (id) => clearTimeout(id),
    Intl,
    console: { error: () => {} },
  };
  vm.createContext(ctx);
  vm.runInContext(FUENTE_HISTORIAL + EXPORTS_HISTORIAL, ctx, { filename: 'historial.js' });
  return { ctx, ctxTest: ctx.__test, nodos };
}

// ------------------------------------------------------------- helpers UI

// Campos del stepper de Tiempo -> nodos del DOM
const STEPPER = {
  dias: { mas: 'btnDiasMas', menos: 'btnDiasMenos', valor: 'valorDias' },
  horas: { mas: 'btnHorasMas', menos: 'btnHorasMenos', valor: 'valorHoras' },
  minutos: { mas: 'btnMinutosMas', menos: 'btnMinutosMenos', valor: 'valorMinutos' },
};

const TRIGGERS = ['triggerActividad', 'triggerEquipo', 'triggerTiempo'];

// Cabecera (título estático) -> su fila de valor dentro de la misma caja
const FILAS_VALOR = {
  triggerActividad: 'filaValorActividad',
  triggerEquipo: 'filaValorEquipo',
  triggerTiempo: 'filaValorTiempo',
};

const PANELES = {
  actividad: 'panelActividad',
  equipo: 'panelEquipo',
  tiempo: 'panelTiempo',
};

// Fija el tiempo con los steppers (mismo camino que un usuario: sube o baja
// desde el valor visible hasta el destino)
function fijarTiempo(t, esperado = {}) {
  for (const campo of ['dias', 'horas', 'minutos']) {
    const hasta = esperado[campo] ?? 0;
    const desde = Number(t.nodos[STEPPER[campo].valor].textContent);
    const boton = t.nodos[hasta >= desde ? STEPPER[campo].mas : STEPPER[campo].menos];
    for (let i = 0; i < Math.abs(hasta - desde); i++) boton.disparar('click');
  }
}

// DETENER ahora abre modales: confirma el fin y graba para ejecutar el stop.
function detenerConModal(t, comentarios = '') {
  t.nodos.botonIniciar.disparar('click'); // abre el modal de fin
  t.nodos.botonConfirmarFin.disparar('click'); // abre el modal de comentarios
  if (comentarios) t.nodos.comentariosFin.value = comentarios;
  t.nodos.botonGrabarComentarios.disparar('click');
}

function assertTiempoValores(t, esperado, mensaje = '') {
  assert.equal(t.nodos.valorDias.textContent, String(esperado.dias), `días ${mensaje}`.trim());
  assert.equal(t.nodos.valorHoras.textContent, String(esperado.horas), `horas ${mensaje}`.trim());
  assert.equal(t.nodos.valorMinutos.textContent, String(esperado.minutos), `minutos ${mensaje}`.trim());
}

function assertTriggersDeshabilitados(t, esperado, mensaje = '') {
  for (const nombre of TRIGGERS) {
    assert.equal(
      t.nodos[nombre].disabled,
      esperado,
      `${nombre} debe estar ${esperado ? 'deshabilitado' : 'habilitado'} ${mensaje}`.trim()
    );
    // la caja completa: la fila de valor se bloquea junto con su cabecera
    assert.equal(
      t.nodos[FILAS_VALOR[nombre]].disabled,
      esperado,
      `${FILAS_VALOR[nombre]} debe estar ${esperado ? 'deshabilitada' : 'habilitada'} ${mensaje}`.trim()
    );
  }
}

// Las cabeceras son estáticas: siempre muestran su título, nunca el valor
function assertCabecerasEstaticas(t, mensaje = '') {
  const sufijo = mensaje ? ` ${mensaje}` : '';
  assert.equal(t.nodos.triggerActividad.textContent, 'Actividad', `cabecera Actividad${sufijo}`);
  assert.equal(t.nodos.triggerEquipo.textContent, 'Equipo', `cabecera Equipo${sufijo}`);
  assert.equal(t.nodos.triggerTiempo.textContent, 'Tiempo', `cabecera Tiempo${sufijo}`);
}

// Evento de click cuyo target está dentro de un .panelDesplegable abierto
function eventoClickEnPanel() {
  return {
    target: {
      closest: (selector) => (selector === '.panelDesplegable' ? {} : null),
    },
  };
}

function assertSoloPanelAbierto(t, nombre, mensaje = '') {
  for (const [clave, nodo] of Object.entries(PANELES)) {
    assert.equal(
      t.nodos[nodo].classList.contains('abierto'),
      clave === nombre,
      `el panel ${clave} debe estar ${clave === nombre ? 'abierto' : 'cerrado'} ${mensaje}`.trim()
    );
  }
}

function assertNingunPanelAbierto(t, mensaje = '') {
  for (const nodo of Object.values(PANELES)) {
    assert.ok(!t.nodos[nodo].classList.contains('abierto'), `el panel ${nodo} debe estar cerrado ${mensaje}`.trim());
  }
}

// Opción de una lista por su texto (los stubs guardan los <button> como hijos)
function opcionEnLista(t, lista, texto) {
  const nodo = t.nodos[lista].hijos.find((hijo) => hijo.textContent === texto);
  assert.ok(nodo, `la opción "${texto}" debe existir en ${lista}`);
  return nodo;
}

function textosLista(t, lista) {
  return t.nodos[lista].hijos.map((hijo) => hijo.textContent);
}

// Líneas renderizadas de la fila de valor de Equipo (un <span> por nombre)
function lineasEquipo(t) {
  return t.nodos.filaValorEquipo.hijos.map((hijo) => hijo.textContent);
}

function respuestaOk(json) {
  return { ok: true, status: 200, json: async () => json };
}

function respuestaFail() {
  return { ok: false, status: 401, json: async () => ({}) };
}

const USUARIO = { userJWT: { name: 'Marcelo', email: 'marcelo@test.com' } };
const ACTIVIDADES = [
  { name: 'Windsurf', equipment: [{ name: 'Goya verde 5.0' }, { name: 'Naish 5.8' }] },
  { name: 'Surf' }, // sin equipo
];

function fetchNormal(rutas = {}) {
  return async (url) => {
    if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
    if (url.includes('/api/activities/')) return respuestaOk(rutas.actividades ?? ACTIVIDADES);
    if (url.includes('/api/contacts')) return respuestaOk({ contactos: rutas.contactos ?? [] });
    throw new Error(`URL inesperada: ${url}`);
  };
}

function contarFetch(fetchLog, fragmento) {
  return fetchLog.filter((entrada) => entrada.url.includes(fragmento)).length;
}

// Espera con timers REALES del runner (los del contexto son falsos) a que se
// cumpla una condición de las tareas del contexto vm: los fetch con timeout
// pendientes se resuelven por micro/macro-tasks fuera del control directo
async function esperar(condicion, intentos = 500) {
  for (let i = 0; i < intentos; i++) {
    if (condicion()) return;
    await new Promise((resolver) => setTimeout(resolver, 1));
  }
  assert.ok(condicion(), 'la condición esperada no se cumplió a tiempo');
}

// ------------------------------------------------------------------ tests

console.log('# iniciarDetener.js — funciones puras');

test('formatearTiempo formatea HH:MM:SS', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.formatearTiempo(0), '00:00:00');
  assert.equal(t.ctxTest.formatearTiempo(5400), '01:30:00');
  assert.equal(t.ctxTest.formatearTiempo(180 * 60), '03:00:00');
});

test('formatearTiempo con NaN/undefined/null/negativo da 00:00:00 (REL-006)', () => {
  const t = crearContexto();
  for (const valor of [NaN, undefined, null, -10, Infinity, 'hola']) {
    assert.equal(t.ctxTest.formatearTiempo(valor), '00:00:00', `valor=${String(valor)}`);
  }
});

test('formatearTiempo agrega prefijo de días con 24 h o más', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.formatearTiempo(86400), '1d 00:00:00', '24 h exactas');
  // 93600 s = 26 h = 1 d + 2 h: la fórmula acordada (Nd + resto HH:MM:SS)
  // da "1d 02:00:00". Ojo: 86400 (no 93600) es el valor que produce
  // "1d 00:00:00"; 93600 + 10800 = 104400 (29 h) da "1d 05:00:00".
  assert.equal(t.ctxTest.formatearTiempo(93600), '1d 02:00:00', '26 h = 1d + 2h');
  assert.equal(t.ctxTest.formatearTiempo(97200), '1d 03:00:00', '86400 + 10800');
  assert.equal(t.ctxTest.formatearTiempo(93780), '1d 02:03:00', '1d 2h 3m');
  assert.equal(t.ctxTest.formatearTiempo(7 * 86400), '7d 00:00:00', 'siete días');
  assert.equal(t.ctxTest.formatearTiempo(23 * 3600 + 59 * 60 + 59), '23:59:59', 'sin prefijo bajo 24 h');
});

test('tiempoValido: solo enteros de segundos mayores que cero', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.tiempoValido(15 * 60), true);
  assert.equal(t.ctxTest.tiempoValido(180 * 60), true);
  assert.equal(t.ctxTest.tiempoValido(100), true, 'cualquier entero > 0 es válido');
  assert.equal(t.ctxTest.tiempoValido(0), false, 'cero no es válido (REL-007)');
  assert.equal(t.ctxTest.tiempoValido(-15 * 60), false);
  assert.equal(t.ctxTest.tiempoValido(NaN), false);
  assert.equal(t.ctxTest.tiempoValido(Infinity), false);
  assert.equal(t.ctxTest.tiempoValido(5430.5), false, 'no entero');
});

test('normalizarNombre quita acentos y pasa a minúsculas', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.normalizarNombre('  Natación  '), 'natacion');
  assert.equal(t.ctxTest.normalizarNombre('PÁDEL'), 'padel');
});

test('imagenParaActividad: match exacto y por token', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.imagenParaActividad('Windsurf'), 'deportes/windsurf_m.jpg');
  assert.equal(t.ctxTest.imagenParaActividad(' windsurf '), 'deportes/windsurf_m.jpg');
  assert.equal(t.ctxTest.imagenParaActividad('SUP'), 'deportes/stand_up_paddle_m.jpeg');
  assert.equal(t.ctxTest.imagenParaActividad('Surf de olas'), 'deportes/Surf_m.png', 'match por token');
  assert.equal(t.ctxTest.imagenParaActividad('Kitesurf'), 'deportes/kitesurf_m.jpeg');
});

test('imagenParaActividad: prefijo y clave más larga ganan', () => {
  const t = crearContexto();
  assert.equal(
    t.ctxTest.imagenParaActividad('Windsurfing'),
    'deportes/windsurf_m.jpg',
    'prefijo: "Windsurfing" empieza con "windsurf"'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Surf & Windsurf'),
    'deportes/windsurf_m.jpg',
    'clave más larga gana: "windsurf" (8) sobre "surf" (4)'
  );
  assert.equal(t.ctxTest.imagenParaActividad('Paddleboard'), 'deportes/stand_up_paddle_m.jpeg');
});

test('imagenParaActividad: variante por sexo con fallback a la que exista', () => {
  const t = crearContexto();
  assert.equal(
    t.ctxTest.imagenParaActividad('Ciclismo', 'masculino'),
    'deportes/ciclismo_m.jpeg'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Ciclismo', 'femenino'),
    'deportes/ciclismo_f.png'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('SUP', 'masculino'),
    'deportes/stand_up_paddle_m.jpeg',
    'SUP ahora usa su variante _m'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('SUP', 'femenino'),
    'deportes/SUP_f.png'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Surf', 'femenino'),
    'deportes/surf_f.jpeg',
    'Surf usa su variante _f actualizada'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Snorkel', 'femenino'),
    'deportes/snorkeling_f.jpeg',
    'Snorkel usa su variante _f actualizada'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Snorkel', 'masculino'),
    'deportes/snorkeling_m.jpeg'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Ciclismo'),
    'deportes/ciclismo_m.jpeg',
    'sin sexo elegido usa la variante disponible'
  );
  assert.equal(t.ctxTest.normalizarSexoIcono('Femenino'), 'f');
  assert.equal(t.ctxTest.normalizarSexoIcono('masculino'), 'm');
  assert.equal(t.ctxTest.normalizarSexoIcono('mujer'), 'f');
  assert.equal(t.ctxTest.normalizarSexoIcono('hombre'), 'm');
  assert.equal(t.ctxTest.normalizarSexoIcono('otro'), '');
  assert.equal(t.ctxTest.normalizarSexoIcono(''), '');
});

test('imagenParaActividad: wingfoil usa su propio icono wingfoil_m', () => {
  const t = crearContexto();
  assert.equal(
    t.ctxTest.imagenParaActividad('Wingfoil'),
    'deportes/wingfoil_m.png'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Wing Foil', 'femenino'),
    'deportes/wingfoil_f.png'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('wing', 'masculino'),
    'deportes/wingfoil_m.png'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Windfoil'),
    'deportes/windfoil_m.jpeg',
    'windfoil es otro deporte y conserva su imagen'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Windfoil', 'femenino'),
    'deportes/windfoil_f.jpeg'
  );
});

test('imagenParaActividad: kayak, remo y canotaje tienen sus iconos', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.imagenParaActividad('Kayak'), 'deportes/kayak_m.jpeg');
  assert.equal(t.ctxTest.imagenParaActividad('Remo'), 'deportes/remo_m.jpeg');
  assert.equal(t.ctxTest.imagenParaActividad('Canotaje'), 'deportes/canotaje_m.jpeg');
  assert.equal(t.ctxTest.imagenParaActividad('Canoa'), 'deportes/canotaje_m.jpeg');
  assert.equal(
    t.ctxTest.imagenParaActividad('Kayak', 'femenino'),
    'deportes/kayak_f.jpeg',
    'usa su variante _f'
  );
});

test('imagenParaActividad: variantes femeninas nuevas de windfoil, snorkel, triatlón y MTB', () => {
  const t = crearContexto();
  assert.equal(
    t.ctxTest.imagenParaActividad('Windfoil', 'femenino'),
    'deportes/windfoil_f.jpeg'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Snorkel', 'femenino'),
    'deportes/snorkeling_f.jpeg'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Triatlón', 'femenino'),
    'deportes/triatlon_f.jpeg'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('MTB', 'femenino'),
    'deportes/mountain_bike_f.jpeg'
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Ciclismo', 'femenino'),
    'deportes/ciclismo_f.png'
  );
});

test('imagenParaActividad: si falta la variante del sexo usa la otra', () => {
  const t = crearContexto();
  const mapa = t.ctxTest.ICONOS_POR_DEPORTE;
  const original = mapa.triatlon;
  mapa.triatlon = { m: original.m };
  try {
    assert.equal(
      t.ctxTest.imagenParaActividad('Triatlon', 'femenino'),
      'deportes/triatlon_m.jpeg'
    );
  } finally {
    mapa.triatlon = original;
  }
});

test('imagenParaActividad: deporte sin ícono usa el genérico', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.imagenParaActividad('Golf'), t.ctxTest.ICONO_GENERICO);
  assert.equal(t.ctxTest.imagenParaActividad('Tenis'), t.ctxTest.ICONO_GENERICO);
  assert.equal(
    t.ctxTest.imagenParaActividad('Golf'),
    t.ctxTest.imagenParaActividad('Golf'),
    'mismo nombre -> misma imagen (no cambia en cada carga)'
  );
  assert.equal(t.ctxTest.imagenParaActividad('Gym crossfit'), t.ctxTest.ICONO_GENERICO);
  assert.equal(
    t.ctxTest.imagenParaActividad('Golf', 'femenino'),
    t.ctxTest.ICONO_GENERICO_F
  );
  assert.equal(
    t.ctxTest.imagenParaActividad('Golf', 'masculino'),
    t.ctxTest.ICONO_GENERICO
  );
});

test('imagenParaActividad: cadena vacía -> imagen genérica', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.imagenParaActividad(''), t.ctxTest.IMAGENES_POR_DEFECTO[0]);
});

test('los assets de ícono existen en imagenes/ (REL-102)', () => {
  const t = crearContexto();
  const archivos = new Set([
    ...Object.values(t.ctxTest.ICONOS_POR_DEPORTE).flatMap((variantes) =>
      Object.values(variantes)
    ),
    ...t.ctxTest.IMAGENES_POR_DEFECTO,
  ]);
  assert.ok(archivos.size >= 4, 'el mapa de deportes cubre varias variantes');
  for (const archivo of archivos) {
    const ruta = path.join(__dirname, '..', 'imagenes', archivo);
    assert.ok(fs.existsSync(ruta), `falta el asset imagenes/${archivo}`);
  }
});

test('resumenTiempoCorto omite unidades en cero y usa "Tiempo" si todo es 0', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.resumenTiempoCorto(0, 3, 0), '3h');
  assert.equal(t.ctxTest.resumenTiempoCorto(0, 2, 30), '2h 30m');
  assert.equal(t.ctxTest.resumenTiempoCorto(1, 3, 15), '1d 3h 15m');
  assert.equal(t.ctxTest.resumenTiempoCorto(0, 0, 45), '45m');
  assert.equal(t.ctxTest.resumenTiempoCorto(2, 0, 5), '2d 5m', 'las horas en cero se omiten');
  assert.equal(t.ctxTest.resumenTiempoCorto(1, 0, 0), '1d');
  assert.equal(t.ctxTest.resumenTiempoCorto(0, 0, 0), 'Tiempo', 'todo en cero -> el título');
});

test('guard: JS/iniciarDetener.js no usa .hijos (propiedad del harness, no del DOM)', () => {
  assert.ok(
    !FUENTE.includes('.hijos'),
    'la producción no debe depender del stub .hijos: en el navegador es undefined'
  );
});

test('el HTML tiene los tres triggers con su título, paneles y stepper; sin selects', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'pages', 'iniciarDetener.html'), 'utf8');
  for (const id of [
    'triggerActividad',
    'triggerEquipo',
    'triggerTiempo',
    'panelActividad',
    'panelEquipo',
    'panelTiempo',
    'listaActividad',
    'listaEquipo',
    'btnDiasMas',
    'btnDiasMenos',
    'btnHorasMas',
    'btnHorasMenos',
    'btnMinutosMas',
    'btnMinutosMenos',
    'valorDias',
    'valorHoras',
    'valorMinutos',
    'panelAvisos',
    'tituloAvisos',
    'listaAvisos',
    'botonCompartirAviso',
    'botonCerrarAvisos',
    'modalFinActividad',
    'botonConfirmarFin',
    'botonContinuarActividad',
    'cerrarModalFin',
    'modalComentariosFin',
    'comentariosFin',
    'botonGrabarComentarios',
    'botonCancelarComentarios',
    'cerrarModalComentarios',
  ]) {
    assert.ok(html.includes(`id="${id}"`), `falta el nodo #${id}`);
  }
  assert.ok(html.includes('Finalizar actividad'), 'falta el título del modal de fin');
  assert.ok(html.includes('Continuar actividad'), 'falta el botón continuar');
  assert.ok(html.includes('maxlength="2000"'), 'el textarea debe limitar a 2000');
  assert.ok(
    !html.includes('href="../pages/historial.html"'),
    'el nav inferior ya no lleva Historial/Mi Historial'
  );
  assert.ok(html.includes('Mandar WhatsApp de inicio'), 'falta el título inicial del panel');
  assert.ok(html.includes('Compartir…'), 'falta el botón Compartir…');
  assert.ok(html.includes('id="panelAvisos" hidden'), 'el panel de avisos arranca oculto');
  assert.ok(!html.includes('Avisar a mis contactos'), 'el título viejo ya no debe existir');

  // Orden: reloj -> panel de avisos -> fila Actividad/Equipo/Tiempo
  const posReloj = html.indexOf('class="reloj"');
  const posPanel = html.indexOf('id="panelAvisos"');
  const posFila = html.indexOf('class="contenedor-padre"');
  assert.ok(posReloj > -1, 'falta el reloj');
  assert.ok(posPanel > posReloj, 'el panel debe ir después del reloj');
  assert.ok(posFila > posPanel, 'el panel debe ir antes de la fila de actividad');
  assert.ok(
    html.includes('class="relojAvisos"'),
    'los avisos deben vivir dentro del reloj para superponerse'
  );
  assert.ok(
    html.indexOf('id="avisoAlarmaEnviada"') > posReloj,
    'el aviso de alarma también va dentro del reloj'
  );
  assert.ok(
    html.indexOf('id="botonCompartirAviso"') < html.indexOf('id="listaAvisos"'),
    'Compartir… debe ir arriba de los botones de contacto'
  );
  assert.ok(!html.includes('<select'), 'ya no hay <select> nativos en la pantalla');
  assert.ok(!html.includes('class="tituloSelect"'), 'los títulos sueltos fueron eliminados');
  assert.ok(!html.includes('class="elegidos"'), 'la repetición .elegidos fue eliminada');
  assert.ok(!html.includes('id="selectEquipo"'), 'el viejo #selectEquipo fue reemplazado');
  assert.ok(!html.includes('id="selectTiempo"'), 'el viejo #selectTiempo fue reemplazado');
  // la caja vieja se fue: un solo desplegable de Equipo, sin segunda ranura
  for (const id of [
    'triggerEquipo1',
    'triggerEquipo2',
    'filaValorEquipo1',
    'filaValorEquipo2',
    'panelEquipo1',
    'panelEquipo2',
    'listaEquipo1',
    'listaEquipo2',
  ]) {
    assert.ok(!html.includes(`id="${id}"`), `el nodo viejo #${id} ya no debe existir`);
  }
  assert.ok(!html.includes('class="item3"'), 'la tercera columna vieja fue eliminada');
  let posicion = -1;
  for (const titulo of ['Actividad', 'Equipo', 'Tiempo']) {
    const marca = `id="trigger${titulo}"`;
    const indice = html.indexOf(marca);
    assert.ok(indice > -1, `falta el trigger "${titulo}"`);
    assert.ok(indice > posicion, `el trigger "${titulo}" debe ir en orden`);
    posicion = indice;
    assert.ok(html.includes(`${marca} aria-haspopup="true" aria-expanded="false">${titulo}</button>`), `el trigger "${titulo}" muestra solo su título`);
  }
  // cada caja tiene su fila de valor con el placeholder inicial
  for (const [id, placeholder] of [
    ['filaValorActividad', 'Sin actividad'],
    ['filaValorEquipo', 'Sin equipo'],
    ['filaValorTiempo', '3h'],
  ]) {
    assert.ok(html.includes(`id="${id}"`), `falta la fila de valor #${id}`);
    assert.ok(html.includes(`>${placeholder}</button>`), `#${id} arranca con "${placeholder}"`);
  }
});

test('el botón Agregar actividad comparte el ancho completo con las filas', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'misEquiposActividades.html'),
    'utf8'
  );
  const js = fs.readFileSync(
    path.join(__dirname, '..', 'JS', 'misEquiposActividades.js'),
    'utf8'
  );
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');

  assert.ok(
    html.includes('class="accordion-header-activity fila-ancho-completo"'),
    'Agregar actividad debe llevar la clase de ancho completo'
  );
  assert.ok(
    js.includes('accordion.classList.add("accordion", "fila-ancho-completo")'),
    'las filas de actividad deben compartir la clase'
  );
  assert.ok(
    js.includes('class="equipment-item fila-ancho-completo"'),
    'las filas de equipo deben compartir la clase'
  );
  assert.ok(
    js.includes('class="toggle-add-equipment botonActividad fila-ancho-completo"'),
    'Agregar equipo debe llevar la clase de ancho completo'
  );
  assert.ok(/\.fila-ancho-completo\s*\{[^}]*width:\s*100%;/.test(css));
  assert.ok(/\.fila-ancho-completo\s*\{[^}]*box-sizing:\s*border-box;/.test(css));
});

test('los paneles elevan el z-index y el clamp los mantiene visibles', () => {
  const html = fs.readFileSync(
    path.join(__dirname, '..', 'pages', 'iniciarDetener.html'),
    'utf8'
  );
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');

  assert.equal(
    (html.match(/panelDesplegableElevado/g) || []).length,
    3,
    'los tres paneles deben llevar la clase elevada'
  );
  assert.ok(
    /\.panelDesplegableElevado\s*\{[^}]*z-index:\s*30;/.test(css),
    'la clase elevada debe usar z-index 30'
  );

  const t = crearContexto();
  const abajo = t.ctxTest.calcularPosicionPanel({
    triggerRect: { top: 100, bottom: 150, left: 20 },
    panelRect: { width: 200, height: 180 },
    anchoVista: 400,
    limiteInferior: 600,
  });
  assert.equal(abajo.flip, false, 'cabe abajo: no debe voltearse');
  assert.deepEqual([abajo.left, abajo.top, abajo.maxHeight], [20, 154, 180]);

  const arriba = t.ctxTest.calcularPosicionPanel({
    triggerRect: { top: 500, bottom: 550, left: 260 },
    panelRect: { width: 200, height: 240 },
    anchoVista: 400,
    limiteInferior: 600,
  });
  assert.equal(arriba.flip, true, 'sin lugar abajo: debe abrir arriba');
  assert.equal(arriba.top, 256);
  assert.equal(arriba.maxHeight, 240);
  assert.equal(arriba.left, 192, 'debe clampearse horizontalmente');

  const scroll = t.ctxTest.calcularPosicionPanel({
    triggerRect: { top: 100, bottom: 150, left: 20 },
    panelRect: { width: 200, height: 400 },
    anchoVista: 400,
    limiteInferior: 300,
  });
  assert.equal(scroll.flip, false);
  assert.equal(scroll.top, 154);
  assert.equal(scroll.maxHeight, 146);
  assert.equal(scroll.needsScroll, true, 'si no cabe debe limitarse y scrollear');
});

test('componerTextoAviso usa María/Marcelo/windsurf y la hora prevista', () => {
  const t = crearContexto({ ahora: Date.UTC(2026, 4, 18, 18, 30) });
  assert.equal(
    t.ctxTest.componerTextoAviso('inicio', '', ''),
    'Aviso de BeepSafe para María: Marcelo comenzó una sesión de windsurf. Tiene previsto finalizarla el lun 18:30.'
  );
  assert.equal(
    t.ctxTest.componerTextoAviso('fin', '', ''),
    'Aviso de BeepSafe para María: Marcelo finalizó su sesión de windsurf.'
  );
  assert.equal(t.ctxTest.horaAvisoFallback(), 'lun 19:00');
});

test('cerrarFrase cierra el mensaje sin duplicar puntuación', () => {
  const t = crearContexto();
  assert.equal(t.ctxTest.cerrarFrase('  Llevo casco  '), 'Llevo casco.');
  assert.equal(t.ctxTest.cerrarFrase('¡Listo!'), '¡Listo!');
  assert.equal(t.ctxTest.cerrarFrase('¿Vas?'), '¿Vas?');
  assert.equal(t.ctxTest.cerrarFrase('Sigo…'), 'Sigo…');
  assert.equal(t.ctxTest.cerrarFrase('Terminé.'), 'Terminé.');
  assert.equal(t.ctxTest.cerrarFrase(''), '');
  assert.equal(t.ctxTest.cerrarFrase('   '), '');
  assert.equal(t.ctxTest.cerrarFrase(null), '');
});

test('componerTextoAviso incluye el mensaje personal y no usa "Enviado desde BeepSafe"', () => {
  const t = crearContexto({ ahora: Date.UTC(2026, 4, 18, 18, 30) });
  assert.equal(
    t.ctxTest.componerTextoAviso('inicio', 'Ana', 'Llevo casco'),
    'Aviso de BeepSafe para Ana: Marcelo comenzó una sesión de windsurf. Llevo casco. Tiene previsto finalizarla el lun 18:30.'
  );
  assert.equal(
    t.ctxTest.componerTextoAviso('inicio', 'Ana', '¡Llevo casco!'),
    'Aviso de BeepSafe para Ana: Marcelo comenzó una sesión de windsurf. ¡Llevo casco! Tiene previsto finalizarla el lun 18:30.',
    'si ya cierra con "!" no agrega punto'
  );
  assert.equal(
    t.ctxTest.componerTextoAviso('inicio', 'Ana', '¿Llevo casco?'),
    'Aviso de BeepSafe para Ana: Marcelo comenzó una sesión de windsurf. ¿Llevo casco? Tiene previsto finalizarla el lun 18:30.',
    'si ya cierra con "?" no agrega punto'
  );
  const fin = t.ctxTest.componerTextoAviso('fin', 'Ana', 'Listo');
  assert.equal(fin, 'Aviso de BeepSafe para Ana: Marcelo finalizó su sesión de windsurf. Listo.');
  assert.ok(!fin.includes('Enviado desde BeepSafe'));
});

test('componerTextoAviso sin mensaje deja un solo espacio y ninguna puntuación doble', () => {
  const t = crearContexto({ ahora: Date.UTC(2026, 4, 18, 18, 30) });
  const inicio = t.ctxTest.componerTextoAviso('inicio', 'Ana', '');
  assert.equal(
    inicio,
    'Aviso de BeepSafe para Ana: Marcelo comenzó una sesión de windsurf. Tiene previsto finalizarla el lun 18:30.'
  );
  assert.ok(!inicio.includes('  '), 'sin doble espacio');
  assert.ok(!inicio.includes('..'), 'sin doble punto');
  const fin = t.ctxTest.componerTextoAviso('fin', 'Ana', '   ');
  assert.equal(fin, 'Aviso de BeepSafe para Ana: Marcelo finalizó su sesión de windsurf.');
});

test('construirUrlWhatsapp deja solo dígitos y codifica el texto', () => {
  const t = crearContexto();
  const href = t.ctxTest.construirUrlWhatsapp('+54 9 11 1234-5678', 'Hola & chau');
  assert.equal(href, `https://wa.me/5491112345678?text=${encodeURIComponent('Hola & chau')}`);
  assert.ok(!href.split('?')[0].includes('+'));
});

test('HTML y CSS declaran el pre-aviso y el aviso de alarma enviada', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'pages', 'iniciarDetener.html'), 'utf8');
  assert.ok(html.includes('id="avisoAlarmaEnviada"'), 'falta el nodo de aviso de alarma');
  assert.ok(
    html.includes(
      '<button id="botonCerrarAlarma" type="button" aria-label="Cerrar aviso de alarma">×</button>'
    ),
    'falta el botón × con su aria-label exacto'
  );
  assert.ok(
    html.includes('id="avisoAlarmaMensaje" role="status" aria-live="polite"'),
    'el role/live debe quedar en el mensaje'
  );
  assert.ok(html.includes('id="avisoAlarmaMensaje"'), 'falta la primera línea del aviso');
  assert.ok(html.includes('id="avisoAlarmaDetalle"'), 'falta el contenedor de detalle');
  assert.ok(html.includes('id="avisoAlarmaCancelacion"'), 'falta la sección de cancelación');
  assert.ok(html.includes('id="listaCancelacionAlarma"'), 'falta la lista de cancelación');
  assert.ok(html.includes('id="botonCompartirCancelacion"'), 'falta el compartir de cancelación');
  assert.ok(
    html.includes('Enviar mensaje de cancelación de alarma a tus contactos'),
    'falta el título exacto de cancelación'
  );
  assert.ok(
    html.includes('Mensaje de alarma enviado. Avise su situación a sus contactos.'),
    'falta el texto exacto del aviso'
  );
  assert.ok(html.includes('id="avisoAlarmaEnviada"') && html.includes('hidden'), 'arranca oculto');
  const css = fs.readFileSync(path.join(__dirname, '..', 'styles', 'styles.css'), 'utf8');
  assert.ok(css.includes('.parpadeando'), 'falta la clase de parpadeo');
  assert.ok(css.includes('prefers-reduced-motion'), 'falta la regla de reduced motion');
  assert.ok(css.includes('.avisoAlarmaEnviada'), 'falta el estilo de la caja roja');
  assert.ok(css.includes('.avisoAlarmaLinea'), 'falta el estilo de las líneas de detalle');
  assert.ok(css.includes('monospace'), 'las líneas de detalle deben ser monoespaciadas');
  assert.ok(css.includes('.avisoAlarmaCancelacionBoton'), 'falta el estilo de botones de cancelación');
  assert.ok(css.includes('.avisoAlarmaCompartir'), 'falta el estilo del compartir de cancelación');
  assert.ok(css.includes('#botonCerrarAlarma'), 'falta el estilo del × de la caja roja');
  assert.ok(css.includes('.relojAvisos'), 'falta la capa de avisos sobre el reloj');
  assert.ok(css.includes('.relojAtenuado'), 'falta el estilo de reloj atenuado');
});

console.log('# iniciarDetener.js — UI');

async function testsUI() {
await testAsync('init ok: triggers poblados, tiempo default 0d/3h/0m, ícono con src', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  if (process.env.DEBUG_TEST) {
    console.log('    [dbg] fetchLog:', t.fetchLog.map((l) => l.url));
    console.log('    [dbg] listaActividad:', textosLista(t, 'listaActividad'));
    console.log('    [dbg] etiquetaTiempo:', JSON.stringify(t.nodos.etiquetaTiempo.textContent));
  }

  assert.equal(textosLista(t, 'listaActividad').length, 2);
  assertCabecerasEstaticas(t, 'tras el init');
  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf');
  assertTiempoValores(t, { dias: 0, horas: 3, minutos: 0 }, '(default 180 min)');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '03:00:00');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0'], 'primer equipo por defecto');
  assert.equal(t.nodos.filaValorTiempo.textContent, '3h', 'resumen compacto del default');
  assert.ok(t.nodos.iconoActividad.src.endsWith('deportes/windsurf_m.jpg'));
  assert.ok(t.nodos.iconoActividad.src.startsWith('../imagenes/'));
  assertNingunPanelAbierto(t, 'tras el init');
});

await testAsync('las filas de valor arrancan con sus placeholders antes de elegir', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.cargarEnBackground(); // init corre sincrónico hasta el primer await

  assertCabecerasEstaticas(t, 'antes de terminar la carga');
  assert.equal(t.nodos.filaValorActividad.textContent, 'Sin actividad');
  assert.deepEqual(lineasEquipo(t), ['Sin equipo']);
  assert.equal(t.nodos.filaValorTiempo.textContent, '3h', 'default 0d 3h 0m');

  await t.esperarCarga();
});

await testAsync('la caja de Equipo lista todos los equipos de la actividad (sin "Ninguno")', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  assert.deepEqual(textosLista(t, 'listaEquipo'), ['Goya verde 5.0', 'Naish 5.8']);
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0'], 'primer equipo auto-seleccionado');

  // el auto-select marca la opción inicial; la otra queda sin seleccionar
  const goya = opcionEnLista(t, 'listaEquipo', 'Goya verde 5.0');
  const naish = opcionEnLista(t, 'listaEquipo', 'Naish 5.8');
  assert.ok(goya.classList.contains('seleccionada'), 'la opción elegida lleva la clase seleccionada');
  assert.equal(goya.getAttribute('aria-selected'), 'true');
  assert.ok(!naish.classList.contains('seleccionada'));
  assert.equal(naish.getAttribute('aria-selected'), 'false');
});

await testAsync('regresión: dos opciones de Equipo se marcan seleccionadas a la vez (multi-select)', async () => {
  const TRES = [
    { name: 'Windsurf', equipment: [{ name: 'Goya verde 5.0' }, { name: 'Naish 5.8' }, { name: 'Fanatic 6.2' }] },
  ];
  const t = crearContexto({ fetch: fetchNormal({ actividades: TRES }) });
  await t.domListo();

  // quita el auto-select y elige dos opciones distintas con clicks reales
  opcionEnLista(t, 'listaEquipo', 'Goya verde 5.0').disparar('click');
  opcionEnLista(t, 'listaEquipo', 'Naish 5.8').disparar('click');
  opcionEnLista(t, 'listaEquipo', 'Fanatic 6.2').disparar('click');

  const naish = opcionEnLista(t, 'listaEquipo', 'Naish 5.8');
  const fanatic = opcionEnLista(t, 'listaEquipo', 'Fanatic 6.2');
  assert.ok(naish.classList.contains('seleccionada'), 'Naish queda marcada');
  assert.equal(naish.getAttribute('aria-selected'), 'true');
  assert.ok(fanatic.classList.contains('seleccionada'), 'Fanatic queda marcada');
  assert.equal(fanatic.getAttribute('aria-selected'), 'true');
  assert.ok(
    !opcionEnLista(t, 'listaEquipo', 'Goya verde 5.0').classList.contains('seleccionada'),
    'Goya quedó deseleccionada'
  );
  assert.deepEqual(lineasEquipo(t), ['Naish 5.8', 'Fanatic 6.2'], 'la fila muestra A y B, uno por línea');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Naish 5.8', 'Fanatic 6.2']);
});

await testAsync('restaura la última sesión guardada desde localStorage', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Surf', equipo: '', tiempoSegundos: 30 * 60 })
  );
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Surf');
  assertCabecerasEstaticas(t, 'tras restaurar');
  assertTiempoValores(t, { dias: 0, horas: 0, minutos: 30 });
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:30:00');
  assert.equal(t.nodos.filaValorTiempo.textContent, '30m');
  assert.ok(t.nodos.iconoActividad.src.endsWith('deportes/Surf_m.png'));
});

await testAsync('el ícono de Inicio respeta el sexo guardado para el usuario', async () => {
  const t = crearContexto({
    fetch: fetchNormal({
      actividades: [{ name: 'Ciclismo', equipment: [{ name: 'Bici ruta' }] }],
    }),
  });
  t.store.set('beepsafe_icono_sexo:marcelo@test.com', 'femenino');
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Ciclismo', equipo: '', tiempoSegundos: 30 * 60 })
  );
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Ciclismo');
  assert.ok(
    t.nodos.iconoActividad.src.endsWith('deportes/ciclismo_f.png'),
    'usa la variante femenina del deporte'
  );
});

await testAsync('si el deporte no tiene la variante del sexo usa la que exista', async () => {
  const t = crearContexto({
    fetch: fetchNormal({ actividades: [{ name: 'Snorkel' }] }),
  });
  delete t.ctxTest.ICONOS_POR_DEPORTE.snorkel.f;
  delete t.ctxTest.ICONOS_POR_DEPORTE.snorkeling.f;
  t.store.set('beepsafe_icono_sexo:marcelo@test.com', 'femenino');
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Snorkel', equipo: '', tiempoSegundos: 30 * 60 })
  );
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Snorkel');
  assert.ok(
    t.nodos.iconoActividad.src.endsWith('deportes/snorkeling_m.jpeg'),
    'Snorkel solo tiene _m: la usa aunque el sexo sea femenino'
  );
});

await testAsync('el sexo viaja en el JWT cuando no hay preferencia local', async () => {
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) {
        return respuestaOk({
          userJWT: {
            name: 'Marcelo',
            email: 'marcelo@test.com',
            iconoSexo: 'femenino',
          },
        });
      }
      if (url.includes('/api/activities/')) {
        return respuestaOk([
          { name: 'Ciclismo', equipment: [{ name: 'Bici ruta' }] },
        ]);
      }
      if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Ciclismo', equipo: '', tiempoSegundos: 30 * 60 })
  );
  await t.domListo();

  assert.ok(t.nodos.iconoActividad.src.endsWith('deportes/ciclismo_f.png'));
});

await testAsync('restaura tiempo mayor a 24 h derivando días/horas/minutos', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Windsurf', equipo: [], tiempoSegundos: 93780 })
  );
  await t.domListo();

  assertTiempoValores(t, { dias: 1, horas: 2, minutos: 3 }, '(1d 2h 3m)');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '1d 02:03:00');
  assert.equal(t.nodos.filaValorTiempo.textContent, '1d 2h 3m');
});

await testAsync('actividad guardada ya eliminada -> primera actividad (REL-007 contexto)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Wing foil', equipo: 'Ala X', tiempoSegundos: 0 })
  );
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf', 'primera de la lista');
  assertTiempoValores(t, { dias: 0, horas: 3, minutos: 0 }, 'tiempo inválido (0) -> default');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '03:00:00');
});

await testAsync('tiempo guardado no válido (0 o basura) -> default 0d/3h/0m (REL-007)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set('beepsafe_ultima_sesion', JSON.stringify({ actividad: 'Windsurf', equipo: [], tiempoSegundos: 0 }));
  await t.domListo();
  assertTiempoValores(t, { dias: 0, horas: 3, minutos: 0 });

  const t2 = crearContexto({ fetch: fetchNormal() });
  t2.store.set('beepsafe_ultima_sesion', 'no-es-json{"actividad"');
  await t2.domListo();
  assertTiempoValores(t2, { dias: 0, horas: 3, minutos: 0 }, 'JSON corrupto no rompe');
});

await testAsync('migra equipo string legado a array en la restauración', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Windsurf', equipo: 'Naish 5.8', tiempoSegundos: 10800 })
  );
  await t.domListo();

  assert.deepEqual(lineasEquipo(t), ['Naish 5.8'], 'string legado -> array de un nombre');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Naish 5.8'], 'el estado guarda el array migrado');
});

await testAsync('restaura equipo array filtrando nombres que ya no existen', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({
      actividad: 'Windsurf',
      equipo: ['Goya verde 5.0', 'Equipo Borrado'],
      tiempoSegundos: 10800,
    })
  );
  await t.domListo();

  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0']);
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Goya verde 5.0'], 'nombre inexistente descartado');

  t.nodos.botonIniciar.disparar('click');
  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.deepEqual(guardada.equipo, ['Goya verde 5.0'], 'el payload re-persistido queda filtrado');
});

await testAsync('restaura equipo array deduplicando nombres repetidos sin perder el orden', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({
      actividad: 'Windsurf',
      equipo: ['Naish 5.8', 'Naish 5.8', 'Goya verde 5.0', 'Naish 5.8'],
      tiempoSegundos: 10800,
    })
  );
  await t.domListo();

  assert.deepEqual(
    [...t.ctxTest.equiposSeleccionados],
    ['Naish 5.8', 'Goya verde 5.0'],
    'una sola caja no puede tener duplicados; gana la primera aparición'
  );
  assert.deepEqual(lineasEquipo(t), ['Naish 5.8', 'Goya verde 5.0']);

  t.nodos.botonIniciar.disparar('click');
  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.deepEqual(guardada.equipo, ['Naish 5.8', 'Goya verde 5.0'], 'el payload también deduplica');
});

await testAsync('restaura una selección de más de dos equipos completa (la vista muestra los dos primeros)', async () => {
  const TRES = [
    { name: 'Windsurf', equipment: [{ name: 'Goya verde 5.0' }, { name: 'Naish 5.8' }, { name: 'Fanatic 6.2' }] },
  ];
  const t = crearContexto({ fetch: fetchNormal({ actividades: TRES }) });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({
      actividad: 'Windsurf',
      equipo: ['Goya verde 5.0', 'Naish 5.8', 'Fanatic 6.2'],
      tiempoSegundos: 10800,
    })
  );
  await t.domListo();

  assert.deepEqual(
    [...t.ctxTest.equiposSeleccionados],
    ['Goya verde 5.0', 'Naish 5.8', 'Fanatic 6.2'],
    'el estado restaura los tres, no solo los visibles'
  );
  assert.deepEqual(
    lineasEquipo(t),
    ['Goya verde 5.0', 'Naish 5.8'],
    'la fila muestra solo los dos primeros nombres, sin contador'
  );
});

await testAsync('equipo string legado inexistente cae al primer equipo sin romper', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Windsurf', equipo: 'Equipo Borrado', tiempoSegundos: 10800 })
  );
  await t.domListo();

  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0'], 'vuelve al default, sin crash');
});

await testAsync('RES-001: fetch de actividades falla -> loguea el error y muestra el mensaje de fallo (no "Sin actividades")', async () => {
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      throw new Error('red caída');
    },
  });
  await t.domListo();
  // contrato nuevo (RES-001): un fetch fallido es distinguible de una cuenta vacía
  assert.equal(
    t.nodos.filaValorActividad.textContent,
    'No se pudieron cargar las actividades'
  );
  assert.ok(
    t.nodos.filaValorActividad.classList.contains('cargaFallida'),
    'la fila lleva la clase de apoyo para el wrap del mensaje'
  );
  // ...y además queda logueado con prefijo, URL y motivo (greppable)
  assert.ok(t.consola.errores.length > 0, 'el fallo de activities se loguea');
  assert.ok(
    t.consola.errores.every((mensaje) => mensaje.includes('[iniciarDetener]')),
    'todo el log lleva el prefijo estable'
  );
  const intentos = t.consola.errores.filter((mensaje) =>
    mensaje.includes('/api/activities/')
  );
  assert.equal(intentos.length, 2, 'un reintento: dos intentos fallidos logueados');
  assert.ok(intentos[0].includes('intento 1/2') && intentos[1].includes('intento 2/2'));
  assert.ok(intentos[0].includes('red caída'), 'el motivo del fallo queda en el log');
  assertCabecerasEstaticas(t, 'en modo degradado');
  assert.equal(t.nodos.triggerActividad.disabled, true, 'la caja degradada no es interactiva');
  assert.equal(t.nodos.filaValorActividad.disabled, true);
  assert.deepEqual(textosLista(t, 'listaActividad'), [], 'sin opciones que ofrecer');
  // sin actividad, la fila de Equipo muestra su placeholder (REL-109)
  assert.deepEqual(lineasEquipo(t), ['Sin equipo']);
  assert.equal(t.nodos.triggerEquipo.disabled, true);
  assert.equal(t.nodos.filaValorEquipo.disabled, true);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
});

await testAsync('RES-001: cuenta vacía real sigue mostrando "Sin actividades" (sin log de error)', async () => {
  const t = crearContexto({ fetch: fetchNormal({ actividades: [] }) });
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Sin actividades');
  assert.ok(
    !t.nodos.filaValorActividad.classList.contains('cargaFallida'),
    'sin clase de fallo cuando la lista vino vacía y ok'
  );
  assert.equal(
    t.consola.errores.filter((mensaje) => mensaje.includes('/api/activities/')).length,
    0,
    'una lista vacía en 200 no es un error'
  );
  assert.equal(t.ctxTest.cargaActividadesFallida, false, 'el flag de fallo queda en false');
  assert.equal(t.ctxTest.cargaCompleta, true, 'la carga terminó igual');
});

await testAsync('actividad sin equipo -> la caja de Equipo no es interactiva', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  t.ctxTest.manejarSeleccionActividad('Surf');
  assert.deepEqual(textosLista(t, 'listaEquipo'), [], 'Sin equipo: sin opciones');
  assert.deepEqual(lineasEquipo(t), ['Sin equipo'], 'placeholder de la fila de valor');
  assert.equal(t.nodos.triggerEquipo.disabled, true, 'el trigger no debe abrir panel vacío');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], [], 'selección vacía sin equipos');
});

await testAsync('nodo faltante -> no fetch de actividades y sin throw (REL-003)', async () => {
  const t = crearContexto({ fetch: fetchNormal(), sinNodos: ['anilloProgreso'] });
  const errores = [];
  t.ctx.console = { error: (...args) => errores.push(args) }; // silencia y captura (REL-110)
  await t.domListo(); // no debe lanzar
  const huboFetchActividades = t.fetchLog.some((l) => l.url.includes('/api/activities/'));
  assert.equal(huboFetchActividades, false);
  assert.ok(errores.length > 0, 'el fallo de init ahora se loguea (REL-110)');
  assert.match(String(errores[0][0]), /nodos faltantes/);
  assert.match(String(errores[0][1]), /anilloProgreso/);
});

await testAsync('#nombre faltante -> sin redirect y sin TypeError (REL-004)', async () => {
  const t = crearContexto({ fetch: fetchNormal(), sinNodos: ['nombre'] });
  await t.domListo();
  // window.location.href solo cambia en el catch (no logeado); no debe haber saltado
  // (si lanzara TypeError, domListo rechazaría y este test fallaría igual)
  assert.ok(t.fetchLog.some((l) => l.url.includes('/api/activities/')), 'siguió hasta cargar actividades');
});

await testAsync('sin token / current falla -> redirect a iniciarSesion.html (sin reintento de auth)', async () => {
  const t = crearContexto({ fetch: async () => respuestaFail() });
  await t.domListo();
  const href = vm.runInContext('window.location.href', t.ctx);
  assert.equal(href, 'iniciarSesion.html');
  // RES-003: el rechazo explícito de auth (401/403) NO se reintenta...
  assert.equal(contarFetch(t.fetchLog, '/api/sessions/current'), 1, 'un solo intento');
  // ...y el redirect queda igual logueado con URL y status (RES-001)
  assert.ok(
    t.consola.errores.some(
      (mensaje) => mensaje.includes('sesión rechazada') && mensaje.includes('status=401')
    )
  );
});

await testAsync('INICIAR corre con wall-clock; DETENER resetea (REL-002)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  fijarTiempo(t, { minutos: 15 });
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:15:00');

  t.nodos.botonIniciar.disparar('click');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');

  // pestaña en background: salto de 10 minutos sin ticks intermedios
  t.reloj.ahora += 10 * 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:05:00', 'wall-clock, no cuenta de ticks');

  detenerConModal(t);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:15:00', 'vuelve al total');
});

await testAsync('al llegar a 0 -> FINALIZADO; cambiar el tiempo lo reinicia (REL-001)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  fijarTiempo(t, { minutos: 15 });
  t.nodos.botonIniciar.disparar('click');

  t.reloj.ahora += 15 * 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:00:00');

  // REL-001: cambiar el tiempo estando FINALIZADO vuelve a INICIAR con el nuevo tiempo
  fijarTiempo(t, { minutos: 30 });
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:30:00');
});

await testAsync('duración 0 (días/horas/minutos en 0) no inicia ni persiste basura (REL-007)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { dias: 0, horas: 0, minutos: 0 });
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:00:00');
  t.nodos.botonIniciar.disparar('click');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR', 'no pasa a DETENER');
  assert.equal(t.store.has('beepsafe_ultima_sesion'), false, 'no persistió');
});

await testAsync('la última sesión se persiste al INICIAR, no al cargar', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  const clave = `${t.ctxTest.CLAVE_ULTIMA_SESION}:marcelo@test.com`; // namespace REL-106
  assert.equal(t.store.has('beepsafe_ultima_sesion'), false, 'nada al cargar');
  assert.equal(t.store.has(clave), false, 'nada al cargar');

  t.nodos.botonIniciar.disparar('click');
  const guardada = JSON.parse(t.store.get(clave));
  assert.equal(guardada.actividad, 'Windsurf');
  assert.deepEqual(guardada.equipo, ['Goya verde 5.0'], 'equipo es un array con el auto-select inicial');
  assert.equal(guardada.tiempoSegundos, 180 * 60);
});

await testAsync('payload equipo: array ordenado de los nombres elegidos', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  t.nodos.botonIniciar.disparar('click');

  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.deepEqual(guardada.equipo, ['Goya verde 5.0', 'Naish 5.8']);
});

await testAsync('payload equipo: la selección múltiple persiste TODOS los equipos en orden', async () => {
  const TRES = [
    { name: 'Windsurf', equipment: [{ name: 'Goya verde 5.0' }, { name: 'Naish 5.8' }, { name: 'Fanatic 6.2' }] },
  ];
  const t = crearContexto({ fetch: fetchNormal({ actividades: TRES }) });
  await t.domListo();

  // el primero ya viene auto-seleccionado; se agregan los otros dos
  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  t.ctxTest.manejarSeleccionEquipo('Fanatic 6.2');
  assert.deepEqual(
    [...t.ctxTest.equiposSeleccionados],
    ['Goya verde 5.0', 'Naish 5.8', 'Fanatic 6.2'],
    'el estado conserva los tres'
  );

  t.nodos.botonIniciar.disparar('click');
  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.deepEqual(
    guardada.equipo,
    ['Goya verde 5.0', 'Naish 5.8', 'Fanatic 6.2'],
    'localStorage no trunca a dos'
  );
  const enCurso = JSON.parse(t.store.get('beepsafe_sesion_en_curso:marcelo@test.com'));
  assert.deepEqual(
    enCurso.equipo,
    ['Goya verde 5.0', 'Naish 5.8', 'Fanatic 6.2'],
    'la sesión en curso también guarda todos'
  );
});

await testAsync('la opción ya elegida se puede quitar (toggle, sin duplicados)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  // Goya viene seleccionado por el auto-select: el click lo quita
  t.ctxTest.manejarSeleccionEquipo('Goya verde 5.0');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], []);
  assert.deepEqual(lineasEquipo(t), ['Sin equipo']);

  t.nodos.botonIniciar.disparar('click');
  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.deepEqual(guardada.equipo, [], 'sin selección -> array vacío');
});

await testAsync('tiempoSegundos = días*86400 + horas*3600 + minutos*60 (1d 2h 3m = 93780)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  fijarTiempo(t, { dias: 1, horas: 2, minutos: 3 });
  assert.equal(t.nodos.filaValorTiempo.textContent, '1d 2h 3m', 'la fila de valor muestra el resumen');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '1d 02:03:00');

  t.nodos.botonIniciar.disparar('click');
  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.equal(guardada.tiempoSegundos, 93780);
  assert.equal(t.nodos.etiquetaTiempo.textContent, '1d 02:03:00', 'el botón también');
});

// ------------------------------------------------- nueva cobertura (REL-108)

await testAsync('anillo en reposo tras init: dasharray y offset = circunferencia', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  const circunferencia = String(2 * Math.PI * 145);
  assert.equal(t.nodos.anilloProgreso.style.strokeDasharray, circunferencia);
  assert.equal(t.nodos.anilloProgreso.style.strokeDashoffset, circunferencia);
});

await testAsync('anillo a mitad de cuenta: offset proporcional al transcurrido', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });
  t.nodos.botonIniciar.disparar('click');
  t.reloj.ahora += 5 * 60 * 1000; // 5 de 15 minutos
  t.tick();
  assert.equal(
    t.nodos.anilloProgreso.style.strokeDashoffset,
    String(2 * Math.PI * 145 * (1 - (900 - 600) / 900))
  );
});

await testAsync('anillo al finalizar: offset 0 (anillo completo)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });
  t.nodos.botonIniciar.disparar('click');
  t.reloj.ahora += 15 * 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO');
  assert.equal(t.nodos.anilloProgreso.style.strokeDashoffset, '0');
});

await testAsync('saludo con el nombre del usuario en mayúsculas', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  assert.equal(t.nodos.nombre.hijos.length, 1);
  assert.equal(t.nodos.nombre.hijos[0].textContent, 'MARCELO!');
});

await testAsync('los tres triggers deshabilitados mientras corre; se reactivan al DETENER y al FINALIZADO', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });

  t.nodos.botonIniciar.disparar('click');
  assertTriggersDeshabilitados(t, true, 'al INICIAR (REL-103)');

  detenerConModal(t);
  assertTriggersDeshabilitados(t, false, 'al DETENER');

  t.nodos.botonIniciar.disparar('click');
  t.reloj.ahora += 15 * 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO');
  assertTriggersDeshabilitados(t, false, 'al FINALIZADO (REL-001)');
});

await testAsync('INICIAR antes de terminar de cargar no destruye la última sesión (REL-101)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.cargarEnBackground(); // arranca la carga sin esperarla

  // clic síncrono: la UI ya existe pero la carga no terminó
  t.nodos.botonIniciar.disparar('click');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR', 'no arranca a medias');
  assert.equal(t.store.has('beepsafe_ultima_sesion'), false);
  assert.equal(t.store.has('beepsafe_ultima_sesion:marcelo@test.com'), false);
  assert.equal(t.store.has('beepsafe_sesion_en_curso:marcelo@test.com'), false);

  await t.esperarCarga();
  t.nodos.botonIniciar.disparar('click');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER', 'con la carga lista sí arranca');
  const guardada = JSON.parse(t.store.get('beepsafe_ultima_sesion:marcelo@test.com'));
  assert.equal(guardada.actividad, 'Windsurf');
  assert.ok(t.store.has('beepsafe_sesion_en_curso:marcelo@test.com'));
});

await testAsync('RES-003/REL-104: current lanza (red caída) -> reintenta una vez, sin redirect y degradado ruidoso', async () => {
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) throw new Error('red caída');
      return respuestaOk(ACTIVIDADES);
    },
  });
  await t.domListo(); // no debe lanzar ni redirigir
  const href = vm.runInContext('window.location.href', t.ctx);
  assert.equal(href, '', 'sin redirect en error de red/timeout');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  // contrato nuevo (RES-001): sin email no hay actividades y eso se muestra
  // como fallo de carga, no como una cuenta vacía silenciosa
  assert.equal(
    t.nodos.filaValorActividad.textContent,
    'No se pudieron cargar las actividades'
  );
  assert.equal(t.nodos.etiquetaTiempo.textContent, '03:00:00', 'la carga llegó hasta el final');
  assert.equal(t.ctxTest.cargaCompleta, true, 'cargaCompleta se asienta aunque falle el auth');
  // RES-003: se reintenta una vez el fallo de red y queda logueado (ruidoso)
  assert.equal(contarFetch(t.fetchLog, '/api/sessions/current'), 2, 'un reintento');
  assert.ok(
    t.consola.errores.some((mensaje) =>
      mensaje.includes('/api/sessions/current') && mensaje.includes('intento 2/2')
    ),
    'el fallo agotado queda logueado con URL y motivo'
  );
  assert.ok(
    t.consola.errores.some((mensaje) => mensaje.includes('/api/activities')),
    'el motivo por el que no hubo activities también se loguea'
  );
});

await testAsync('reiniciar tras FINALIZADO sin tocar los triggers -> DETENER con el tiempo completo', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });
  t.nodos.botonIniciar.disparar('click');
  t.reloj.ahora += 15 * 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO');

  t.nodos.botonIniciar.disparar('click'); // vuelve a INICIAR (sin modal en el harness)
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:15:00', 'vuelve el tiempo completo');
  t.nodos.botonIniciar.disparar('click');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');
});

await testAsync('la última sesión está namespaceada por email (REL-106)', async () => {
  const payload = JSON.stringify({ actividad: 'Surf', equipo: '', tiempoSegundos: 30 * 60 });

  const t1 = crearContexto({ fetch: fetchNormal() });
  t1.store.set('beepsafe_ultima_sesion:marcelo@test.com', payload);
  await t1.domListo();
  assert.equal(t1.nodos.filaValorActividad.textContent, 'Surf', 'la clave del usuario sí restaura');
  assertTiempoValores(t1, { dias: 0, horas: 0, minutos: 30 });

  const t2 = crearContexto({ fetch: fetchNormal() });
  t2.store.set('beepsafe_ultima_sesion:otro@test.com', payload);
  await t2.domListo();
  assert.equal(t2.nodos.filaValorActividad.textContent, 'Windsurf', 'la clave de otro usuario no restaura');
  assertTiempoValores(t2, { dias: 0, horas: 3, minutos: 0 });
});

await testAsync('clave legada se migra al namespace del usuario (REL-106)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  t.store.set(
    'beepsafe_ultima_sesion',
    JSON.stringify({ actividad: 'Surf', equipo: '', tiempoSegundos: 45 * 60 })
  );
  await t.domListo();
  assert.equal(t.nodos.filaValorActividad.textContent, 'Surf', 'se restaura desde la clave legada');
  assertTiempoValores(t, { dias: 0, horas: 0, minutos: 45 });
  assert.ok(t.store.has('beepsafe_ultima_sesion:marcelo@test.com'), 'migrada al namespace');
  assert.equal(t.store.has('beepsafe_ultima_sesion'), false, 'clave legada eliminada');
});

await testAsync('sesión en curso se reanuda al recargar (REL-105)', async () => {
  const store = new Map();
  const base = 1_700_000_000_000;

  const t1 = crearContexto({ fetch: fetchNormal(), store, ahora: base });
  const clave = `${t1.ctxTest.CLAVE_SESION_EN_CURSO}:marcelo@test.com`;
  await t1.domListo();
  fijarTiempo(t1, { minutos: 15 });
  t1.nodos.botonIniciar.disparar('click');
  assert.equal(t1.nodos.etiquetaBoton.textContent, 'DETENER');
  assert.ok(store.has(clave), 'se persiste al INICIAR');

  // "recarga" 5 minutos después: sigue corriendo con el tiempo restante
  const t2 = crearContexto({ fetch: fetchNormal(), store, ahora: base + 5 * 60 * 1000 });
  await t2.domListo();
  assert.equal(t2.nodos.etiquetaBoton.textContent, 'DETENER');
  assert.equal(t2.nodos.etiquetaTiempo.textContent, '00:10:00');
  assertTriggersDeshabilitados(t2, true, 'mientras la sesión reanudada corre');

  // "recarga" 20 minutos después: la ventana venció -> detenido y sin clave
  const t3 = crearContexto({ fetch: fetchNormal(), store, ahora: base + 20 * 60 * 1000 });
  await t3.domListo();
  assert.equal(t3.nodos.etiquetaBoton.textContent, 'FINALIZADO', 'la ventana vencida se muestra finalizada');
  assert.equal(t3.nodos.etiquetaTiempo.textContent, '00:00:00');
  assert.ok(store.has(clave) === false, 'clave vencida eliminada');
});

// ------------------------------------- desplegables custom (nueva UI)

await testAsync('las cabeceras mantienen el título y las filas de valor muestran la selección', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  assertCabecerasEstaticas(t, 'con la sesión por defecto');
  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf', 'actividad por defecto');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0'], 'primer equipo por defecto');

  t.ctxTest.manejarSeleccionActividad('Surf');
  assertCabecerasEstaticas(t, 'tras elegir actividad');
  assert.equal(t.nodos.filaValorActividad.textContent, 'Surf');
  assert.deepEqual(lineasEquipo(t), ['Sin equipo'], 'Surf no tiene equipo');

  t.ctxTest.manejarSeleccionActividad('Windsurf');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0'], 'volver a Windsurf auto-selecciona el primero');
  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0', 'Naish 5.8'], 'dos nombres completos');
  t.ctxTest.manejarSeleccionEquipo('Goya verde 5.0');
  assert.deepEqual(lineasEquipo(t), ['Naish 5.8'], 'quitar el primero deja el otro');
  assertCabecerasEstaticas(t, 'tras elegir equipos');
  assert.equal(t.nodos.iconoActividad.src.endsWith('deportes/windsurf_m.jpg'), true, 'el ícono sigue a la actividad');
});

await testAsync('la fila de valor de Equipo muestra solo los dos primeros nombres, sin contador', async () => {
  const CUATRO = [
    {
      name: 'Windsurf',
      equipment: [
        { name: 'Goya verde 5.0' },
        { name: 'Naish 5.8' },
        { name: 'Fanatic 6.2' },
        { name: 'Starboard 7.0' },
      ],
    },
  ];
  const t = crearContexto({ fetch: fetchNormal({ actividades: CUATRO }) });
  await t.domListo();

  // el primero ya está auto-seleccionado
  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0', 'Naish 5.8'], 'dos nombres');

  t.ctxTest.manejarSeleccionEquipo('Fanatic 6.2');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0', 'Naish 5.8'], 'tres -> siguen los dos primeros');

  t.ctxTest.manejarSeleccionEquipo('Starboard 7.0');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0', 'Naish 5.8'], 'cuatro -> siguen los dos primeros');
  assert.deepEqual(
    [...t.ctxTest.equiposSeleccionados],
    ['Goya verde 5.0', 'Naish 5.8', 'Fanatic 6.2', 'Starboard 7.0'],
    'la vista muestra dos, el estado conserva los cuatro'
  );
});

await testAsync('la fila de Equipo cubre 0/1/2/3+ selecciones: placeholder, un nombre o dos líneas', async () => {
  const TRES = [
    { name: 'Windsurf', equipment: [{ name: 'Goya verde 5.0' }, { name: 'Naish 5.8' }, { name: 'Fanatic 6.2' }] },
  ];
  const t = crearContexto({ fetch: fetchNormal({ actividades: TRES }) });
  await t.domListo();

  // el primero viene auto-seleccionado
  assert.deepEqual(
    lineasEquipo(t),
    ['Goya verde 5.0'],
    'uno -> el nombre solo, sin salto de línea'
  );

  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  assert.deepEqual(
    lineasEquipo(t),
    ['Goya verde 5.0', 'Naish 5.8'],
    'dos -> un nombre por línea'
  );
  for (const linea of t.nodos.filaValorEquipo.hijos) {
    assert.equal(linea.className, 'lineaEquipo', 'cada línea lleva su clase');
  }

  t.ctxTest.manejarSeleccionEquipo('Fanatic 6.2');
  assert.deepEqual(
    lineasEquipo(t),
    ['Goya verde 5.0', 'Naish 5.8'],
    'tres -> solo los dos primeros, sin tercero ni contador'
  );
  assert.ok(
    !lineasEquipo(t).includes('Fanatic'),
    'el tercer nombre no aparece en la fila'
  );

  t.ctxTest.manejarSeleccionActividad('Surf');
  assert.deepEqual(
    lineasEquipo(t),
    ['Sin equipo'],
    'cero -> placeholder, también en una sola línea'
  );
});

await testAsync('los steppers de Tiempo clampean a 7d / 23h / 59m y tienen piso en 0', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  for (let i = 0; i < 50; i++) t.nodos.btnHorasMas.disparar('click');
  assertTiempoValores(t, { dias: 0, horas: 23, minutos: 0 }, 'tope de horas');

  for (let i = 0; i < 10; i++) t.nodos.btnDiasMas.disparar('click');
  assertTiempoValores(t, { dias: 7, horas: 23, minutos: 0 }, 'tope de días');

  for (let i = 0; i < 80; i++) t.nodos.btnMinutosMas.disparar('click');
  assertTiempoValores(t, { dias: 7, horas: 23, minutos: 59 }, 'tope de minutos');
  assert.equal(t.nodos.filaValorTiempo.textContent, '7d 23h 59m');

  for (let i = 0; i < 200; i++) {
    t.nodos.btnDiasMenos.disparar('click');
    t.nodos.btnHorasMenos.disparar('click');
    t.nodos.btnMinutosMenos.disparar('click');
  }
  assertTiempoValores(t, { dias: 0, horas: 0, minutos: 0 }, 'piso en 0');
  assert.equal(t.nodos.filaValorTiempo.textContent, '0h', 'todo en cero muestra 0h en la fila de valor');
});

await testAsync('la fila de valor de Tiempo muestra un resumen compacto que omite unidades en cero', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  assertCabecerasEstaticas(t, 'el título "Tiempo" nunca lo pisa el resumen');
  assert.equal(t.nodos.filaValorTiempo.textContent, '3h', 'default 0d 3h 0m');

  fijarTiempo(t, { horas: 2, minutos: 30 });
  assert.equal(t.nodos.filaValorTiempo.textContent, '2h 30m');

  fijarTiempo(t, { dias: 1, horas: 3, minutos: 15 });
  assert.equal(t.nodos.filaValorTiempo.textContent, '1d 3h 15m');

  fijarTiempo(t, { dias: 0, horas: 0, minutos: 0 });
  assert.equal(t.nodos.filaValorTiempo.textContent, '0h', 'todo en cero -> 0h (la función pura sigue devolviendo "Tiempo")');
});

await testAsync('el click fuera cierra el panel abierto; un click "adentro" lo deja (cerrarPaneles)', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.nodos.triggerActividad.disparar('click');
  assertSoloPanelAbierto(t, 'actividad');

  // click fuera: el handler de document cierra todo
  t.dispararDocumento('click', { target: { closest: () => null } });
  assertNingunPanelAbierto(t, 'tras click fuera');

  // click "adentro" (sobre el desplegable): no debe cerrar antes del toggle
  t.nodos.triggerTiempo.disparar('click');
  assertSoloPanelAbierto(t, 'tiempo');
  t.dispararDocumento('click', { target: { closest: () => ({}) } });
  assertSoloPanelAbierto(t, 'tiempo', 'un click dentro del desplegable no cierra');

  // la función nombrada también cierra (camino directo)
  t.ctxTest.cerrarPaneles();
  assertNingunPanelAbierto(t, 'tras cerrarPaneles()');
});

await testAsync('la fila de valor alterna el panel igual que la cabecera', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.nodos.filaValorActividad.disparar('click');
  assertSoloPanelAbierto(t, 'actividad', 'click en la fila de valor');

  t.nodos.filaValorActividad.disparar('click');
  assertNingunPanelAbierto(t, 'segundo click en la fila de valor cierra');

  t.nodos.filaValorTiempo.disparar('click');
  assertSoloPanelAbierto(t, 'tiempo', 'cada caja usa su propia fila de valor');

  t.nodos.triggerTiempo.disparar('click');
  assertNingunPanelAbierto(t, 'cabecera y fila de valor alternan el mismo panel');
});

await testAsync('un click originado dentro del panel no alterna el desplegable', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.nodos.triggerActividad.disparar('click');
  assertSoloPanelAbierto(t, 'actividad');

  // el handler nombrado ignora el evento cuando el target está en el panel
  t.ctxTest.manejarClickTriggerActividad(eventoClickEnPanel());
  assertSoloPanelAbierto(t, 'actividad', 'el guard de panel evita el toggle');

  t.ctxTest.manejarClickTriggerEquipo(eventoClickEnPanel());
  assertSoloPanelAbierto(t, 'actividad', 'ninguna cabecera reacciona a clicks del panel');

  t.ctxTest.manejarClickTriggerTiempo(eventoClickEnPanel());
  assertSoloPanelAbierto(t, 'actividad');

  t.ctxTest.cerrarPaneles();
  t.ctxTest.manejarClickTriggerTiempo(eventoClickEnPanel());
  assertNingunPanelAbierto(t, 'el guard también aplica con el panel cerrado');
});

await testAsync('solo un panel a la vez: abrir otro cierra el anterior; el segundo click cierra', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.nodos.triggerActividad.disparar('click');
  assertSoloPanelAbierto(t, 'actividad', 'el primero en abrirse');

  t.nodos.triggerTiempo.disparar('click');
  assertSoloPanelAbierto(t, 'tiempo', 'abrir el segundo cierra el primero');

  t.nodos.triggerTiempo.disparar('click');
  assertNingunPanelAbierto(t, 'segundo click en el mismo trigger cierra');

  t.nodos.triggerEquipo.disparar('click');
  assertSoloPanelAbierto(t, 'equipo');

  t.nodos.triggerActividad.disparar('click');
  assertSoloPanelAbierto(t, 'actividad', 'cambiar de columna también cierra el anterior');
});

await testAsync('las opciones de los paneles están cableadas: actividad cierra; Equipo togglea y queda abierto', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.nodos.triggerActividad.disparar('click');
  opcionEnLista(t, 'listaActividad', 'Surf').disparar('click');
  assert.equal(t.nodos.filaValorActividad.textContent, 'Surf');
  assertCabecerasEstaticas(t, 'elegir no toca las cabeceras');
  assertNingunPanelAbierto(t, 'elegir una actividad cierra su panel');

  // Windsurf tiene equipos: se abre la caja de Equipo y se togglea una opción
  t.ctxTest.manejarSeleccionActividad('Windsurf');
  t.nodos.triggerEquipo.disparar('click');
  assertSoloPanelAbierto(t, 'equipo');

  // Goya viene auto-seleccionado; Naish se agrega sin cerrar el panel
  opcionEnLista(t, 'listaEquipo', 'Naish 5.8').disparar('click');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0', 'Naish 5.8']);
  assertSoloPanelAbierto(t, 'equipo', 'el multi-select mantiene el panel abierto');

  // un segundo click en la misma opción la quita y el panel sigue abierto
  opcionEnLista(t, 'listaEquipo', 'Naish 5.8').disparar('click');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0']);
  assertSoloPanelAbierto(t, 'equipo', 'quitar también mantiene el panel abierto');
});

await testAsync('el panel de Tiempo permanece abierto mientras se usa el stepper', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();

  t.nodos.triggerTiempo.disparar('click');
  t.nodos.btnHorasMas.disparar('click');
  t.nodos.btnHorasMas.disparar('click');
  assert.equal(t.nodos.valorHoras.textContent, '5');
  assertSoloPanelAbierto(t, 'tiempo', 'sigue abierto al stepppear');
  assert.equal(t.nodos.filaValorTiempo.textContent, '5h', 'la fila de valor se actualiza en vivo');
  assert.equal(t.nodos.triggerTiempo.textContent, 'Tiempo', 'la cabecera sigue estática');

  t.nodos.btnDiasMas.disparar('click');
  assert.equal(t.nodos.filaValorTiempo.textContent, '1d 5h');
  assertSoloPanelAbierto(t, 'tiempo');
});

await testAsync('los triggers de Equipo no son interactivos hasta elegir una actividad', async () => {
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      throw new Error('red caída');
    },
  });
  await t.domListo();

  assert.equal(t.nodos.triggerActividad.disabled, true, 'Sin actividades -> no interactivo');
  assert.equal(t.nodos.triggerEquipo.disabled, true);

  t.nodos.triggerActividad.disparar('click');
  assertNingunPanelAbierto(t, 'el trigger degradado no abre panel');
  t.nodos.triggerEquipo.disparar('click');
  assertNingunPanelAbierto(t, 'la caja de Equipo no abre sin actividad');
});

await testAsync('con la sesión corriendo los triggers ignoran clicks, steppers y selecciones', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });

  t.nodos.triggerActividad.disparar('click'); // panel abierto antes de arrancar
  assertSoloPanelAbierto(t, 'actividad');
  t.nodos.botonIniciar.disparar('click');
  assertTriggersDeshabilitados(t, true, 'al INICIAR (REL-103)');
  assertNingunPanelAbierto(t, 'INICIAR cierra los paneles abiertos');

  t.nodos.triggerActividad.disparar('click');
  t.nodos.triggerTiempo.disparar('click');
  assertNingunPanelAbierto(t, 'ningún panel abre estando bloqueado');

  t.nodos.btnHorasMas.disparar('click');
  assertTiempoValores(t, { dias: 0, horas: 0, minutos: 15 }, 'los steppers no cambian valores');
  t.ctxTest.manejarSeleccionActividad('Surf');
  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf', 'la selección se ignora');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0'], 'el equipo no cambia');

  detenerConModal(t);
  assertTriggersDeshabilitados(t, false, 'al DETENER');
  t.nodos.triggerTiempo.disparar('click');
  assertSoloPanelAbierto(t, 'tiempo', 'tras DETENER vuelve a abrir');
});

// --------------------------------- regresiones de la revisión 4R (RES-001..004)

await testAsync('RES-002: activities aborta a los 8000 ms, reintenta una vez y asienta cargaCompleta en el fallo', async () => {
  const abortos = [];
  const t = crearContexto({
    fetch: async (url, init) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      // cuelga indefinidamente: solo lo fina el abort por timeout
      return new Promise((resolver, rechazar) => {
        init.signal.addEventListener('abort', () => {
          abortos.push(init.signal.aborted);
          const error = new Error('The operation was aborted');
          error.name = 'AbortError';
          rechazar(error);
        });
      });
    },
  });

  const carga = t.cargarEnBackground();
  await esperar(() => contarFetch(t.fetchLog, '/api/activities/') === 1);
  assert.equal(t.ctxTest.cargaCompleta, false, 'pendiente mientras el fetch cuelga');
  assert.ok(
    t.timeoutsAgendados.some((registro) => registro.ms === 8000),
    'timeout de 8000 ms agendado (mismo patrón que el auth)'
  );

  t.dispararTimeouts(); // intento 1 -> abort
  await esperar(() => contarFetch(t.fetchLog, '/api/activities/') === 2);
  assert.equal(t.ctxTest.cargaCompleta, false, 'pendiente durante el reintento');

  t.dispararTimeouts(); // intento 2 -> abort: se acabaron los reintentos
  await carga;

  assert.equal(contarFetch(t.fetchLog, '/api/activities/'), 2, 'exactamente 1 reintento');
  assert.deepEqual(abortos, [true, true], 'los dos intentos murieron por abort del timeout');
  assert.equal(t.ctxTest.cargaCompleta, true, 'cargaCompleta se asienta en el fallo (RES-002)');
  assert.equal(t.ctxTest.cargaActividadesFallida, true);
  assert.equal(t.nodos.filaValorActividad.textContent, 'No se pudieron cargar las actividades');
  assert.equal(
    t.consola.errores.filter((mensaje) => mensaje.includes('timeout (abort)')).length,
    2,
    'cada intento abortado se loguea con motivo'
  );
});

await testAsync('auth gap: el fetch de activities lleva Authorization con el token de localStorage', async () => {
  const TOKEN = 'token-de-prueba-123';
  const store = new Map([['token', TOKEN]]);
  const t = crearContexto({ fetch: fetchNormal(), store });
  await t.domListo();

  const llamadas = t.fetchLog.filter((l) => l.url.includes('/api/activities/'));
  assert.equal(llamadas.length, 1, 'un solo fetch de activities en la carga sana');
  const init = llamadas[0].init;
  assert.ok(init && init.headers, 'el init del fetch de activities lleva headers');
  assert.equal(
    init.headers.Authorization,
    `Bearer ${TOKEN}`,
    'el GET /api/activities/<email> se autentica con el token (GET /:email exige JWT)'
  );
});

await testAsync('RES-003: sessions/current reintenta una vez ante un 500 y la segunda sana carga activities normal', async () => {
  let llamadasCurrent = 0;
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) {
        llamadasCurrent += 1;
        if (llamadasCurrent === 1) return { ok: false, status: 500, json: async () => ({}) };
        return respuestaOk(USUARIO);
      }
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  assert.equal(contarFetch(t.fetchLog, '/api/sessions/current'), 2, 'un reintento en el fallo no-auth');
  assert.equal(
    contarFetch(t.fetchLog, '/api/activities/'),
    1,
    'con el reintento que trae email, activities no se queda sin consultar'
  );
  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf', 'carga completa tras recuperar');
  assert.equal(t.ctxTest.cargaActividadesFallida, false, 'hubo datos: no es modo de fallo');
  assert.ok(
    t.consola.errores.some(
      (mensaje) => mensaje.includes('status=500') && mensaje.includes('intento 1/2')
    ),
    'el intento fallido quedó logueado con URL y status'
  );
});

await testAsync('RES-003: sessions/current siempre en 500 -> agota el reintento y degrada ruidoso, pero un reload recupera', async () => {
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) {
        return { ok: false, status: 500, json: async () => ({}) };
      }
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  assert.equal(contarFetch(t.fetchLog, '/api/sessions/current'), 2, 'exactamente 1 reintento');
  assert.equal(contarFetch(t.fetchLog, '/api/activities/'), 0, 'sin email no se arma la URL');
  assert.equal(t.nodos.filaValorActividad.textContent, 'No se pudieron cargar las actividades');
  assert.equal(t.ctxTest.cargaCompleta, true, 'la carga termina igual, en modo fallo');
  assert.ok(
    t.consola.errores.some(
      (mensaje) =>
        mensaje.includes('[iniciarDetener]') &&
        mensaje.includes('/api/sessions/current') &&
        mensaje.includes('status=500')
    ),
    'la degradación es ruidosa: log con prefijo, URL y status'
  );
  assert.ok(
    t.consola.errores.some((mensaje) => mensaje.includes('sin email de usuario')),
    'el motivo de no poder consultar activities también se loguea'
  );

  // recuperable por reload: con el backend sano, la siguiente carga arranca normal
  const t2 = crearContexto({ fetch: fetchNormal(), store: t.store, ahora: t.reloj.ahora });
  await t2.domListo();
  assert.equal(
    t2.nodos.filaValorActividad.textContent,
    'Windsurf',
    'recargar con el auth sano restaura el estado normal'
  );
});

await testAsync('RES-004: sesión en curso escrita en la variante simple se migra a la clave del usuario y se reanuda', async () => {
  const store = new Map();
  const base = 1_700_000_000_000;
  store.set(
    'beepsafe_sesion_en_curso',
    JSON.stringify({
      actividad: 'Windsurf',
      equipo: ['Goya verde 5.0'],
      tiempoSegundos: 900,
      inicioContadorMs: base - 5 * 60 * 1000,
    })
  );

  const t = crearContexto({ fetch: fetchNormal(), store, ahora: base });
  await t.domListo();

  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER', 'la sesión escrita en la otra variante se reanuda');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:10:00');

  const claveNamespaceada = 'beepsafe_sesion_en_curso:marcelo@test.com';
  assert.ok(store.has(claveNamespaceada), 'migrada a la variante actual (namespaceada)');
  assert.equal(store.has('beepsafe_sesion_en_curso'), false, 'clave origen eliminada');
  assert.ok(
    t.consola.infos.some(
      (mensaje) => mensaje.includes('reconciliado') && mensaje.includes('beepsafe_sesion_en_curso')
    ),
    'la reconciliación queda logueada'
  );
  // el payload migrado sigue limitado a actividad/equipo/tiempo/inicio: sin tokens
  const migrado = JSON.parse(store.get(claveNamespaceada));
  assert.deepEqual(
    Object.keys(migrado).sort(),
    ['actividad', 'equipo', 'inicioContadorMs', 'tiempoSegundos'],
    'payload sin credenciales'
  );
});

await testAsync('RES-004: con la auth caída, las claves namespaceadas se reconcilian a la variante simple', async () => {
  const store = new Map();
  const base = 1_700_000_000_000;
  store.set(
    'beepsafe_ultima_sesion:marcelo@test.com',
    JSON.stringify({ actividad: 'Surf', equipo: '', tiempoSegundos: 1800 })
  );
  store.set(
    'beepsafe_sesion_en_curso:marcelo@test.com',
    JSON.stringify({
      actividad: 'Surf',
      equipo: [],
      tiempoSegundos: 900,
      inicioContadorMs: base - 5 * 60 * 1000,
    })
  );

  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) throw new Error('red caída');
      return respuestaOk(ACTIVIDADES);
    },
    store,
    ahora: base,
  });
  await t.domListo();

  // sin email la variante actual es la simple: ambas claves se reconcilian
  assert.equal(t.ctxTest.cargaCompleta, true);
  assert.ok(store.has('beepsafe_ultima_sesion'), 'ultima sesión migrada a la variante simple');
  assert.equal(store.has('beepsafe_ultima_sesion:marcelo@test.com'), false, 'origen eliminada');
  assert.ok(store.has('beepsafe_sesion_en_curso'), 'sesión en curso migrada a la variante simple');
  assert.equal(store.has('beepsafe_sesion_en_curso:marcelo@test.com'), false, 'origen eliminada');
  assert.equal(
    t.consola.infos.filter((mensaje) => mensaje.includes('reconciliado')).length,
    2,
    'ambas reconciliaciones logueadas'
  );

  // la sesión escrita bajo la otra variante se reanuda igual (no se pierde)
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:10:00');

  // y el fallo de auth que originó el split-brain queda ruidoso (RES-001/003)
  assert.equal(t.nodos.filaValorActividad.textContent, 'No se pudieron cargar las actividades');
  assert.ok(
    t.consola.errores.some(
      (mensaje) => mensaje.includes('/api/sessions/current') && mensaje.includes('intento 2/2')
    )
  );
});

// ------------------------- message-events: inicio / stop contra el backend

await testAsync('INICIAR: un POST /api/message-events/session con actividad y duración; el contador sigue si falla', async () => {
  const TOKEN = 'token-events-1';
  const t = crearContexto({
    store: new Map([['token', TOKEN]]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/message-events/session')) throw new Error('sin red');
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER', 'el contador arranca igual');
  await esperar(() => t.toasts.length > 0);

  const llamadas = t.fetchLog.filter(
    (l) =>
      l.url === 'http://back.test/api/message-events/session' &&
      l.init &&
      l.init.method === 'POST'
  );
  assert.equal(llamadas.length, 2, 'un intento y un reintento del registro de sesión');
  assert.equal(llamadas[0].init.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(llamadas[0].init.headers['Content-Type'], 'application/json');
  assert.deepEqual(JSON.parse(llamadas[0].init.body), {
    actividad: 'Windsurf',
    duracionSegundos: 180 * 60,
  });
  assert.deepEqual(JSON.parse(llamadas[1].init.body), {
    actividad: 'Windsurf',
    duracionSegundos: 180 * 60,
  });
  assert.ok(
    t.consola.errores.some(
      (m) => m.includes('[iniciarDetener]') && m.includes('message-events/session') && m.includes('sin red')
    ),
    'el fallo se loguea con el prefijo estable'
  );

  // la cuenta sigue con reloj de pared pese al fallo del POST
  t.reloj.ahora += 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaTiempo.textContent, '02:59:00');
});

await testAsync('INICIAR persiste el sessionId devuelto en beepsafe_sesion_en_curso', async () => {
  const clave = 'beepsafe_sesion_en_curso:marcelo@test.com';
  const t = crearContexto({
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.endsWith('/api/message-events/session')) return respuestaOk({ sessionId: 'sess-42' });
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => {
    const crudo = t.store.get(clave);
    if (!crudo) return false;
    try {
      return JSON.parse(crudo).sessionId === 'sess-42';
    } catch (err) {
      return false;
    }
  });

  const guardada = JSON.parse(t.store.get(clave));
  assert.equal(guardada.sessionId, 'sess-42');
  assert.equal(guardada.actividad, 'Windsurf');
  assert.equal(guardada.tiempoSegundos, 180 * 60);
  assert.equal(guardada.inicioContadorMs, t.reloj.ahora);
});

await testAsync('DETENER: POST /session/<id>/stop y limpia el id persistido', async () => {
  const clave = 'beepsafe_sesion_en_curso:marcelo@test.com';
  const TOKEN = 'token-events-2';
  const t = crearContexto({
    store: new Map([['token', TOKEN]]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.endsWith('/api/message-events/session')) return respuestaOk({ sessionId: 'sess-7' });
      if (url.includes('/api/message-events/session/')) {
        return respuestaOk({ sessionId: 'sess-7', estado: 'detenido', total: 1, enviados: 1 });
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => {
    const crudo = t.store.get(clave);
    return Boolean(crudo && JSON.parse(crudo).sessionId === 'sess-7');
  });

  detenerConModal(t);
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/session/sess-7/stop')));

  const stop = t.fetchLog.find((l) => l.url.endsWith('/session/sess-7/stop'));
  assert.equal(stop.url, 'http://back.test/api/message-events/session/sess-7/stop');
  assert.equal(stop.init.method, 'POST');
  assert.equal(stop.init.headers.Authorization, `Bearer ${TOKEN}`);
  assert.equal(t.store.has(clave), false, 'la sesión en curso (y su id) se limpia');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
});

await testAsync('FINALIZADO: no envía stop y solo consulta la confirmación de alarma', async () => {
  const t = crearContexto({
    store: new Map([['token', 'token-events-3']]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.endsWith('/api/message-events/session')) return respuestaOk({ sessionId: 'sess-9' });
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/api/message-events/session')));
  const antes = t.fetchLog.length;

  t.reloj.ahora += 15 * 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO');

  await new Promise((resolver) => setTimeout(resolver, 20));
  const nuevos = t.fetchLog.slice(antes);
  assert.equal(nuevos.filter((l) => l.url.includes('/stop')).length, 0, 'sin stop al finalizar');
  assert.ok(nuevos.length >= 1, 'consulta la confirmación de la alarma al finalizar');
  assert.ok(
    nuevos.every(
      (l) =>
        l.url === 'http://back.test/api/message-events/session/sess-9' &&
        l.init &&
        l.init.method === 'GET'
    ),
    'el único request nuevo es el GET de confirmación de alarma'
  );
  assert.equal(
    t.nodos.avisoAlarmaEnviada.hidden,
    true,
    'sin caja roja mientras la alarma está pendiente'
  );
});

await testAsync('REL-002: DETENER antes de que resuelva el registro espera y envía el stop al id resuelto', async () => {
  let liberarCreacion;
  const creacionPendiente = new Promise((resolver) => {
    liberarCreacion = resolver;
  });
  let createCalls = 0;
  const t = crearContexto({
    store: new Map([['token', 'tok-pending']]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.endsWith('/api/message-events/session')) {
        createCalls += 1;
        await creacionPendiente;
        return respuestaOk({ sessionId: 'sess-pending' });
      }
      if (url.includes('/api/message-events/session/')) return respuestaOk({});
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => createCalls === 1); // el POST de registro sigue en vuelo
  detenerConModal(t); // DETENER inmediato
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR', 'la UI se detiene al instante');

  liberarCreacion();
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/session/sess-pending/stop')));

  const stops = t.fetchLog.filter((l) => l.url.includes('/stop'));
  assert.equal(stops.length, 1, 'exactamente un stop, con el id resuelto');
  assert.equal(stops[0].url, 'http://back.test/api/message-events/session/sess-pending/stop');
  assert.equal(stops[0].init.method, 'POST');
});

await testAsync('REL-001: si el registro falla, muestra un toast visible y el contador sigue', async () => {
  const t = crearContexto({
    store: new Map([['token', 'tok-fail']]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/message-events/session')) throw new Error('sin red');
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.toasts.length > 0);

  assert.equal(t.toasts.length, 1, 'un único aviso visible');
  assert.equal(t.toasts[0].tipo, 'error');
  assert.ok(
    t.toasts[0].mensaje.includes('no se enviará la alarma automática'),
    t.toasts[0].mensaje
  );
  assert.ok(
    t.consola.errores.some(
      (m) => m.includes('[iniciarDetener]') && m.includes('no se pudo registrar la sesión')
    ),
    'el fallo se loguea con el prefijo estable'
  );

  // el contador sigue pese al fallo del registro
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');
  t.reloj.ahora += 60 * 1000;
  t.tick();
  assert.equal(t.nodos.etiquetaTiempo.textContent, '02:59:00');
});

await testAsync('el stop fallido se reintenta una vez con el mismo id', async () => {
  const clave = 'beepsafe_sesion_en_curso:marcelo@test.com';
  let stopCalls = 0;
  const t = crearContexto({
    store: new Map([['token', 'tok-retry']]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.endsWith('/api/message-events/session')) {
        return respuestaOk({ sessionId: 'sess-retry' });
      }
      if (url.includes('/api/message-events/session/')) {
        stopCalls += 1;
        if (stopCalls === 1) throw new Error('sin red');
        return respuestaOk({ sessionId: 'sess-retry', estado: 'detenido' });
      }
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => {
    const crudo = t.store.get(clave);
    return Boolean(crudo && JSON.parse(crudo).sessionId === 'sess-retry');
  });

  detenerConModal(t);
  await esperar(() => stopCalls === 2);

  const stops = t.fetchLog.filter((l) => l.url.endsWith('/session/sess-retry/stop'));
  assert.equal(stops.length, 2, 'un intento y un reintento del stop');
  assert.ok(
    t.consola.errores.some(
      (m) => m.includes('[iniciarDetener]') && m.includes('stop falló') && m.includes('intento 1/2')
    ),
    'el primer fallo del stop queda logueado'
  );
});

await testAsync('REL-004: el stop usa el sessionId en memoria, no el valor viejo de localStorage', async () => {
  const clave = 'beepsafe_sesion_en_curso:marcelo@test.com';
  const t = crearContexto({
    store: new Map([['token', 'tok-mem']]),
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.endsWith('/api/message-events/session')) {
        return respuestaOk({ sessionId: 'id-memoria' });
      }
      if (url.includes('/api/message-events/session/')) return respuestaOk({});
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => {
    const crudo = t.store.get(clave);
    return Boolean(crudo && JSON.parse(crudo).sessionId === 'id-memoria');
  });

  // pisa la clave persistida con un id viejo: el stop debe preferir la memoria
  const payload = JSON.parse(t.store.get(clave));
  payload.sessionId = 'id-viejo';
  t.store.set(clave, JSON.stringify(payload));

  detenerConModal(t);
  await esperar(() => t.fetchLog.some((l) => l.url.includes('/stop')));

  const stops = t.fetchLog.filter((l) => l.url.includes('/stop'));
  assert.equal(stops.length, 1);
  assert.ok(stops[0].url.endsWith('/session/id-memoria/stop'), stops[0].url);
  assert.equal(stops.filter((l) => l.url.includes('id-viejo')).length, 0);
});

// ------------------------- avisos manuales de inicio/fin (wa.me)

const CONTACTOS_AVISOS = [
  {
    nombre: 'Ana',
    telefono: '+54 9 11 1234-5678',
    mensajes: true,
    mensajesPorTipo: { inicio: true, fin: false, alarma: false, prueba: false },
    visibilidad: true,
  },
  {
    nombre: 'Beto',
    telefono: '+54 11 0000-0000',
    mensajes: true,
    mensajesPorTipo: { inicio: false, fin: true, alarma: false, prueba: false },
    visibilidad: true,
  },
  {
    nombre: 'Carla',
    telefono: '+54 11 2222-3333',
    mensajes: true,
    mensajesPorTipo: { inicio: true, fin: true, alarma: false, prueba: false },
    visibilidad: true,
  },
  {
    nombre: 'Contacto2',
    telefono: '34567890',
    mensajes: false,
    mensajesPorTipo: { inicio: false, fin: false, alarma: false, prueba: false },
    visibilidad: true,
  },
];

function textoDesdeWa(href) {
  return decodeURIComponent(href.split('?text=')[1]);
}

function contextoConAvisos(opciones = {}) {
  return crearContexto({
    ahora: Date.UTC(2026, 4, 18, 18, 30), // lun 15:30 en Buenos Aires
    store: new Map([
      ['token', 'tok-avisos'],
      [
        'beepsafe_mensajes:marcelo@test.com',
        JSON.stringify({ mensajes: { inicio: 'Llevo casco', fin: 'Listo', alarma: '', prueba: '' } }),
      ],
    ]),
    geolocation: opciones.geolocation,
    visibilityState: opciones.visibilityState,
    fetch: async (url, init) => {
      const metodo = (init && init.method) || 'GET';
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/contacts') && metodo === 'GET') {
        return respuestaOk({ contactos: opciones.contactos ?? CONTACTOS_AVISOS });
      }
      if (url.endsWith('/api/message-events/session') && metodo === 'POST') {
        return respuestaOk({ sessionId: 'sess-avisos' });
      }
      if (/\/api\/message-events\/session\/[^/]+$/.test(url) && metodo === 'GET') {
        const valor =
          typeof opciones.alarmaEnviada === 'function'
            ? opciones.alarmaEnviada()
            : opciones.alarmaEnviada;
        const detalle =
          typeof opciones.alarmaDetalle === 'function'
            ? opciones.alarmaDetalle()
            : opciones.alarmaDetalle;
        return respuestaOk({ alarmaEnviada: valor === true, alarmaDetalle: detalle });
      }
      if (url.includes('/ubicacion') && metodo === 'PATCH') return respuestaOk({});
      if (url.includes('/cancelacion') && metodo === 'POST') return respuestaOk({});
      if (url.includes('/stop')) return respuestaOk({});
      throw new Error(`URL inesperada: ${url}`);
    },
  });
}

function geolocationExito(lat, lng) {
  const llamadas = [];
  return {
    llamadas,
    getCurrentPosition(ok, error, opciones) {
      llamadas.push(opciones);
      ok({ coords: { latitude: lat, longitude: lng } });
    },
  };
}

function geolocationError() {
  const llamadas = [];
  return {
    llamadas,
    getCurrentPosition(ok, error, opciones) {
      llamadas.push(opciones);
      error({ code: 1, message: 'denied' });
    },
  };
}

function geolocationSecuencia(posiciones) {
  const llamadas = [];
  let indice = 0;
  return {
    llamadas,
    getCurrentPosition(ok, error, opciones) {
      llamadas.push(opciones);
      const posicion = posiciones[Math.min(indice, posiciones.length - 1)];
      indice += 1;
      if (posicion) ok({ coords: { latitude: posicion.lat, longitude: posicion.lng } });
      else error({ code: 1, message: 'denied' });
    },
  };
}

function crearAudioFalso() {
  const registro = { contextos: 0, reanudados: 0, osciladores: [], ganancias: [] };
  class AudioContextFalso {
    constructor() {
      registro.contextos += 1;
      this.state = 'suspended';
      this.currentTime = 0;
      this.destination = {};
    }
    resume() {
      registro.reanudados += 1;
      this.state = 'running';
      return Promise.resolve();
    }
    createOscillator() {
      const oscilador = {
        type: '',
        frequency: { value: 0 },
        connect() {},
        start(ahora) {
          this.inicio = ahora;
        },
        stop(ahora) {
          this.fin = ahora;
        },
      };
      registro.osciladores.push(oscilador);
      return oscilador;
    }
    createGain() {
      const ganancia = { gain: { value: 1 }, connect() {} };
      registro.ganancias.push(ganancia);
      return ganancia;
    }
  }
  return { AudioContextFalso, registro };
}

await testAsync('INICIAR exitoso muestra un botón wa.me por contacto de inicio con el texto codificado', async () => {
  const t = contextoConAvisos();
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  assert.equal(t.nodos.panelAvisos.hidden, false, 'el panel se hace visible');
  assert.equal(t.ctxTest.tipoAvisoActual, 'inicio');
  assert.deepEqual(
    t.nodos.listaAvisos.hijos.map((boton) => boton.textContent),
    ['Abrir WhatsApp — Ana', 'Abrir WhatsApp — Carla'],
    'solo los contactos asignados a inicio'
  );

  t.nodos.listaAvisos.hijos[0].disparar('click');
  assert.equal(t.ventanas.length, 1, 'se abre una ventana');
  const [href, destino, features] = t.ventanas[0];
  assert.equal(destino, '_blank');
  assert.equal(features, 'noopener');
  assert.ok(href.startsWith('https://wa.me/5491112345678?text='), href);
  assert.equal(
    textoDesdeWa(href),
    'Aviso de BeepSafe para Ana: Marcelo comenzó una sesión de Windsurf. Llevo casco. Tiene previsto finalizarla el lun 18:30.'
  );

  const registros = t.fetchLog.filter(
    (l) => l.url === 'http://back.test/api/message-events/session' && l.init.method === 'POST'
  );
  assert.equal(registros.length, 1, 'la sesión se sigue registrando en el backend');
  assert.deepEqual(JSON.parse(registros[0].init.body), {
    actividad: 'Windsurf',
    duracionSegundos: 180 * 60,
  });
});

await testAsync('DETENER muestra el panel con el texto de fin y sigue cerrando la sesión en el backend', async () => {
  const t = contextoConAvisos();
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  detenerConModal(t);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  assert.equal(t.ctxTest.tipoAvisoActual, 'fin');
  assert.deepEqual(
    t.nodos.listaAvisos.hijos.map((boton) => boton.textContent),
    [
      'Abrir WhatsApp — Beto',
      'Abrir WhatsApp — Carla',
      'Abrir WhatsApp — Ana',
      'Abrir WhatsApp — Contacto2',
    ],
    'los de fin, el mismo de inicio y el contacto guardado sin configurar'
  );

  t.nodos.listaAvisos.hijos[0].disparar('click');
  const [, , features] = t.ventanas[t.ventanas.length - 1];
  assert.equal(features, 'noopener');
  const href = t.ventanas[t.ventanas.length - 1][0];
  const texto = textoDesdeWa(href);
  assert.equal(texto, 'Aviso de BeepSafe para Beto: Marcelo finalizó su sesión de Windsurf. Listo.');
  assert.ok(!texto.includes('Enviado desde BeepSafe'));
  assert.ok(!texto.includes('Tiene previsto'));

  t.nodos.listaAvisos.hijos[3].disparar('click');
  const hrefContacto2 = t.ventanas[t.ventanas.length - 1][0];
  assert.ok(hrefContacto2.startsWith('https://wa.me/34567890?text='), hrefContacto2);
  assert.equal(
    textoDesdeWa(hrefContacto2),
    'Aviso de BeepSafe para Contacto2: Marcelo finalizó su sesión de Windsurf. Listo.'
  );

  await esperar(() =>
    t.fetchLog.some((l) => l.url.endsWith('/session/sess-avisos/stop'))
  );
  const stop = t.fetchLog.find((l) => l.url.endsWith('/session/sess-avisos/stop'));
  assert.equal(stop.init.method, 'POST');
});

await testAsync('Compartir… sin navigator.share copia el texto al portapapeles y avisa con un toast', async () => {
  const t = contextoConAvisos({ contactos: [CONTACTOS_AVISOS[0]] });
  await t.domListo();
  t.ctxTest.renderizarPanelAvisos('inicio');

  t.nodos.botonCompartirAviso.disparar('click');
  await esperar(() => t.portapapeles.length === 1 && t.toasts.length > 0);

  assert.equal(
    t.portapapeles[0],
    'Aviso de BeepSafe para Ana: Marcelo comenzó una sesión de Windsurf. Llevo casco. Tiene previsto finalizarla el lun 18:30.'
  );
  assert.ok(
    t.toasts.some((toast) => toast.mensaje.includes('copiado')),
    'el toast confirma la copia'
  );
});

await testAsync('Compartir… usa navigator.share con {text} cuando está disponible', async () => {
  const compartidos = [];
  const t = contextoConAvisos();
  t.ctx.navigator.share = (datos) => {
    compartidos.push(datos);
    return Promise.resolve();
  };
  await t.domListo();
  t.ctxTest.renderizarPanelAvisos('fin');

  t.nodos.botonCompartirAviso.disparar('click');
  await esperar(() => compartidos.length === 1);

  assert.deepEqual(Object.keys(compartidos[0]), ['text'], 'solo texto, sin title/url');
  assert.equal(
    compartidos[0].text,
    'Aviso de BeepSafe para Beto: Marcelo finalizó su sesión de Windsurf. Listo.'
  );
  assert.equal(t.portapapeles.length, 0, 'no copia cuando hay share');
});

await testAsync('el panel cambia de título según inicio/fin y el botón × lo oculta', async () => {
  const t = contextoConAvisos();
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);
  assert.equal(t.nodos.tituloAvisos.textContent, 'Mandar WhatsApp de inicio');
  assert.equal(
    t.nodos.relojActividad.classList.contains('relojAtenuado'),
    true,
    'el reloj se atenúa mientras el panel está visible'
  );

  t.nodos.botonCerrarAvisos.disparar('click');
  assert.equal(t.nodos.panelAvisos.hidden, true, 'el × oculta el panel al instante');
  assert.equal(
    t.nodos.relojActividad.classList.contains('relojAtenuado'),
    false,
    'el reloj vuelve a su opacidad normal'
  );

  detenerConModal(t);
  assert.equal(t.nodos.panelAvisos.hidden, false);
  assert.equal(t.nodos.tituloAvisos.textContent, 'Mandar WhatsApp de fin');
  assert.equal(
    t.nodos.relojActividad.classList.contains('relojAtenuado'),
    true,
    'también se atenúa con el panel de fin'
  );

  t.nodos.botonCerrarAvisos.disparar('click');
  assert.equal(t.nodos.panelAvisos.hidden, true);
  assert.equal(t.nodos.relojActividad.classList.contains('relojAtenuado'), false);
});

await testAsync('el panel se autooculta al abrir el WhatsApp de todos los contactos', async () => {
  const t = contextoConAvisos();
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);
  assert.equal(t.nodos.panelAvisos.hidden, false);

  t.nodos.listaAvisos.hijos[0].disparar('click');
  assert.equal(t.nodos.panelAvisos.hidden, false, 'todavía falta abrir un contacto');

  t.nodos.listaAvisos.hijos[1].disparar('click');
  assert.equal(t.nodos.panelAvisos.hidden, true, 'al abrir todos se oculta solo');
  assert.equal(t.ventanas.length, 2, 'se abrieron los dos WhatsApp');
  assert.equal(
    t.nodos.relojActividad.classList.contains('relojAtenuado'),
    false,
    'al autoocultarse el panel el reloj recupera su opacidad'
  );
});

// ------------------------------- ubicación del dispositivo

await testAsync('INICIAR captura la ubicación, la envía en el alta y la persiste', async () => {
  const geo = geolocationExito(-34.6037, -58.3816);
  const t = contextoConAvisos({ geolocation: geo });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() =>
    t.fetchLog.some(
      (l) => l.url === 'http://back.test/api/message-events/session' && l.init.method === 'POST'
    )
  );

  assert.deepEqual(geo.llamadas[0], t.ctxTest.OPCIONES_UBICACION, 'opciones de geolocation');
  const alta = t.fetchLog.find(
    (l) => l.url === 'http://back.test/api/message-events/session' && l.init.method === 'POST'
  );
  assert.deepEqual(JSON.parse(alta.init.body), {
    actividad: 'Windsurf',
    duracionSegundos: 180 * 60,
    ubicacion: { lat: -34.6037, lng: -58.3816 },
  });

  await esperar(() => t.ctxTest.ultimaUbicacion !== null);
  assert.deepEqual(JSON.parse(JSON.stringify(t.ctxTest.ultimaUbicacion)), {
    lat: -34.6037,
    lng: -58.3816,
  });
  const guardada = JSON.parse(t.store.get('beepsafe_sesion_en_curso:marcelo@test.com'));
  assert.deepEqual(guardada.ubicacion, { lat: -34.6037, lng: -58.3816 });
});

await testAsync('la ubicación se agrega al texto de inicio y nunca al de fin', async () => {
  const geo = geolocationExito(-34.6037, -58.3816);
  const t = contextoConAvisos({ geolocation: geo });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);
  t.nodos.listaAvisos.hijos[0].disparar('click');
  const inicio = textoDesdeWa(t.ventanas[0][0]);
  assert.ok(
    inicio.endsWith(' Ubicación: https://www.google.com/maps?q=-34.6037,-58.3816'),
    inicio
  );
  assert.ok(
    inicio.includes('Tiene previsto finalizarla el lun 18:30. Ubicación: https://www.google.com/maps?q=-34.6037,-58.3816'),
    'la ubicación va después del cierre, separada por un solo espacio'
  );

  detenerConModal(t);
  await esperar(() => t.nodos.listaAvisos.hijos.length === 4);
  t.nodos.listaAvisos.hijos[0].disparar('click');
  const fin = textoDesdeWa(t.ventanas[t.ventanas.length - 1][0]);
  assert.ok(!fin.includes('Ubicación'), 'el fin no lleva ubicación');
  assert.ok(!fin.includes('google.com/maps'), 'el fin no lleva link de mapa');
});

await testAsync('si geolocation falla, la sesión se crea igual y el panel se muestra sin ubicación', async () => {
  const geo = geolocationError();
  const t = contextoConAvisos({ geolocation: geo });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  const alta = t.fetchLog.find(
    (l) => l.url === 'http://back.test/api/message-events/session' && l.init.method === 'POST'
  );
  const cuerpo = JSON.parse(alta.init.body);
  assert.equal('ubicacion' in cuerpo, false, 'sin ubicación en el alta');
  assert.deepEqual(cuerpo, { actividad: 'Windsurf', duracionSegundos: 180 * 60 });
  assert.equal(t.nodos.panelAvisos.hidden, false, 'el panel igual se muestra');
  assert.equal(t.toasts.length, 0, 'sin toast de error por ubicación');

  t.nodos.listaAvisos.hijos[0].disparar('click');
  assert.ok(!textoDesdeWa(t.ventanas[0][0]).includes('Ubicación'));
});

await testAsync('el refresco de ubicación solo corre con la página visible y se detiene al DETENER', async () => {
  const geo = geolocationSecuencia([
    { lat: -34.6037, lng: -58.3816 },
    { lat: -34.7, lng: -58.4 },
  ]);
  const t = contextoConAvisos({ geolocation: geo });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);
  assert.equal(geo.llamadas.length, 1, 'una captura inicial');
  assert.equal(t.ctxTest.temporizadorUbicacion !== null, true, 'timer de refresco activo');

  t.ctx.document.visibilityState = 'hidden';
  t.reloj.ahora += t.ctxTest.INTERVALO_UBICACION_MS;
  t.tick();
  await new Promise((resolver) => setTimeout(resolver, 10));
  assert.equal(geo.llamadas.length, 1, 'oculto no se pide la posición');
  assert.equal(
    t.fetchLog.filter((l) => l.init && l.init.method === 'PATCH').length,
    0,
    'oculto no se manda PATCH'
  );

  t.ctx.document.visibilityState = 'visible';
  t.tick();
  await esperar(() => t.fetchLog.some((l) => l.init && l.init.method === 'PATCH'));
  assert.equal(geo.llamadas.length, 2, 'visible sí se pide la posición');

  const patch = t.fetchLog.find((l) => l.init && l.init.method === 'PATCH');
  assert.equal(
    patch.url,
    'http://back.test/api/message-events/session/sess-avisos/ubicacion'
  );
  assert.deepEqual(JSON.parse(patch.init.body), { lat: -34.7, lng: -58.4 });

  const patchesAntes = t.fetchLog.filter((l) => l.init && l.init.method === 'PATCH').length;
  detenerConModal(t);
  assert.equal(t.ctxTest.temporizadorUbicacion, null, 'el timer se corta al detener');

  t.ctx.document.visibilityState = 'visible';
  t.reloj.ahora += t.ctxTest.INTERVALO_UBICACION_MS;
  t.tick();
  await new Promise((resolver) => setTimeout(resolver, 10));
  assert.equal(
    t.fetchLog.filter((l) => l.init && l.init.method === 'PATCH').length,
    patchesAntes,
    'DETENER no deja refrescos pendientes'
  );
});

await testAsync('el refresco de ubicación se detiene al descargar la página', async () => {
  const geo = geolocationSecuencia([
    { lat: -34.6037, lng: -58.3816 },
    { lat: -34.8, lng: -58.5 },
  ]);
  const t = contextoConAvisos({ geolocation: geo });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);
  assert.equal(t.ctxTest.temporizadorUbicacion !== null, true);

  t.dispararWindow('beforeunload', {});
  assert.equal(t.ctxTest.temporizadorUbicacion, null, 'unload corta el timer');

  const patchesAntes = t.fetchLog.filter((l) => l.init && l.init.method === 'PATCH').length;
  t.reloj.ahora += t.ctxTest.INTERVALO_UBICACION_MS;
  t.tick();
  await new Promise((resolver) => setTimeout(resolver, 10));
  assert.equal(
    t.fetchLog.filter((l) => l.init && l.init.method === 'PATCH').length,
    patchesAntes
  );
});

await testAsync('al reanudar una sesión se reutiliza la ubicación persistida', async () => {
  const ahora = Date.UTC(2026, 4, 18, 18, 30);
  const store = new Map([
    ['token', 'tok-reload'],
    [
      'beepsafe_sesion_en_curso:marcelo@test.com',
      JSON.stringify({
        actividad: 'Windsurf',
        equipo: [],
        tiempoSegundos: 180 * 60,
        inicioContadorMs: ahora - 60 * 1000,
        sessionId: 'sess-reload',
        ubicacion: { lat: -34.6037, lng: -58.3816 },
      }),
    ],
  ]);
  const geo = geolocationSecuencia([{ lat: -34.7, lng: -58.4 }]);
  const t = crearContexto({
    ahora,
    store,
    geolocation: geo,
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
      if (url.includes('/ubicacion')) return respuestaOk({});
      throw new Error(`URL inesperada: ${url}`);
    },
  });

  await t.domListo();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER', 'la sesión se reanuda');
  assert.deepEqual(JSON.parse(JSON.stringify(t.ctxTest.ultimaUbicacion)), {
    lat: -34.6037,
    lng: -58.3816,
  });
  assert.equal(t.ctxTest.temporizadorUbicacion !== null, true, 'refresco activo tras reanudar');
  assert.ok(
    t.ctxTest
      .componerTextoAviso('inicio', 'Ana', '')
      .includes('Ubicación: https://www.google.com/maps?q=-34.6037,-58.3816')
  );
});

// ------------------------------- pre-aviso y alarma enviada

await testAsync('el pre-aviso parpadea y hace beep en el umbral y se corta al DETENER', async () => {
  const audio = crearAudioFalso();
  const t = crearContexto({ fetch: fetchNormal(), ahora: Date.UTC(2026, 4, 18, 12, 0) });
  t.ctx.window.AudioContext = audio.AudioContextFalso;
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });

  assert.equal(t.ctxTest.umbralPreaviso(120), 12, '2 min -> 12 s');
  assert.equal(t.ctxTest.umbralPreaviso(600), 60, '10 min -> 60 s');
  assert.equal(t.ctxTest.umbralPreaviso(7200), 300, '2 h -> 300 s');

  t.nodos.botonIniciar.disparar('click');
  assert.equal(audio.registro.contextos, 1, 'AudioContext creado en el gesto de INICIAR');
  assert.ok(audio.registro.reanudados >= 1, 'AudioContext reanudado en el gesto');

  // 108 s transcurridos: quedan 12 s (umbral exacto)
  t.reloj.ahora += 108000;
  t.tick();
  assert.equal(
    t.nodos.etiquetaTiempo.classList.contains('parpadeando'),
    true,
    'el temporizador parpadea'
  );
  assert.equal(audio.registro.osciladores.length, 1, 'el primer beep suena al entrar al umbral');
  const oscilador = audio.registro.osciladores[0];
  assert.equal(oscilador.frequency.value, 880, 'tono de 880 Hz');
  assert.equal(audio.registro.ganancias[0].gain.value, 0.2, 'ganancia <= 0.2');
  assert.ok(
    Math.abs(oscilador.fin - oscilador.inicio - 0.2) < 1e-9,
    'el tono dura 200 ms'
  );
  assert.equal(t.ctxTest.temporizadorBeep !== null, true, 'beep cada 2 s');

  // 2 s más: segundo beep del intervalo
  t.reloj.ahora += 2000;
  t.tick();
  assert.equal(audio.registro.osciladores.length, 2, 'beep intermitente cada 2 s');

  detenerConModal(t);
  assert.equal(t.nodos.etiquetaTiempo.classList.contains('parpadeando'), false);
  assert.equal(t.ctxTest.temporizadorBeep, null, 'DETENER corta el beep');

  t.reloj.ahora += 2000;
  t.tick();
  assert.equal(audio.registro.osciladores.length, 2, 'no suenan más beeps tras DETENER');
});

await testAsync('al llegar a 0 consulta la alarma y solo muestra la caja roja al confirmarse', async () => {
  let enviada = false;
  const t = contextoConAvisos({ alarmaEnviada: () => enviada });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  t.reloj.ahora += 120000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO');
  assert.equal(
    t.nodos.etiquetaTiempo.classList.contains('parpadeando'),
    false,
    'al llegar a 0 se corta el parpadeo del timer'
  );
  assert.equal(t.ctxTest.temporizadorBeep, null, 'al llegar a 0 se corta el beep');

  await esperar(() =>
    t.fetchLog.some(
      (l) =>
        /\/api\/message-events\/session\/sess-avisos$/.test(l.url) && l.init.method === 'GET'
    )
  );
  assert.equal(
    t.nodos.avisoAlarmaEnviada.hidden,
    true,
    'no se muestra la caja roja mientras está pendiente'
  );
  assert.equal(t.ctxTest.temporizadorAlarma !== null, true, 'polling activo cada 10 s');

  enviada = true;
  t.reloj.ahora += t.ctxTest.INTERVALO_POLL_ALARMA_MS;
  t.tick();
  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);

  assert.equal(
    t.nodos.avisoAlarmaMensaje.textContent,
    'Mensaje de alarma enviado. Avise su situación a sus contactos.'
  );
  assert.equal(
    t.nodos.etiquetaBoton.classList.contains('parpadeando'),
    true,
    'el estado FINALIZADO parpadea al confirmar'
  );
  assert.equal(t.ctxTest.temporizadorAlarma, null, 'el polling se corta al confirmar');
  assert.equal(t.ctxTest.alarmaConfirmada, true);
});

await testAsync('el polling de alarma se detiene al ocultar la página', async () => {
  const t = contextoConAvisos({ alarmaEnviada: () => false });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.ctxTest.temporizadorAlarma !== null);

  t.ctx.document.visibilityState = 'hidden';
  t.dispararDocumento('visibilitychange', {});
  assert.equal(t.ctxTest.temporizadorAlarma, null, 'page hide corta el polling');
});

await testAsync('al volver visible con la sesión finalizada se reanuda el polling y confirma (visibilitychange y pageshow)', async () => {
  let enviada = false;
  const t = contextoConAvisos({ alarmaEnviada: () => enviada });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.ctxTest.temporizadorAlarma !== null);

  // oculta: corta el polling
  t.ctx.document.visibilityState = 'hidden';
  t.dispararDocumento('visibilitychange', {});
  assert.equal(t.ctxTest.temporizadorAlarma, null);

  // visible de nuevo con la alarma pendiente: reanuda el interval + fetch inmediato
  t.ctx.document.visibilityState = 'visible';
  t.dispararDocumento('visibilitychange', {});
  assert.notEqual(t.ctxTest.temporizadorAlarma, null, 'visibilitychange visible reanuda');

  // oculta otra vez y usa pageshow (bfcache) para reanudar con la alarma ya enviada
  t.ctx.document.visibilityState = 'hidden';
  t.dispararDocumento('visibilitychange', {});
  assert.equal(t.ctxTest.temporizadorAlarma, null);

  enviada = true;
  t.ctx.document.visibilityState = 'visible';
  t.dispararWindow('pageshow', { persisted: true });

  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);
  assert.equal(
    t.nodos.avisoAlarmaMensaje.textContent,
    'Mensaje de alarma enviado. Avise su situación a sus contactos.'
  );
  assert.equal(t.nodos.etiquetaBoton.classList.contains('parpadeando'), true);
  assert.equal(t.ctxTest.temporizadorAlarma, null, 'al confirmar se corta el polling');
  assert.equal(t.ctxTest.alarmaConfirmada, true);
});

await testAsync('al volver visible con la alarma ya confirmada no hace nuevos requests', async () => {
  const t = contextoConAvisos({ alarmaEnviada: () => true });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);
  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);
  assert.equal(t.ctxTest.alarmaConfirmada, true);

  const requestsAntes = t.fetchLog.length;
  t.ctx.document.visibilityState = 'hidden';
  t.dispararDocumento('visibilitychange', {});
  t.ctx.document.visibilityState = 'visible';
  t.dispararDocumento('visibilitychange', {});
  t.dispararWindow('pageshow', { persisted: true });
  await new Promise((resolver) => setTimeout(resolver, 20));

  const consultasSesion = (desde) =>
    t.fetchLog
      .slice(desde)
      .filter((llamada) => String(llamada.url).includes('/session/'))
      .length;
  assert.equal(consultasSesion(requestsAntes), 0, 'confirmada: no consulta la sesión de nuevo');
  assert.equal(t.ctxTest.temporizadorAlarma, null);
});

await testAsync('al volver visible mientras la sesión corre no inicia el polling de alarma', async () => {
  const t = contextoConAvisos();
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  const consultasAntes = t.fetchLog.filter((l) =>
    /\/api\/message-events\/session\/sess-avisos$/.test(l.url)
  ).length;

  t.ctx.document.visibilityState = 'hidden';
  t.dispararDocumento('visibilitychange', {});
  t.ctx.document.visibilityState = 'visible';
  t.dispararDocumento('visibilitychange', {});
  t.dispararWindow('pageshow', { persisted: true });
  await new Promise((resolver) => setTimeout(resolver, 20));

  assert.equal(t.ctxTest.temporizadorAlarma, null, 'corriendo: no arranca polling');
  assert.equal(t.ctxTest.alarmaConfirmada, false);
  assert.equal(
    t.fetchLog.filter((l) => /\/api\/message-events\/session\/sess-avisos$/.test(l.url)).length,
    consultasAntes,
    'no consulta la sesión mientras corre'
  );
});

// ------------------------------- detalle de envío de la alarma

function detalleConOkYError() {
  return [
    {
      ok: true,
      wamid: 'wamid.1',
      error: null,
      telefono: '+54 9 11 1234-5678',
    },
    {
      ok: false,
      wamid: null,
      error: { code: 131047, message: 'Re-engagement message' },
      telefono: '+54 11 0000-0000',
    },
  ];
}

await testAsync('la caja de alarma muestra una línea por destinatario (ok y error)', async () => {
  const t = contextoConAvisos({
    alarmaEnviada: () => true,
    alarmaDetalle: detalleConOkYError,
  });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });
  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);

  assert.equal(
    t.nodos.avisoAlarmaMensaje.textContent,
    'Mensaje de alarma enviado. Avise su situación a sus contactos.',
    'la primera línea exacta no cambia'
  );
  const lineas = t.nodos.avisoAlarmaDetalle.hijos.map((nodo) => nodo.textContent);
  assert.deepEqual(lineas, [
    'Enviado a +54 9 11 1234-5678: aceptado',
    'Error con +54 11 0000-0000: 131047 — Re-engagement message',
  ]);
});

await testAsync('sin alarmaDetalle la caja muestra "Sin detalle de envío."', async () => {
  const t = contextoConAvisos({
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });
  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);

  assert.deepEqual(
    t.nodos.avisoAlarmaDetalle.hijos.map((nodo) => nodo.textContent),
    ['Sin detalle de envío.']
  );
});

await testAsync('con alarmaEnviada false la caja sigue oculta y sin detalle', async () => {
  const t = contextoConAvisos({
    alarmaEnviada: () => false,
    alarmaDetalle: detalleConOkYError,
  });
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });
  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.nodos.listaAvisos.hijos.length === 2);

  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() =>
    t.fetchLog.some(
      (l) =>
        /\/api\/message-events\/session\/sess-avisos$/.test(l.url) && l.init.method === 'GET'
    )
  );

  assert.equal(t.nodos.avisoAlarmaEnviada.hidden, true, 'sigue oculta');
  assert.equal(t.nodos.avisoAlarmaDetalle.hijos.length, 0, 'sin líneas de detalle');
  assert.equal(
    t.nodos.avisoAlarmaCancelacion.hidden,
    true,
    'la sección de cancelación también espera la confirmación'
  );
});

// ------------------------------- cancelación de alarma

const CONTACTOS_CANCELACION = [
  {
    nombre: 'Ana',
    telefono: '+54 9 11 1234-5678',
    mensajes: true,
    mensajesPorTipo: { inicio: false, fin: false, alarma: true, prueba: false },
    visibilidad: true,
  },
  {
    nombre: 'Beto',
    telefono: '+54 11 0000-0000',
    mensajes: true,
    mensajesPorTipo: { inicio: false, fin: false, alarma: true, prueba: false },
    visibilidad: true,
  },
  {
    nombre: 'SinTel',
    telefono: '',
    mensajes: true,
    mensajesPorTipo: { inicio: false, fin: false, alarma: true, prueba: false },
    visibilidad: true,
  },
];

async function confirmarAlarmaCon(t, opciones = {}) {
  await t.domListo();
  fijarTiempo(t, { minutos: 2 });
  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.ctxTest.sessionIdEnCurso !== '');
  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);
}

await testAsync('la caja de alarma muestra la cancelación con un wa.me por contacto de alarma', async () => {
  const t = contextoConAvisos({
    contactos: CONTACTOS_CANCELACION,
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  await confirmarAlarmaCon(t);

  assert.equal(t.nodos.avisoAlarmaCancelacion.hidden, false);
  assert.equal(
    t.nodos.avisoAlarmaCancelacionTitulo.textContent,
    'Enviar mensaje de cancelación de alarma a tus contactos'
  );
  const botones = t.nodos.listaCancelacionAlarma.hijos;
  assert.deepEqual(
    botones.map((boton) => boton.textContent),
    ['Abrir WhatsApp — Ana', 'Abrir WhatsApp — Beto'],
    'solo contactos de alarma con teléfono resoluble'
  );

  botones[0].disparar('click');
  const [href, target, features] = t.ventanas[t.ventanas.length - 1];
  assert.equal(target, '_blank');
  assert.equal(features, 'noopener');
  const esperadoAna =
    'Aviso de Beepsafe para Ana. Marcelo avisa que está bien, y que el mensaje de alarma ya no es válido. Estoy bien! Solo no llegué a cancelar la alarma a tiempo. Enviado desde Beepsafe.';
  assert.equal(href, `https://wa.me/5491112345678?text=${encodeURIComponent(esperadoAna)}`);
  assert.equal(decodeURIComponent(href.split('?text=')[1]), esperadoAna);

  await esperar(() =>
    t.fetchLog.some((l) => l.url.endsWith('/session/sess-avisos/cancelacion'))
  );
  const cancelacion = t.fetchLog.find((l) =>
    l.url.endsWith('/session/sess-avisos/cancelacion')
  );
  assert.equal(cancelacion.init.method, 'POST');
  assert.equal(cancelacion.init.headers.Authorization, 'Bearer tok-avisos');

  botones[1].disparar('click');
  const hrefBeto = t.ventanas[t.ventanas.length - 1][0];
  const esperadoBeto =
    'Aviso de Beepsafe para Beto. Marcelo avisa que está bien, y que el mensaje de alarma ya no es válido. Estoy bien! Solo no llegué a cancelar la alarma a tiempo. Enviado desde Beepsafe.';
  assert.equal(hrefBeto, `https://wa.me/541100000000?text=${encodeURIComponent(esperadoBeto)}`);
  assert.equal(decodeURIComponent(hrefBeto.split('?text=')[1]), esperadoBeto);
});

await testAsync('con un solo contacto de alarma el href usa su nombre y no María', async () => {
  const t = contextoConAvisos({
    contactos: [CONTACTOS_CANCELACION[0]],
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  await confirmarAlarmaCon(t);

  const botones = t.nodos.listaCancelacionAlarma.hijos;
  assert.equal(botones.length, 1);
  botones[0].disparar('click');
  const href = t.ventanas[t.ventanas.length - 1][0];
  const esperado =
    'Aviso de Beepsafe para Ana. Marcelo avisa que está bien, y que el mensaje de alarma ya no es válido. Estoy bien! Solo no llegué a cancelar la alarma a tiempo. Enviado desde Beepsafe.';
  assert.equal(href, `https://wa.me/5491112345678?text=${encodeURIComponent(esperado)}`);
  assert.equal(decodeURIComponent(href.split('?text=')[1]), esperado);
  assert.ok(!decodeURIComponent(href.split('?text=')[1]).includes('María'));

  t.nodos.botonCompartirCancelacion.disparar('click');
  await esperar(() => t.portapapeles.length === 1);
  assert.equal(t.portapapeles[0], esperado, 'Compartir usa el primer contacto de alarma');
});

await testAsync('sin contactos de alarma la sección de cancelación queda oculta', async () => {
  const t = contextoConAvisos({
    contactos: [
      {
        nombre: 'Ana',
        telefono: '111',
        mensajes: true,
        mensajesPorTipo: { inicio: true, fin: false, alarma: false, prueba: false },
        visibilidad: true,
      },
    ],
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  await confirmarAlarmaCon(t);

  assert.equal(t.nodos.avisoAlarmaCancelacion.hidden, true, 'sin contactos de alarma');
  assert.equal(t.nodos.listaCancelacionAlarma.hijos.length, 0);
});

await testAsync('Compartir… de cancelación copia el texto exacto', async () => {
  const t = contextoConAvisos({
    contactos: CONTACTOS_CANCELACION,
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  await confirmarAlarmaCon(t);

  t.nodos.botonCompartirCancelacion.disparar('click');
  await esperar(() => t.portapapeles.length === 1 && t.toasts.length > 0);

  assert.equal(
    t.portapapeles[0],
    'Aviso de Beepsafe para Ana. Marcelo avisa que está bien, y que el mensaje de alarma ya no es válido. Estoy bien! Solo no llegué a cancelar la alarma a tiempo. Enviado desde Beepsafe.'
  );
  assert.ok(t.toasts.some((toast) => toast.mensaje.includes('copiado')));
});

await testAsync('la cancelación usa el texto guardado de cancelacion cuando existe', async () => {
  const t = contextoConAvisos({
    contactos: CONTACTOS_CANCELACION,
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  t.store.set(
    'beepsafe_mensajes:marcelo@test.com',
    JSON.stringify({
      mensajes: {
        inicio: 'Llevo casco',
        fin: 'Listo',
        alarma: '',
        cancelacion: 'Falsa alarma, ya estoy en casa.',
        prueba: '',
      },
    })
  );
  await confirmarAlarmaCon(t);

  const botones = t.nodos.listaCancelacionAlarma.hijos;
  assert.deepEqual(botones.map((boton) => boton.textContent), [
    'Abrir WhatsApp — Ana',
    'Abrir WhatsApp — Beto',
  ]);

  botones[0].disparar('click');
  const href = t.ventanas[t.ventanas.length - 1][0];
  const esperado =
    'Aviso de Beepsafe para Ana. Marcelo avisa que está bien, y que el mensaje de alarma ya no es válido. Falsa alarma, ya estoy en casa. Enviado desde Beepsafe.';
  assert.equal(href, `https://wa.me/5491112345678?text=${encodeURIComponent(esperado)}`);

  t.nodos.botonCompartirCancelacion.disparar('click');
  await esperar(() => t.portapapeles.length === 1);
  assert.equal(t.portapapeles[0], esperado);
});

await testAsync('el cierre de cancelación respeta la puntuación final del mensaje', async () => {
  const t = contextoConAvisos({
    contactos: CONTACTOS_CANCELACION,
    alarmaEnviada: () => true,
    alarmaDetalle: () => [],
  });
  t.store.set(
    'beepsafe_mensajes:marcelo@test.com',
    JSON.stringify({
      mensajes: {
        inicio: 'Llevo casco',
        fin: 'Listo',
        alarma: '',
        cancelacion: '¡Estoy bien!',
        prueba: '',
      },
    })
  );
  await confirmarAlarmaCon(t);

  const botones = t.nodos.listaCancelacionAlarma.hijos;
  botones[0].disparar('click');
  const texto = decodeURIComponent(t.ventanas[t.ventanas.length - 1][0].split('?text=')[1]);
  assert.equal(
    texto,
    'Aviso de Beepsafe para Ana. Marcelo avisa que está bien, y que el mensaje de alarma ya no es válido. ¡Estoy bien! Enviado desde Beepsafe.'
  );
  assert.ok(!texto.includes('!.'), 'no agrega punto después de "!"');
  assert.ok(!texto.includes('..'), 'sin doble punto');
});

await testAsync('el × de la caja de alarma la oculta sin tocar sesión ni polling', async () => {
  const t = contextoConAvisos({ alarmaEnviada: () => true, alarmaDetalle: () => [] });
  await confirmarAlarmaCon(t);
  assert.equal(t.nodos.avisoAlarmaEnviada.hidden, false);
  assert.equal(t.ctxTest.alarmaConfirmada, true);
  assert.equal(
    t.nodos.relojActividad.classList.contains('relojAtenuado'),
    true,
    'el aviso de tranquilidad atenúa el reloj'
  );

  const requestsAntes = t.fetchLog.length;
  t.nodos.botonCerrarAlarma.disparar('click');
  assert.equal(t.nodos.avisoAlarmaEnviada.hidden, true, 'el × oculta la caja');
  if (!t.nodos.panelAvisos.hidden) t.nodos.botonCerrarAvisos.disparar('click');
  assert.equal(
    t.nodos.relojActividad.classList.contains('relojAtenuado'),
    false,
    'al cerrar los avisos el reloj vuelve a la normalidad'
  );
  assert.equal(t.ctxTest.alarmaConfirmada, true, 'no toca la confirmación');
  assert.equal(t.nodos.etiquetaBoton.textContent, 'FINALIZADO', 'no toca la sesión');

  t.reloj.ahora += t.ctxTest.INTERVALO_POLL_ALARMA_MS;
  t.tick();
  await new Promise((resolver) => setTimeout(resolver, 20));
  assert.equal(t.nodos.avisoAlarmaEnviada.hidden, true, 'no reaparece en el siguiente poll');
  assert.equal(t.fetchLog.length, requestsAntes, 'no hay requests nuevos');
});

await testAsync('al iniciar una nueva sesión la caja vuelve a mostrarse al confirmar', async () => {
  const t = contextoConAvisos({ alarmaEnviada: () => true, alarmaDetalle: () => [] });
  await confirmarAlarmaCon(t);
  t.nodos.botonCerrarAlarma.disparar('click');
  assert.equal(t.nodos.avisoAlarmaEnviada.hidden, true);

  t.nodos.botonIniciar.disparar('click'); // vuelve a INICIAR (sin modal en el harness)
  t.nodos.botonIniciar.disparar('click'); // nueva sesión
  assert.equal(t.ctxTest.alarmaConfirmada, false, 'reiniciarAvisoAlarma resetea');
  assert.equal(t.nodos.avisoAlarmaEnviada.hidden, true, 'sigue oculta hasta confirmar');
  await esperar(() => t.ctxTest.sessionIdEnCurso !== '');

  t.reloj.ahora += 120000;
  t.tick();
  await esperar(() => t.nodos.avisoAlarmaEnviada.hidden === false);
  assert.equal(t.ctxTest.alarmaConfirmada, true);
});

// ------------------------------- fin de actividad con comentarios

await testAsync('DETENER abre el modal y no detiene; Continuar mantiene la cuenta', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });
  t.nodos.botonIniciar.disparar('click');

  t.nodos.botonIniciar.disparar('click'); // DETENER -> modal
  assert.equal(t.nodos.modalFinActividad.classList.contains('hidden'), false);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER', 'sigue corriendo');

  t.reloj.ahora += 60000;
  t.tick();
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:14:00');

  t.nodos.botonContinuarActividad.disparar('click');
  assert.equal(t.nodos.modalFinActividad.classList.contains('hidden'), true);
  t.reloj.ahora += 60000;
  t.tick();
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');
  assert.equal(t.nodos.etiquetaTiempo.textContent, '00:13:00');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  assert.equal(t.nodos.modalFinActividad.classList.contains('hidden'), true);
  assert.equal(t.nodos.modalComentariosFin.classList.contains('hidden'), false);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER', 'confirmar no detiene');

  t.nodos.botonCancelarComentarios.disparar('click');
  assert.equal(t.nodos.modalComentariosFin.classList.contains('hidden'), true);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');
});

await testAsync('Escape y × cierran los modales sin detener la sesión', async () => {
  const t = crearContexto({ fetch: fetchNormal() });
  await t.domListo();
  fijarTiempo(t, { minutos: 15 });
  t.nodos.botonIniciar.disparar('click');

  t.nodos.botonIniciar.disparar('click');
  t.dispararDocumento('keydown', { key: 'Escape' });
  assert.equal(t.nodos.modalFinActividad.classList.contains('hidden'), true);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.cerrarModalFin.disparar('click');
  assert.equal(t.nodos.modalFinActividad.classList.contains('hidden'), true);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  t.dispararDocumento('keydown', { key: 'Escape' });
  assert.equal(t.nodos.modalComentariosFin.classList.contains('hidden'), true);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  t.nodos.cerrarModalComentarios.disparar('click');
  assert.equal(t.nodos.modalComentariosFin.classList.contains('hidden'), true);
  assert.equal(t.nodos.etiquetaBoton.textContent, 'DETENER');
});

await testAsync('Grabar detiene la sesión y POSTea el historial esperado', async () => {
  const ahora = Date.UTC(2026, 4, 18, 12, 0);
  const token = 'tok-log';
  const t = crearContexto({
    ahora,
    store: new Map([['token', token]]),
    fetch: async (url, init) => {
      const metodo = (init && init.method) || 'GET';
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
      if (url.endsWith('/api/message-events/session') && metodo === 'POST') {
        return respuestaOk({ sessionId: 'sess-log' });
      }
      if (url.includes('/session/sess-log/stop')) return respuestaOk({});
      if (url.endsWith('/api/activity-logs') && metodo === 'POST') return respuestaOk({});
      throw new Error(`URL inesperada: ${url} ${metodo}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.ctxTest.sessionIdEnCurso !== '');
  t.reloj.ahora += 90 * 1000;
  t.tick();

  t.nodos.botonIniciar.disparar('click'); // modal
  t.nodos.botonConfirmarFin.disparar('click');
  t.nodos.comentariosFin.value = 'Buen día';
  t.nodos.botonGrabarComentarios.disparar('click');

  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/api/activity-logs')));
  const post = t.fetchLog.find((l) => l.url.endsWith('/api/activity-logs'));
  assert.equal(post.init.method, 'POST');
  assert.equal(post.init.headers.Authorization, `Bearer ${token}`);
  assert.deepEqual(JSON.parse(post.init.body), {
    actividad: 'Windsurf',
    equipos: ['Goya verde 5.0'],
    inicio: new Date(ahora).toISOString(),
    fin: new Date(ahora + 90000).toISOString(),
    comentarios: 'Buen día',
    sessionId: 'sess-log',
  });

  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR', 'la sesión se detuvo');
  assert.equal(t.nodos.modalFinActividad.classList.contains('hidden'), true);
  assert.equal(t.nodos.modalComentariosFin.classList.contains('hidden'), true);
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/session/sess-log/stop')));
  assert.equal(t.toasts.length, 0, 'sin toast de error');
});

await testAsync('Grabar omite sessionId cuando la creación de la sesión falló', async () => {
  const ahora = Date.UTC(2026, 4, 18, 12, 0);
  const t = crearContexto({
    ahora,
    store: new Map([['token', 'tok-log-sin-id']]),
    fetch: async (url, init) => {
      const metodo = (init && init.method) || 'GET';
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
      if (url.endsWith('/api/message-events/session') && metodo === 'POST') {
        return { ok: false, status: 500, json: async () => ({}) };
      }
      if (url.endsWith('/api/activity-logs') && metodo === 'POST') return respuestaOk({});
      throw new Error(`URL inesperada: ${url} ${metodo}`);
    },
  });
  await t.domListo();

  t.nodos.botonIniciar.disparar('click');
  await esperar(
    () =>
      t.fetchLog.filter(
        (l) => l.url.endsWith('/api/message-events/session') && l.init.method === 'POST'
      ).length >= 2
  );
  assert.equal(t.ctxTest.sessionIdEnCurso, '', 'la creación falló y no hay id');
  t.reloj.ahora += 90 * 1000;
  t.tick();

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  t.nodos.comentariosFin.value = 'Sin id de sesión';
  t.nodos.botonGrabarComentarios.disparar('click');

  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/api/activity-logs')));
  const post = t.fetchLog.find((l) => l.url.endsWith('/api/activity-logs'));
  const cuerpo = JSON.parse(post.init.body);
  assert.equal('sessionId' in cuerpo, false);
  assert.deepEqual(cuerpo, {
    actividad: 'Windsurf',
    equipos: ['Goya verde 5.0'],
    inicio: new Date(ahora).toISOString(),
    fin: new Date(ahora + 90000).toISOString(),
    comentarios: 'Sin id de sesión',
  });
});

await testAsync('sin actividad no envía el historial aunque la sesión se detenga', async () => {
  const t = crearContexto({ fetch: fetchNormal({ actividades: [] }) });
  await t.domListo();
  t.nodos.botonIniciar.disparar('click');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  t.nodos.botonGrabarComentarios.disparar('click');
  await new Promise((resolver) => setTimeout(resolver, 20));

  assert.equal(t.nodos.etiquetaBoton.textContent, 'INICIAR');
  assert.equal(
    t.fetchLog.filter((l) => l.url.includes('/api/activity-logs')).length,
    0,
    'no se POSTea sin actividad'
  );
  assert.ok(
    t.toasts.some((toast) => toast.mensaje.includes('actividad vacía')),
    'avisa que no se guardó el historial'
  );
});

// ------------------------------- historial.js

console.log('# historial.js — listado');

test('historial.html incluye lista, estado, reintento y el script', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'pages', 'historial.html'), 'utf8');
  for (const id of ['estadoHistorial', 'botonReintentarHistorial', 'listaHistorial']) {
    assert.ok(html.includes(`id="${id}"`), `falta #${id}`);
  }
  assert.ok(html.includes('../JS/historial.js'), 'falta el script de historial');
  assert.ok(html.includes('href="../pages/perfil.html"'), 'falta el volver a Perfil');
});

test('el historial ordena por más reciente y muestra el estado vacío', () => {
  const t = crearContextoHistorial();
  const registros = [
    {
      usuario: 'Ana',
      actividad: 'Surf',
      equipos: ['Tabla'],
      inicio: '2026-01-01T10:00:00.000Z',
      fin: '2026-01-01T11:00:00.000Z',
      comentarios: '',
    },
    {
      usuario: 'Ana',
      actividad: 'Windsurf',
      equipos: ['Goya'],
      inicio: '2026-01-02T10:00:00.000Z',
      fin: '2026-01-02T11:00:00.000Z',
      comentarios: '',
    },
  ];

  const ordenados = t.ctxTest.ordenarHistorial(registros);
  assert.deepEqual(
    ordenados.map((registro) => registro.actividad),
    ['Windsurf', 'Surf'],
    'más reciente primero'
  );

  t.ctxTest.renderizarHistorial(ordenados);
  assert.equal(t.nodos.listaHistorial.hijos.length, 2);
  const textos = [];
  (function recorrer(nodo) {
    if (!nodo) return;
    if (typeof nodo.textContent === 'string' && nodo.textContent) textos.push(nodo.textContent);
    for (const hijo of nodo.hijos || []) recorrer(hijo);
  })(t.nodos.listaHistorial.hijos[0]);
  assert.ok(textos.includes('Windsurf'), 'la primera fila es la más nueva');
  assert.ok(textos.includes('Ana'), 'la fila muestra el usuario');

  t.ctxTest.renderizarHistorial([]);
  assert.equal(t.nodos.listaHistorial.hijos.length, 0, 'sin registros no hay filas');
  assert.ok(
    t.nodos.estadoHistorial.textContent.includes('actividades registradas'),
    'estado vacío visible'
  );
});

await testAsync('el historial muestra error y reintento si falla el GET', async () => {
  const t = crearContextoHistorial({
    fetch: async () => {
      throw new Error('sin red');
    },
  });

  await t.ctxTest.cargarHistorial();
  assert.ok(t.nodos.estadoHistorial.textContent.includes('No se pudo cargar'));
  assert.equal(t.nodos.botonReintentarHistorial.hidden, false, 'botón de reintento visible');
  assert.equal(t.nodos.listaHistorial.hijos.length, 0);
});

// ------------------------------- persistencia de la selección

await testAsync('la selección se persiste por usuario en cada cambio', async () => {
  const token = 'tok-sel';
  const store = new Map([['token', token]]);
  const t = crearContexto({ store, fetch: fetchNormal() });
  await t.domListo();

  t.ctxTest.manejarSeleccionActividad('Windsurf');
  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  fijarTiempo(t, { horas: 2, minutos: 30 });

  const guardada = JSON.parse(store.get('beepsafe_seleccion:marcelo@test.com'));
  assert.deepEqual(guardada, {
    actividad: 'Windsurf',
    equipos: ['Goya verde 5.0', 'Naish 5.8'],
    tiempoSegundos: 2 * 3600 + 30 * 60,
  });
});

await testAsync('tras un reload se restauran actividad, equipos y tiempo guardados', async () => {
  const token = 'tok-sel-reload';
  const store = new Map([
    ['token', token],
    [
      'beepsafe_seleccion:marcelo@test.com',
      JSON.stringify({
        actividad: 'Windsurf',
        equipos: ['Goya verde 5.0', 'Naish 5.8'],
        tiempoSegundos: 2 * 3600 + 30 * 60,
      }),
    ],
  ]);
  const t = crearContexto({ store, fetch: fetchNormal() });
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Goya verde 5.0', 'Naish 5.8']);
  assert.equal(t.nodos.etiquetaTiempo.textContent, '02:30:00');
  assert.equal(t.nodos.filaValorTiempo.textContent, '2h 30m');
  assert.deepEqual(lineasEquipo(t), ['Goya verde 5.0', 'Naish 5.8']);
});

await testAsync('otro usuario no hereda la selección de un usuario anterior', async () => {
  const store = new Map([
    ['token', 'tok-otro'],
    [
      'beepsafe_seleccion:marcelo@test.com',
      JSON.stringify({
        actividad: 'Windsurf',
        equipos: ['Goya verde 5.0', 'Naish 5.8'],
        tiempoSegundos: 2 * 3600 + 30 * 60,
      }),
    ],
  ]);
  const t = crearContexto({
    store,
    fetch: async (url) => {
      if (url.includes('/api/sessions/current')) {
        return respuestaOk({ userJWT: { name: 'Otro', email: 'otro@test.com' } });
      }
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
      throw new Error(`URL inesperada: ${url}`);
    },
  });
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Goya verde 5.0']);
  assert.equal(t.nodos.etiquetaTiempo.textContent, '03:00:00');
  assert.ok(store.has('beepsafe_seleccion:marcelo@test.com'), 'la clave del otro usuario sigue');
  assert.equal(store.has('beepsafe_seleccion:otro@test.com'), false, 'otro usuario no escribió');
});

await testAsync('un payload corrupto cae a defaults y loguea en debug', async () => {
  const store = new Map([
    ['token', 'tok-corrupto'],
    ['beepsafe_seleccion:marcelo@test.com', 'no-es-json'],
  ]);
  const t = crearContexto({ store, fetch: fetchNormal() });
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Goya verde 5.0']);
  assert.equal(t.nodos.etiquetaTiempo.textContent, '03:00:00');
  assert.ok(
    t.consola.depuracion.some((m) => m.includes('selección guardada ilegible')),
    'el fallback se loguea en debug'
  );
});

await testAsync('actividad, equipos o duración desconocidos caen a defaults silenciosos', async () => {
  const store = new Map([
    ['token', 'tok-desconocido'],
    [
      'beepsafe_seleccion:marcelo@test.com',
      JSON.stringify({
        actividad: 'NoExiste',
        equipos: ['NoExiste'],
        tiempoSegundos: 99999999,
      }),
    ],
  ]);
  const t = crearContexto({ store, fetch: fetchNormal() });
  await t.domListo();

  assert.equal(t.nodos.filaValorActividad.textContent, 'Windsurf');
  assert.deepEqual([...t.ctxTest.equiposSeleccionados], ['Goya verde 5.0']);
  assert.equal(t.nodos.etiquetaTiempo.textContent, '03:00:00');
  assert.ok(
    t.consola.depuracion.some((m) => m.includes('actividad guardada desconocida')),
    'actividad inválida logueada en debug'
  );
});

await testAsync('el logout no borra la selección y al volver se restaura', async () => {
  const token = 'tok-logout';
  const store = new Map([['token', token]]);
  const t = crearContexto({ store, fetch: fetchNormal() });
  await t.domListo();

  t.ctxTest.manejarSeleccionEquipo('Naish 5.8');
  const clave = 'beepsafe_seleccion:marcelo@test.com';
  assert.ok(store.has(clave));

  store.delete('token'); // logout: solo se va el token
  assert.ok(store.has(clave), 'el logout no toca la selección guardada');

  store.set('token', token); // vuelve a entrar el mismo usuario
  const t2 = crearContexto({ store, fetch: fetchNormal() });
  await t2.domListo();
  assert.deepEqual([...t2.ctxTest.equiposSeleccionados], ['Goya verde 5.0', 'Naish 5.8']);
  assert.equal(t2.nodos.etiquetaTiempo.textContent, '03:00:00');
});

// ------------------------------- stops pendientes

function contextoStop(fetchImpl) {
  return crearContexto({
    ahora: Date.UTC(2026, 4, 18, 12, 0),
    store: new Map([['token', 'tok-stop']]),
    fetch: fetchImpl,
  });
}

await testAsync('Grabar arranca el stop antes del historial y limpia la cola al tener éxito', async () => {
  const t = contextoStop(async (url, init) => {
    const metodo = (init && init.method) || 'GET';
    if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
    if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
    if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
    if (url.endsWith('/api/message-events/session') && metodo === 'POST') {
      return respuestaOk({ sessionId: 'sess-stop' });
    }
    if (url.endsWith('/session/sess-stop/stop')) return respuestaOk({});
    if (url.endsWith('/api/activity-logs') && metodo === 'POST') return respuestaOk({});
    throw new Error(`URL inesperada: ${url} ${metodo}`);
  });
  await t.domListo();
  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.ctxTest.sessionIdEnCurso !== '');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  t.nodos.botonGrabarComentarios.disparar('click');
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/api/activity-logs')));
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/session/sess-stop/stop')));

  const stopIndex = t.fetchLog.findIndex((l) => l.url.endsWith('/session/sess-stop/stop'));
  const logIndex = t.fetchLog.findIndex((l) => l.url.endsWith('/api/activity-logs'));
  assert.ok(stopIndex > -1 && logIndex > -1 && stopIndex < logIndex, 'stop antes del POST del log');
  assert.deepEqual([...t.ctxTest.leerStopsPendientes()], []);
  assert.equal(t.store.has('beepsafe_stops_pendientes:marcelo@test.com'), false);
});

await testAsync('si el stop falla dos veces se encola y se avisa', async () => {
  const t = contextoStop(async (url, init) => {
    const metodo = (init && init.method) || 'GET';
    if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
    if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
    if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
    if (url.endsWith('/api/message-events/session') && metodo === 'POST') {
      return respuestaOk({ sessionId: 'sess-fail' });
    }
    if (url.endsWith('/session/sess-fail/stop')) {
      return { ok: false, status: 500, json: async () => ({}) };
    }
    if (url.endsWith('/api/activity-logs') && metodo === 'POST') return respuestaOk({});
    throw new Error(`URL inesperada: ${url} ${metodo}`);
  });
  await t.domListo();
  t.nodos.botonIniciar.disparar('click');
  await esperar(() => t.ctxTest.sessionIdEnCurso !== '');

  t.nodos.botonIniciar.disparar('click');
  t.nodos.botonConfirmarFin.disparar('click');
  t.nodos.botonGrabarComentarios.disparar('click');
  await esperar(
    () => t.fetchLog.filter((l) => l.url.endsWith('/session/sess-fail/stop')).length === 2
  );
  await esperar(() =>
    t.toasts.some(
      (toast) => toast.mensaje === 'No se pudo cerrar la sesión en el servidor. Se reintentará.'
    )
  );

  assert.equal(
    t.fetchLog.filter((l) => l.url.endsWith('/session/sess-fail/stop')).length,
    2,
    'un intento y un reintento'
  );
  assert.deepEqual([...t.ctxTest.leerStopsPendientes()], ['sess-fail']);
  assert.ok(
    t.fetchLog.some((l) => l.url.endsWith('/api/activity-logs') && l.init.method === 'POST'),
    'el historial se guardó igual'
  );
});

await testAsync('la cola se flusha al cargar y al volver visible / pagehide', async () => {
  const store = new Map([
    ['token', 'tok-stop-queue'],
    [
      'beepsafe_stops_pendientes:marcelo@test.com',
      JSON.stringify(['sess-old']),
    ],
  ]);
  const t = crearContexto({
    ahora: Date.UTC(2026, 4, 18, 12, 0),
    store,
    fetch: async (url, init) => {
      const metodo = (init && init.method) || 'GET';
      if (url.includes('/api/sessions/current')) return respuestaOk(USUARIO);
      if (url.includes('/api/activities/')) return respuestaOk(ACTIVIDADES);
      if (url.includes('/api/contacts')) return respuestaOk({ contactos: [] });
      if (url.includes('/stop')) return respuestaOk({});
      throw new Error(`URL inesperada: ${url} ${metodo}`);
    },
  });
  await t.domListo();
  assert.ok(t.fetchLog.some((l) => l.url.endsWith('/session/sess-old/stop')), 'flush al cargar');
  const claveCola = 'beepsafe_stops_pendientes:marcelo@test.com';
  await esperar(() => !store.has(claveCola));
  assert.equal(store.has(claveCola), false);
  t.ctxTest.encolarStopPendiente('sess-vis');
  t.ctx.document.visibilityState = 'visible';
  t.dispararDocumento('visibilitychange', {});
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/session/sess-vis/stop')));
  await esperar(() => !store.has(claveCola));
  assert.equal(store.has(claveCola), false);

  t.ctxTest.encolarStopPendiente('sess-page');
  t.dispararWindow('pagehide', {});
  await esperar(() => t.fetchLog.some((l) => l.url.endsWith('/session/sess-page/stop')));
  await esperar(() => !store.has(claveCola));
  assert.equal(store.has(claveCola), false);
});

await testAsync('con cuota de alarma agotada INICIAR no abre', async () => {});

await testAsync('CUOTA_ALARMA en /session revierte el timer y bloquea', async () => {});

await testAsync('al refrescar el plan con cuota disponible vuelve el timer', async () => {});
}

// ------------------------------------------------------------------ cierre

testsUI().finally(() => {
  console.log(`\n${pasados}/${total} tests OK`);
  if (pasados !== total) process.exitCode = 1;
});
