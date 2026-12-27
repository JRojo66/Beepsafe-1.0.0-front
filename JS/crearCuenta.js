// Muestra/oculta las contraseñas al hacer click en el ojito
function togglePassword(id, icon) {
  let input = document.getElementById(id);
  if (input.type === "password") {
    input.type = "text";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  } else {
    input.type = "password";
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  }
}

// Los ojitos se enlazan desde JS y no con onclick inline para permitir una
// CSP estricta (script-src 'self' bloquea los handlers en linea). El input que
// cada ojito controla viaja en data-password-for.
document.querySelectorAll(".ojo[data-password-for]").forEach((icon) => {
  icon.addEventListener("click", () => {
    togglePassword(icon.dataset.passwordFor, icon);
  });
});

// Validación de email
function isValidEmail(email) {
  // Expresión regular para validar un formato de email básico
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Chequeo previo (pre-flight) del teléfono: cuenta dígitos y nada más.
// NO valida formato ni arma un E.164, el prefijo y la forma canónica los
// decide el backend con su propia normalización y su regex /^\+\d{10,15}$/.
// Acá se manda el número tal cual lo tipeó el usuario.
function isValidLocalPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 11;
}

// Normaliza un teléfono al número nacional que espera este formulario: quita
// un `+` inicial (vía el filtro de dígitos), el código de país `54` y el
// prefijo móvil `9`. Es idéntica a `telefonoNacionalAr` de `../JS/whatsapp.js`,
// pero este script es clásico (no módulo) y no puede importarla.
function normalizarTelefonoNacional(valor) {
  let tel = String(valor || "").replace(/\D/g, "");
  if (tel.startsWith("54")) tel = tel.slice(2);
  if (tel.startsWith("9")) tel = tel.slice(1);
  return tel;
}

// Prefill desde el link de invitación (?phone=<nacional>). El parámetro puede
// llegar ya nacional o como E.164 crudo, así que se normaliza de forma
// defensiva. Si no viene o no queda un número nacional plausible, no se toca
// el campo y el formulario sigue igual. El valor es solo un borrador: el
// usuario lo confirma o edita, nunca se auto-envía.
(function prefillTelefonoDesdeQuery() {
  const telefono = normalizarTelefonoNacional(
    new URLSearchParams(window.location.search).get("phone")
  );
  if (!telefono || !isValidLocalPhone(telefono)) return;
  const phoneInput = document.getElementById("phone");
  // Only prefill an empty field: never clobber a browser-restored or autofilled
  // value the user (or the browser) already put there.
  if (phoneInput && !phoneInput.value.trim()) phoneInput.value = telefono;
})();

const form = document.getElementById("registroForm");
const checkboxTerminos = document.getElementById("aceptaTerminos");
const checkboxPrivacidad = document.getElementById("aceptaPrivacidad");
const botonRegistrar = document.getElementById("botonRegistrar");
const checkboxIconoMasculino = document.getElementById("iconoMasculino");
const checkboxIconoFemenino = document.getElementById("iconoFemenino");

const CLAVE_BORRADOR_REGISTRO = "beepsafe_borrador_registro";
const DURACION_BORRADOR_REGISTRO_MS = 10 * 60 * 1000;
const CAMPOS_BORRADOR_TEXTO = ["name", "email", "phone"];
const CAMPOS_BORRADOR_CHECKBOX = [
  "aceptaTerminos",
  "aceptaPrivacidad",
  "iconoMasculino",
  "iconoFemenino",
];

// Los dos checkboxes del ícono son excluyentes: marcar uno desmarca el otro.
function alternarIconoSexo(cambiado) {
  if (!checkboxIconoMasculino || !checkboxIconoFemenino) return;
  if (cambiado === checkboxIconoMasculino && checkboxIconoMasculino.checked) {
    checkboxIconoFemenino.checked = false;
  }
  if (cambiado === checkboxIconoFemenino && checkboxIconoFemenino.checked) {
    checkboxIconoMasculino.checked = false;
  }
}

for (const checkbox of [checkboxIconoMasculino, checkboxIconoFemenino]) {
  if (!checkbox) continue;
  checkbox.addEventListener("change", () => alternarIconoSexo(checkbox));
}

function obtenerLocalStorageRegistro() {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch (err) {
    return null;
  }
}

function guardarBorradorRegistro() {
  const storage = obtenerLocalStorageRegistro();
  if (!storage) return;
  const borrador = {
    guardadoEn: Date.now(),
  };
  for (const id of CAMPOS_BORRADOR_TEXTO) {
    const campo = document.getElementById(id);
    if (campo) borrador[id] = String(campo.value ?? "");
  }
  for (const id of CAMPOS_BORRADOR_CHECKBOX) {
    const campo = document.getElementById(id);
    if (campo) borrador[id] = Boolean(campo.checked);
  }
  try {
    storage.setItem(CLAVE_BORRADOR_REGISTRO, JSON.stringify(borrador));
  } catch (err) {
    // Si el almacenamiento está bloqueado o lleno, el formulario sigue funcionando.
  }
}

function limpiarBorradorRegistro() {
  const storage = obtenerLocalStorageRegistro();
  if (!storage) return;
  try {
    storage.removeItem(CLAVE_BORRADOR_REGISTRO);
  } catch (err) {
    // Nada que hacer si el navegador no permite borrar el borrador.
  }
}

function restaurarBorradorRegistro() {
  const storage = obtenerLocalStorageRegistro();
  if (!storage) return false;
  let raw = null;
  try {
    raw = storage.getItem(CLAVE_BORRADOR_REGISTRO);
  } catch (err) {
    return false;
  }
  if (!raw) return false;
  let borrador = null;
  try {
    borrador = JSON.parse(raw);
  } catch (err) {
    limpiarBorradorRegistro();
    return false;
  }
  const guardadoEn = borrador ? Number(borrador.guardadoEn) : NaN;
  if (
    !borrador ||
    typeof borrador !== "object" ||
    !Number.isFinite(guardadoEn) ||
    guardadoEn <= 0 ||
    Date.now() - guardadoEn > DURACION_BORRADOR_REGISTRO_MS
  ) {
    limpiarBorradorRegistro();
    return false;
  }
  if (
    Object.prototype.hasOwnProperty.call(borrador, "password") ||
    Object.prototype.hasOwnProperty.call(borrador, "password2")
  ) {
    delete borrador.password;
    delete borrador.password2;
    try {
      storage.setItem(CLAVE_BORRADOR_REGISTRO, JSON.stringify(borrador));
    } catch (err) {
      // Si no se puede reescribir, igual restauramos solo los campos permitidos.
    }
  }
  for (const id of CAMPOS_BORRADOR_TEXTO) {
    const campo = document.getElementById(id);
    if (campo && typeof borrador[id] === "string") {
      campo.value = borrador[id];
    }
  }
  for (const id of ["password", "password2"]) {
    const campo = document.getElementById(id);
    if (campo) campo.value = "";
  }
  for (const id of CAMPOS_BORRADOR_CHECKBOX) {
    const campo = document.getElementById(id);
    if (campo && Object.prototype.hasOwnProperty.call(borrador, id)) {
      campo.checked = Boolean(borrador[id]);
    }
  }
  if (
    checkboxIconoMasculino &&
    checkboxIconoFemenino &&
    checkboxIconoMasculino.checked &&
    checkboxIconoFemenino.checked
  ) {
    checkboxIconoFemenino.checked = false;
  }
  return true;
}

function actualizarEstadoBotonRegistrar() {
  if (!botonRegistrar) return;
  const aceptados = Boolean(
    checkboxTerminos &&
      checkboxTerminos.checked &&
      checkboxPrivacidad &&
      checkboxPrivacidad.checked
  );
  botonRegistrar.disabled = !aceptados;
  if (aceptados) {
    botonRegistrar.classList.remove("boton-deshabilitado");
  } else {
    botonRegistrar.classList.add("boton-deshabilitado");
  }
}

if (checkboxTerminos) {
  checkboxTerminos.addEventListener("change", actualizarEstadoBotonRegistrar);
}
if (checkboxPrivacidad) {
  checkboxPrivacidad.addEventListener("change", actualizarEstadoBotonRegistrar);
}

for (const id of [...CAMPOS_BORRADOR_TEXTO, ...CAMPOS_BORRADOR_CHECKBOX]) {
  const campo = document.getElementById(id);
  if (!campo) continue;
  campo.addEventListener("input", guardarBorradorRegistro);
  campo.addEventListener("change", guardarBorradorRegistro);
}

restaurarBorradorRegistro();
actualizarEstadoBotonRegistrar();

// Hace el POST del formulario
form.addEventListener("submit", function (event) {
  event.preventDefault(); // Evita el envío del formulario por defecto

  const name = document.getElementById("name").value;
  const phone = document.getElementById("phone").value;
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;
  const password2 = document.getElementById("password2").value;
  const terminosAceptados = Boolean(checkboxTerminos && checkboxTerminos.checked);
  const privacidadAceptada = Boolean(
    checkboxPrivacidad && checkboxPrivacidad.checked
  );
  const iconoSexo =
    (checkboxIconoMasculino && checkboxIconoMasculino.checked && "masculino") ||
    (checkboxIconoFemenino && checkboxIconoFemenino.checked && "femenino") ||
    "";

  let isValid = true;

  // Limpiar mensajes de error previos
  document.getElementById("nameError").textContent = "";
  document.getElementById("emailError").textContent = "";
  document.getElementById("phoneError").textContent = "";
  document.getElementById("passwordError").textContent = "";
  document.getElementById("password2Error").textContent = "";
  const terminosError = document.getElementById("terminosError");
  if (terminosError) terminosError.textContent = "";

  // Validar nombre
  if (!name.trim()) {
    document.getElementById("nameError").textContent =
      "Por favor, ingresa tu nombre.";
    isValid = false;
  }

  // Validar Email
  if (!email.trim()) {
    document.getElementById("emailError").textContent =
      "Por favor, ingresa tu email.";
    isValid = false;
  } else if (!isValidEmail(email)) {
    document.getElementById("emailError").textContent =
      "Por favor, ingresa un email válido.";
    isValid = false;
  }

  // Validar Teléfono
  if (!phone.trim()) {
    document.getElementById("phoneError").textContent =
      "Por favor, ingresa tu número de teléfono.";
    isValid = false;
  } else if (!isValidLocalPhone(phone)) {
    document.getElementById("phoneError").textContent =
      "Ingresá los 10 u 11 dígitos de tu número con código de área, sin el +54.";
    isValid = false;
  }

  // Validar Contraseña
  if (!password) {
    document.getElementById("passwordError").textContent =
      "Por favor, ingresa una contraseña.";
    isValid = false;
  } else if (password.length < 6) {
    document.getElementById("passwordError").textContent =
      "La contraseña debe tener al menos 6 caracteres.";
    isValid = false;
  }

  // Validar Repetir Contraseña
  if (password !== password2) {
    document.getElementById("password2Error").textContent =
      "Las contraseñas no coinciden.";
    isValid = false;
  }

  if (!terminosAceptados || !privacidadAceptada) {
    if (terminosError) {
      terminosError.textContent =
        "Debés aceptar los Términos y Condiciones y la Política de Privacidad.";
    }
    isValid = false;
  }

  if (isValid) {
    return fetch(`${ROOT_URL}/api/sessions/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: name,
        email: email,
        phone: phone,
        password: password,
        aceptaTerminos: true,
        ...(iconoSexo ? { iconoSexo: iconoSexo } : {}),
      }),
    })
      .then((response) => {
        if (!response.ok) {
          // El backend de registro responde { payload } en los 400 de validación
          // (nombre, email, teléfono, contraseña y duplicados) y { error } en el
          // 500. Si el body no viene en JSON no queremos que el error de parseo
          // tape el motivo real del rechazo, así que toleramos el parseo.
          return response
            .json()
            .catch((parseErr) => {
              console.warn(
                "No se pudo leer el error del servidor:",
                parseErr
              );
              return {};
            })
            .then((errData) => {
              const errorMessage =
                errData.payload ||
                errData.error ||
                "Algo salió mal, contacte al administrador."; // Obtener el mensaje del backend
              throw new Error(errorMessage);
            });
        }
        return response.json();
      })
      .then(() => {
        limpiarBorradorRegistro();
        window.location.href = "cuentaCreadaExitosamente.html";
      })
      .catch((error) => {
        console.error("CATCH EJECUTADO:", error);
        // Redirigir a la página de error y pasar el mensaje como parámetro en la URL
        window.location.href = `errorCrearCuenta.html?error=${encodeURIComponent(
          error.message
        )}`;
      });
  }
});

// Crear cuenta con Google: mismo OAuth que el login; si la cuenta es nueva el
// backend responde needsTerms y sigue por aceptarTerminosGoogle.html.
const googleSignupBtn = document.getElementById("googleSignupBtn");
if (googleSignupBtn) {
  googleSignupBtn.addEventListener("click", () => {
    try {
      localStorage.setItem("beepsafe_google_login", "1");
    } catch (err) {
      // Sin localStorage el state=login del callback alcanza igual.
    }
    const redirectUri = `${FRONT_URL}/pages/googleCallback.html`;
    const scope = "openid email profile";
    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${encodeURIComponent(
      GOOGLE_CLIENT_ID
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&scope=${encodeURIComponent(
      scope
    )}&access_type=online&prompt=select_account&state=login`;
    window.location.href = authUrl;
  });
}
