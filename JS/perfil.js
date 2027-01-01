// Evita el cache. Es necesario para  para iOS
// document.querySelectorAll('a').forEach(link => {
//     link.addEventListener('click', function (e) {
//         const href = this.getAttribute('href');
//         if (href) {
//             e.preventDefault();
//             window.location.href = href + '?t=' + new Date().getTime(); // evita caché
//         }
//     });
// });



function normalizarSexoIconoPerfil(valor) {
  const sexo = String(valor || '').trim().toLowerCase();
  if (sexo === 'f' || sexo === 'femenino' || sexo === 'mujer') return 'f';
  if (sexo === 'm' || sexo === 'masculino' || sexo === 'hombre') return 'm';
  return '';
}

function leerSexoIconoPerfil(email) {
  const bases = ['beepsafe_icono_sexo'];
  if (email) bases.unshift(`beepsafe_icono_sexo:${email}`);
  for (const clave of bases) {
    try {
      const valor = normalizarSexoIconoPerfil(localStorage.getItem(clave));
      if (valor) return valor;
    } catch (err) {
      // localStorage no disponible
    }
  }
  return '';
}

function leerIconoActualGuardado(email) {
  const claves = ['beepsafe_icono_actual'];
  if (email) claves.unshift(`beepsafe_icono_actual:${email}`);
  for (const clave of claves) {
    try {
      const valor = localStorage.getItem(clave);
      if (typeof valor === 'string' && /^deportes\/[a-z0-9_]+\.png$/i.test(valor)) {
        return valor;
      }
    } catch (err) {
      // localStorage no disponible
    }
  }
  return '';
}

function actualizarIconoPerfil(data) {
  const imagen = document.querySelector('.perfil-ilustracion');
  if (!imagen) return;
  const usuario = (data && data.userJWT) || {};
  const email = usuario.email ? String(usuario.email) : '';
  const sexo =
    leerSexoIconoPerfil(email) ||
    normalizarSexoIconoPerfil(usuario.iconoSexo || usuario.sexoIcono);
  let ruta = leerIconoActualGuardado(email);
  if (
    ruta &&
    sexo &&
    window.iconoDeporteCompartido &&
    typeof window.iconoDeporteCompartido.variante === 'function'
  ) {
    ruta = window.iconoDeporteCompartido.variante(ruta, sexo);
  }
  if (!ruta && window.iconoDeporteCompartido && typeof window.iconoDeporteCompartido.elegir === 'function') {
    ruta = window.iconoDeporteCompartido.elegir(sexo);
  }
  if (!ruta) ruta = sexo === 'f' ? 'deportes/generico_f.png' : 'deportes/generico_m.png';
  imagen.src = `../imagenes/${ruta}`;
  imagen.alt = 'Icono de tu actividad';
}

function actualizarBadgeNoLeidosPerfil(cantidad) {
  const total = Math.max(0, Number(cantidad) || 0);
  const badges = [
    document.getElementById("perfilMarketplaceNoLeidos"),
    document.getElementById("perfilNavNoLeidos"),
  ].filter(Boolean);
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

async function actualizarNoLeidosMarketplacePerfil() {
  if (
    !document.getElementById("perfilMarketplaceNoLeidos") &&
    !document.getElementById("perfilNavNoLeidos")
  ) {
    return;
  }
  try {
    const token = localStorage.getItem("token") || "";
    const respuesta = await fetch(`${ROOT_URL}/api/marketplace/no-leidos`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!respuesta.ok) return;
    const datos = await respuesta.json();
    actualizarBadgeNoLeidosPerfil(datos && datos.noLeidos);
  } catch (err) {
    // sin circulo si no se puede consultar
  }
}

// Verifica que esté logueado
window.addEventListener('DOMContentLoaded', async () => {
    try {
      const response = await fetch(`${ROOT_URL}/api/sessions/current`, {
        method: 'GET',
        // credentials: 'include',
        headers: {
        "Authorization": `Bearer ${localStorage.getItem("token")}`
  }
      });
      if (!response.ok) {
        throw new Error('Token inválido');
      }
  
      const data = await response.json();
      const nombreElemento = document.getElementById('nombre');
      if (nombreElemento) {
        const nombre = data && data.userJWT && data.userJWT.name
          ? String(data.userJWT.name).toUpperCase()
          : '';
        nombreElemento.textContent = nombre;
      }
      actualizarIconoPerfil(data);
      try {
        const token = localStorage.getItem("token") || "";
        const respuestaPlan = await fetch(
          `${ROOT_URL}/api/plan?token=${encodeURIComponent(token)}`,
          {
            method: "GET",
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        if (respuestaPlan.ok) {
          const plan = await respuestaPlan.json();
          const esPremium =
            plan &&
            (plan.plan === "premium" ||
              (plan.limites && plan.limites.marketplace === true));
          const enlaceMarketplace = document.querySelector(
            'a.perfil[href="../pages/marketplace.html"]'
          );
          if (enlaceMarketplace && !esPremium) {
            enlaceMarketplace.classList.add("perfil-bloqueado");
            enlaceMarketplace.setAttribute("aria-disabled", "true");
            enlaceMarketplace.setAttribute(
              "title",
              "Marketplace está disponible solo para usuarios Premium"
            );
            enlaceMarketplace.addEventListener("click", (evento) => {
              evento.preventDefault();
              window.location.href = "../pages/premium.html";
            });
          }
          if (esPremium) {
            actualizarNoLeidosMarketplacePerfil();
          }
        }
      } catch (errPlan) {
        // Si falla el plan, el backend igual valida el acceso a Marketplace.
      }
      // Se puede usar data.userJWT para personalizar la vista
    } catch (err) {
      console.warn('No autenticado, redirigiendo...');
      window.location.href = '/pages/iniciarSesion.html';
    }
  });

  
  