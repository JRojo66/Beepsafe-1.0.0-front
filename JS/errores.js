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
      var boton = document.createElement("button");
      boton.type = "button";
      boton.textContent = "Copiar";
      boton.style.cssText =
        "display:block;margin:0 0 4px;padding:4px 10px;border:0;border-radius:999px;" +
        "background:#00b3ff;color:#0c243c;font:bold 10px monospace;";
      boton.addEventListener("click", function () {
        var copiar = function (texto) {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            return navigator.clipboard.writeText(texto);
          }
          var area = document.createElement("textarea");
          area.value = texto;
          document.body.appendChild(area);
          area.select();
          document.execCommand("copy");
          document.body.removeChild(area);
          return Promise.resolve();
        };
        copiar(nodo.textContent.replace("Copiar\n", "")).then(function () {
          boton.textContent = "Copiado";
          setTimeout(function () {
            boton.textContent = "Copiar";
          }, 1500);
        });
      });
      nodo.appendChild(boton);
      var textoNodo = document.createElement("span");
      nodo.appendChild(textoNodo);
    }
    var destino = nodo.querySelector("span") || nodo;
    destino.textContent =
      "email: " + String(datos.email) +
      " | actividades: " + String(datos.actividades) +
      " | cargaCompleta: " + String(datos.cargaCompleta) +
      " | estado: " + String(datos.estado) +
      " | error: " + String(datos.error);
  }, 1000);
})();