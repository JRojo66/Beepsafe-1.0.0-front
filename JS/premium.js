const MERCADO_PAGO_LINK = "https://mpago.la/1cYYbQe";

// Monto que se muestra en pantalla. Si cambia, hay que crear un link nuevo en
// Mercado Pago con ese importe y actualizar MERCADO_PAGO_LINK: el monto cobrado
// lo define el link, no esta constante.
const PRECIO_PREMIUM_ARS = 4999;

function mostrarPrecioPremium() {
  const nodo = document.getElementById("precioPremium");
  if (!nodo) return;
  const pesos = new Intl.NumberFormat("es-AR").format(PRECIO_PREMIUM_ARS);
  nodo.textContent = `$${pesos} por mes`;
}

let planPremiumActual = null;
let pagosPremiumCargados = false;
let datosCuentaIniciales = {};
let usuariosAdminActuales = [];
let usuariosAdminExpandido = false;
let usuarioPendienteEliminar = null;
let modalEliminarUsuario = null;
let mensajeModalEliminarUsuario = null;
let confirmarEliminarUsuarioBoton = null;
let cerrarModalEliminarUsuarioBoton = null;
let cancelarEliminarUsuarioBoton = null;
let modalEliminarUsuarioInicializado = false;
let seccionesAdminInicializadas = false;
let gruposAdminActuales = [];
let gruposAdminExpandido = false;
let grupoPendienteEliminar = null;
let modalEliminarGrupo = null;
let mensajeModalEliminarGrupo = null;
let confirmarEliminarGrupoBoton = null;
let cerrarModalEliminarGrupoBoton = null;
let cancelarEliminarGrupoBoton = null;
let modalEliminarGrupoInicializado = false;
let modalEliminarCuenta = null;
let botonEliminarMiCuenta = null;
let estadoEliminarCuenta = null;
let confirmarEliminarCuentaBoton = null;
let cerrarModalEliminarCuentaBoton = null;
let cancelarEliminarCuentaBoton = null;
let modalEliminarCuentaInicializado = false;

const CAMPOS_CUENTA = {
  name: "cuentaNombre",
  lastName: "cuentaApellido",
  email: "cuentaEmail",
  phone: "cuentaTelefono",
};

const CLAVE_ICONO_SEXO = "beepsafe_icono_sexo";
let iconoSexoInicial = "";

function normalizarIconoSexoCuenta(valor) {
  const normalizado = String(valor || "").trim().toLowerCase();
  if (normalizado === "masculino" || normalizado === "m") return "masculino";
  if (normalizado === "femenino" || normalizado === "f") return "femenino";
  return "";
}

function leerIconoSexoCuenta() {
  const masculino = document.getElementById("iconoMasculino");
  const femenino = document.getElementById("iconoFemenino");
  if (masculino && masculino.checked) return "masculino";
  if (femenino && femenino.checked) return "femenino";
  return "";
}

// Los dos checkboxes del ícono son excluyentes: marcar uno desmarca el otro.
function alternarIconoSexoCuenta(cambiado) {
  const masculino = document.getElementById("iconoMasculino");
  const femenino = document.getElementById("iconoFemenino");
  if (!masculino || !femenino) return;
  if (cambiado === masculino && masculino.checked) femenino.checked = false;
  if (cambiado === femenino && femenino.checked) masculino.checked = false;
}

function precargarIconoSexoCuenta(fuente) {
  const valor = normalizarIconoSexoCuenta(fuente && fuente.iconoSexo);
  const masculino = document.getElementById("iconoMasculino");
  const femenino = document.getElementById("iconoFemenino");
  if (masculino) masculino.checked = valor === "masculino";
  if (femenino) femenino.checked = valor === "femenino";
  iconoSexoInicial = valor;
}

function guardarIconoSexoLocalStorage(valor, email) {
  try {
    const emailLimpio = String(email || "").trim();
    if (!emailLimpio) return;
    const clave = `${CLAVE_ICONO_SEXO}:${emailLimpio}`;
    const normalizado = normalizarIconoSexoCuenta(valor);
    if (normalizado) localStorage.setItem(clave, normalizado);
    else localStorage.removeItem(clave);
  } catch (err) {
    // Si localStorage está bloqueado, el backend igual guardó la preferencia.
  }
}

function tokenPremium() {
  try {
    return localStorage.getItem("token") || "";
  } catch (err) {
    return "";
  }
}

function urlPlanPremium(sufijo = "") {
  const token = tokenPremium();
  const query = token ? `?token=${encodeURIComponent(token)}` : "";
  return `${ROOT_URL}/api/plan${sufijo}${query}`;
}

function formatoFechaPremium(valor) {
  if (valor == null || valor === "") return "";
  const fecha = new Date(valor);
  if (Number.isNaN(fecha.getTime())) return String(valor);
  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(fecha);
}

function textoLimitePremium(valor) {
  if (valor === Infinity || valor == null || valor === "") return "Ilimitado";
  return String(valor);
}

function textoHistorialPremium(valor) {
  if (valor == null || valor === "") return "Completo";
  return `${valor} días`;
}

function normalizarPlanPremium(datos) {
  const base = datos && typeof datos === "object" ? datos : {};
  const limites =
    base.limites && typeof base.limites === "object" ? base.limites : {};
  const uso = base.uso && typeof base.uso === "object" ? base.uso : {};
  return {
    ...base,
    plan: base.plan === "premium" ? "premium" : "free",
    vigenteHasta: base.vigenteHasta ?? null,
    limites,
    uso,
    historialDias:
      base.historialDias != null ? base.historialDias : limites.historialDias,
    esAdmin: base.esAdmin === true,
  };
}

function filaTablaPremium(etiqueta, limite, uso) {
  const fila = document.createElement("tr");
  const celdaEtiqueta = document.createElement("th");
  celdaEtiqueta.scope = "row";
  celdaEtiqueta.textContent = etiqueta;
  const celdaLimite = document.createElement("td");
  celdaLimite.textContent = limite;
  const celdaUso = document.createElement("td");
  celdaUso.textContent = uso;
  fila.appendChild(celdaEtiqueta);
  fila.appendChild(celdaLimite);
  fila.appendChild(celdaUso);
  return fila;
}

function renderizarPlanPremium(datos) {
  planPremiumActual = normalizarPlanPremium(datos);
  const plan = planPremiumActual;
  const planActual = document.getElementById("planActualPremium");
  const vencimiento = document.getElementById("vencimientoPremium");
  const tabla = document.getElementById("tablaLimitesPremium");
  const admin = document.getElementById("seccionAdminPremium");

  if (planActual) {
    planActual.textContent = plan.plan === "premium" ? "Premium" : "Free";
  }
  if (vencimiento) {
    if (plan.plan !== "premium") {
      vencimiento.textContent = "";
    } else if (plan.vigenteHasta == null) {
      vencimiento.textContent = "Vencimiento: sin vencimiento.";
    } else {
      vencimiento.textContent = `Vencimiento: ${formatoFechaPremium(
        plan.vigenteHasta
      )}.`;
    }
  }
  if (tabla) {
    tabla.innerHTML = "";
    const filas = [
      ["grupos", "Grupos", "1", "Ilimitados"],
      ["contactos", "Contactos", "3", "10"],
      ["mensajesMes", "Mensajes del mes", "30", "200"],
      ["mensajesPruebaMes", "Mensajes de prueba", "1", "5"],
      ["fotos", "Fotos", "Sin fotos", "30"],
      ["historial", "Historial", "30 días", "Completo"],
      ["marketplace", "Marketplace", "No", "Sí"],
    ];
    for (const [, etiqueta, limite, uso] of filas) {
      tabla.appendChild(
        filaTablaPremium(
          etiqueta,
          textoLimitePremium(limite),
          uso == null ? "—" : String(uso)
        )
      );
    }
  }
  if (admin) admin.hidden = !plan.esAdmin;
  pagosPremiumCargados = false;
  precargarDatosCuenta(plan, true);
}

function renderizarPagosPremium(pagos) {
  const lista = document.getElementById("listaPagosPremium");
  if (!lista) return;
  lista.innerHTML = "";
  const items = Array.isArray(pagos) ? pagos : [];
  if (items.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "premium-pago-vacio";
    vacio.textContent = "No hay solicitudes pendientes.";
    lista.appendChild(vacio);
    return;
  }
  for (const pago of items) {
    const item = document.createElement("li");
    item.className = "premium-pago-item";
    const datos = document.createElement("div");
    datos.className = "premium-pago-datos";
    datos.appendChild(
      crearTextoPremium("premium-pago-usuario", pago.usuario || "Usuario", "strong")
    );
    datos.appendChild(
      crearTextoPremium("premium-pago-email", pago.email || "", "span")
    );
    datos.appendChild(
      crearTextoPremium(
        "premium-pago-referencia",
        `Referencia: ${pago.referencia || "—"}`,
        "span"
      )
    );
    const fecha = pago.creadoEn || pago.fecha;
    if (fecha) {
      datos.appendChild(
        crearTextoPremium(
          "premium-pago-fecha",
          formatoFechaPremium(fecha),
          "span"
        )
      );
    }
    const acciones = document.createElement("div");
    acciones.className = "premium-pago-acciones";

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "premium-boton premium-boton-chico";
    boton.textContent = "Activar";
    boton.addEventListener("click", () => activarPremium(pago.email, boton));
    acciones.appendChild(boton);

    const botonRechazar = document.createElement("button");
    botonRechazar.type = "button";
    botonRechazar.className = "premium-boton premium-boton-chico premium-boton-rechazar";
    botonRechazar.textContent = "Rechazar";
    botonRechazar.addEventListener("click", () =>
      rechazarPremium(pago.email, botonRechazar)
    );
    acciones.appendChild(botonRechazar);

    item.appendChild(datos);
    item.appendChild(acciones);
    lista.appendChild(item);
  }
}

function crearTextoPremium(clase, texto, tag = "p") {
  const elemento = document.createElement(tag);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}

async function cargarPagosPremium() {
  if (!planPremiumActual || !planPremiumActual.esAdmin) return [];
  const estado = document.getElementById("estadoAdminPremium");
  if (estado) estado.textContent = "Cargando solicitudes...";
  const token = tokenPremium();
  try {
    const respuesta = await fetch(urlPlanPremium("/pagos"), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!respuesta.ok) throw new Error("No se pudieron cargar las solicitudes.");
    const datos = await respuesta.json();
    const pagos = datos && Array.isArray(datos.pagos) ? datos.pagos : [];
    pagosPremiumCargados = true;
    renderizarPagosPremium(pagos);
    if (estado) estado.textContent = "";
    return pagos;
  } catch (err) {
    if (estado) estado.textContent = "No se pudieron cargar las solicitudes.";
    return [];
  }
}

async function cargarPlanPremium() {
  const estado = document.getElementById("estadoPremium");
  if (estado) estado.textContent = "Cargando plan...";
  const token = tokenPremium();
  try {
    const respuesta = await fetch(urlPlanPremium(), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!respuesta.ok) throw new Error("No se pudo cargar el plan.");
    const datos = await respuesta.json();
    renderizarPlanPremium(datos);
    if (estado) estado.textContent = "";
    if (planPremiumActual && planPremiumActual.esAdmin) {
      await cargarPagosPremium();
    }
    return planPremiumActual;
  } catch (err) {
    if (estado) estado.textContent = "No se pudo cargar el plan.";
    return null;
  }
}

function abrirPagoPremium() {
  if (
    typeof window !== "undefined" &&
    window &&
    typeof window.open === "function"
  ) {
    window.open(MERCADO_PAGO_LINK, "_blank", "noopener");
    return true;
  }
  return false;
}

async function registrarPagoPremium() {
  const boton = document.getElementById("botonYaTransferi");
  const mensaje = document.getElementById("mensajePagoPremium");
  if (boton) boton.disabled = true;
  if (mensaje) mensaje.textContent = "Enviando solicitud...";
  const token = tokenPremium();
  try {
    const respuesta = await fetch(urlPlanPremium("/pago"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        referencia:
          (document.getElementById("referenciaPago") || {}).value || undefined,
      }),
    });
    if (!respuesta.ok) throw new Error("No se pudo registrar la solicitud.");
    const datos = await respuesta.json();
    if (mensaje) {
      mensaje.textContent =
        datos && typeof datos.mensaje === "string"
          ? datos.mensaje
          : "El alta puede demorar hasta 24 hs.";
    }
    return datos;
  } catch (err) {
    if (mensaje) mensaje.textContent = "No se pudo registrar la solicitud.";
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

async function activarPremium(email, boton) {
  if (!email) return null;
  const estado = document.getElementById("estadoAdminPremium");
  if (boton) boton.disabled = true;
  if (estado) estado.textContent = `Activando ${email}...`;
  const token = tokenPremium();
  try {
    const respuesta = await fetch(urlPlanPremium("/activar"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ email, meses: 1 }),
    });
    if (!respuesta.ok) throw new Error("No se pudo activar el plan.");
    if (estado) estado.textContent = `Plan activado para ${email}.`;
    await cargarPlanPremium();
    return true;
  } catch (err) {
    if (estado) estado.textContent = "No se pudo activar el plan.";
    return false;
  } finally {
    if (boton) boton.disabled = false;
  }
}

function inicializarPremium() {
  const pasar = document.getElementById("botonPasarPremium");
  const transferi = document.getElementById("botonYaTransferi");
  const formDatos = document.getElementById("formDatosCuenta");
  const formPassword = document.getElementById("formPassword");
  inicializarModalEliminarUsuario();
  inicializarModalEliminarGrupo();
  inicializarModalEliminarCuenta();
  inicializarSeccionesAdminPremium();
  if (pasar) pasar.addEventListener("click", abrirPagoPremium);
  if (transferi) transferi.addEventListener("click", registrarPagoPremium);
  if (formDatos) formDatos.addEventListener("submit", guardarDatosCuenta);
  const iconoMasculino = document.getElementById("iconoMasculino");
  const iconoFemenino = document.getElementById("iconoFemenino");
  for (const checkbox of [iconoMasculino, iconoFemenino]) {
    if (!checkbox) continue;
    checkbox.addEventListener("change", () => alternarIconoSexoCuenta(checkbox));
  }
  if (formPassword) {
    formPassword.addEventListener("submit", cambiarPasswordPremium);
  }
  mostrarPrecioPremium();
  cargarPlanPremium();
  cargarDatosCuentaPremium();
}

if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("DOMContentLoaded", inicializarPremium);
}
﻿
async function rechazarPremium(email, boton) {
  if (!email) return null;
  const estado = document.getElementById("estadoAdminPremium");
  if (boton) boton.disabled = true;
  try {
    const respuesta = await fetch(urlPlanPremium("/rechazar"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenPremium()}`,
      },
      body: JSON.stringify({ email }),
    });
    const datos = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) {
      if (estado) estado.textContent = datos.error || "No se pudo rechazar.";
      return null;
    }
    if (estado) estado.textContent = "Solicitud rechazada.";
    const telefono = String(datos.telefono || "").replace(/\D/g, "");
    if (telefono) {
      const texto =
        "Hola " +
        (datos.usuario || "") +
        ", revisamos tu solicitud de plan Premium en BeepSafe y no pudimos confirmar el pago. Escribinos y lo resolvemos.";
      window.open(
        "https://wa.me/" + telefono + "?text=" + encodeURIComponent(texto),
        "_blank",
        "noopener"
      );
    }
    await cargarPagosPremium();
    return datos;
  } catch (err) {
    if (estado) estado.textContent = "No se pudo rechazar.";
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

function valorFuenteCuenta(fuente, campo) {
  if (!fuente || typeof fuente !== "object") return "";
  const alias = {
    name: ["name", "nombre"],
    lastName: ["lastName", "apellido"],
    email: ["email", "mail"],
    phone: ["phone", "telefono"],
  };
  for (const clave of alias[campo] || [campo]) {
    if (fuente[clave] != null) return String(fuente[clave]).trim();
  }
  return "";
}

function precargarDatosCuenta(datos, soloVacios = false) {
  const fuente = datos && datos.userJWT ? datos.userJWT : datos;
  for (const [campo, id] of Object.entries(CAMPOS_CUENTA)) {
    const nodo = document.getElementById(id);
    if (!nodo) continue;
    const valor = valorFuenteCuenta(fuente, campo);
    if (!valor) continue;
    if (soloVacios && String(nodo.value || "").trim()) continue;
    nodo.value = valor;
    datosCuentaIniciales[campo] = valor;
  }
}

async function cargarDatosCuentaPremium() {
  const token = tokenPremium();
  if (!token) return null;
  try {
    const respuesta = await fetch(`${ROOT_URL}/api/users/me`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!respuesta.ok) return null;
    const datos = await respuesta.json();
    const perfil = datos && datos.userJWT ? datos.userJWT : datos;
    precargarDatosCuenta({ userJWT: perfil }, false);
    precargarIconoSexoCuenta(perfil);
    precargarDatosCuenta(planPremiumActual, true);
    return datos;
  } catch (err) {
    return null;
  }
}

function mensajeCuentaPremium(id, texto) {
  const nodo = document.getElementById(id);
  if (nodo) nodo.textContent = texto;
}

async function guardarDatosCuenta(evento) {
  if (evento && typeof evento.preventDefault === "function") {
    evento.preventDefault();
  }
  const cambios = {};
  for (const [campo, id] of Object.entries(CAMPOS_CUENTA)) {
    const nodo = document.getElementById(id);
    if (!nodo) continue;
    const valor = String(nodo.value || "").trim();
    if (valor !== (datosCuentaIniciales[campo] || "")) {
      cambios[campo] = valor;
    }
  }
  const iconoSexoActual = leerIconoSexoCuenta();
  if (iconoSexoActual !== iconoSexoInicial) {
    cambios.iconoSexo = iconoSexoActual;
  }
  if (Object.keys(cambios).length === 0) {
    mensajeCuentaPremium("mensajeDatosCuenta", "No hay cambios para guardar.");
    return null;
  }

  if (typeof cambios.phone === "string") {
    const digitos = cambios.phone.replace(/\D/g, "");
    const internacional = cambios.phone.trim().startsWith("+");
    if (digitos.length < 10 || digitos.length > 15) {
      mensajeCuentaPremium(
        "mensajeDatosCuenta",
        "Teléfono inválido: usá el formato internacional, por ejemplo +5491134510884."
      );
      return null;
    }
    if (!internacional && digitos.length < 11) {
      mensajeCuentaPremium(
        "mensajeDatosCuenta",
        "Teléfono inválido: agregá el código de país, por ejemplo +5491134510884."
      );
      return null;
    }
  }

  const boton = document.getElementById("botonGuardarDatos");
  if (boton) boton.disabled = true;
  mensajeCuentaPremium("mensajeDatosCuenta", "Guardando...");
  try {
    const respuesta = await fetch(`${ROOT_URL}/api/users/me`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenPremium()}`,
      },
      body: JSON.stringify(cambios),
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudieron guardar los cambios.";
      mensajeCuentaPremium("mensajeDatosCuenta", error);
      return null;
    }
    precargarDatosCuenta(datos, false);
    for (const [campo, id] of Object.entries(CAMPOS_CUENTA)) {
      const nodo = document.getElementById(id);
      if (nodo) datosCuentaIniciales[campo] = String(nodo.value || "").trim();
    }
    if (Object.prototype.hasOwnProperty.call(cambios, "iconoSexo")) {
      const iconoGuardado =
        datos && Object.prototype.hasOwnProperty.call(datos, "iconoSexo")
          ? normalizarIconoSexoCuenta(datos.iconoSexo)
          : iconoSexoActual;
      precargarIconoSexoCuenta({ iconoSexo: iconoGuardado });
      const emailCuenta =
        (datos && datos.email) ||
        (document.getElementById("cuentaEmail") || {}).value ||
        "";
      guardarIconoSexoLocalStorage(iconoGuardado, emailCuenta);
    }
    mensajeCuentaPremium("mensajeDatosCuenta", "Datos actualizados.");
    try {
      const nombreNuevo =
        (datos && (datos.name || datos.nombre)) ||
        (document.getElementById("cuentaNombre") || {}).value ||
        "";
      if (nombreNuevo) {
        localStorage.setItem("beepsafe_nombre_usuario", String(nombreNuevo));
      }
    } catch (err) {}
    return datos;
  } catch (err) {
    mensajeCuentaPremium(
      "mensajeDatosCuenta",
      "No se pudieron guardar los cambios."
    );
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

async function cambiarPasswordPremium(evento) {
  if (evento && typeof evento.preventDefault === "function") {
    evento.preventDefault();
  }
  const actual = document.getElementById("passwordActual");
  const nueva = document.getElementById("passwordNueva");
  const boton = document.getElementById("botonCambiarPassword");
  const valorActual = actual ? String(actual.value || "") : "";
  const valorNueva = nueva ? String(nueva.value || "") : "";
  const nueva2 = document.getElementById("passwordNueva2");
  const valorNueva2 = nueva2 ? String(nueva2.value || "") : "";
  if (!valorActual || !valorNueva || !valorNueva2) {
    mensajeCuentaPremium(
      "mensajePassword",
      "Completa la contraseña actual y la nueva dos veces."
    );
    return null;
  }

  if (valorNueva !== valorNueva2) {
    mensajeCuentaPremium(
      "mensajePassword",
      "Las contraseñas nuevas no coinciden."
    );
    return null;
  }



  if (boton) boton.disabled = true;
  mensajeCuentaPremium("mensajePassword", "Actualizando...");
  try {
    const respuesta = await fetch(`${ROOT_URL}/api/users/me/password`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenPremium()}`,
      },
      body: JSON.stringify({ actual: valorActual, nueva: valorNueva }),
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudo actualizar la contrase�a.";
      mensajeCuentaPremium("mensajePassword", error);
      return null;
    }
    if (actual) actual.value = "";
    if (nueva) nueva.value = "";
    mensajeCuentaPremium(
      "mensajePassword",
      (datos && datos.message) || "Contrase�a actualizada."
    );
    return datos;
  } catch (err) {
    mensajeCuentaPremium(
      "mensajePassword",
      "No se pudo actualizar la contrase�a."
    );
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

function toggleOjoPremium(icono) {
  const id = icono.getAttribute('data-target');
  const input = id ? document.getElementById(id) : null;
  if (!input) return;
  const oculto = input.type === 'password';
  input.type = oculto ? 'text' : 'password';
  icono.classList.toggle('fa-eye', !oculto);
  icono.classList.toggle('fa-eye-slash', oculto);
}

document.addEventListener('click', (evento) => {
  const icono =
    evento.target && evento.target.classList && evento.target.classList.contains('ojo')
      ? evento.target
      : null;
  if (icono) toggleOjoPremium(icono);
});

function textoPlanUsuarioAdmin(plan) {
  return plan === "premium" ? "Premium" : "Gratis";
}

function urlUsuariosAdminPremium(q) {
  const token = tokenPremium();
  const partes = [];
  if (token) partes.push(`token=${encodeURIComponent(token)}`);
  partes.push(`q=${encodeURIComponent(q || "")}`);
  return `${ROOT_URL}/api/plan/usuarios?${partes.join("&")}`;
}

function actualizarSeccionUsuariosAdmin(expandido) {
  usuariosAdminExpandido = Boolean(expandido);
  const toggle = document.getElementById("toggleUsuariosAdmin");
  const contenido = document.getElementById("contenidoUsuariosAdmin");
  if (toggle) toggle.setAttribute("aria-expanded", String(usuariosAdminExpandido));
  if (contenido) contenido.hidden = !usuariosAdminExpandido;
}

function asegurarUsuariosAdminVisibles() {
  const contenido = document.getElementById("contenidoUsuariosAdmin");
  if (!usuariosAdminExpandido || (contenido && contenido.hidden)) {
    actualizarSeccionUsuariosAdmin(true);
  }
}

function mostrarEstadoUsuariosAdmin(mensaje) {
  asegurarUsuariosAdminVisibles();
  const estado = document.getElementById("estadoUsuariosAdmin");
  if (estado) estado.textContent = mensaje;
}

async function alternarUsuariosAdmin() {
  const expandir = !usuariosAdminExpandido;
  actualizarSeccionUsuariosAdmin(expandir);
  if (!expandir) return null;
  const input = document.getElementById("buscarUsuariosAdmin");
  return cargarUsuariosAdminPremium(input ? String(input.value || "").trim() : "");
}

function urlGruposAdminPremium(q) {
  const token = tokenPremium();
  const partes = [];
  if (token) partes.push(`token=${encodeURIComponent(token)}`);
  partes.push(`q=${encodeURIComponent(q || "")}`);
  return `${ROOT_URL}/api/plan/grupos?${partes.join("&")}`;
}

function actualizarSeccionGruposAdmin(expandido) {
  gruposAdminExpandido = Boolean(expandido);
  const toggle = document.getElementById("toggleGruposAdmin");
  const contenido = document.getElementById("contenidoGruposAdmin");
  if (toggle) toggle.setAttribute("aria-expanded", String(gruposAdminExpandido));
  if (contenido) contenido.hidden = !gruposAdminExpandido;
}

function asegurarGruposAdminVisibles() {
  const contenido = document.getElementById("contenidoGruposAdmin");
  if (!gruposAdminExpandido || (contenido && contenido.hidden)) {
    actualizarSeccionGruposAdmin(true);
  }
}

function mostrarEstadoGruposAdmin(mensaje) {
  asegurarGruposAdminVisibles();
  const estado = document.getElementById("estadoGruposAdmin");
  if (estado) estado.textContent = mensaje;
}

async function alternarGruposAdmin() {
  const expandir = !gruposAdminExpandido;
  actualizarSeccionGruposAdmin(expandir);
  if (!expandir) return null;
  const input = document.getElementById("buscarGruposAdmin");
  return cargarGruposAdminPremium(input ? String(input.value || "").trim() : "");
}

function renderizarUsuariosAdmin(usuarios) {
  const lista = document.getElementById("listaUsuariosAdmin");
  if (!lista) return;
  lista.innerHTML = "";
  const items = Array.isArray(usuarios) ? usuarios : [];
  usuariosAdminActuales = items.slice();
  if (items.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "premium-pago-vacio";
    vacio.textContent = "No hay usuarios para mostrar.";
    lista.appendChild(vacio);
    return;
  }
  for (const usuario of items) {
    if (!usuario || typeof usuario !== "object") continue;
    const item = document.createElement("li");
    item.className = "premium-pago-item";
    const datos = document.createElement("div");
    datos.className = "premium-pago-datos";
    datos.appendChild(
      crearTextoPremium(
        "premium-pago-usuario",
        usuario.usuario || usuario.nombre || usuario.name || "Usuario",
        "strong"
      )
    );
    datos.appendChild(
      crearTextoPremium("premium-pago-email", usuario.email || "", "span")
    );
    const etiqueta = crearTextoPremium(
      "premium-pago-referencia premium-plan-actual",
      textoPlanUsuarioAdmin(usuario.plan),
      "span"
    );
    datos.appendChild(etiqueta);

    const acciones = document.createElement("div");
    acciones.className = "premium-pago-acciones premium-usuario-acciones";
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "premium-switch";
    boton.setAttribute("role", "switch");
    boton.setAttribute("aria-checked", String(usuario.plan === "premium"));
    boton.setAttribute("aria-label", `Cambiar plan de ${usuario.email || ""}`);
    boton.addEventListener("click", () =>
      cambiarPlanUsuarioAdmin(usuario, boton, etiqueta)
    );
    acciones.appendChild(boton);

    const botonEliminar = document.createElement("button");
    botonEliminar.type = "button";
    botonEliminar.className =
      "premium-boton premium-boton-chico premium-boton-eliminar";
    botonEliminar.textContent = "Eliminar";
    botonEliminar.addEventListener("click", () =>
      abrirModalEliminarUsuario(usuario)
    );
    acciones.appendChild(botonEliminar);

    item.appendChild(datos);
    item.appendChild(acciones);
    lista.appendChild(item);
  }
}

async function cargarUsuariosAdminPremium(q = "") {
  if (!planPremiumActual || !planPremiumActual.esAdmin) return [];
  const estado = document.getElementById("estadoUsuariosAdmin");
  if (estado) estado.textContent = "Cargando usuarios...";
  const token = tokenPremium();
  try {
    const respuesta = await fetch(urlUsuariosAdminPremium(q), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudieron cargar los usuarios.";
      mostrarEstadoUsuariosAdmin(error);
      return [];
    }
    const usuarios =
      datos && Array.isArray(datos.usuarios) ? datos.usuarios : [];
    renderizarUsuariosAdmin(usuarios);
    if (estado) estado.textContent = "";
    return usuarios;
  } catch (err) {
    mostrarEstadoUsuariosAdmin("No se pudieron cargar los usuarios.");
    return [];
  }
}

function buscarUsuariosAdminPremium() {
  const input = document.getElementById("buscarUsuariosAdmin");
  return cargarUsuariosAdminPremium(input ? String(input.value || "").trim() : "");
}

function renderizarGruposAdmin(grupos) {
  const lista = document.getElementById("listaGruposAdmin");
  if (!lista) return;
  lista.innerHTML = "";
  const items = Array.isArray(grupos) ? grupos : [];
  gruposAdminActuales = items.slice();
  if (items.length === 0) {
    const vacio = document.createElement("li");
    vacio.className = "premium-pago-vacio";
    vacio.textContent = "No hay grupos para mostrar.";
    lista.appendChild(vacio);
    return;
  }
  for (const grupo of items) {
    if (!grupo || typeof grupo !== "object") continue;
    const item = document.createElement("li");
    item.className = "premium-pago-item premium-grupo-item";
    const datos = document.createElement("div");
    datos.className = "premium-pago-datos premium-grupo-datos";
    const nombre = grupo.nombre || grupo.name || "Grupo";
    datos.appendChild(
      crearTextoPremium(
        "premium-pago-usuario premium-grupo-nombre",
        nombre,
        "strong"
      )
    );
    datos.appendChild(
      crearTextoPremium(
        "premium-pago-email premium-grupo-owner",
        `Owner: ${grupo.owner || "Sin owner"}`,
        "span"
      )
    );
    const integrantes = Number.isFinite(Number(grupo.integrantes))
      ? Number(grupo.integrantes)
      : 0;
    const administradores = Number.isFinite(Number(grupo.administradores))
      ? Number(grupo.administradores)
      : 0;
    const integrantesTexto = `${integrantes} ${
      integrantes === 1 ? "integrante" : "integrantes"
    }`;
    const administradoresTexto = `${administradores} ${
      administradores === 1 ? "administrador" : "administradores"
    }`;
    datos.appendChild(
      crearTextoPremium(
        "premium-pago-referencia premium-grupo-conteos",
        `${integrantesTexto} \u00b7 ${administradoresTexto}`,
        "span"
      )
    );

    const acciones = document.createElement("div");
    acciones.className = "premium-pago-acciones premium-grupo-acciones";
    const botonEliminar = document.createElement("button");
    botonEliminar.type = "button";
    botonEliminar.className =
      "premium-boton premium-boton-chico premium-boton-eliminar";
    botonEliminar.textContent = "Eliminar";
    botonEliminar.setAttribute("aria-label", `Eliminar grupo ${nombre}`);
    botonEliminar.addEventListener("click", () =>
      abrirModalEliminarGrupo(grupo)
    );
    acciones.appendChild(botonEliminar);

    item.appendChild(datos);
    item.appendChild(acciones);
    lista.appendChild(item);
  }
}

async function cargarGruposAdminPremium(q = "") {
  if (!planPremiumActual || !planPremiumActual.esAdmin) return [];
  const estado = document.getElementById("estadoGruposAdmin");
  if (estado) estado.textContent = "Cargando grupos...";
  const token = tokenPremium();
  try {
    const respuesta = await fetch(urlGruposAdminPremium(q), {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudieron cargar los grupos.";
      mostrarEstadoGruposAdmin(error);
      return [];
    }
    const grupos = datos && Array.isArray(datos.grupos) ? datos.grupos : [];
    renderizarGruposAdmin(grupos);
    if (estado) estado.textContent = "";
    return grupos;
  } catch (err) {
    mostrarEstadoGruposAdmin("No se pudieron cargar los grupos.");
    return [];
  }
}

function buscarGruposAdminPremium() {
  const input = document.getElementById("buscarGruposAdmin");
  return cargarGruposAdminPremium(input ? String(input.value || "").trim() : "");
}

function inicializarSeccionesAdminPremium() {
  if (seccionesAdminInicializadas) return;
  const toggleUsuarios = document.getElementById("toggleUsuariosAdmin");
  const toggleGrupos = document.getElementById("toggleGruposAdmin");
  const buscarUsuarios = document.getElementById("buscarUsuariosAdmin");
  const botonBuscarUsuarios = document.getElementById("botonBuscarUsuariosAdmin");
  const buscarGrupos = document.getElementById("buscarGruposAdmin");
  const botonBuscarGrupos = document.getElementById("botonBuscarGruposAdmin");
  if (toggleUsuarios) {
    toggleUsuarios.addEventListener("click", alternarUsuariosAdmin);
  }
  if (toggleGrupos) {
    toggleGrupos.addEventListener("click", alternarGruposAdmin);
  }
  if (botonBuscarUsuarios) {
    botonBuscarUsuarios.addEventListener("click", buscarUsuariosAdminPremium);
  }
  if (buscarUsuarios) {
    buscarUsuarios.addEventListener("keydown", (evento) => {
      if (evento && evento.key === "Enter") {
        if (typeof evento.preventDefault === "function") evento.preventDefault();
        buscarUsuariosAdminPremium();
      }
    });
  }
  if (botonBuscarGrupos) {
    botonBuscarGrupos.addEventListener("click", buscarGruposAdminPremium);
  }
  if (buscarGrupos) {
    buscarGrupos.addEventListener("keydown", (evento) => {
      if (evento && evento.key === "Enter") {
        if (typeof evento.preventDefault === "function") evento.preventDefault();
        buscarGruposAdminPremium();
      }
    });
  }
  actualizarSeccionUsuariosAdmin(false);
  actualizarSeccionGruposAdmin(false);
  seccionesAdminInicializadas = true;
}

function inicializarModalEliminarUsuario() {
  if (modalEliminarUsuarioInicializado) return;
  modalEliminarUsuario = document.getElementById("modalEliminarUsuario");
  if (!modalEliminarUsuario) return;
  modalEliminarUsuarioInicializado = true;
  mensajeModalEliminarUsuario = document.getElementById("mensajeModalEliminarUsuario");
  confirmarEliminarUsuarioBoton = document.getElementById("botonConfirmarEliminarUsuario");
  cerrarModalEliminarUsuarioBoton = document.getElementById("botonCerrarModalEliminarUsuario");
  cancelarEliminarUsuarioBoton = document.getElementById("botonCancelarEliminarUsuario");
  if (confirmarEliminarUsuarioBoton) {
    confirmarEliminarUsuarioBoton.addEventListener("click", confirmarEliminarUsuario);
  }
  if (cerrarModalEliminarUsuarioBoton) {
    cerrarModalEliminarUsuarioBoton.addEventListener("click", cerrarModalEliminarUsuario);
  }
  if (cancelarEliminarUsuarioBoton) {
    cancelarEliminarUsuarioBoton.addEventListener("click", cerrarModalEliminarUsuario);
  }
  modalEliminarUsuario.addEventListener("click", (evento) => {
    if (evento && evento.target === modalEliminarUsuario) cerrarModalEliminarUsuario();
  });
  document.addEventListener("keydown", (evento) => {
    if (evento && evento.key === "Escape") {
      if (!modalEliminarUsuario.classList.contains("hidden")) {
        cerrarModalEliminarUsuario();
      }
    }
  });
}

function abrirModalEliminarUsuario(usuario) {
  if (!usuario || !usuario.email) return;
  usuarioPendienteEliminar = usuario;
  if (mensajeModalEliminarUsuario) {
    mensajeModalEliminarUsuario.textContent =
      `¿Eliminar a ${usuario.email}? Esta acción no se puede deshacer.`;
  }
  if (confirmarEliminarUsuarioBoton) confirmarEliminarUsuarioBoton.disabled = false;
  if (modalEliminarUsuario) modalEliminarUsuario.classList.remove("hidden");
  if (confirmarEliminarUsuarioBoton && typeof confirmarEliminarUsuarioBoton.focus === "function") {
    confirmarEliminarUsuarioBoton.focus();
  }
}

function cerrarModalEliminarUsuario() {
  usuarioPendienteEliminar = null;
  if (confirmarEliminarUsuarioBoton) confirmarEliminarUsuarioBoton.disabled = false;
  if (modalEliminarUsuario) modalEliminarUsuario.classList.add("hidden");
}

async function confirmarEliminarUsuario() {
  const usuario = usuarioPendienteEliminar;
  if (!usuario || !usuario.email) {
    cerrarModalEliminarUsuario();
    return null;
  }
  const estado = document.getElementById("estadoUsuariosAdmin");
  const boton = confirmarEliminarUsuarioBoton;
  if (boton) boton.disabled = true;
  try {
    const respuesta = await fetch(urlPlanPremium("/usuarios/eliminar"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenPremium()}`,
      },
      body: JSON.stringify({ email: usuario.email }),
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudo eliminar el usuario.";
      cerrarModalEliminarUsuario();
      mostrarEstadoUsuariosAdmin(error);
      return null;
    }
    cerrarModalEliminarUsuario();
    usuariosAdminActuales = usuariosAdminActuales.filter(
      (actual) => actual !== usuario && !(actual && actual.email === usuario.email)
    );
    renderizarUsuariosAdmin(usuariosAdminActuales);
    if (estado) estado.textContent = "Usuario eliminado.";
    return datos;
  } catch (err) {
    cerrarModalEliminarUsuario();
    mostrarEstadoUsuariosAdmin("No se pudo eliminar el usuario.");
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

function inicializarModalEliminarGrupo() {
  if (modalEliminarGrupoInicializado) return;
  modalEliminarGrupo = document.getElementById("modalEliminarGrupo");
  if (!modalEliminarGrupo) return;
  modalEliminarGrupoInicializado = true;
  mensajeModalEliminarGrupo = document.getElementById("mensajeModalEliminarGrupo");
  confirmarEliminarGrupoBoton = document.getElementById("botonConfirmarEliminarGrupo");
  cerrarModalEliminarGrupoBoton = document.getElementById("botonCerrarModalEliminarGrupo");
  cancelarEliminarGrupoBoton = document.getElementById("botonCancelarEliminarGrupo");
  if (confirmarEliminarGrupoBoton) {
    confirmarEliminarGrupoBoton.addEventListener("click", confirmarEliminarGrupo);
  }
  if (cerrarModalEliminarGrupoBoton) {
    cerrarModalEliminarGrupoBoton.addEventListener("click", cerrarModalEliminarGrupo);
  }
  if (cancelarEliminarGrupoBoton) {
    cancelarEliminarGrupoBoton.addEventListener("click", cerrarModalEliminarGrupo);
  }
  modalEliminarGrupo.addEventListener("click", (evento) => {
    if (evento && evento.target === modalEliminarGrupo) cerrarModalEliminarGrupo();
  });
  document.addEventListener("keydown", (evento) => {
    if (evento && evento.key === "Escape") {
      if (!modalEliminarGrupo.classList.contains("hidden")) {
        cerrarModalEliminarGrupo();
      }
    }
  });
}

function abrirModalEliminarGrupo(grupo) {
  if (!grupo || !grupo.id) return;
  grupoPendienteEliminar = grupo;
  const nombre = grupo.nombre || grupo.name || "Grupo";
  if (mensajeModalEliminarGrupo) {
    mensajeModalEliminarGrupo.textContent =
      `\u00bfEliminar el grupo ${nombre}? Se borrar\u00e1n tambi\u00e9n sus mensajes.`;
  }
  if (confirmarEliminarGrupoBoton) confirmarEliminarGrupoBoton.disabled = false;
  if (modalEliminarGrupo) modalEliminarGrupo.classList.remove("hidden");
  if (confirmarEliminarGrupoBoton && typeof confirmarEliminarGrupoBoton.focus === "function") {
    confirmarEliminarGrupoBoton.focus();
  }
}

function cerrarModalEliminarGrupo() {
  grupoPendienteEliminar = null;
  if (confirmarEliminarGrupoBoton) confirmarEliminarGrupoBoton.disabled = false;
  if (modalEliminarGrupo) modalEliminarGrupo.classList.add("hidden");
}

async function confirmarEliminarGrupo() {
  const grupo = grupoPendienteEliminar;
  if (!grupo || !grupo.id) {
    cerrarModalEliminarGrupo();
    return null;
  }
  const estado = document.getElementById("estadoGruposAdmin");
  const boton = confirmarEliminarGrupoBoton;
  if (boton) boton.disabled = true;
  try {
    const respuesta = await fetch(
      urlPlanPremium(`/grupos/${encodeURIComponent(grupo.id)}`),
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${tokenPremium()}`,
        },
      }
    );
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudo eliminar el grupo.";
      cerrarModalEliminarGrupo();
      mostrarEstadoGruposAdmin(error);
      return null;
    }
    cerrarModalEliminarGrupo();
    gruposAdminActuales = gruposAdminActuales.filter(
      (actual) => actual !== grupo && !(actual && actual.id === grupo.id)
    );
    renderizarGruposAdmin(gruposAdminActuales);
    if (estado) estado.textContent = "Grupo eliminado.";
    return datos;
  } catch (err) {
    cerrarModalEliminarGrupo();
    mostrarEstadoGruposAdmin("No se pudo eliminar el grupo.");
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

function inicializarModalEliminarCuenta() {
  if (modalEliminarCuentaInicializado) return;
  modalEliminarCuenta = document.getElementById("modalEliminarCuenta");
  botonEliminarMiCuenta = document.getElementById("botonEliminarMiCuenta");
  estadoEliminarCuenta = document.getElementById("estadoEliminarCuenta");
  if (!modalEliminarCuenta || !botonEliminarMiCuenta) return;
  modalEliminarCuentaInicializado = true;
  confirmarEliminarCuentaBoton = document.getElementById("botonConfirmarEliminarCuenta");
  cerrarModalEliminarCuentaBoton = document.getElementById("botonCerrarModalEliminarCuenta");
  cancelarEliminarCuentaBoton = document.getElementById("botonCancelarEliminarCuenta");
  botonEliminarMiCuenta.addEventListener("click", abrirModalEliminarCuenta);
  if (confirmarEliminarCuentaBoton) {
    confirmarEliminarCuentaBoton.addEventListener("click", confirmarEliminarCuenta);
  }
  if (cerrarModalEliminarCuentaBoton) {
    cerrarModalEliminarCuentaBoton.addEventListener("click", cerrarModalEliminarCuenta);
  }
  if (cancelarEliminarCuentaBoton) {
    cancelarEliminarCuentaBoton.addEventListener("click", cerrarModalEliminarCuenta);
  }
  modalEliminarCuenta.addEventListener("click", (evento) => {
    if (evento && evento.target === modalEliminarCuenta) cerrarModalEliminarCuenta();
  });
  document.addEventListener("keydown", (evento) => {
    if (
      evento &&
      evento.key === "Escape" &&
      !modalEliminarCuenta.classList.contains("hidden")
    ) {
      cerrarModalEliminarCuenta();
    }
  });
}

function abrirModalEliminarCuenta() {
  if (!modalEliminarCuenta) return;
  if (estadoEliminarCuenta) estadoEliminarCuenta.textContent = "";
  if (confirmarEliminarCuentaBoton) confirmarEliminarCuentaBoton.disabled = false;
  modalEliminarCuenta.classList.remove("hidden");
  if (
    confirmarEliminarCuentaBoton &&
    typeof confirmarEliminarCuentaBoton.focus === "function"
  ) {
    confirmarEliminarCuentaBoton.focus();
  }
}

function cerrarModalEliminarCuenta() {
  if (confirmarEliminarCuentaBoton) confirmarEliminarCuentaBoton.disabled = false;
  if (modalEliminarCuenta) modalEliminarCuenta.classList.add("hidden");
}

async function confirmarEliminarCuenta() {
  const boton = confirmarEliminarCuentaBoton;
  if (boton) boton.disabled = true;
  try {
    const respuesta = await fetch(`${ROOT_URL}/api/users/me`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${tokenPremium()}`,
      },
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      const error =
        (datos && (datos.error || datos.message)) ||
        "No se pudo eliminar la cuenta.";
      cerrarModalEliminarCuenta();
      if (estadoEliminarCuenta) estadoEliminarCuenta.textContent = error;
      return null;
    }
    cerrarModalEliminarCuenta();
    try {
      if (typeof localStorage.clear === "function") localStorage.clear();
      else {
        localStorage.removeItem("token");
        localStorage.removeItem("email");
      }
    } catch (err) {
      // Si localStorage no está disponible, igual cerramos la sesión redirigiendo.
    }
    if (typeof window !== "undefined" && window.location) {
      window.location.href = "iniciarSesion.html";
    }
    return datos;
  } catch (err) {
    cerrarModalEliminarCuenta();
    if (estadoEliminarCuenta) {
      estadoEliminarCuenta.textContent = "No se pudo eliminar la cuenta.";
    }
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}

async function cambiarPlanUsuarioAdmin(usuario, boton, etiqueta) {
  if (!usuario || !usuario.email) return null;
  const eraPremium = usuario.plan === "premium";
  const planNuevo = eraPremium ? "free" : "premium";
  const estado = document.getElementById("estadoUsuariosAdmin");
  if (boton) {
    boton.disabled = true;
    boton.setAttribute("aria-checked", String(planNuevo === "premium"));
  }
  if (estado) estado.textContent = "Cambiando plan...";
  try {
    const respuesta = await fetch(urlPlanPremium("/usuarios/plan"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${tokenPremium()}`,
      },
      body: JSON.stringify({ email: usuario.email, plan: planNuevo }),
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      if (boton) boton.setAttribute("aria-checked", String(eraPremium));
      if (estado) {
        estado.textContent =
          (datos && (datos.error || datos.message)) ||
          "No se pudo cambiar el plan.";
      }
      return null;
    }
    const planFinal =
      datos && (datos.plan === "premium" || datos.plan === "free")
        ? datos.plan
        : planNuevo;
    usuario.plan = planFinal;
    if (boton) boton.setAttribute("aria-checked", String(planFinal === "premium"));
    if (etiqueta) etiqueta.textContent = textoPlanUsuarioAdmin(planFinal);
    if (estado) estado.textContent = "Plan actualizado.";
    return datos;
  } catch (err) {
    if (boton) boton.setAttribute("aria-checked", String(eraPremium));
    if (estado) estado.textContent = "No se pudo cambiar el plan.";
    return null;
  } finally {
    if (boton) boton.disabled = false;
  }
}
