const MARKETPLACE_MIN_ARS = 30000;
const MARKETPLACE_MIN_USD = 20;

const estadoMarketplace = () => document.getElementById("marketplaceEstado");
const estadoPublicacion = () => document.getElementById("marketplaceEstadoPublicacion");

function mostrarBloqueoMarketplace() {
  const bloqueo = document.getElementById("marketplaceBloqueo");
  const tabs = document.getElementById("marketplaceTabs");
  const compro = document.getElementById("panelCompro");
  const vendo = document.getElementById("panelVendo");
  if (bloqueo) bloqueo.hidden = false;
  if (tabs) tabs.hidden = true;
  if (compro) compro.hidden = true;
  if (vendo) vendo.hidden = true;
  const estado = estadoMarketplace();
  if (estado) estado.textContent = "";
}

async function verificarAccesoMarketplace() {
  const token = tokenMarketplace();
  if (!token) {
    window.location.href = "iniciarSesion.html";
    return false;
  }
  try {
    const respuesta = await fetch(
      `${ROOT_URL}/api/plan?token=${encodeURIComponent(token)}`,
      {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    if (respuesta.status === 401) {
      window.location.href = "iniciarSesion.html";
      return false;
    }
    if (!respuesta.ok) return true;
    const datos = await respuesta.json();
    const esPremium =
      datos &&
      (datos.plan === "premium" ||
        (datos.limites && datos.limites.marketplace === true));
    if (!esPremium) {
      mostrarBloqueoMarketplace();
      return false;
    }
    return true;
  } catch (err) {
    return true;
  }
}

let actividadesMarketplace = [];
let actividadSeleccionada = "";
let equipoSeleccionado = null;
let publicacionesMarketplace = [];
let actividadesFiltroAgregadas = new Set();
let misPublicacionesMarketplace = [];
let noLeidosMarketplace = 0;
let noLeidosLeidosEnPagina = false;
let publicacionPendienteEliminar = null;
let pasoEliminarPublicacion = 1;
let modalEliminarPublicacionInicializado = false;
let visorFotoPublicacion = null;
let imagenVisorFotoPublicacion = null;
let botonVolverVisorFotoPublicacion = null;
let disparadorVisorFotoPublicacion = null;
let scrollPrevioVisorFotoPublicacion = "";

function tokenMarketplace() {
  try {
    return localStorage.getItem("token") || "";
  } catch (err) {
    return "";
  }
}

function mostrarEstadoMarketplace(texto, tipo = "") {
  const nodo = estadoMarketplace();
  if (!nodo) return;
  nodo.textContent = texto || "";
  nodo.classList.remove(
    "marketplace-estado-ok",
    "marketplace-estado-error",
    "marketplace-estado-aviso"
  );
  if (tipo === "ok") nodo.classList.add("marketplace-estado-ok");
  if (tipo === "error") nodo.classList.add("marketplace-estado-error");
  if (tipo === "aviso") nodo.classList.add("marketplace-estado-aviso");
}

function mostrarEstadoPublicacion(texto, tipo = "") {
  const nodo = estadoPublicacion();
  if (!nodo) return;
  nodo.textContent = texto || "";
  nodo.classList.remove(
    "marketplace-estado-ok",
    "marketplace-estado-error",
    "marketplace-estado-aviso"
  );
  if (tipo === "ok") nodo.classList.add("marketplace-estado-ok");
  if (tipo === "error") nodo.classList.add("marketplace-estado-error");
  if (tipo === "aviso") nodo.classList.add("marketplace-estado-aviso");
}

function actualizarBadgeNoLeidosMarketplace() {
  const badge = document.getElementById("tabVendoNoLeidos");
  if (!badge) return;
  const cantidad = Math.max(0, Number(noLeidosMarketplace) || 0);
  if (cantidad > 0) {
    badge.textContent = String(cantidad);
    badge.hidden = false;
    badge.setAttribute(
      "aria-label",
      `${cantidad} ${cantidad === 1 ? "mensaje sin leer" : "mensajes sin leer"} en tus publicaciones`
    );
  } else {
    badge.textContent = "";
    badge.hidden = true;
    badge.removeAttribute("aria-label");
  }
}

async function cargarNoLeidosMarketplace() {
  if (noLeidosLeidosEnPagina) return;
  try {
    const respuesta = await apiMarketplace("/api/marketplace/no-leidos");
    if (!respuesta.ok) return;
    const datos = await respuesta.json();
    if (noLeidosLeidosEnPagina) return;
    noLeidosMarketplace = Math.max(0, Number(datos && datos.noLeidos) || 0);
    actualizarBadgeNoLeidosMarketplace();
  } catch (err) {
    if (err && err.message === "solo premium") return;
    console.error("[marketplace] error cargando mensajes sin leer:", err);
  }
}

async function marcarNoLeidosMarketplaceLeidos() {
  try {
    const respuesta = await apiMarketplace("/api/marketplace/leidos", {
      method: "POST",
    });
    if (!respuesta.ok) return;
    noLeidosLeidosEnPagina = true;
    noLeidosMarketplace = 0;
    actualizarBadgeNoLeidosMarketplace();
  } catch (err) {
    if (err && err.message === "solo premium") return;
    console.error("[marketplace] error marcando mensajes como leídos:", err);
  }
}

async function apiMarketplace(ruta, opciones = {}) {
  const token = tokenMarketplace();
  const headers = {
    ...(opciones.headers || {}),
    Authorization: `Bearer ${token}`,
  };
  const respuesta = await fetch(`${ROOT_URL}${ruta}`, {
    ...opciones,
    headers,
  });
  if (respuesta.status === 401) {
    window.location.href = "iniciarSesion.html";
    throw new Error("sesión expirada");
  }
  if (respuesta.status === 403) {
    mostrarBloqueoMarketplace();
    throw new Error("solo premium");
  }
  return respuesta;
}

function formatearPrecioMarketplace(precio, moneda) {
  const numero = Number(precio) || 0;
  const formateado = new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 2,
  }).format(numero);
  return moneda === "USD" ? `US$${formateado}` : `$${formateado}`;
}

function etiquetaAlcance(alcance) {
  if (alcance === "mis_grupos") return "Mis grupos";
  if (alcance === "esta_actividad") return "Esta actividad";
  return "Todo BeepSafe";
}

function crearVacioMarketplace(texto) {
  const p = document.createElement("p");
  p.className = "marketplace-vacio";
  p.textContent = texto;
  return p;
}

function abrirVisorFotoPublicacion(foto, nombre, disparador) {
  if (!foto || !visorFotoPublicacion || !imagenVisorFotoPublicacion) return;
  const etiqueta = `Foto de ${nombre || "la publicación"}`;
  imagenVisorFotoPublicacion.src = foto;
  imagenVisorFotoPublicacion.alt = etiqueta;
  visorFotoPublicacion.setAttribute("aria-label", etiqueta);
  disparadorVisorFotoPublicacion = disparador || null;
  if (document.body && document.body.style) {
    scrollPrevioVisorFotoPublicacion = document.body.style.overflow || "";
    document.body.style.overflow = "hidden";
  }
  visorFotoPublicacion.classList.remove("hidden");
  if (
    botonVolverVisorFotoPublicacion &&
    typeof botonVolverVisorFotoPublicacion.focus === "function"
  ) {
    botonVolverVisorFotoPublicacion.focus();
  }
}

function cerrarVisorFotoPublicacion() {
  if (!visorFotoPublicacion) return;
  visorFotoPublicacion.classList.add("hidden");
  if (imagenVisorFotoPublicacion) {
    imagenVisorFotoPublicacion.src = "";
    imagenVisorFotoPublicacion.alt = "";
  }
  if (document.body && document.body.style) {
    document.body.style.overflow = scrollPrevioVisorFotoPublicacion || "";
  }
  if (
    disparadorVisorFotoPublicacion &&
    typeof disparadorVisorFotoPublicacion.focus === "function"
  ) {
    disparadorVisorFotoPublicacion.focus();
  }
  disparadorVisorFotoPublicacion = null;
}

function inicializarVisorFotoPublicacion() {
  visorFotoPublicacion = document.getElementById("visorFotoPublicacion");
  imagenVisorFotoPublicacion = document.getElementById(
    "imagenVisorFotoPublicacion"
  );
  botonVolverVisorFotoPublicacion = document.getElementById(
    "volverVisorFotoPublicacion"
  );
  if (!visorFotoPublicacion || !imagenVisorFotoPublicacion) return;
  if (botonVolverVisorFotoPublicacion) {
    botonVolverVisorFotoPublicacion.addEventListener(
      "click",
      cerrarVisorFotoPublicacion
    );
  }
  visorFotoPublicacion.addEventListener("click", (evento) => {
    if (evento && evento.target === visorFotoPublicacion) {
      cerrarVisorFotoPublicacion();
    }
  });
  document.addEventListener("keydown", (evento) => {
    if (!evento || evento.key !== "Escape") return;
    if (!visorFotoPublicacion.classList.contains("hidden")) {
      cerrarVisorFotoPublicacion();
    }
  });
}

function crearFotoMarketplace(foto, alt, permitirVisor = false) {
  if (foto) {
    const img = document.createElement("img");
    img.className = "marketplace-foto";
    img.src = foto;
    img.alt = alt || "Foto del equipo";
    img.loading = "lazy";
    if (!permitirVisor) return img;

    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "marketplace-foto-boton";
    boton.setAttribute("aria-label", `Ver foto de ${alt || "la publicación"}`);
    boton.appendChild(img);
    boton.addEventListener("click", (evento) => {
      if (evento && typeof evento.stopPropagation === "function") {
        evento.stopPropagation();
      }
      abrirVisorFotoPublicacion(foto, alt, boton);
    });
    return boton;
  }
  const placeholder = document.createElement("div");
  placeholder.className = "marketplace-foto marketplace-foto-vacia";
  placeholder.textContent = "Sin foto";
  return placeholder;
}

function mostrarEquiposDeActividad() {
  const contenedor = document.getElementById("marketplaceEquipos");
  const detalle = document.getElementById("marketplaceEquiposDetalle");
  const resumen = document.getElementById("marketplaceEquiposResumen");
  const elegido = document.getElementById("marketplaceEquipoElegido");
  if (!contenedor) return;

  contenedor.innerHTML = "";
  const actividad = actividadesMarketplace.find(
    (item) => item.name === actividadSeleccionada
  );
  const equipos = Array.isArray(actividad?.equipment) ? actividad.equipment : [];

  if (resumen) {
    resumen.textContent =
      equipos.length > 0 ? `Mis equipos (${equipos.length})` : "Mis equipos";
  }
  if (detalle) detalle.open = equipos.length > 0;

  if (equipos.length === 0) {
    contenedor.appendChild(
      crearVacioMarketplace(
        actividadSeleccionada
          ? "Esta actividad no tiene equipos cargados."
          : "Elegí una actividad para ver tus equipos."
      )
    );
  } else {
    for (const equipo of equipos) {
      const label = document.createElement("label");
      label.className = "marketplace-equipo-opcion";
      if (equipoSeleccionado && equipoSeleccionado.name === equipo.name) {
        label.classList.add("seleccionado");
      }

      const check = document.createElement("input");
      check.type = "checkbox";
      check.className = "marketplace-equipo-check";
      check.checked = Boolean(
        equipoSeleccionado && equipoSeleccionado.name === equipo.name
      );
      check.addEventListener("change", () => {
        equipoSeleccionado = check.checked ? equipo : null;
        mostrarEquiposDeActividad();
      });

      const textos = document.createElement("span");
      textos.className = "marketplace-equipo-textos";
      const nombre = document.createElement("strong");
      nombre.textContent = equipo.name || "Equipo";
      const descripcion = document.createElement("span");
      descripcion.className = "marketplace-equipo-descripcion";
      descripcion.textContent = equipo.description || "Sin descripción";
      textos.appendChild(nombre);
      textos.appendChild(descripcion);

      label.appendChild(check);
      label.appendChild(crearFotoMarketplace(equipo.photo, equipo.name));
      label.appendChild(textos);
      contenedor.appendChild(label);
    }
  }

  if (elegido) {
    elegido.textContent = equipoSeleccionado
      ? `Equipo seleccionado: ${equipoSeleccionado.name}.`
      : "Elegí un equipo de la lista.";
  }
}

function cargarActividadesMarketplace() {
  const select = document.getElementById("marketplaceActividad");
  if (!select) return;
  select.innerHTML = "";
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "Elegí una actividad";
  select.appendChild(placeholder);

  for (const actividad of actividadesMarketplace) {
    const option = document.createElement("option");
    option.value = actividad.name;
    option.textContent = actividad.name;
    select.appendChild(option);
  }
}

async function cargarMisActividadesMarketplace() {
  try {
    const respuestaUsuario = await apiMarketplace("/api/users/me");
    if (!respuestaUsuario.ok) return;
    const usuario = await respuestaUsuario.json();
    const email = usuario && usuario.email ? usuario.email : "";
    if (!email) return;

    const respuesta = await apiMarketplace(
      `/api/activities/${encodeURIComponent(email)}`
    );
    if (!respuesta.ok) return;
    const datos = await respuesta.json();
    actividadesMarketplace = Array.isArray(datos) ? datos : [];
    cargarActividadesMarketplace();
    mostrarEquiposDeActividad();
  } catch (err) {
    console.error("[marketplace] no se pudieron cargar las actividades:", err);
  }
}

function crearTarjetaPublicacion(pub) {
  const card = document.createElement("article");
  card.className = "marketplace-card";

  const cabecera = document.createElement("div");
  cabecera.className = "marketplace-card-cabecera";
  cabecera.appendChild(crearFotoMarketplace(pub.equipoFoto, pub.equipo, true));

  const datos = document.createElement("div");
  datos.className = "marketplace-card-datos";
  const titulo = document.createElement("h3");
  titulo.className = "marketplace-card-titulo";
  titulo.textContent = `${pub.actividad || "Actividad"} · ${pub.equipo || "Equipo"}`;
  const precio = document.createElement("p");
  precio.className = "marketplace-card-precio";
  precio.textContent = formatearPrecioMarketplace(pub.precio, pub.moneda);
  datos.appendChild(titulo);
  datos.appendChild(precio);
  cabecera.appendChild(datos);
  card.appendChild(cabecera);

  if (pub.descripcion) {
    const descripcion = document.createElement("p");
    descripcion.className = "marketplace-card-texto";
    descripcion.textContent = pub.descripcion;
    card.appendChild(descripcion);
  }

  if (pub.observaciones) {
    const observaciones = document.createElement("p");
    observaciones.className = "marketplace-card-observaciones";
    observaciones.textContent = `Observaciones: ${pub.observaciones}`;
    card.appendChild(observaciones);
  }

  const meta = document.createElement("p");
  meta.className = "marketplace-card-meta";
  meta.textContent = `Ubicación: ${pub.ubicacion || "Sin ubicación"} · Publicado en ${etiquetaAlcance(pub.alcance)}`;
  card.appendChild(meta);

  if (pub.esMia) {
    const propia = document.createElement("p");
    propia.className = "marketplace-propia";
    propia.textContent = "Tu publicación";
    card.appendChild(propia);
  } else {
    const mensajes =
      pub.miConversacion && Array.isArray(pub.miConversacion.mensajes)
        ? pub.miConversacion.mensajes
        : [];
    if (mensajes.length > 0) {
      card.appendChild(crearHiloMensajes(mensajes, false));
    }
    card.appendChild(crearFormularioMensajeComprador(pub, mensajes.length > 0));
  }

  return card;
}

function crearHiloMensajes(mensajes, esVendedor) {
  const hilo = document.createElement("div");
  hilo.className = "marketplace-hilo";
  for (const item of mensajes) {
    const mensaje = document.createElement("div");
    const deVendedor = item.autor === "vendedor";
    mensaje.className = `marketplace-mensaje ${
      deVendedor ? "marketplace-mensaje-vendedor" : "marketplace-mensaje-comprador"
    }`;
    const autor = document.createElement("span");
    autor.className = "marketplace-mensaje-autor";
    const esPropio = esVendedor ? deVendedor : !deVendedor;
    autor.textContent = esPropio
      ? "Vos"
      : deVendedor
        ? "Vendedor"
        : "Comprador";
    const texto = document.createElement("span");
    texto.className = "marketplace-mensaje-texto";
    texto.textContent = item.texto || "";
    mensaje.appendChild(autor);
    mensaje.appendChild(texto);
    hilo.appendChild(mensaje);
  }
  return hilo;
}

function crearFormularioMensajeComprador(pub, hayMensajes) {
  const form = document.createElement("form");
  form.className = "marketplace-form-mensaje";
  const textarea = document.createElement("textarea");
  textarea.className = "marketplace-mensaje-input";
  textarea.rows = 2;
  textarea.maxLength = 500;
  textarea.placeholder = "Escribí un mensaje al vendedor...";
  textarea.setAttribute("aria-label", "Mensaje para el vendedor");
  const boton = document.createElement("button");
  boton.type = "submit";
  boton.className = "marketplace-boton marketplace-boton-mensaje";
  boton.textContent = hayMensajes
    ? "Responder al vendedor"
    : "Enviar un mensaje al vendedor";
  const error = document.createElement("p");
  error.className = "marketplace-error";
  form.appendChild(textarea);
  form.appendChild(boton);
  form.appendChild(error);

  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const texto = textarea.value.trim();
    error.textContent = "";
    if (!texto) {
      error.textContent = "Escribí un mensaje.";
      return;
    }
    if (texto.length > 500) {
      error.textContent = "El mensaje no puede superar los 500 caracteres.";
      return;
    }
    boton.disabled = true;
    try {
      const respuesta = await apiMarketplace(
        `/api/marketplace/${encodeURIComponent(pub.id)}/mensajes`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texto }),
        }
      );
      let datos = null;
      try {
        datos = await respuesta.json();
      } catch (err) {
        datos = null;
      }
      if (!respuesta.ok) {
        error.textContent =
          (datos && (datos.error || datos.message)) ||
          "No se pudo enviar el mensaje.";
        return;
      }
      pub.miConversacion =
        (datos && datos.miConversacion) || { mensajes: [] };
      renderizarPublicaciones(publicacionesMarketplace);
      mostrarEstadoMarketplace("Mensaje enviado al vendedor.", "ok");
    } catch (err) {
      if (err && err.message === "solo premium") return;
      console.error("[marketplace] error enviando mensaje:", err);
      error.textContent = "No se pudo enviar el mensaje.";
    } finally {
      boton.disabled = false;
    }
  });
  return form;
}

function renderizarPublicaciones(publicaciones) {
  const lista = document.getElementById("listaMarketplace");
  if (!lista) return;
  lista.innerHTML = "";
  if (!publicaciones.length) {
    lista.appendChild(
      crearVacioMarketplace("No hay equipos publicados con esos filtros.")
    );
    return;
  }
  for (const pub of publicaciones) {
    lista.appendChild(crearTarjetaPublicacion(pub));
  }
}

function cargarOpcionesActividadFiltro(publicaciones) {
  const select = document.getElementById("filtroActividad");
  if (!select) return;
  for (const pub of publicaciones) {
    const actividad = pub.actividad || "";
    if (!actividad || actividadesFiltroAgregadas.has(actividad)) continue;
    actividadesFiltroAgregadas.add(actividad);
    const option = document.createElement("option");
    option.value = actividad;
    option.textContent = actividad;
    select.appendChild(option);
  }
}

async function cargarPublicacionesMarketplace() {
  const params = new URLSearchParams();
  const actividad = document.getElementById("filtroActividad")?.value || "";
  const descripcion = document.getElementById("filtroDescripcion")?.value || "";
  const precioDesde = document.getElementById("filtroPrecioDesde")?.value || "";
  const precioHasta = document.getElementById("filtroPrecioHasta")?.value || "";
  if (actividad) params.set("actividad", actividad);
  if (descripcion.trim()) params.set("descripcion", descripcion.trim());
  if (precioDesde) params.set("precioDesde", precioDesde);
  if (precioHasta) params.set("precioHasta", precioHasta);

  const query = params.toString();
  try {
    const respuesta = await apiMarketplace(
      `/api/marketplace${query ? `?${query}` : ""}`
    );
    if (!respuesta.ok) {
      mostrarEstadoMarketplace("No se pudieron cargar las publicaciones.", "error");
      return;
    }
    const datos = await respuesta.json();
    publicacionesMarketplace = Array.isArray(datos.publicaciones)
      ? datos.publicaciones
      : [];
    if (!actividad) cargarOpcionesActividadFiltro(publicacionesMarketplace);
    renderizarPublicaciones(publicacionesMarketplace);
  } catch (err) {
    if (err && err.message === "solo premium") return;
    console.error("[marketplace] error cargando publicaciones:", err);
    mostrarEstadoMarketplace("No se pudieron cargar las publicaciones.", "error");
  }
}

function inicializarModalEliminarPublicacion() {
  if (modalEliminarPublicacionInicializado) return;
  const modal = document.getElementById("modalEliminarPublicacion");
  if (!modal) return;
  modalEliminarPublicacionInicializado = true;
  const cerrar = document.getElementById("botonCerrarModalEliminarPublicacion");
  const cancelar = document.getElementById("botonCancelarEliminarPublicacion");
  const confirmar = document.getElementById("botonConfirmarEliminarPublicacion");
  if (cerrar) cerrar.addEventListener("click", cerrarModalEliminarPublicacion);
  if (cancelar) cancelar.addEventListener("click", cerrarModalEliminarPublicacion);
  if (confirmar) confirmar.addEventListener("click", confirmarEliminarPublicacion);
  modal.addEventListener("click", (evento) => {
    if (evento && evento.target === modal) cerrarModalEliminarPublicacion();
  });
  document.addEventListener("keydown", (evento) => {
    if (
      evento &&
      evento.key === "Escape" &&
      !modal.classList.contains("hidden")
    ) {
      cerrarModalEliminarPublicacion();
    }
  });
}

function abrirModalEliminarPublicacion(pub) {
  const modal = document.getElementById("modalEliminarPublicacion");
  if (!modal || !pub) return;
  publicacionPendienteEliminar = pub;
  pasoEliminarPublicacion = 1;
  const titulo = document.getElementById("tituloModalEliminarPublicacion");
  const mensaje = document.getElementById("mensajeModalEliminarPublicacion");
  const confirmar = document.getElementById("botonConfirmarEliminarPublicacion");
  if (titulo) titulo.textContent = "Eliminar publicación";
  if (mensaje) {
    mensaje.textContent = `¿Eliminar la publicación de ${pub.equipo || "este equipo"}? Se borrarán también los mensajes con los compradores.`;
  }
  if (confirmar) {
    confirmar.disabled = false;
    confirmar.textContent = "Continuar";
  }
  modal.classList.remove("hidden");
  if (confirmar && typeof confirmar.focus === "function") confirmar.focus();
}

function cerrarModalEliminarPublicacion() {
  publicacionPendienteEliminar = null;
  pasoEliminarPublicacion = 1;
  const modal = document.getElementById("modalEliminarPublicacion");
  const confirmar = document.getElementById("botonConfirmarEliminarPublicacion");
  if (confirmar) {
    confirmar.disabled = false;
    confirmar.textContent = "Continuar";
  }
  if (modal) modal.classList.add("hidden");
}

async function confirmarEliminarPublicacion() {
  const pub = publicacionPendienteEliminar;
  if (!pub || !pub.id) {
    cerrarModalEliminarPublicacion();
    return;
  }
  if (pasoEliminarPublicacion === 1) {
    pasoEliminarPublicacion = 2;
    const titulo = document.getElementById("tituloModalEliminarPublicacion");
    const mensaje = document.getElementById("mensajeModalEliminarPublicacion");
    const confirmar = document.getElementById("botonConfirmarEliminarPublicacion");
    if (titulo) titulo.textContent = "¿Confirmás eliminar la publicación?";
    if (mensaje) {
      mensaje.textContent =
        "Esta acción no se puede deshacer y también se borrarán los mensajes con los compradores.";
    }
    if (confirmar) confirmar.textContent = "Eliminar definitivamente";
    return;
  }

  const confirmar = document.getElementById("botonConfirmarEliminarPublicacion");
  const mensaje = document.getElementById("mensajeModalEliminarPublicacion");
  if (confirmar) confirmar.disabled = true;
  try {
    const respuesta = await apiMarketplace(
      `/api/marketplace/${encodeURIComponent(pub.id)}`,
      { method: "DELETE" }
    );
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      if (mensaje) {
        mensaje.textContent =
          (datos && (datos.error || datos.message)) ||
          "No se pudo eliminar la publicación.";
      }
      return;
    }
    cerrarModalEliminarPublicacion();
    mostrarEstadoMarketplace("Publicación eliminada.", "ok");
    await cargarPublicacionesMarketplace();
    await cargarInteresadosMarketplace();
  } catch (err) {
    if (err && err.message === "solo premium") return;
    console.error("[marketplace] error eliminando publicación:", err);
    if (mensaje) mensaje.textContent = "No se pudo eliminar la publicación.";
  } finally {
    if (confirmar) confirmar.disabled = false;
  }
}

function crearTarjetaMiPublicacion(pub) {
  const card = document.createElement("article");
  card.className = "marketplace-card marketplace-card-mia";

  const cabecera = document.createElement("div");
  cabecera.className = "marketplace-card-cabecera";
  cabecera.appendChild(crearFotoMarketplace(pub.equipoFoto, pub.equipo, true));
  const datos = document.createElement("div");
  datos.className = "marketplace-card-datos";
  const titulo = document.createElement("h3");
  titulo.className = "marketplace-card-titulo";
  titulo.textContent = `${pub.actividad || "Actividad"} · ${pub.equipo || "Equipo"}`;
  const precio = document.createElement("p");
  precio.className = "marketplace-card-precio";
  precio.textContent = formatearPrecioMarketplace(pub.precio, pub.moneda);
  datos.appendChild(titulo);
  datos.appendChild(precio);
  cabecera.appendChild(datos);
  card.appendChild(cabecera);

  const meta = document.createElement("p");
  meta.className = "marketplace-card-meta";
  meta.textContent = `Ubicación: ${pub.ubicacion || "Sin ubicación"} · ${etiquetaAlcance(pub.alcance)}`;
  card.appendChild(meta);

  const conversaciones = Array.isArray(pub.conversaciones)
    ? pub.conversaciones
    : [];
  if (conversaciones.length === 0) {
    const sinMensajes = document.createElement("p");
    sinMensajes.className = "marketplace-sin-mensajes";
    sinMensajes.textContent = "Todavía no recibiste mensajes.";
    card.appendChild(sinMensajes);
  } else {
    for (const conv of conversaciones) {
      const bloque = document.createElement("div");
      bloque.className = "marketplace-conversacion";
      const comprador = document.createElement("p");
      comprador.className = "marketplace-conversacion-comprador";
      comprador.textContent = `${conv.nombre || "Comprador"} · ${conv.telefono || "Sin teléfono"}`;
      bloque.appendChild(comprador);
      bloque.appendChild(crearHiloMensajes(conv.mensajes || [], true));

      const form = document.createElement("form");
      form.className = "marketplace-form-mensaje";
      const textarea = document.createElement("textarea");
      textarea.className = "marketplace-mensaje-input";
      textarea.rows = 2;
      textarea.maxLength = 500;
      textarea.placeholder = "Respondé al comprador...";
      textarea.setAttribute("aria-label", "Respuesta para el comprador");
      const boton = document.createElement("button");
      boton.type = "submit";
      boton.className = "marketplace-boton marketplace-boton-mensaje";
      boton.textContent = "Responder al comprador";
      const error = document.createElement("p");
      error.className = "marketplace-error";
      form.appendChild(textarea);
      form.appendChild(boton);
      form.appendChild(error);

      form.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const texto = textarea.value.trim();
        error.textContent = "";
        if (!texto) {
          error.textContent = "Escribí un mensaje.";
          return;
        }
        if (texto.length > 500) {
          error.textContent = "El mensaje no puede superar los 500 caracteres.";
          return;
        }
        boton.disabled = true;
        try {
          const respuesta = await apiMarketplace(
            `/api/marketplace/${encodeURIComponent(pub.id)}/conversaciones/${encodeURIComponent(conv.compradorId)}/responder`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ texto }),
            }
          );
          let respuestaDatos = null;
          try {
            respuestaDatos = await respuesta.json();
          } catch (err) {
            respuestaDatos = null;
          }
          if (!respuesta.ok) {
            error.textContent =
              (respuestaDatos && (respuestaDatos.error || respuestaDatos.message)) ||
              "No se pudo enviar la respuesta.";
            return;
          }
          conv.mensajes =
            (respuestaDatos &&
              respuestaDatos.conversacion &&
              respuestaDatos.conversacion.mensajes) ||
            conv.mensajes ||
            [];
          conv.noLeidosVendedor = 0;
          renderizarMisPublicaciones(misPublicacionesMarketplace);
          mostrarEstadoMarketplace("Respuesta enviada al comprador.", "ok");
        } catch (err) {
          if (err && err.message === "solo premium") return;
          console.error("[marketplace] error respondiendo:", err);
          error.textContent = "No se pudo enviar la respuesta.";
        } finally {
          boton.disabled = false;
        }
      });
      bloque.appendChild(form);
      card.appendChild(bloque);
    }
  }

  const eliminar = document.createElement("button");
  eliminar.type = "button";
  eliminar.className =
    "marketplace-boton marketplace-boton-eliminar-publicacion";
  eliminar.textContent = "Eliminar publicación";
  eliminar.addEventListener("click", () => abrirModalEliminarPublicacion(pub));
  card.appendChild(eliminar);

  return card;
}

function renderizarMisPublicaciones(publicaciones) {
  const lista = document.getElementById("listaMisPublicaciones");
  if (!lista) return;
  lista.innerHTML = "";
  if (!publicaciones.length) {
    lista.appendChild(
      crearVacioMarketplace("Todavía no publicaste ningún equipo.")
    );
    return;
  }
  for (const pub of publicaciones) {
    lista.appendChild(crearTarjetaMiPublicacion(pub));
  }
}

async function cargarInteresadosMarketplace() {
  try {
    const respuesta = await apiMarketplace("/api/marketplace/mios");
    if (!respuesta.ok) {
      mostrarEstadoMarketplace("No se pudieron cargar tus publicaciones.", "error");
      return false;
    }
    const datos = await respuesta.json();
    misPublicacionesMarketplace = Array.isArray(datos.publicaciones)
      ? datos.publicaciones
      : [];
    renderizarMisPublicaciones(misPublicacionesMarketplace);
    return true;
  } catch (err) {
    if (err && err.message === "solo premium") return false;
    console.error("[marketplace] error cargando publicaciones propias:", err);
    mostrarEstadoMarketplace("No se pudieron cargar los interesados.", "error");
    return false;
  }
}

function actualizarMapaMarketplace() {
  const input = document.getElementById("marketplaceUbicacion");
  const mapa = document.getElementById("marketplaceMapa");
  const enlace = document.getElementById("marketplaceAbrirMapa");
  const valor = input ? input.value.trim() : "";
  const lugar = valor || "Argentina";
  if (mapa) {
    mapa.src = `https://www.google.com/maps?q=${encodeURIComponent(lugar)}&output=embed`;
  }
  if (enlace) {
    enlace.href = valor
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(valor)}`
      : "https://www.google.com/maps";
  }
}

function actualizarAyudaPrecioMarketplace() {
  const moneda = document.getElementById("marketplaceMoneda")?.value || "ARS";
  const precio = document.getElementById("marketplacePrecio");
  const ayuda = document.getElementById("marketplacePrecioAyuda");
  const esUsd = moneda === "USD";
  if (precio) {
    precio.min = esUsd ? String(MARKETPLACE_MIN_USD) : String(MARKETPLACE_MIN_ARS);
    precio.placeholder = esUsd ? String(MARKETPLACE_MIN_USD) : String(MARKETPLACE_MIN_ARS);
  }
  if (ayuda) {
    ayuda.textContent = esUsd
      ? "Mínimo US$20 (dólares)."
      : "Mínimo $30.000 (pesos).";
  }
}

function usarUbicacionActualMarketplace() {
  const input = document.getElementById("marketplaceUbicacion");
  if (!navigator.geolocation) {
    mostrarEstadoPublicacion("Tu navegador no permite obtener la ubicación.", "aviso");
    return;
  }
  mostrarEstadoPublicacion("Obteniendo tu ubicación...", "aviso");
  navigator.geolocation.getCurrentPosition(
    (posicion) => {
      const lat = posicion.coords.latitude.toFixed(6);
      const lng = posicion.coords.longitude.toFixed(6);
      if (input) input.value = `${lat}, ${lng}`;
      actualizarMapaMarketplace();
      mostrarEstadoPublicacion("Ubicación actualizada.", "ok");
    },
    () => {
      mostrarEstadoPublicacion(
        "No se pudo obtener la ubicación. Escribila manualmente.",
        "aviso"
      );
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
  );
}

async function publicarEquipoMarketplace(evento) {
  if (evento && typeof evento.preventDefault === "function") evento.preventDefault();
  const actividad = document.getElementById("marketplaceActividad")?.value || "";
  const moneda = document.getElementById("marketplaceMoneda")?.value || "ARS";
  const precio = Number(document.getElementById("marketplacePrecio")?.value);
  const observaciones =
    document.getElementById("marketplaceObservaciones")?.value.trim() || "";
  const ubicacion = document.getElementById("marketplaceUbicacion")?.value.trim() || "";
  const alcance = document.getElementById("marketplaceAlcance")?.value || "todo_beepsafe";
  const boton = document.getElementById("marketplacePublicar");

  if (!actividad) {
    mostrarEstadoPublicacion("Elegí una actividad.", "error");
    return;
  }
  if (!equipoSeleccionado) {
    mostrarEstadoPublicacion("Seleccioná un equipo de la lista.", "error");
    return;
  }
  const minimo = moneda === "USD" ? MARKETPLACE_MIN_USD : MARKETPLACE_MIN_ARS;
  if (!Number.isFinite(precio) || precio < minimo) {
    mostrarEstadoPublicacion(
      moneda === "USD"
        ? "El precio mínimo en dólares es US$20."
        : "El precio mínimo en pesos es $30.000.",
      "error"
    );
    return;
  }
  if (observaciones.length > 300) {
    mostrarEstadoPublicacion("Los comentarios no pueden superar los 300 caracteres.", "error");
    return;
  }

  if (boton) boton.disabled = true;
  try {
    const respuesta = await apiMarketplace("/api/marketplace", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actividad,
        equipo: equipoSeleccionado.name,
        moneda,
        precio,
        observaciones,
        ubicacion,
        alcance,
      }),
    });
    let datos = null;
    try {
      datos = await respuesta.json();
    } catch (err) {
      datos = null;
    }
    if (!respuesta.ok) {
      mostrarEstadoPublicacion(
        (datos && (datos.error || datos.message)) || "No se pudo publicar el equipo.",
        "error"
      );
      return;
    }

    mostrarEstadoPublicacion("Equipo publicado con éxito.", "ok");
    equipoSeleccionado = null;
    const observacionesInput = document.getElementById("marketplaceObservaciones");
    const precioInput = document.getElementById("marketplacePrecio");
    const ubicacionInput = document.getElementById("marketplaceUbicacion");
    if (observacionesInput) observacionesInput.value = "";
    if (precioInput) precioInput.value = "";
    if (ubicacionInput) ubicacionInput.value = "";
    actualizarContadorObservaciones();
    actualizarMapaMarketplace();
    mostrarEquiposDeActividad();
    await cargarPublicacionesMarketplace();
  } catch (err) {
    console.error("[marketplace] error publicando:", err);
    mostrarEstadoPublicacion("No se pudo publicar el equipo.", "error");
  } finally {
    if (boton) boton.disabled = false;
  }
}

function actualizarContadorObservaciones() {
  const textarea = document.getElementById("marketplaceObservaciones");
  const contador = document.getElementById("marketplaceContadorObservaciones");
  if (!textarea || !contador) return;
  contador.textContent = `${textarea.value.length}/300`;
}

function seleccionarTabMarketplace(tab) {
  const esCompro = tab !== "vendo";
  const tabCompro = document.getElementById("tabCompro");
  const tabVendo = document.getElementById("tabVendo");
  const panelCompro = document.getElementById("panelCompro");
  const panelVendo = document.getElementById("panelVendo");
  if (tabCompro && tabVendo) {
    tabCompro.classList.toggle("activo", esCompro);
    tabVendo.classList.toggle("activo", !esCompro);
    tabCompro.setAttribute("aria-selected", String(esCompro));
    tabVendo.setAttribute("aria-selected", String(!esCompro));
  }
  if (panelCompro) panelCompro.hidden = !esCompro;
  if (panelVendo) panelVendo.hidden = esCompro;
  if (esCompro) cargarPublicacionesMarketplace();
  else {
    cargarInteresadosMarketplace().then((cargado) => {
      if (cargado) return marcarNoLeidosMarketplaceLeidos();
      return null;
    });
  }
}

function conectarMarketplace() {
  inicializarModalEliminarPublicacion();
  inicializarVisorFotoPublicacion();
  const tabCompro = document.getElementById("tabCompro");
  const tabVendo = document.getElementById("tabVendo");
  if (tabCompro) tabCompro.addEventListener("click", () => seleccionarTabMarketplace("compro"));
  if (tabVendo) tabVendo.addEventListener("click", () => seleccionarTabMarketplace("vendo"));

  const filtros = document.getElementById("filtrosMarketplace");
  if (filtros) {
    filtros.addEventListener("submit", (evento) => {
      evento.preventDefault();
      cargarPublicacionesMarketplace();
    });
  }
  const limpiar = document.getElementById("botonLimpiarFiltros");
  if (limpiar) {
    limpiar.addEventListener("click", () => {
      const filtroActividad = document.getElementById("filtroActividad");
      const filtroDescripcion = document.getElementById("filtroDescripcion");
      const filtroDesde = document.getElementById("filtroPrecioDesde");
      const filtroHasta = document.getElementById("filtroPrecioHasta");
      if (filtroActividad) filtroActividad.value = "";
      if (filtroDescripcion) filtroDescripcion.value = "";
      if (filtroDesde) filtroDesde.value = "";
      if (filtroHasta) filtroHasta.value = "";
      cargarPublicacionesMarketplace();
    });
  }

  const actividadSelect = document.getElementById("marketplaceActividad");
  if (actividadSelect) {
    actividadSelect.addEventListener("change", () => {
      actividadSeleccionada = actividadSelect.value;
      equipoSeleccionado = null;
      mostrarEquiposDeActividad();
    });
  }

  const moneda = document.getElementById("marketplaceMoneda");
  if (moneda) moneda.addEventListener("change", actualizarAyudaPrecioMarketplace);

  const observaciones = document.getElementById("marketplaceObservaciones");
  if (observaciones) observaciones.addEventListener("input", actualizarContadorObservaciones);

  const ubicacion = document.getElementById("marketplaceUbicacion");
  if (ubicacion) {
    ubicacion.addEventListener("input", actualizarMapaMarketplace);
    ubicacion.addEventListener("change", actualizarMapaMarketplace);
  }
  const usarUbicacion = document.getElementById("marketplaceUsarUbicacion");
  if (usarUbicacion) usarUbicacion.addEventListener("click", usarUbicacionActualMarketplace);

  const formPublicar = document.getElementById("formPublicar");
  if (formPublicar) formPublicar.addEventListener("submit", publicarEquipoMarketplace);

  actualizarAyudaPrecioMarketplace();
  actualizarContadorObservaciones();
  actualizarMapaMarketplace();
  (async () => {
    const habilitado = await verificarAccesoMarketplace();
    if (!habilitado) return;
    seleccionarTabMarketplace("compro");
    cargarMisActividadesMarketplace();
    cargarNoLeidosMarketplace();
  })();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", conectarMarketplace);
} else {
  conectarMarketplace();
}
