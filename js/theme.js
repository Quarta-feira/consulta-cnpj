(function exposeThemeTools(root, factory) {
  const tools = factory();
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.ThemeTools = tools;
}(globalThis, function createThemeToolsModule() {
  "use strict";

  const storageKey = "consulta-cnpj-theme";

  function readPreference(storage) {
    try {
      const preference = storage.getItem(storageKey);
      return preference === "dark" || preference === "light" ? preference : null;
    } catch {
      return null;
    }
  }

  function savePreference(storage, theme) {
    try {
      storage.setItem(storageKey, theme);
    } catch {
      return false;
    }
    return true;
  }

  function resolveTheme(preference, systemUsesDark) {
    if (preference === "dark" || preference === "light") return preference;
    return systemUsesDark ? "dark" : "light";
  }

  function updateToggle(button, theme) {
    const usesDark = theme === "dark";
    button.setAttribute("aria-pressed", String(usesDark));
    const icon = button.querySelector?.(".theme-icon");
    const label = button.querySelector?.(".theme-label");
    if (icon && label) {
      icon.textContent = usesDark ? "☀" : "☾";
      label.textContent = usesDark ? "Tema claro" : "Tema escuro";
      return;
    }
    button.textContent = usesDark ? "☀ Tema claro" : "☾ Tema escuro";
  }

  function applyTheme(controller, theme) {
    controller.documentRef.documentElement.dataset.theme = theme;
    updateToggle(controller.button, theme);
  }

  function applyResolvedTheme(controller) {
    const theme = resolveTheme(controller.preference, controller.mediaQuery.matches);
    applyTheme(controller, theme);
  }

  function toggleTheme(controller) {
    const current = controller.documentRef.documentElement.dataset.theme;
    controller.preference = current === "dark" ? "light" : "dark";
    savePreference(controller.storage, controller.preference);
    applyTheme(controller, controller.preference);
  }

  function initializeController(controller) {
    applyResolvedTheme(controller);
    controller.button.addEventListener("click", () => toggleTheme(controller));
    controller.mediaQuery.addEventListener?.("change", () => {
      if (!controller.preference) applyResolvedTheme(controller);
    });
    return { toggle: () => toggleTheme(controller) };
  }

  /** Controla o tema sem backend. Exemplo: createThemeController(dependencies).initialize(). */
  function createThemeController(dependencies) {
    const controller = {
      ...dependencies,
      button: dependencies.documentRef.getElementById("themeToggle"),
      preference: readPreference(dependencies.storage)
    };
    return { initialize: () => initializeController(controller) };
  }

  return { createThemeController, resolveTheme };
}));
