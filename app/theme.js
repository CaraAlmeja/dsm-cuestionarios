(() => {
  const key = "{{id}}-lab:theme";
  const root = document.documentElement;
  const media = window.matchMedia?.("(prefers-color-scheme: dark)");
  const valid = (value) => value === "light" || value === "dark";
  const preferred = () => (media?.matches ? "dark" : "light");
  function savedTheme() {
    try {
      const saved = localStorage.getItem(key);
      if (valid(saved)) return saved;
    } catch {}
    return null;
  }
  function apply(theme) {
    root.dataset.theme = theme;
    const dark = theme === "dark";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark ? "#161513" : "#faf9f6");
    const toggle = document.querySelector("#theme-toggle");
    if (!toggle) return;
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute(
      "aria-label",
      dark
        ? "Modo oscuro. Cambiar a modo claro"
        : "Modo claro. Cambiar a modo oscuro",
    );
    toggle.title = dark ? "Modo actual: Oscuro" : "Modo actual: Claro";
    toggle.querySelector(".theme-label").textContent = dark
      ? "Oscuro"
      : "Claro";
  }
  apply(savedTheme() ?? preferred());
  document.addEventListener("DOMContentLoaded", () => {
    apply(root.dataset.theme);
    document.querySelector("#theme-toggle").addEventListener("click", () => {
      const theme = root.dataset.theme === "dark" ? "light" : "dark";
      apply(theme);
      try {
        localStorage.setItem(key, theme);
      } catch {}
    });
  });
  media?.addEventListener?.("change", () => {
    if (!savedTheme()) apply(preferred());
  });
  window.addEventListener("storage", (event) => {
    if (event.key === key)
      apply(valid(event.newValue) ? event.newValue : preferred());
  });
})();
