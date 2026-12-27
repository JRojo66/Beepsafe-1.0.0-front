const googleLandingBtn = document.getElementById("googleLandingBtn");
if (googleLandingBtn) {
  googleLandingBtn.addEventListener("click", () => {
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
