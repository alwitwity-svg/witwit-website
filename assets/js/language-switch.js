(function () {
  var currentLanguage = document.documentElement.lang;
  var currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
  var isHomePage = ["/", "/index.html", "/en", "/en/index.html"].includes(currentPath);

  try {
    var savedLanguage = localStorage.getItem("site-language");
    if (isHomePage && (savedLanguage === "ar" || savedLanguage === "en") && savedLanguage !== currentLanguage) {
      window.location.replace(savedLanguage === "en" ? "/en/index.html" : "/index.html");
      return;
    }
  } catch (error) {
    console.warn("Could not read the saved language preference.", error);
  }

  document.addEventListener("click", function (event) {
    if (!(event.target instanceof Element)) return;
    var switchLink = event.target.closest("[data-language-switch]");
    if (!switchLink) return;

    var language = switchLink.getAttribute("data-language-switch");
    if (language !== "ar" && language !== "en") return;

    try {
      localStorage.setItem("site-language", language);
    } catch (error) {
      console.warn("Could not save the language preference.", error);
    }
  });
})();
