const LARGO_COMENTARIO_COLAPSADO = 160;
const TIMEOUT_HISTORIAL_MS = 8000;
const TEXTO_VACIO_HISTORIAL = 'Sin actividades registradas.';
const MAX_COMENTARIO_HISTORIAL = 2000;

let modalEliminarActividad = null;
let modalConfirmarEliminarActividad = null;
let estadoAccionHistorial = null;
let registroPendienteEliminar = null;
let filaPendienteEliminar = null;
let modalesHistorialCableados = false;

let modalEditarActividad = null;
let comentarioEditarHistorial = null;
let botonGuardarEditarHistorial = null;
let botonCancelarEditarHistorial = null;
let botonCerrarEditarHistorial = null;
let errorEditarHistorial = null;
let estrellasEditarHistorial = null;
let botonesEstrellaEdicion = [];
let estrellasEdicionInicializadas = false;
let registroPendienteEditar = null;
let calificacionEdicion = 0;
let guardandoEdicionHistorial = false;

function tokenHistorial() {
  try {
    return localStorage.getItem('token') || '';
  } catch (err) {
    return '';
  }
}

function normalizarRegistros(datos) {
  if (Array.isArray(datos)) return datos;
  if (datos && typeof datos === 'object') {
    for (const clave of ['registros', 'logs', 'activityLogs', 'actividades']) {
      if (Array.isArray(datos[clave])) return datos[clave];
    }
  }
  return [];
}

function valorFecha(valor) {
  if (valor == null || valor === '') return 0;
  const fecha = new Date(valor);
  return Number.isNaN(fecha.getTime()) ? 0 : fecha.getTime();
}

function fechaOrden(registro) {
  return valorFecha(registro && (registro.fin || registro.inicio));
}

function ordenarHistorial(registros) {
  const lista = Array.isArray(registros) ? registros.slice() : [];
  return lista.sort((a, b) => fechaOrden(b) - fechaOrden(a));
}

function formatearFechaHistorial(valor) {
  if (valor == null || valor === '') return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  const mismoDia = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  try {
    const hora = new Intl.DateTimeFormat('es-AR', {
      timeStyle: 'short',
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(fecha);
    if (mismoDia(fecha, new Date())) return 'Hoy ' + hora;
    const dia = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(fecha);
    return dia + ' ' + hora;
  } catch (err) {
    return fecha.toLocaleString();
  }
}

function formatearFechaFichaHistorial(valor) {
  if (valor == null || valor === '') return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  try {
    const anioActual = new Intl.DateTimeFormat('es-AR', {
      year: 'numeric',
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(new Date());
    const anioFecha = new Intl.DateTimeFormat('es-AR', {
      year: 'numeric',
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(fecha);
    const opciones = {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      timeZone: 'America/Argentina/Buenos_Aires',
    };
    if (anioFecha !== anioActual) opciones.year = 'numeric';
    const texto = new Intl.DateTimeFormat('es-AR', opciones)
      .format(fecha)
      .replace(',', '');
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  } catch (err) {
    return formatearFechaHistorial(valor);
  }
}

function formatearHoraFichaHistorial(valor) {
  if (valor == null || valor === '') return '';
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'America/Argentina/Buenos_Aires',
    }).format(fecha);
  } catch (err) {
    return fecha.toLocaleTimeString();
  }
}

function rangoHorarioFichaHistorial(registro) {
  const inicio = formatearHoraFichaHistorial(registro && registro.inicio);
  const fin = formatearHoraFichaHistorial(registro && registro.fin);
  if (inicio && fin && inicio !== fin) return `${inicio} – ${fin}`;
  return inicio || fin || '';
}

function duracionFichaHistorial(registro) {
  const inicio = valorFecha(registro && registro.inicio);
  const fin = valorFecha(registro && registro.fin);
  if (!inicio || !fin || fin < inicio) return '';
  const totalSegundos = Math.floor((fin - inicio) / 1000);
  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;
  return [horas, minutos, segundos]
    .map((numero) => String(numero).padStart(2, '0'))
    .join(':');
}

function equiposHistorial(equipos) {
  if (Array.isArray(equipos)) {
    return equipos
      .map((equipo) => {
        if (equipo && typeof equipo === 'object') {
          return equipo.nombre || equipo.name || equipo.id || '';
        }
        return equipo;
      })
      .filter(Boolean)
      .join(', ');
  }
  return equipos == null ? '' : String(equipos);
}

function crearTextoHistorial(clase, texto, tag = 'p') {
  const elemento = document.createElement(tag);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}

function idRegistroHistorial(registro) {
  return registro && (registro._id || registro.id);
}

function registroEliminado(registro) {
  return Boolean(
    registro &&
      (registro.eliminado === true ||
        registro.deleted === true ||
        registro.estado === 'eliminado')
  );
}

function mostrarErrorAccionHistorial(mensaje) {
  if (!estadoAccionHistorial) return;
  estadoAccionHistorial.textContent = mensaje;
}

function limpiarErrorAccionHistorial() {
  if (estadoAccionHistorial) estadoAccionHistorial.textContent = '';
}

function crearDatoFichaHistorial(etiqueta, valor) {
  const dato = document.createElement('div');
  dato.className = 'historial-ficha-dato';
  dato.appendChild(crearTextoHistorial('historial-ficha-dato-label', etiqueta, 'span'));
  dato.appendChild(crearTextoHistorial('historial-ficha-dato-valor', valor, 'span'));
  return dato;
}

function crearFilaHistorial(registro) {
  const eliminado = registroEliminado(registro);
  const ficha = document.createElement('article');
  ficha.className = `historial-ficha${eliminado ? ' historial-eliminada' : ''}`;

  const cabecera = document.createElement('div');
  cabecera.className = 'historial-ficha-cabecera';
  const identidad = document.createElement('div');
  identidad.className = 'historial-ficha-identidad';
  identidad.appendChild(
    crearTextoHistorial('historial-ficha-fecha', formatearFechaFichaHistorial(registro.inicio), 'span')
  );
  identidad.appendChild(
    crearTextoHistorial('historial-ficha-usuario', registro.usuario || 'Usuario', 'span')
  );
  cabecera.appendChild(identidad);
  const rangoHorario = rangoHorarioFichaHistorial(registro);
  if (rangoHorario) {
    cabecera.appendChild(crearTextoHistorial('historial-ficha-hora', rangoHorario, 'span'));
  }
  ficha.appendChild(cabecera);

  ficha.appendChild(
    crearTextoHistorial(
      'historial-ficha-actividad',
      formatearNombreActividad(registro.actividad),
      'h2'
    )
  );

  const datos = document.createElement('div');
  datos.className = 'historial-ficha-datos';
  datos.appendChild(
    crearDatoFichaHistorial('Duración', duracionFichaHistorial(registro) || '—')
  );
  datos.appendChild(
    crearDatoFichaHistorial('Equipo', equiposHistorial(registro.equipos) || 'Sin equipo')
  );
  ficha.appendChild(datos);

  const localidad = typeof registro.localidad === 'string' ? registro.localidad.trim() : '';
  if (localidad) {
    ficha.appendChild(
      crearTextoHistorial('historial-ficha-localidad historial-localidad', 'Localidad: ' + localidad)
    );
  }
  const ubicacion = registro.ubicacion;
  if (ubicacion && Number.isFinite(Number(ubicacion.lat)) && Number.isFinite(Number(ubicacion.lng))) {
    const enlace = document.createElement('a');
    enlace.className = 'historial-ficha-ubicacion historial-ubicacion';
    enlace.href = 'https://www.google.com/maps?q=' + ubicacion.lat + ',' + ubicacion.lng;
    enlace.target = '_blank';
    enlace.rel = 'noopener';
    enlace.textContent = 'Ver ubicación';
    ficha.appendChild(enlace);
  }

  const comentarios = typeof registro.comentarios === 'string' ? registro.comentarios.trim() : '';
  if (comentarios) {
    if (comentarios.length > LARGO_COMENTARIO_COLAPSADO) {
      const detalles = document.createElement('details');
      detalles.className = 'historial-comentarios';
      const resumen = document.createElement('summary');
      resumen.textContent = 'Comentarios';
      detalles.appendChild(resumen);
      detalles.appendChild(
        crearTextoHistorial('historial-ficha-comentario', comentarios)
      );
      ficha.appendChild(detalles);
    } else {
      ficha.appendChild(
        crearTextoHistorial('historial-ficha-comentario', comentarios)
      );
    }
  }

  const calificacion = Number(registro.calificacion);
  if (Number.isInteger(calificacion) && calificacion >= 1 && calificacion <= 5) {
    ficha.appendChild(crearCalificacionSesion(calificacion));
  }

  const id = idRegistroHistorial(registro);
  if (eliminado || id) {
    const pie = document.createElement('div');
    pie.className = 'historial-ficha-pie';
    const acciones = document.createElement('div');
    acciones.className = 'historial-acciones historial-ficha-acciones';
    if (eliminado) {
      acciones.appendChild(crearTextoHistorial('historial-eliminada-label', 'Eliminada', 'span'));
    }
    if (id && !eliminado) {
      const botonEditar = document.createElement('button');
      botonEditar.type = 'button';
      botonEditar.className = 'historial-editar-boton';
      botonEditar.textContent = 'Editar';
      botonEditar.addEventListener('click', () => {
        abrirModalEditarHistorial(registro, ficha);
      });
      acciones.appendChild(botonEditar);
    }
    if (id) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = eliminado ? 'historial-restaurar-boton' : 'historial-eliminar-boton';
      boton.textContent = eliminado ? 'Restaurar' : 'Eliminar';
      boton.addEventListener('click', () => {
        if (eliminado) {
          restaurarActividad(registro, boton);
        } else {
          abrirModalEliminarActividad(registro, ficha);
        }
      });
      acciones.appendChild(boton);
    }
    pie.appendChild(acciones);
    ficha.appendChild(pie);
  }

  return ficha;
}

function renderizarHistorial(registros) {
  const lista = document.getElementById('listaHistorial');
  const estado = document.getElementById('estadoHistorial');
  const reintentar = document.getElementById('botonReintentarHistorial');
  if (!lista) return [];
  lista.innerHTML = '';
  if (reintentar) reintentar.hidden = true;
  limpiarErrorAccionHistorial();
  const ordenados = ordenarHistorial(registros);
  if (estado) {
    estado.textContent = ordenados.length === 0 ? TEXTO_VACIO_HISTORIAL : '';
  }
  for (const registro of ordenados) {
    lista.appendChild(crearFilaHistorial(registro));
  }
  return ordenados;
}

function mostrarErrorHistorial(mensaje) {
  const lista = document.getElementById('listaHistorial');
  const estado = document.getElementById('estadoHistorial');
  const reintentar = document.getElementById('botonReintentarHistorial');
  if (lista) lista.innerHTML = '';
  if (estado) estado.textContent = mensaje;
  if (reintentar) reintentar.hidden = false;
}

async function leerErrorRespuestaHistorial(respuesta) {
  try {
    const datos = await respuesta.json();
    if (datos && typeof datos.error === 'string' && datos.error.trim()) {
      return datos.error.trim();
    }
    if (datos && typeof datos.message === 'string' && datos.message.trim()) {
      return datos.message.trim();
    }
  } catch (err) {
    // Se intenta leer como texto abajo.
  }
  try {
    const texto = await respuesta.text();
    if (typeof texto === 'string' && texto.trim()) return texto.trim();
  } catch (err) {
    // Sin cuerpo legible.
  }
  return '';
}

function urlHistorial() {
  const base = `${ROOT_URL}/api/activity-logs`;
  const toggle = document.getElementById('toggleEliminadas');
  return toggle && toggle.checked ? `${base}?incluirEliminados=1` : base;
}

async function cargarHistorial() {
  const estado = document.getElementById('estadoHistorial');
  const lista = document.getElementById('listaHistorial');
  const reintentar = document.getElementById('botonReintentarHistorial');
  const url = urlHistorial();
  if (reintentar) reintentar.hidden = true;
  if (lista) lista.innerHTML = '';
  if (estado) estado.textContent = 'Cargando historial...';
  limpiarErrorAccionHistorial();

  const token = tokenHistorial();
  if (!token) {
    console.error(`[historial] GET ${url} sin token`);
    mostrarErrorHistorial('No se pudo cargar (401): No autenticado.');
    return [];
  }

  const controlador = new AbortController();
  const reloj = setTimeout(() => controlador.abort(), TIMEOUT_HISTORIAL_MS);
  try {
    const respuesta = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: controlador.signal,
    });
    if (!respuesta.ok) {
      const mensaje = await leerErrorRespuestaHistorial(respuesta);
      console.error(
        `[historial] GET ${url} status=${respuesta.status}${mensaje ? `: ${mensaje}` : ''}`
      );
      mostrarErrorHistorial(
        `No se pudo cargar (${respuesta.status}): ${mensaje || 'Error desconocido'}`
      );
      return [];
    }
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      console.error(
        `[historial] GET ${url} status=${respuesta.status}: respuesta ilegible`
      );
      mostrarErrorHistorial(
        `No se pudo cargar (${respuesta.status}): respuesta ilegible.`
      );
      return [];
    }
    return renderizarHistorial(normalizarRegistros(datos));
  } catch (err) {
    const detalle = err && err.message ? err.message : String(err);
    console.error(`[historial] GET ${url} falló: ${detalle}`);
    mostrarErrorHistorial(`No se pudo cargar: ${detalle}`);
    return [];
  } finally {
    clearTimeout(reloj);
  }
}

function abrirModalEliminarActividad(registro, fila) {
  if (!modalEliminarActividad) return;
  registroPendienteEliminar = registro;
  filaPendienteEliminar = fila;
  limpiarErrorAccionHistorial();
  if (modalConfirmarEliminarActividad) modalConfirmarEliminarActividad.classList.add('hidden');
  modalEliminarActividad.classList.remove('hidden');
  const continuar = document.getElementById('continuarEliminarActividad');
  if (continuar && typeof continuar.focus === 'function') continuar.focus();
}

function abrirModalConfirmarEliminarActividad() {
  if (!modalConfirmarEliminarActividad) return;
  if (modalEliminarActividad) modalEliminarActividad.classList.add('hidden');
  modalConfirmarEliminarActividad.classList.remove('hidden');
  const eliminar = document.getElementById('eliminarActividad');
  if (eliminar && typeof eliminar.focus === 'function') eliminar.focus();
}

function cerrarModalesEliminarActividad() {
  if (modalEliminarActividad) modalEliminarActividad.classList.add('hidden');
  if (modalConfirmarEliminarActividad) modalConfirmarEliminarActividad.classList.add('hidden');
  registroPendienteEliminar = null;
  filaPendienteEliminar = null;
}

function manejarTeclaHistorial(evento) {
  if (!evento || evento.key !== 'Escape') return;
  if (modalEditarActividad && !modalEditarActividad.classList.contains('hidden')) {
    cerrarModalEditarHistorial();
    return;
  }
  const abierto =
    (modalEliminarActividad && !modalEliminarActividad.classList.contains('hidden')) ||
    (modalConfirmarEliminarActividad &&
      !modalConfirmarEliminarActividad.classList.contains('hidden'));
  if (abierto) cerrarModalesEliminarActividad();
}

function actualizarVacioHistorial() {
  const lista = document.getElementById('listaHistorial');
  const estado = document.getElementById('estadoHistorial');
  if (!lista) return;
  const vacia =
    typeof lista.childElementCount === 'number'
      ? lista.childElementCount === 0
      : Array.isArray(lista.hijos)
        ? lista.hijos.length === 0
        : !lista.firstChild;
  if (vacia && estado) estado.textContent = TEXTO_VACIO_HISTORIAL;
}

async function confirmarEliminarActividad() {
  const registro = registroPendienteEliminar;
  const fila = filaPendienteEliminar;
  if (!registro || !fila) {
    cerrarModalesEliminarActividad();
    return;
  }
  const id = idRegistroHistorial(registro);
  if (!id) {
    mostrarErrorAccionHistorial('No se pudo eliminar: falta el identificador.');
    cerrarModalesEliminarActividad();
    return;
  }
  const url = `${ROOT_URL}/api/activity-logs/${encodeURIComponent(id)}`;
  const token = tokenHistorial();
  const boton = document.getElementById('eliminarActividad');
  if (boton) boton.disabled = true;
  try {
    const respuesta = await fetch(url, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (respuesta.status === 204) {
      cerrarModalesEliminarActividad();
      if (typeof fila.remove === 'function') fila.remove();
      actualizarVacioHistorial();
      return;
    }
    const mensaje = await leerErrorRespuestaHistorial(respuesta);
    console.error(
      `[historial] DELETE ${url} status=${respuesta.status}${mensaje ? `: ${mensaje}` : ''}`
    );
    mostrarErrorAccionHistorial('No se pudo eliminar. Intentá de nuevo.');
    cerrarModalesEliminarActividad();
  } catch (err) {
    const detalle = err && err.message ? err.message : String(err);
    console.error(`[historial] DELETE ${url} falló: ${detalle}`);
    mostrarErrorAccionHistorial('No se pudo eliminar. Intentá de nuevo.');
    cerrarModalesEliminarActividad();
  } finally {
    if (boton) boton.disabled = false;
  }
}

async function restaurarActividad(registro, boton) {
  const id = idRegistroHistorial(registro);
  if (!id) {
    mostrarErrorAccionHistorial('No se pudo restaurar: falta el identificador.');
    return;
  }
  const url = `${ROOT_URL}/api/activity-logs/${encodeURIComponent(id)}/restaurar`;
  const token = tokenHistorial();
  if (boton) boton.disabled = true;
  limpiarErrorAccionHistorial();
  try {
    const respuesta = await fetch(url, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (respuesta.status === 200) {
      await cargarHistorial();
      return;
    }
    const mensaje = await leerErrorRespuestaHistorial(respuesta);
    console.error(
      `[historial] PATCH ${url} status=${respuesta.status}${mensaje ? `: ${mensaje}` : ''}`
    );
    mostrarErrorAccionHistorial('No se pudo restaurar. Intentá de nuevo.');
  } catch (err) {
    const detalle = err && err.message ? err.message : String(err);
    console.error(`[historial] PATCH ${url} falló: ${detalle}`);
    mostrarErrorAccionHistorial('No se pudo restaurar. Intentá de nuevo.');
  } finally {
    if (boton) boton.disabled = false;
  }
}

function normalizarCalificacionHistorial(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero >= 1 && numero <= 5 ? numero : 0;
}

// Muestra la actividad con inicial mayúscula y el resto en minúsculas
function formatearNombreActividad(valor) {
  const texto = String(valor == null ? '' : valor)
    .replace(/\s+/g, ' ')
    .trim();
  if (!texto) return 'Sin actividad';
  const minusculas = texto.toLowerCase();
  return minusculas.charAt(0).toUpperCase() + minusculas.slice(1);
}

function pintarEstrellasEdicion() {
  botonesEstrellaEdicion.forEach((boton, indice) => {
    const activa = indice + 1 <= calificacionEdicion;
    if (activa) boton.classList.add('activa');
    else boton.classList.remove('activa');
    boton.setAttribute('aria-pressed', String(activa));
  });
}

function inicializarEstrellasEdicion() {
  if (estrellasEdicionInicializadas || !estrellasEditarHistorial) return;
  estrellasEdicionInicializadas = true;
  estrellasEditarHistorial.innerHTML = '';
  botonesEstrellaEdicion = [];
  for (let valor = 1; valor <= 5; valor += 1) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'estrella';
    boton.setAttribute('data-valor', String(valor));
    boton.setAttribute('aria-label', `Evaluación ${valor} de 5`);
    boton.setAttribute('aria-pressed', 'false');
    const icono = document.createElement('img');
    icono.className = 'estrella-icono';
    icono.src = '../imagenes/IlustracionWindsurf.png';
    icono.alt = '';
    boton.appendChild(icono);
    boton.addEventListener('click', () => {
      calificacionEdicion = calificacionEdicion === valor ? 0 : valor;
      pintarEstrellasEdicion();
    });
    botonesEstrellaEdicion.push(boton);
    estrellasEditarHistorial.appendChild(boton);
  }
}

function mostrarErrorEditarHistorial(mensaje) {
  if (errorEditarHistorial) errorEditarHistorial.textContent = mensaje || '';
}

function abrirModalEditarHistorial(registro, ficha) {
  if (!modalEditarActividad || !registro) return;
  registroPendienteEditar = registro;
  mostrarErrorEditarHistorial('');
  calificacionEdicion = normalizarCalificacionHistorial(registro.calificacion);
  inicializarEstrellasEdicion();
  pintarEstrellasEdicion();
  if (comentarioEditarHistorial) {
    comentarioEditarHistorial.value =
      typeof registro.comentarios === 'string' ? registro.comentarios : '';
  }
  modalEditarActividad.classList.remove('hidden');
  if (comentarioEditarHistorial && typeof comentarioEditarHistorial.focus === 'function') {
    comentarioEditarHistorial.focus();
  }
}

function cerrarModalEditarHistorial() {
  if (modalEditarActividad) modalEditarActividad.classList.add('hidden');
  registroPendienteEditar = null;
  calificacionEdicion = 0;
  guardandoEdicionHistorial = false;
  mostrarErrorEditarHistorial('');
  if (botonGuardarEditarHistorial) botonGuardarEditarHistorial.disabled = false;
}

async function guardarEdicionHistorial() {
  if (guardandoEdicionHistorial) return false;
  const registro = registroPendienteEditar;
  if (!registro) {
    cerrarModalEditarHistorial();
    return false;
  }
  const id = idRegistroHistorial(registro);
  if (!id) {
    mostrarErrorEditarHistorial('No se pudo guardar: falta el identificador.');
    return false;
  }
  const comentarios = comentarioEditarHistorial
    ? String(comentarioEditarHistorial.value || '').trim()
    : '';
  if (comentarios.length > MAX_COMENTARIO_HISTORIAL) {
    mostrarErrorEditarHistorial(
      `El comentario no puede superar los ${MAX_COMENTARIO_HISTORIAL} caracteres.`
    );
    return false;
  }
  const calificacion = calificacionEdicion >= 1 ? calificacionEdicion : null;
  const url = `${ROOT_URL}/api/activity-logs/${encodeURIComponent(id)}`;
  guardandoEdicionHistorial = true;
  mostrarErrorEditarHistorial('');
  if (botonGuardarEditarHistorial) botonGuardarEditarHistorial.disabled = true;
  try {
    const respuesta = await fetch(url, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenHistorial()}`,
      },
      body: JSON.stringify({ calificacion, comentarios }),
    });
    if (!respuesta.ok) {
      const mensaje = await leerErrorRespuestaHistorial(respuesta);
      console.error(
        `[historial] PATCH ${url} status=${respuesta.status}${mensaje ? `: ${mensaje}` : ''}`
      );
      mostrarErrorEditarHistorial(mensaje || 'No se pudo guardar. Intentá de nuevo.');
      return false;
    }
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    registro.comentarios =
      datos && typeof datos.comentarios === 'string' ? datos.comentarios : comentarios;
    registro.calificacion =
      datos && Object.prototype.hasOwnProperty.call(datos, 'calificacion')
        ? datos.calificacion
        : calificacion;
    guardandoEdicionHistorial = false;
    cerrarModalEditarHistorial();
    await cargarHistorial();
    return true;
  } catch (err) {
    const detalle = err && err.message ? err.message : String(err);
    console.error(`[historial] PATCH ${url} falló: ${detalle}`);
    mostrarErrorEditarHistorial('No se pudo guardar. Intentá de nuevo.');
    return false;
  } finally {
    guardandoEdicionHistorial = false;
    if (botonGuardarEditarHistorial) botonGuardarEditarHistorial.disabled = false;
  }
}

function inicializarModalesHistorial() {
  if (modalesHistorialCableados) return;
  modalEliminarActividad = document.getElementById('modalEliminarActividad');
  modalConfirmarEliminarActividad = document.getElementById('modalConfirmarEliminarActividad');
  modalEditarActividad = document.getElementById('modalEditarActividad');
  comentarioEditarHistorial = document.getElementById('comentarioEditarHistorial');
  botonGuardarEditarHistorial = document.getElementById('guardarEditarActividad');
  botonCancelarEditarHistorial = document.getElementById('cancelarEditarActividad');
  botonCerrarEditarHistorial = document.getElementById('cerrarModalEditarActividad');
  errorEditarHistorial = document.getElementById('errorEditarActividad');
  estrellasEditarHistorial = document.getElementById('estrellasEditarHistorial');
  if (!modalEliminarActividad || !modalConfirmarEliminarActividad) return;
  estadoAccionHistorial = document.getElementById('estadoAccionHistorial');
  modalesHistorialCableados = true;
  const continuar = document.getElementById('continuarEliminarActividad');
  const cancelar = document.getElementById('cancelarEliminarActividad');
  const cerrar = document.getElementById('cerrarModalEliminarActividad');
  const eliminar = document.getElementById('eliminarActividad');
  const cancelar2 = document.getElementById('cancelarConfirmarEliminarActividad');
  const cerrar2 = document.getElementById('cerrarModalConfirmarEliminarActividad');
  if (continuar) continuar.addEventListener('click', abrirModalConfirmarEliminarActividad);
  if (cancelar) cancelar.addEventListener('click', cerrarModalesEliminarActividad);
  if (cerrar) cerrar.addEventListener('click', cerrarModalesEliminarActividad);
  if (eliminar) eliminar.addEventListener('click', confirmarEliminarActividad);
  if (cancelar2) cancelar2.addEventListener('click', cerrarModalesEliminarActividad);
  if (cerrar2) cerrar2.addEventListener('click', cerrarModalesEliminarActividad);
  if (botonGuardarEditarHistorial) {
    botonGuardarEditarHistorial.addEventListener('click', guardarEdicionHistorial);
  }
  if (botonCancelarEditarHistorial) {
    botonCancelarEditarHistorial.addEventListener('click', cerrarModalEditarHistorial);
  }
  if (botonCerrarEditarHistorial) {
    botonCerrarEditarHistorial.addEventListener('click', cerrarModalEditarHistorial);
  }
  if (modalEditarActividad) {
    modalEditarActividad.addEventListener('click', (evento) => {
      if (evento && evento.target === modalEditarActividad) cerrarModalEditarHistorial();
    });
  }
  document.addEventListener('keydown', manejarTeclaHistorial);
}

inicializarModalesHistorial();

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('DOMContentLoaded', () => {
    const reintentar = document.getElementById('botonReintentarHistorial');
    if (reintentar) reintentar.addEventListener('click', cargarHistorial);
    const toggle = document.getElementById('toggleEliminadas');
    if (toggle) toggle.addEventListener('change', cargarHistorial);
    cargarHistorial();
  });
}

function crearCalificacionSesion(valor) {
  const caja = document.createElement('span');
  caja.className = 'calificacion-sesion';
  caja.setAttribute('aria-label', 'Evaluación: ' + valor + ' de 5');
  for (let i = 1; i <= 5; i += 1) {
    const icono = document.createElement('img');
    icono.src = '../imagenes/IlustracionWindsurf.png';
    icono.alt = '';
    icono.className = i <= valor ? 'activa' : '';
    caja.appendChild(icono);
  }
  return caja;
}
