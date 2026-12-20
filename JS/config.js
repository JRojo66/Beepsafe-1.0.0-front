const isLocalhost = location.hostname === "localhost";

// En beepsafe.com.ar la API se sirve bajo el mismo dominio a través de un
// Worker de Cloudflare que reenvía /api/* al back de Render: el navegador ve
// un único origen y no hace falta CORS.
const esDominioPropio = /(^|\.)beepsafe\.com\.ar$/i.test(location.hostname);

const ROOT_URL = isLocalhost
  ? "http://localhost:8080"
  : esDominioPropio
    ? ""
    : "https://beepsafe-1-0-0-back.onrender.com";

const FRONT_URL = isLocalhost
  ? `http://${location.hostname}:${location.port}`
  : esDominioPropio
    ? "https://beepsafe.com.ar"
    : "https://jrojo66.github.io/Beepsafe-1.0.0-front";

const GOOGLE_CLIENT_ID = "535159863210-aq1il4k0d3tj3rqv9oovt9l683foqrso.apps.googleusercontent.com";
