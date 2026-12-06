(function () {
  function caja() {
    var nodo = document.getElementById("erroresPagina");
    if (!nodo) {
      nodo = document.createElement("div");
      nodo.id = "erroresPagina";
      nodo.style.cssText =
        "position:fixed;left:6px;right:6px;top:6px;z-index:99999;padding:8px;" +
        "border:1px solid #ff4d4d;border-radius:8px;background:#2a0000;color:#ffd7d7;" +
        "font:11px monospace;white-space:pre-wrap;max-height:40vh;overflow:auto;";
      if (document.body) document.body.appendChild(nodo);
    }
    return nodo;
  }

  function agrega(texto) {
    try {
      var nodo = caja();
      nodo.textContent += texto + "\n";
    } catch (e) {}
  }

  window.addEventListener("error", function (evento) {
    var origen = evento && evento.filename ? " (" + evento.filename + ":" + evento.lineno + ")" : "";
    agrega("ERROR: " + (evento && evento.message ? evento.message : "desconocido") + origen);
  });

  window.addEventListener("unhandledrejection", function (evento) {
    var motivo = evento && evento.reason;
    agrega("PROMESA: " + (motivo && motivo.message ? motivo.message : String(motivo)));
  });
// Panel de estado de la pantalla de inicio (solo si la pagina lo define)
  setInterval(function () {
    var datos = window.__diagInicio;
    if (!datos) return;
    var nodo = document.getElementById("estadoInicio");
    if (!nodo) {
      nodo = document.createElement("div");
      nodo.id = "estadoInicio";
      nodo.style.cssText =
        "position:fixed;left:6px;right:6px;bottom:6px;z-index:99999;padding:6px 8px;" +
        "border:1px solid #00b3ff;border-radius:8px;background:#000;color:#00ff88;" +
        "font:10px monospace;white-space:pre-wrap;";
      if (document.body) document.body.appendChild(nodo);
    }
    nodo.textContent =
        "email: " + String(datos.email) +
        " | act: " + String(datos.actividades) +
        " | carga: " + String(datos.cargaCompleta) +
        " | estado: " + String(datos.estado) +
        " | total: " + String(datos.total) +
        " | rest: " + String(datos.restantes) +
        " | transc: " + String(datos.transcurrido) +
        " | texto: " + String(datos.texto) +
        " | err: " + String(datos.error);
  }, 1000);
})();