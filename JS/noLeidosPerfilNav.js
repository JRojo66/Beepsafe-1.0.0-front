(function () {
  function mostrarBadgePerfilNav(cantidad) {
    const badges = document.querySelectorAll("[data-perfil-nav-no-leidos]");
    const total = Math.max(0, Number(cantidad) || 0);
    for (const badge of badges) {
      if (total > 0) {
        badge.textContent = String(total);
        badge.hidden = false;
        badge.setAttribute(
          "aria-label",
          `${total} ${total === 1 ? "mensaje sin leer" : "mensajes sin leer"} en Marketplace`
        );
      } else {
        badge.textContent = "";
        badge.hidden = true;
        badge.removeAttribute("aria-label");
      }
    }
  }

  async function actualizarNoLeidosPerfilNav() {
    if (!document.querySelector("[data-perfil-nav-no-leidos]")) return;
    try {
      const token = localStorage.getItem("token") || "";
      if (!token) {
        mostrarBadgePerfilNav(0);
        return;
      }
      const respuesta = await fetch(`${ROOT_URL}/api/marketplace/no-leidos`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!respuesta.ok) {
        mostrarBadgePerfilNav(0);
        return;
      }
      const datos = await respuesta.json();
      mostrarBadgePerfilNav(datos && datos.noLeidos);
    } catch (err) {
      mostrarBadgePerfilNav(0);
    }
  }

  window.noLeidosPerfilNav = {
    actualizar: actualizarNoLeidosPerfilNav,
    mostrar: mostrarBadgePerfilNav,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", actualizarNoLeidosPerfilNav, {
      once: true,
    });
  } else {
    actualizarNoLeidosPerfilNav();
  }
})();
