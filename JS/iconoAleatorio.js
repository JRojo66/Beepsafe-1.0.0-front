(function () {
  const CLAVE = "beepsafe_icono_aleatorio";
  const ICONOS = [
    ["deportes/aladelta_m.png", "deportes/aladelta_f.png"],
    ["deportes/bodyboard_m.png", "deportes/bodyboard_f.png"],
    ["deportes/buceo_m.png", "deportes/buceo_f.png"],
    ["deportes/canotaje_m.png", "deportes/canotaje_f.png"],
    ["deportes/carrera_de_montana_m.png", "deportes/carrera_de_montana_f.png"],
    ["deportes/ciclismo_m.png", "deportes/ciclismo_f.png"],
    ["deportes/escalada_m.png", "deportes/escalada_f.png"],
    ["deportes/hiking_m.png", "deportes/hiking_f.png"],
    ["deportes/jetski_m.png", "deportes/jetski_f.png"],
    ["deportes/kayak_m.png", "deportes/kayak_f.png"],
    ["deportes/kite_m.png", "deportes/kite_f.png"],
    ["deportes/montanismo_m.png", "deportes/montanismo_f.png"],
    ["deportes/mountain_bike_m.png", "deportes/mountain_bike_f.png"],
    ["deportes/natacion_aguas_abiertas_m.png", "deportes/natacion_aguas_abiertas_f.png"],
    ["deportes/paracaidismo_m.png", "deportes/paracaidismo_f.png"],
    ["deportes/parapente_m.png", "deportes/parapente_f.png"],
    ["deportes/pesca_m.png", "deportes/pesca_f.png"],
    ["deportes/rafting_m.png", "deportes/rafting_f.png"],
    ["deportes/running_m.png", "deportes/running_f.png"],
    ["deportes/ski_m.png", "deportes/ski_f.png"],
    ["deportes/snowboard_m.png", "deportes/snowboard_f.png"],
    ["deportes/surf_m.png", "deportes/surf_f.png"],
    ["deportes/treking_m.png", "deportes/treking_f.png"],
    ["deportes/vela_m.png", "deportes/vela_f.png"],
    ["deportes/windfoil_m.png", "deportes/windfoil_f.png"],
    ["deportes/windsurf_m.png", "deportes/windsurf_f.png"],
    ["deportes/wingfoil_m.png", "deportes/wingfoil_f.png"],
  ];

  function esFemenino(sexo) {
    const valor = String(sexo || "").trim().toLowerCase();
    return valor === "f" || valor === "femenino" || valor === "mujer";
  }

  function leerIndice() {
    try {
      const crudo = localStorage.getItem(CLAVE);
      if (crudo === null || crudo === "") return null;
      const indice = Number(crudo);
      if (
        Number.isInteger(indice) &&
        indice >= 0 &&
        indice < ICONOS.length
      ) {
        return indice;
      }
    } catch (err) {
      // localStorage no disponible
    }
    return null;
  }

  function guardarIndice(indice) {
    try {
      localStorage.setItem(CLAVE, String(indice));
    } catch (err) {
      // localStorage no disponible
    }
  }

  function elegir(sexo) {
    let indice = leerIndice();
    if (indice === null) {
      indice = Math.floor(Math.random() * ICONOS.length);
      guardarIndice(indice);
    }
    const par = ICONOS[indice] || ICONOS[0];
    return esFemenino(sexo) ? par[1] : par[0];
  }

  function variante(ruta, sexo) {
    for (const par of ICONOS) {
      if (par[0] === ruta) return esFemenino(sexo) ? par[1] : par[0];
      if (par[1] === ruta) return esFemenino(sexo) ? par[1] : par[0];
    }
    return ruta;
  }

  window.iconoDeporteCompartido = {
    elegir,
    variante,
    imagenes: ICONOS,
  };
})();
