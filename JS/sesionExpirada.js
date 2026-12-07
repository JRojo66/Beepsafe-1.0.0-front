(function () {
  var CLAVE = 'token';
  var LOGIN = 'iniciarSesion.html';

  function leerToken() {
    try {
      return localStorage.getItem(CLAVE) || '';
    } catch (e) {
      return '';
    }
  }

  function estaVencido(token) {
    try {
      var partes = token.split('.');
      if (partes.length < 2) return true;
      var base = partes[1].replace(/-/g, '+').replace(/_/g, '/');
      var datos = JSON.parse(atob(base));
      if (!datos || !datos.exp) return false;
      return Date.now() >= datos.exp * 1000;
    } catch (e) {
      return true;
    }
  }

  var redirigiendo = false;

  function redirigir() {
    if (redirigiendo) return;
    redirigiendo = true;
    try {
      localStorage.removeItem(CLAVE);
    } catch (e) {}
    window.location.replace(LOGIN);
  }

  function revisar() {
    var token = leerToken();
    if (!token || estaVencido(token)) redirigir();
  }

  revisar();
  if (redirigiendo) return;

  var fetchOriginal = window.fetch;
  if (typeof fetchOriginal === 'function') {
    window.fetch = function () {
      return fetchOriginal.apply(this, arguments).then(function (respuesta) {
        if (respuesta && respuesta.status === 401) redirigir();
        return respuesta;
      });
    };
  }

  setInterval(revisar, 60000);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') revisar();
  });
})();
