const CLAVE_PENDIENTE_GOOGLE = "beepsafe_google_pending";
const CLAVE_ICONO_SEXO = "beepsafe_icono_sexo";

const form = document.getElementById("formAceptarGoogle");
const emailEl = document.getElementById("googleEmail");
const campoTelefono = document.getElementById("campoTelefonoGoogle");
const phoneInput = document.getElementById("googlePhone");
const phoneError = document.getElementById("googlePhoneError");
const terminos = document.getElementById("googleAceptaTerminos");
const privacidad = document.getElementById("googleAceptaPrivacidad");
const terminosError = document.getElementById("googleTerminosError");
const boton = document.getElementById("botonAceptarGoogle");
const errorGeneral = document.getElementById("googleAceptarError");

function leerPendiente() {
  try {
    const raw = localStorage.getItem(CLAVE_PENDIENTE_GOOGLE);
    if (!raw) return null;
    const datos = JSON.parse(raw);
    if (!datos || typeof datos.pendingToken !== "string" || !datos.pendingToken) {
      return null;
    }
    return datos;
  } catch (err) {
    return null;
  }
}

const pendiente = leerPendiente();

function esTelefonoLocalValido(valor) {
  const digitos = String(valor || "").replace(/\D/g, "");
  return digitos.length >= 10 && digitos.length <= 11;
}

function actualizarBoton() {
  if (!boton) return;
  const habilitado = Boolean(
    pendiente &&
      terminos &&
      terminos.checked &&
      privacidad &&
      privacidad.checked
  );
  boton.disabled = !habilitado;
  if (habilitado) boton.classList.remove("boton-deshabilitado");
  else boton.classList.add("boton-deshabilitado");
}

if (!pendiente) {
  if (errorGeneral) {
    errorGeneral.textContent =
      "Tu verificación con Google expiró o no existe. Volvé a iniciar sesión.";
  }
  if (boton) {
    boton.disabled = true;
    boton.classList.add("boton-deshabilitado");
  }
} else {
  if (emailEl) {
    emailEl.textContent =
      (pendiente.perfil && pendiente.perfil.email) || "tu correo de Google";
  }
  if (pendiente.esNuevo && campoTelefono) {
    campoTelefono.hidden = false;
  }
  if (terminos) terminos.addEventListener("change", actualizarBoton);
  if (privacidad) privacidad.addEventListener("change", actualizarBoton);
  actualizarBoton();
}

if (form) {
  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    if (!pendiente) return;

    if (terminosError) terminosError.textContent = "";
    if (phoneError) phoneError.textContent = "";
    if (errorGeneral) errorGeneral.textContent = "";

    const aceptaTerminos = Boolean(terminos && terminos.checked);
    const aceptaPrivacidad = Boolean(privacidad && privacidad.checked);
    if (!aceptaTerminos || !aceptaPrivacidad) {
      if (terminosError) {
        terminosError.textContent =
          "Debés aceptar los Términos y Condiciones y la Política de Privacidad.";
      }
      return;
    }

    const telefono = phoneInput ? String(phoneInput.value || "").trim() : "";
    if (pendiente.esNuevo && !esTelefonoLocalValido(telefono)) {
      if (phoneError) {
        phoneError.textContent =
          "Ingresá los 10 u 11 dígitos de tu número con código de área, sin el +54.";
      }
      if (phoneInput && typeof phoneInput.focus === "function") {
        phoneInput.focus();
      }
      return;
    }

    if (boton) boton.disabled = true;
    try {
      const respuesta = await fetch(`${ROOT_URL}/api/sessions/google/aceptar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pendingToken: pendiente.pendingToken,
          aceptaTerminos: true,
          phone: pendiente.esNuevo ? telefono : undefined,
        }),
      });
      let datos = null;
      try {
        datos = await respuesta.json();
      } catch (err) {
        datos = null;
      }
      if (!respuesta.ok) {
        if (errorGeneral) {
          errorGeneral.textContent =
            (datos && (datos.error || datos.payload)) ||
            "No se pudo continuar. Intentá nuevamente.";
        }
        actualizarBoton();
        return;
      }
      if (!datos || !datos.token) {
        if (errorGeneral) {
          errorGeneral.textContent = "No se pudo continuar. Intentá nuevamente.";
        }
        actualizarBoton();
        return;
      }
      try {
        localStorage.setItem("token", datos.token);
        localStorage.removeItem(CLAVE_PENDIENTE_GOOGLE);
        const usuario = datos.userLogged || {};
        if (usuario.email && usuario.iconoSexo) {
          localStorage.setItem(
            `${CLAVE_ICONO_SEXO}:${String(usuario.email).trim()}`,
            String(usuario.iconoSexo).trim().toLowerCase()
          );
        }
      } catch (err) {
        if (errorGeneral) {
          errorGeneral.textContent =
            "No se pudo guardar la sesión en este navegador.";
        }
        actualizarBoton();
        return;
      }
      window.location.href = "iniciarDetener.html";
    } catch (err) {
      if (errorGeneral) {
        errorGeneral.textContent = "Error al conectar con el servidor.";
      }
      actualizarBoton();
    }
  });
}
