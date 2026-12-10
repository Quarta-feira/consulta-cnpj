(function exposeCollapsibleTools(root, factory) {
  const tools = factory();
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.CollapsibleTools = tools;
}(globalThis, function createCollapsibleTools() {
  "use strict";

  /** Controla uma seção recolhível. Exemplo: createCollapsibleController(button, body).initialize(). */
  function createCollapsibleController(button, body, options = {}) {
    const expandedLabel = options.expandedLabel || "Recolher";
    const collapsedLabel = options.collapsedLabel || "Expandir";
    let expanded = options.initialExpanded !== false;

    function setExpanded(nextExpanded) {
      expanded = Boolean(nextExpanded);
      body.hidden = !expanded;
      button.setAttribute("aria-expanded", String(expanded));
      button.textContent = expanded ? expandedLabel : collapsedLabel;
    }

    function toggle() {
      setExpanded(!expanded);
      return expanded;
    }

    function initialize() {
      button.addEventListener("click", toggle);
      setExpanded(expanded);
      return controller;
    }

    const controller = { initialize, setExpanded, toggle };
    return controller;
  }

  return { createCollapsibleController };
}));
