// toasts
export function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 4000); // mismo que duración de animación
}

// Confirm
export function showConfirm(message = "¿Estás seguro?") {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    const messageElement = document.getElementById("confirm-message");
    const btnYes = document.getElementById("confirm-yes");
    const btnNo = document.getElementById("confirm-no");

    messageElement.textContent = message;
    modal.classList.remove("hidden");

    const cleanup = () => {
      modal.classList.add("hidden");
      btnYes.removeEventListener("click", onYes);
      btnNo.removeEventListener("click", onNo);
    };

    const onYes = () => {
      cleanup();
      resolve(true);
    };

    const onNo = () => {
      cleanup();
      resolve(false);
    };

    btnYes.addEventListener("click", onYes);
    btnNo.addEventListener("click", onNo);
  });
}

// Confirm OK only
export function showConfirmOkOnly(message = "Confirmá") {
  return new Promise((resolve) => {
    const modal = document.getElementById("confirm-modal");
    const messageElement = document.getElementById("confirm-message");
    const btnYes = document.getElementById("confirm-yes");
    const btnNo = document.getElementById("confirm-no");

    messageElement.textContent = message;
    modal.classList.remove("hidden");

    btnNo.style.display = "none";

    const cleanup = () => {
      modal.classList.add("hidden");
      btnYes.removeEventListener("click", onYes);
      btnNo.removeEventListener("click", onNo);
      btnNo.style.display = "";
    };

    const onYes = () => {
      cleanup();
      resolve(true);
    };

    const onNo = () => {
      cleanup();
      resolve(false);
    };

    btnYes.addEventListener("click", onYes);
    btnNo.addEventListener("click", onNo);
  });
}

export function renderizarCabeceraContactos(containerId, columnas) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!container.querySelector(`#${containerId}-body`)) {
    const body = document.createElement("div");
    body.id = `${containerId}-body`;
    body.className = "contactos-cuerpo";
    container.appendChild(body);
  }
}

export function renderizarFilasContactos(containerId, contactos, onAccionClick) {
  const body = document.getElementById(`${containerId}-body`);
  if (!body) return;
  body.querySelectorAll(".contacto-row").forEach((n) => n.remove());

  contactos.forEach((c) => {
    const row = document.createElement("div");
    row.className = "contacto-row";

    // Nombre + teléfono
    const nombreCol = document.createElement("div");
    nombreCol.className = "contacto-datos";
    const nombreSpan = document.createElement("div");
    nombreSpan.className = "contacto-nombre";
    nombreSpan.textContent = c.nombre;
    const telSpan = document.createElement("div");
    telSpan.className = "contacto-telefono";
    telSpan.textContent = c.telefono || "(sin teléfono)";
    nombreCol.appendChild(nombreSpan);
    nombreCol.appendChild(telSpan);

    // Botón Agregar
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Agregar";
    btn.className = "btn-agregar contacto-agregar-btn";
    btn.addEventListener("click", () => {
      if (typeof onAccionClick === "function") {
        onAccionClick(c);
      }
    });

    row.appendChild(nombreCol);
    row.appendChild(btn);
    body.appendChild(row);
  });
}

export function renderizarBuscadorYBotonRefrescar({ container, onBuscar }) {
  if (!container.querySelector("#google-refresh-btn")) {
    // Botón Refrescar
    const refreshBtn = document.createElement("button");
    refreshBtn.type = "button";
    refreshBtn.id = "google-refresh-btn";
    refreshBtn.className = "contactos-refrescar-btn";
    refreshBtn.innerHTML = `<i class="fas fa-sync-alt" aria-hidden="true"></i> Refrescar`;
    refreshBtn.title = "Volver a importar contactos desde Google";
    refreshBtn.addEventListener("click", () => {
      try {
        const clientId = `${GOOGLE_CLIENT_ID}`;
        const redirectUri = `${FRONT_URL}/pages/googleCallback.html`;
        const scope = "https://www.googleapis.com/auth/contacts.readonly";
        const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=${encodeURIComponent(
          scope
        )}&access_type=online&prompt=consent`;

        localStorage.setItem("abrirGoogleContactsAlVolver", "true");
        window.location.href = authUrl;
      } catch (err) {
        console.error("Error al redirigir a Google OAuth:", err);
        showToast("Error al conectar con Google. Intenta nuevamente.", "error");
      }
    });
    container.appendChild(refreshBtn);

    // Buscador
    const searchWrapper = document.createElement("div");
    searchWrapper.id = "google-search-wrapper";
    searchWrapper.className = "contactos-buscador";

    const searchIcon = document.createElement("i");
    searchIcon.className = "fas fa-search";
    searchIcon.setAttribute("aria-hidden", "true");

    const searchInput = document.createElement("input");
    searchInput.id = "google-search-input";
    searchInput.type = "text";
    searchInput.placeholder = "Buscar contacto...";
    searchInput.setAttribute("aria-label", "Buscar contacto");
    searchInput.className = "contactos-buscador-input";

    searchInput.addEventListener("input", () => {
      const termino = searchInput.value.trim().toLowerCase();
      onBuscar(termino);
    });

    searchWrapper.appendChild(searchIcon);
    searchWrapper.appendChild(searchInput);
    container.appendChild(searchWrapper);
  }
}



export function renderizarContactosConPaginado({
  containerId,
  contactos,
  paginaActual,
  pageSize,
  columnas,
  onAccionClick,
  onPaginaChange
}) {
  const totalPaginas = Math.ceil(contactos.length / pageSize);
  const desde = (paginaActual - 1) * pageSize;
  const hasta = paginaActual * pageSize;
  const visibles = contactos.slice(desde, hasta);

  renderizarCabeceraContactos(containerId, columnas);
  renderizarFilasContactos(containerId, visibles, onAccionClick);

  const body = document.getElementById(`${containerId}-body`);
  if (!body) return;

  let paginador = document.getElementById(`paginador-${containerId}`);
  if (paginador) paginador.remove();

  paginador = document.createElement("div");
  paginador.id = `paginador-${containerId}`;
  paginador.className = "contactos-paginador";

  const crearBoton = (texto, habilitado, accion, etiqueta) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = texto;
    btn.disabled = !habilitado;
    btn.className = "contactos-pagina-btn";
    if (etiqueta) btn.setAttribute("aria-label", etiqueta);
    if (habilitado) btn.addEventListener("click", accion);
    return btn;
  };

  paginador.appendChild(
    crearBoton("«", paginaActual > 1, () => onPaginaChange(1), "Ir a la primera página")
  );
  paginador.appendChild(
    crearBoton("‹", paginaActual > 1, () => onPaginaChange(paginaActual - 1), "Página anterior")
  );

  const input = document.createElement("input");
  input.type = "number";
  input.min = 1;
  input.max = totalPaginas;
  input.value = paginaActual;
  input.className = "contactos-pagina-input";
  input.setAttribute("aria-label", "Número de página");
  input.addEventListener("change", () => {
    const nueva = parseInt(input.value);
    if (!isNaN(nueva) && nueva >= 1 && nueva <= totalPaginas) {
      onPaginaChange(nueva);
    } else {
      input.value = paginaActual;
    }
  });

  const span = document.createElement("span");
  span.className = "contactos-pagina-total";
  span.textContent = ` / ${totalPaginas}`;

  paginador.appendChild(input);
  paginador.appendChild(span);
  paginador.appendChild(
    crearBoton("›", paginaActual < totalPaginas, () => onPaginaChange(paginaActual + 1), "Página siguiente")
  );
  paginador.appendChild(
    crearBoton("»", paginaActual < totalPaginas, () => onPaginaChange(totalPaginas), "Ir a la última página")
  );

  body.appendChild(paginador);
}


// ⚠️ Heurística NO AUTORITATIVA, solo de presentación.
//
// Sirve para COMPARAR en la interfaz (por ejemplo, para avisarle al usuario que
// Beepsafe le agregó el prefijo 9) y para mostrar un número con formato. NO es la
// fuente de verdad del teléfono guardado: el backend normaliza y valida el
// valor canónico con su propia `normalizarTelefonoE164`, así que NUNCA hay que
// usar el resultado de esta función para armar el payload de un POST.
export function sanitizarTelefonoE164(input) {
  const limpio = input.trim().replace(/[^\d+]/g, ""); // 🔧 Elimina todo excepto dígitos y "+"
  const soloNumeros = limpio.replace(/\D/g, ""); // solo números

  // 🌍 Si empieza con 00 → internacional
  if (soloNumeros.startsWith("00")) {
    return "+" + soloNumeros.slice(2);
  }

  // ✅ Si empieza con +54 (Argentina), forzamos +549...
  if (limpio.startsWith("+54")) {
    const sinMas = soloNumeros; // Ej: "541134560947" o "5491151227864"
    if (sinMas.startsWith("54") && !sinMas.startsWith("549")) {
      return "+549" + sinMas.slice(2); // fuerza el 9 después de 54
    }
    return "+" + sinMas;
  }

  // 📱 Si empieza con 15 y tiene 11 dígitos → +549...
  if (soloNumeros.startsWith("15") && soloNumeros.length === 11) {
    return "+549" + soloNumeros.slice(2);
  }

  // 📲 Si empieza con 9 y tiene 11 dígitos → ya está bien
  if (soloNumeros.startsWith("9") && soloNumeros.length === 11) {
    return "+54" + soloNumeros;
  }

  // 🏠 Si empieza con 0 y tiene 11 dígitos → forzamos +549...
  if (soloNumeros.startsWith("0") && soloNumeros.length === 11) {
    return "+549" + soloNumeros.slice(1);
  }

  // 🧼 Si tiene 10 dígitos → asumimos móvil sin 0 ni 9 → le agregamos ambos
  if (soloNumeros.length === 10) {
    return "+549" + soloNumeros;
  }

  // Fallback genérico (último recurso)
  return "+" + soloNumeros;
}

// Chequeo previo (pre-flight) del teléfono, SOLO para dar feedback instantáneo
// en la interfaz sin hacer un viaje al servidor.
//
// Deliberadamente NO intenta construir ni adivinar un valor E.164 canónico: solo
// cuenta dígitos para responder "¿esto parece un teléfono?". El valor que se
// guarda lo decide el backend con su propia `normalizarTelefonoE164` y su regex
// `/^\+\d{10,15}$/`.
//
// El mínimo de 7 dígitos sale de ese regex: el backend necesita un E.164 de al
// menos 10 dígitos y como mucho le agrega 3 (el prefijo "+549"), o sea que
// nunca puede convertir algo de 6 dígitos o menos en un teléfono válido. Por
// eso este chequeo NUNCA rechaza un número que el backend sí aceptaría, y el
// prefijo queda del lado del servidor.
export function esTelefonoValido(telefono) {
  const soloDigitos = String(telefono ?? "").replace(/\D/g, "");
  return soloDigitos.length >= 7;
}


