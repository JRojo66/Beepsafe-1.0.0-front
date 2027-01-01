import {
  showToast,
  renderizarContactosConPaginado,
  renderizarBuscadorYBotonRefrescar,
  sanitizarTelefonoE164,
  esTelefonoValido,
} from "./utils.js?v=20261228a";

let contactosGoogleCargados = [];
let contactosGoogleCargadosCompleta = [];

// Estado global
let googleContacts = [];
let paginaGoogle = 1;
const PAGE_SIZE_GOOGLE = 10;
let terminoGoogle = "";

async function actualizarGoogleContacts() {
  try {
    // 2.1) Traer lista de Google
    const res = await fetch(`${ROOT_URL}/api/google/tempContacts`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (!res.ok) throw new Error("No se pudieron cargar contactos de Google");
    const { contactos } = await res.json();
    googleContacts = contactos;

    // 🆕 Filtrar los que ya existen en Mis Contactos
    const resMis = await fetch(`${ROOT_URL}/api/contacts`, {
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    const { contactos: contactosGuardados } = await resMis.json();
    const nombresGuardados = new Set(
      contactosGuardados.map((c) => c.nombre.trim().toLowerCase())
    );

    // Filtrar contactos de Google que no estén ya guardados
    googleContacts = googleContacts.filter(
      (c) => !nombresGuardados.has(c.nombre.trim().toLowerCase())
    );

    // 2.2) Renderizar buscador + refrescar
    const container = document.getElementById("google-contacts-list");
    renderizarBuscadorYBotonRefrescar({
      container,
      onBuscar: (termino) => {
        terminoGoogle = termino;
        paginaGoogle = 1;
        renderGoogle();
      },
      onRefrescar: actualizarGoogleContacts,
    });

    // 2.3) Filtrar por término
    const filtrados = terminoGoogle
      ? googleContacts.filter((c) =>
          c.nombre.toLowerCase().includes(terminoGoogle)
        )
      : googleContacts;

    // 2.4) Renderizar tabla con paginado y callback de “Agregar”
    renderizarContactosConPaginado({
      containerId: "google-contacts-list",
      contactos: filtrados,
      paginaActual: paginaGoogle,
      pageSize: PAGE_SIZE_GOOGLE,
      columnas: ["Nombre", "Acción"],
      onAccionClick: (contacto) => agregarContactoDesdeGoogle(contacto),
      onPaginaChange: (nueva) => {
        paginaGoogle = nueva;
        renderGoogle();
      },
    });
  } catch (err) {
    showToast(err.message, "error");
  }
}

// 3) Separar render para reusarlo en paginado
function renderGoogle() {
  actualizarGoogleContacts();
}

// ⚠️ Evitar mostrar si el usuario ya tildó "No volver a mostrar"
async function esperarOk(mensaje) {
  if (window.__noMostrarMensajeDePrefijo9) return;

  return new Promise((resolve) => {
    const modal = document.getElementById("info-modal");
    const mensajeEl = document.getElementById("info-message");
    const okBtn = document.getElementById("info-ok");
    const checkbox = document.getElementById("info-dont-show-again");

    mensajeEl.textContent = mensaje;
    checkbox.checked = false;
    modal.classList.remove("hidden");

    okBtn.onclick = () => {
      if (checkbox.checked) {
        window.__noMostrarMensajeDePrefijo9 = true;
      }
      modal.classList.add("hidden");
      resolve();
    };
  });
}

// Función reutilizable para el click de "Agregar" en cada fila
async function agregarContactoDesdeGoogle(c) {
  const endpoint = `${ROOT_URL}/api/contacts`;

  const telefonoOriginal = c.telefono || "";
  // Sólo se usa para COMPARAR y decidir si avisamos lo del prefijo 9.
  // No se manda en el payload: el backend normaliza el valor canónico.
  const telefonoSanitizado = sanitizarTelefonoE164(telefonoOriginal);

  // Advertencia por prefijo 9
  if (
    telefonoSanitizado.startsWith("+549") &&
    !telefonoOriginal.replace(/\D/g, "").startsWith("9") &&
    !telefonoOriginal.replace(/\D/g, "").startsWith("15") &&
    !telefonoOriginal.trim().startsWith("+549")
  ) {
    await esperarOk(
      "El número agregado no tenía prefijo 9. Beepsafe lo ha agregado automáticamente. Por favor, verificá que sea un número de celular con WhatsApp válido. De no serlo, el destinatario no recibirá los mensajes."
    );
  }

  // Chequeo previo sólo para feedback instantáneo. No sanitizamos acá: el
  // backend es el dueño de la forma canónica del teléfono.
  if (!esTelefonoValido(telefonoOriginal)) {
    showToast(
      `El número de teléfono "${telefonoOriginal}" de este contacto no es válido`,
      "error"
    );
    return;
  }

  // Mandamos lo que tenemos del contacto de Google, sin inventar el E.164
  const payload = {
    nombre: c.nombre,
    telefono: telefonoOriginal,
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      // El 400 del backend trae { error: "..." } con el motivo del rechazo.
      // Si el body no es JSON no queremos caer en el catch de red y perder ese
      // mensaje, así que tolerateamos el parseo.
      let err = {};
      try {
        err = await response.json();
      } catch (parseErr) {
        console.warn("No se pudo leer el error del servidor:", parseErr);
      }
      showToast(
        "Error: " + (err.error || "No se pudo agregar el contacto"),
        "error"
      );
      return;
    }

    // Sacarlo de la lista local
    contactosGoogleCargados = contactosGoogleCargados.filter(
      (contacto) =>
        contacto.nombre.trim().toLowerCase() !== c.nombre.trim().toLowerCase()
    );
    contactosGoogleCargadosCompleta = contactosGoogleCargados.slice();

    // Reiniciar a página 1 y re-render
    paginaGoogle = 1;
    renderGoogle();

    // Refrescar "Mis Contactos"
    const res = await fetch(`${ROOT_URL}/api/contacts`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const { contactos: nuevosContactos } = await res.json();
    if (typeof renderizarMisContactos === "function") {
      renderizarMisContactos(nuevosContactos);
      showToast(`Contacto ${c.nombre} agregado con éxito.`, "success");
      //Refrescar la lista de Google, lo que la forzará a no mostrar el contacto que acabamos de guardar.
      if (typeof refrescarContactosGoogle === "function") {
        await refrescarContactosGoogle();
      }
    }
  } catch (err) {
    showToast("Error al conectar con el servidor", "error");
    console.error(err);
  }
}

async function refrescarContactosGoogle() {
  try {
    const response = await fetch(`${ROOT_URL}/api/google/tempContacts`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const { contactos: googleContacts } = await response.json();

    const res = await fetch(`${ROOT_URL}/api/contacts`, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    const { contactos: contactosGuardados } = await res.json();

    const nombresGuardados = new Set(
      contactosGuardados.map((c) => c.nombre.trim().toLowerCase())
    );

    const contactosFiltrados = googleContacts.filter(
      (gc) => !nombresGuardados.has(gc.nombre.trim().toLowerCase())
    );

    contactosGoogleCargadosCompleta = contactosFiltrados;
    paginaGoogle = 1;
    renderGoogle();
  } catch (err) {
    console.warn("Error al refrescar contactos de Google:", err.message);
  }
}

// async function cargarContactosGoogleDesdeBackend() {
//   try {
//     const res = await fetch(`${ROOT_URL}/api/google/tempContacts`, {
//       headers: {
//         Authorization: `Bearer ${localStorage.getItem("token")}`,
//       },
//     });
//     const { contactos } = await res.json();
//     return contactos;
//   } catch (err) {
//     console.warn("No se pudieron recuperar contactos desde el backend:", err);
//     return [];
//   }
// }

window.addEventListener("DOMContentLoaded", async () => {
  // 🔒 Verifica que esté logueado
  try {
    const response = await fetch(`${ROOT_URL}/api/sessions/current`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
    });
    if (!response.ok) {
      throw new Error("Token inválido");
    }
  } catch (err) {
    window.location.href = "iniciarSesion.html";
    return;
  }

  // 🔽 Referencias
  const toggleGoogleContactos = document.getElementById(
    "toggleGoogleContactos"
  );
  const googleContactsList = document.getElementById("google-contacts-list");
  const avisoGoogle = document.getElementById("googleImportDisclosure");
  const aceptoGoogle = document.getElementById("googleImportAcepto");
  const continuarGoogle = document.getElementById("googleImportContinuar");
  const cancelarGoogle = document.getElementById("googleImportCancelar");
  const estadoGoogle = document.getElementById("googleImportEstado");

  function ponerIconoGoogleAbierto(abierto) {
    const icon = toggleGoogleContactos?.querySelector("i");
    if (icon) icon.classList.toggle("rotate", abierto);
  }

  function cerrarAvisoGoogle() {
    if (avisoGoogle) avisoGoogle.hidden = true;
    if (aceptoGoogle) aceptoGoogle.checked = false;
    if (continuarGoogle) continuarGoogle.disabled = true;
    if (estadoGoogle) estadoGoogle.textContent = "";
  }

  function mostrarAvisoGoogle(mensaje = "") {
    if (avisoGoogle) avisoGoogle.hidden = false;
    if (aceptoGoogle) aceptoGoogle.checked = false;
    if (continuarGoogle) continuarGoogle.disabled = true;
    if (estadoGoogle) estadoGoogle.textContent = mensaje;
    if (googleContactsList) googleContactsList.style.display = "none";
    ponerIconoGoogleAbierto(false);
  }

  async function hayContactosTemporalesGoogle() {
    try {
      const response = await fetch(`${ROOT_URL}/api/google/tempContacts`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (!response.ok) return false;
      const datos = await response.json();
      return (
        datos &&
        Array.isArray(datos.contactos) &&
        datos.contactos.length > 0
      );
    } catch (err) {
      return false;
    }
  }

  async function abrirListaContactosGoogle() {
    if (!googleContactsList) return;
    googleContactsList.style.display = "block";
    ponerIconoGoogleAbierto(true);
    await actualizarGoogleContacts();
  }

  function redirigirAGoogle() {
    const clientId = `${GOOGLE_CLIENT_ID}`;
    const redirectUri = `${FRONT_URL}/pages/googleCallback.html`;
    const scope = "https://www.googleapis.com/auth/contacts.readonly";
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=${encodeURIComponent(
      scope
    )}&access_type=online&prompt=consent`;

    localStorage.setItem("abrirGoogleContactsAlVolver", "true");
    window.location.href = authUrl;
  }

  toggleGoogleContactos?.addEventListener("click", async () => {
    try {
      if (avisoGoogle && !avisoGoogle.hidden) {
        cerrarAvisoGoogle();
        return;
      }

      const abierta =
        googleContactsList && googleContactsList.style.display === "block";
      if (abierta) {
        googleContactsList.style.display = "none";
        ponerIconoGoogleAbierto(false);
        cerrarAvisoGoogle();
        return;
      }

      const hayContactos = await hayContactosTemporalesGoogle();
      if (!hayContactos) {
        mostrarAvisoGoogle();
        return;
      }

      cerrarAvisoGoogle();
      await abrirListaContactosGoogle();
    } catch (err) {
      console.error("Error al procesar contactos de Google:", err);
      showToast("No se pudieron cargar los contactos desde Google.", "error");
    }
  });

  aceptoGoogle?.addEventListener("change", () => {
    if (continuarGoogle) continuarGoogle.disabled = !aceptoGoogle.checked;
  });

  cancelarGoogle?.addEventListener("click", () => {
    cerrarAvisoGoogle();
    ponerIconoGoogleAbierto(false);
  });

  continuarGoogle?.addEventListener("click", async () => {
    if (!aceptoGoogle || !aceptoGoogle.checked) return;
    if (continuarGoogle) continuarGoogle.disabled = true;
    if (estadoGoogle) estadoGoogle.textContent = "Conectando con Google...";
    try {
      const hayContactos = await hayContactosTemporalesGoogle();
      if (hayContactos) {
        cerrarAvisoGoogle();
        await abrirListaContactosGoogle();
        return;
      }
      redirigirAGoogle();
    } catch (err) {
      console.error("Error al iniciar la importación de Google:", err);
      if (estadoGoogle) {
        estadoGoogle.textContent =
          "No se pudo conectar con Google. Intentá nuevamente.";
      }
      if (continuarGoogle) continuarGoogle.disabled = false;
    }
  });

  window.iniciarImportacionGoogleContactos = () => {
    mostrarAvisoGoogle();
    if (avisoGoogle && typeof avisoGoogle.scrollIntoView === "function") {
      avisoGoogle.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  // Si volvimos de Google, abrir la lista solo si hay contactos temporales.
  // Nunca redirigir automáticamente a Google sin una nueva acción del usuario.
  const abrirGoogle = localStorage.getItem("abrirGoogleContactsAlVolver");
  if (abrirGoogle === "true") {
    localStorage.removeItem("abrirGoogleContactsAlVolver");
    const hayContactos = await hayContactosTemporalesGoogle();
    if (hayContactos) {
      cerrarAvisoGoogle();
      await abrirListaContactosGoogle();
    } else {
      mostrarAvisoGoogle(
        "No se recibieron contactos de Google. Podés intentar nuevamente."
      );
    }
  }
});
// Pone la función refrescarContactosGoogle disponible globalmente
window.refrescarContactosGoogle = refrescarContactosGoogle;
