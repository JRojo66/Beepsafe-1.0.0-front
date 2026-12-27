const CLAVE_INTENT_LOGIN = "beepsafe_google_login";
const CLAVE_PENDIENTE_GOOGLE = "beepsafe_google_pending";

function mostrarSpinner() {
  const spinner = document.getElementById("google-spinner");
  if (spinner) spinner.style.display = "block";
}
function ocultarSpinner() {
  const spinner = document.getElementById("google-spinner");
  if (spinner) spinner.style.display = "none";
}

function esIntentoLogin(urlParams) {
  if (urlParams.get("state") === "login") return true;
  try {
    return localStorage.getItem(CLAVE_INTENT_LOGIN) === "1";
  } catch (err) {
    return false;
  }
}

function limpiarIntentoLogin() {
  try {
    localStorage.removeItem(CLAVE_INTENT_LOGIN);
  } catch (err) {
    // Nada que limpiar si localStorage está bloqueado.
  }
}

function volverConErrorLogin(mensaje) {
  limpiarIntentoLogin();
  ocultarSpinner();
  const texto = mensaje || "No se pudo iniciar sesión con Google.";
  window.location.href = `${FRONT_URL}/pages/errorIniciarSesion.html?error=${encodeURIComponent(
    texto
  )}`;
}

function procesarLoginGoogle(code, redirectUri) {
  fetch(`${ROOT_URL}/api/sessions/google`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, redirect_uri: redirectUri }),
  })
    .then(async (res) => {
      let data = null;
      try {
        data = await res.json();
      } catch (err) {
        data = null;
      }
      return { ok: res.ok, status: res.status, data };
    })
    .then(({ ok, data }) => {
      if (!ok) {
        volverConErrorLogin(
          (data && (data.error || data.payload)) ||
            "No se pudo iniciar sesión con Google."
        );
        return;
      }
      if (data && data.needsTerms && data.pendingToken) {
        try {
          localStorage.setItem(
            CLAVE_PENDIENTE_GOOGLE,
            JSON.stringify({
              pendingToken: data.pendingToken,
              perfil: data.perfil || {},
              esNuevo: data.esNuevo === true,
            })
          );
        } catch (err) {
          volverConErrorLogin("No se pudo guardar la verificación de Google.");
          return;
        }
        limpiarIntentoLogin();
        ocultarSpinner();
        window.location.href = `${FRONT_URL}/pages/aceptarTerminosGoogle.html`;
        return;
      }
      if (data && data.token) {
        limpiarIntentoLogin();
        try {
          localStorage.setItem("token", data.token);
          const usuario = data.userLogged || {};
          if (usuario.email && usuario.iconoSexo) {
            localStorage.setItem(
              `beepsafe_icono_sexo:${String(usuario.email).trim()}`,
              String(usuario.iconoSexo).trim().toLowerCase()
            );
          }
        } catch (err) {
          volverConErrorLogin("No se pudo guardar la sesión en este navegador.");
          return;
        }
        ocultarSpinner();
        window.location.href = `${FRONT_URL}/pages/iniciarDetener.html`;
        return;
      }
      volverConErrorLogin("No se pudo iniciar sesión con Google.");
    })
    .catch((err) => {
      console.error("Error al iniciar sesión con Google:", err);
      volverConErrorLogin("Error al conectar con el servidor.");
    });
}

function procesarContactosGoogle(code, redirectUri) {
  fetch(`${ROOT_URL}/api/google/contacts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${localStorage.getItem("token")}`,
    },
    body: JSON.stringify({ code, redirect_uri: redirectUri }),
  })
    .then((res) => res.json())
    .then((data) => {
      if (data.contacts && Array.isArray(data.contacts)) {
        ocultarSpinner();
        window.location.href = `${FRONT_URL}/pages/misContactos.html`;
      } else {
        console.warn("Respuesta inválida del backend:", data);
        alert("No se encontraron contactos.");
        ocultarSpinner();
        window.location.href = `${FRONT_URL}/pages/iniciarSesion.html`;
      }
    })
    .catch((err) => {
      console.error("Error al obtener contactos:", err);
      alert("Error al obtener contactos");
    });
}

mostrarSpinner();
const urlParams = new URLSearchParams(window.location.search);
const code = urlParams.get("code");
const intentoLogin = esIntentoLogin(urlParams);

if (intentoLogin) {
  const titulo = document.getElementById("googleTitulo");
  const subtitulo = document.getElementById("googleSubtitulo");
  if (titulo) titulo.textContent = "Iniciando sesión con Google...";
  if (subtitulo) subtitulo.textContent = "Verificando tu cuenta";
}

if (code) {
  const redirect_uri = `${FRONT_URL}/pages/googleCallback.html`;
  if (intentoLogin) {
    procesarLoginGoogle(code, redirect_uri);
  } else {
    procesarContactosGoogle(code, redirect_uri);
  }
} else {
  if (intentoLogin) {
    volverConErrorLogin("Autorización de Google cancelada o fallida.");
  } else {
    alert("Autorización cancelada o fallida");
  }
}
