import {
  showToast,
  showConfirm,
  //showConfirmOkOnly,
  //renderizarCabeceraContactos,
  //renderizarFilasContactos
} from "./utils.js";

let contactosMisContactosCompleta = []; // todos los contactos filtrados
let paginaActualMisContactos = 1;
const PAGE_SIZE_MIS_CONTACTOS = 10;
let terminoBusquedaMisContactos = "";

function renderizarMisContactos(contactos) {
  contactosMisContactosCompleta = contactos;
  paginaActualMisContactos = 1;
  renderizarCabeceraMisContactos(contactos);
  renderizarFilasMisContactos(); // sin parámetro
}

async function renderizarCabeceraMisContactos(contactos) {
  const containerMC = document.getElementById("mis-contactos-list");
  if (!containerMC) return;
  if (containerMC.querySelector(".contactos-buscador")) return;

  const searchWrapper = document.createElement("div");
  searchWrapper.className = "contactos-buscador";

  const searchIcon = document.createElement("i");
  searchIcon.className = "fas fa-search";
  searchIcon.setAttribute("aria-hidden", "true");

  const searchInput = document.createElement("input");
  searchInput.type = "text";
  searchInput.placeholder = "Buscar contacto...";
  searchInput.setAttribute("aria-label", "Buscar contacto");
  searchInput.className = "contactos-buscador-input";

  searchWrapper.appendChild(searchIcon);
  searchWrapper.appendChild(searchInput);
  containerMC.appendChild(searchWrapper);

  if (!document.getElementById("mis-contactos-body")) {
    const body = document.createElement("div");
    body.id = "mis-contactos-body";
    body.className = "contactos-cuerpo";
    containerMC.appendChild(body);
  }

  searchInput.addEventListener("input", () => {
    // Guarda el valor del cuadro de texto
    terminoBusquedaMisContactos = searchInput.value.trim().toLowerCase();

    const termino = searchInput.value.trim().toLowerCase();
    const filtrados = termino
      ? contactos.filter((c) => c.nombre.toLowerCase().includes(termino))
      : contactos;
    contactosMisContactosCompleta = filtrados;
    paginaActualMisContactos = 1;
    renderizarFilasMisContactos();
  });
}

function renderizarFilasMisContactos() {
  const containerMC = document.getElementById("mis-contactos-list");
  if (!containerMC) return;
  const rows = containerMC.querySelectorAll(".contacto-row");
  rows.forEach((row) => row.remove()); // Borra filas renderizadas

  const body = document.getElementById("mis-contactos-body") || containerMC;
  const desde = (paginaActualMisContactos - 1) * PAGE_SIZE_MIS_CONTACTOS;
  const hasta = paginaActualMisContactos * PAGE_SIZE_MIS_CONTACTOS;
  const visibles = contactosMisContactosCompleta.slice(desde, hasta);

  visibles.forEach((c) => {
    const row = document.createElement("div");
    row.className = "contacto-row";

    const nombreColMC = document.createElement("div");
    nombreColMC.className = "contacto-datos";

    // Línea del nombre
    const nombreSpan = document.createElement("div");
    nombreSpan.className = "contacto-nombre";
    nombreSpan.textContent = c.nombre;

    // Línea del teléfono
    const telefonoSpan = document.createElement("div");
    telefonoSpan.className = "contacto-telefono";
    telefonoSpan.textContent = c.telefono || "(sin teléfono)";

    // Insertar ambas líneas en la columna
    nombreColMC.appendChild(nombreSpan);
    nombreColMC.appendChild(telefonoSpan);

    row.appendChild(nombreColMC);

    // Botón para eliminar contacto
    const btnEliminar = document.createElement("button");
    btnEliminar.type = "button";
    btnEliminar.className = "contacto-eliminar-btn";
    btnEliminar.title = "Eliminar contacto";
    btnEliminar.setAttribute("aria-label", `Eliminar contacto ${c.nombre}`);
    btnEliminar.innerHTML = `<i class="fas fa-trash-alt" aria-hidden="true"></i>`;

    btnEliminar.addEventListener("click", async () => {
      const confirmar = await showConfirm(`¿Eliminar a ${c.nombre}?`);
      if (!confirmar) return;

      try {
        const response = await fetch(
          `${ROOT_URL}/api/contacts?nombre=${encodeURIComponent(c.nombre)}`,
          {
            method: "DELETE",
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );

        if (!response.ok) {
          const err = await response.json();
          showToast("Error: " + err.error, "error");
          return;
        }

        // Recargar la lista "Mis Contactos"
        const res = await fetch(`${ROOT_URL}/api/contacts`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const { contactos } = await res.json();

        // Refrescar lista de contactos de Google
        if (typeof refrescarContactosGoogle === "function") {
          await refrescarContactosGoogle(); // <- importante usar await para que se actualice a tiempo
        }
        // Restaurar en contactosGoogleCargados
        renderizarMisContactos(contactos, "mis-contactos-list");
      } catch (err) {
        console.error("Error al eliminar contacto:", err);
        showToast("No se pudo eliminar el contacto", "error");
      }
    });

    row.appendChild(btnEliminar);
    body.appendChild(row);
  });

  renderizarControlesPaginadoMisContactos();
}

function renderizarControlesPaginadoMisContactos() {
  const container =
    document.getElementById("mis-contactos-body") ||
    document.getElementById("mis-contactos-list");
  if (!container) return;
  let paginador = document.getElementById("paginador-mis-contactos");
  if (paginador) paginador.remove(); // borra si ya existe

  const totalPaginas = Math.ceil(
    contactosMisContactosCompleta.length / PAGE_SIZE_MIS_CONTACTOS
  );
  if (totalPaginas <= 1) return;

  paginador = document.createElement("div");
  paginador.id = "paginador-mis-contactos";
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
    crearBoton("«", paginaActualMisContactos > 1, () => {
      paginaActualMisContactos = 1;
      renderizarFilasMisContactos();
    }, "Ir a la primera página")
  );

  paginador.appendChild(
    crearBoton("‹", paginaActualMisContactos > 1, () => {
      paginaActualMisContactos--;
      renderizarFilasMisContactos();
    }, "Página anterior")
  );

  const input = document.createElement("input");
  input.type = "number";
  input.min = 1;
  input.max = totalPaginas;
  input.value = paginaActualMisContactos;
  input.className = "contactos-pagina-input";
  input.setAttribute("aria-label", "Número de página");
  input.addEventListener("change", () => {
    const nueva = parseInt(input.value);
    if (!isNaN(nueva) && nueva >= 1 && nueva <= totalPaginas) {
      paginaActualMisContactos = nueva;
      renderizarFilasMisContactos();
    } else {
      input.value = paginaActualMisContactos;
    }
  });

  const span = document.createElement("span");
  span.className = "contactos-pagina-total";
  span.textContent = ` / ${totalPaginas}`;

  paginador.appendChild(input);
  paginador.appendChild(span);

  paginador.appendChild(
    crearBoton("›", paginaActualMisContactos < totalPaginas, () => {
      paginaActualMisContactos++;
      renderizarFilasMisContactos();
    }, "Página siguiente")
  );

  paginador.appendChild(
    crearBoton("»", paginaActualMisContactos < totalPaginas, () => {
      paginaActualMisContactos = totalPaginas;
      renderizarFilasMisContactos();
    }, "Ir a la última página")
  );

  container.appendChild(paginador);
}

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

  // 🟩 Toggle "Mis Contactos"
  const misContactosList = document.getElementById("mis-contactos-list");

  toggleMisContactos?.addEventListener("click", async () => {
    const isVisible = misContactosList.style.display === "block";
    misContactosList.style.display = isVisible ? "none" : "block"; // Togglea el estado de is Visible

    // Rota el icono de chevron
    const icon = toggleMisContactos.querySelector("i");
    if (icon) {
      icon.classList.toggle("rotate", !isVisible);
    }

    if (!isVisible) {
      try {
        const res = await fetch(`${ROOT_URL}/api/contacts`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        });
        const { contactos } = await res.json();
        // Filtra por el cuadro de texto de la lupita
        const filtrados = terminoBusquedaMisContactos
          ? contactos.filter((c) =>
              c.nombre.toLowerCase().includes(terminoBusquedaMisContactos)
            )
          : contactos;
        renderizarMisContactos(filtrados);
      } catch (err) {
        console.error("Error al cargar contactos guardados:", err.message);
      }
    }
  });
});
// Pone la función renderizarMisContactos disponible globalmente
window.renderizarMisContactos = renderizarMisContactos;
