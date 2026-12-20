// Worker de Cloudflare que publica la API del back bajo beepsafe.com.ar.
//
// Ruta configurada en Cloudflare: beepsafe.com.ar/api/*
// Así el front y la API quedan en el MISMO origen y el navegador no aplica CORS.
//
// El host del back se puede cambiar sin tocar este archivo con la variable de
// entorno BACK_ORIGIN (Settings -> Variables del Worker).

const BACK_POR_DEFECTO = "https://beepsafe-1-0-0-back.onrender.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return new Response("No encontrado", { status: 404 });
    }

    const back = (env && env.BACK_ORIGIN) || BACK_POR_DEFECTO;
    const destino = back.replace(/\/$/, "") + url.pathname + url.search;

    const headers = new Headers(request.headers);
    headers.delete("host");

    return fetch(destino, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
    });
  },
};
