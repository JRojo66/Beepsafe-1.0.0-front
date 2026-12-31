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

  
  