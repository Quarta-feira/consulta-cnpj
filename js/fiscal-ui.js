(function (root) {
  "use strict";
  /** @typedef {import('./fiscal-catalog.js').FiscalBase} FiscalBase */
  /** @typedef {{documentRef: Document, catalog: FiscalBase[], convert: (input:string, rate:string, direction:string)=>string, copy: (text:string)=>Promise<void>, currentYear?: number}} FiscalDependencies */
  /** @typedef {{base: FiscalBase, year: number, value: string, reference: string, source: string, manual: boolean}} FiscalSelection */
  /** @param {FiscalDependencies} deps @param {string} id @returns {HTMLElement} */
  const fiscalElement = (deps, id) => deps.documentRef.getElementById(id);
  /** @param {FiscalDependencies} deps @param {string} id @returns {string} */
  const fiscalValue = (deps, id) =>
    /** @type {HTMLInputElement | HTMLSelectElement} */ (
      fiscalElement(deps, id)
    ).value;

  /** @param {FiscalDependencies} deps @returns {FiscalSelection} */
  function fiscalSelection(deps) {
    const base = deps.catalog.find(
      (item) => item.id === fiscalValue(deps, "fiscalBase"),
    );
    const year = Number(fiscalValue(deps, "fiscalYear"));
    const rate = base.rates.find((item) => item.year === year);
    return {
      base,
      year,
      manual: !rate,
      value: rate?.value ?? fiscalValue(deps, "manualRate"),
      reference: rate?.reference ?? fiscalValue(deps, "manualReference").trim(),
      source: rate?.source ?? "",
    };
  }
  /** @param {FiscalDependencies} deps @param {string} url @param {string} label @returns {HTMLAnchorElement} */
  function fiscalSourceLink(deps, url, label) {
    const link = deps.documentRef.createElement("a");
    link.href = url;
    link.textContent = label;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }
  /** @param {FiscalDependencies} deps @param {FiscalBase} base @param {number} year @returns {HTMLElement} */
  function fiscalCatalogCard(deps, base, year) {
    const rate = base.rates.find((item) => item.year === year);
    const card = deps.documentRef.createElement("article");
    card.className = "catalog-item";
    appendFiscalFacts(deps, card, [
      ["span", base.scope],
      ["h3", base.symbol],
      ["p", base.location],
      ["strong", rate ? `R$ ${rate.value}` : "Cotação manual"],
      ["p", `Exercício ${year}`],
    ]);
    card.appendChild(fiscalCatalogSource(deps, base, year));
    return card;
  }
  /** @param {FiscalDependencies} deps @param {HTMLElement} card @param {string[][]} facts @returns {void} */
  function appendFiscalFacts(deps, card, facts) {
    for (const [tag, text] of facts) {
      const element = deps.documentRef.createElement(tag);
      element.textContent = text;
      if (tag === "span") element.className = "scope-label";
      card.appendChild(element);
    }
  }
  /** @param {FiscalDependencies} deps @param {FiscalBase} base @param {number} year @returns {HTMLElement} */
  function fiscalCatalogSource(deps, base, year) {
    const rate = base.rates.find((item) => item.year === year);
    if (rate?.source)
      return fiscalSourceLink(deps, rate.source, "Consultar fonte ↗");
    const label = deps.documentRef.createElement("span");
    label.className = "field-hint";
    label.textContent = rate
      ? rate.reference
      : "Sem valor cadastrado para este exercício";
    return label;
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function renderFiscalReference(deps) {
    const selected = fiscalSelection(deps);
    fiscalElement(deps, "rateLocation").textContent = selected.base.location;
    fiscalElement(deps, "rateYear").textContent = String(selected.year);
    fiscalElement(deps, "rateValue").textContent = selected.manual
      ? "Informado manualmente"
      : `R$ ${selected.value}`;
    const reference = fiscalElement(deps, "rateReference");
    if (selected.source) {
      reference.textContent = "";
      reference.replaceChildren(
        fiscalSourceLink(deps, selected.source, selected.reference),
      );
    } else {
      reference.replaceChildren();
      reference.textContent = selected.manual
        ? "Sem cotação oficial cadastrada para este exercício."
        : selected.reference;
    }
    configureFiscalFields(deps, selected);
  }
  /** @param {FiscalDependencies} deps @param {FiscalSelection} selected @returns {void} */
  function configureFiscalFields(deps, selected) {
    fiscalElement(deps, "manualFields").hidden = !selected.manual;
    fiscalElement(deps, "manualNotice").textContent =
      `Sem valor cadastrado para ${selected.base.symbol} em ${selected.year}. Informe a cotação e sua referência. O resultado será identificado como manual.`;
    fiscalElement(deps, "amountLabel").textContent =
      fiscalValue(deps, "fiscalDirection") === "to-real"
        ? "Quantidade de unidades"
        : "Valor em reais";
    fiscalElement(deps, "fiscalCatalog").replaceChildren(
      ...deps.catalog
        .filter((base) => base.id !== "custom")
        .map((base) => fiscalCatalogCard(deps, base, selected.year)),
    );
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function clearFiscalResult(deps) {
    fiscalElement(deps, "fiscalResult").textContent = "—";
    fiscalElement(deps, "fiscalFormula").textContent =
      "Valores alterados. Calcule para atualizar o resultado.";
    fiscalElement(deps, "copyCalculation").disabled = true;
    fiscalElement(deps, "copyFeedback").textContent = "";
    fiscalElement(deps, "fiscalError").textContent = "";
  }
  /** @param {FiscalDependencies} deps @param {FiscalSelection} selected @returns {void} */
  function showFiscalConversion(deps, selected) {
    const amount = fiscalValue(deps, "fiscalAmount");
    const direction = fiscalValue(deps, "fiscalDirection");
    const result = deps.convert(amount, selected.value, direction);
    const label =
      selected.base.id === "custom" ? "unidades" : selected.base.symbol;
    fiscalElement(deps, "fiscalResult").textContent =
      direction === "to-real" ? `R$ ${result}` : `${result} ${label}`;
    fiscalElement(deps, "fiscalFormula").textContent =
      `${amount} ${direction === "to-real" ? "×" : "÷"} ${selected.value} • ${label} • ${selected.year}${selected.manual ? " • Cotação manual" : ""}`;
    fiscalElement(deps, "rateValue").textContent =
      `R$ ${selected.value}${selected.manual ? " • manual" : ""}`;
    if (selected.manual)
      fiscalElement(deps, "rateReference").textContent = selected.reference;
    fiscalElement(deps, "copyCalculation").disabled = false;
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function calculateFiscalForm(deps) {
    clearFiscalResult(deps);
    try {
      const selected = fiscalSelection(deps);
      if (selected.manual && !selected.reference)
        throw new Error(
          "Referência vazia. Informe a origem da cotação manual.",
        );
      showFiscalConversion(deps, selected);
    } catch (error) {
      fiscalElement(deps, "fiscalError").textContent = error.message;
      fiscalElement(deps, "fiscalFormula").textContent =
        "Revise os campos para calcular.";
    }
  }
  /** @param {FiscalDependencies} deps @returns {Promise<void>} */
  async function copyFiscalResult(deps) {
    if (fiscalElement(deps, "copyCalculation").disabled) return;
    try {
      await deps.copy(fiscalCopyText(deps));
      fiscalElement(deps, "copyFeedback").textContent = "Cálculo copiado.";
    } catch {
      fiscalElement(deps, "copyFeedback").textContent =
        "O navegador bloqueou a cópia. Selecione e copie o resultado acima.";
    }
  }
  /** @param {FiscalDependencies} deps @returns {string} */
  function fiscalCopyText(deps) {
    return ["fiscalResult", "fiscalFormula", "rateLocation", "rateReference"]
      .map((id) => fiscalElement(deps, id).textContent)
      .concat(fiscalSelection(deps).source)
      .join("\n");
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function bindFiscalEvents(deps) {
    fiscalElement(deps, "fiscalForm").addEventListener("submit", (event) => {
      event.preventDefault();
      calculateFiscalForm(deps);
    });
    fiscalElement(deps, "fiscalForm").addEventListener("input", () =>
      clearFiscalResult(deps),
    );
    bindFiscalSelection(deps);
    fiscalElement(deps, "copyCalculation").addEventListener("click", () =>
      copyFiscalResult(deps),
    );
  }
  /** @param {FiscalBase} base @param {number} todayYear @returns {number} */
  function defaultFiscalYear(base, todayYear) {
    const baseYears = base.rates
      .map((rate) => rate.year)
      .sort((left, right) => right - left);
    if (baseYears.includes(todayYear)) return todayYear;
    return baseYears[0] ?? todayYear;
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function populateFiscalYears(deps) {
    const selectedYear = fiscalValue(deps, "fiscalYear");
    const todayYear = deps.currentYear ?? new Date().getFullYear();
    const years = new Set([todayYear]);
    deps.catalog.forEach((base) =>
      base.rates.forEach((rate) => years.add(rate.year)),
    );
    const options = [...years]
      .sort((left, right) => right - left)
      .map((year) => {
        const option = deps.documentRef.createElement("option");
        option.value = String(year);
        option.textContent = String(year);
        return option;
      });
    const base =
      deps.catalog.find((item) => item.id === fiscalValue(deps, "fiscalBase")) ??
      deps.catalog[0];
    fiscalElement(deps, "fiscalYear").replaceChildren(...options);
    fiscalElement(deps, "fiscalYear").value =
      selectedYear && years.has(Number(selectedYear))
        ? selectedYear
        : String(defaultFiscalYear(base, todayYear));
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function bindFiscalSelection(deps) {
    for (const id of ["fiscalBase", "fiscalYear", "fiscalDirection"]) {
      fiscalElement(deps, id).addEventListener("change", () => {
        clearFiscalResult(deps);
        if (id !== "fiscalDirection")
          fiscalElement(deps, "manualRate").value = "";
        renderFiscalReference(deps);
      });
    }
  }
  /** Inicializa a calculadora com dependências injetadas. Exemplo: initializeFiscalUi(dependencies).
   * @param {FiscalDependencies} deps @returns {void} */
  function initializeFiscalUi(deps) {
    const selectedBase = fiscalValue(deps, "fiscalBase");
    const options = deps.catalog.map((base) => {
      const option = deps.documentRef.createElement("option");
      option.value = base.id;
      option.textContent = `${base.symbol} · ${base.location}`;
      return option;
    });
    fiscalElement(deps, "fiscalBase").replaceChildren(...options);
    fiscalElement(deps, "fiscalBase").value = deps.catalog.some(
      (base) => base.id === selectedBase,
    )
      ? selectedBase
      : deps.catalog[0].id;
    populateFiscalYears(deps);
    bindFiscalEvents(deps);
    renderFiscalReference(deps);
    calculateFiscalForm(deps);
  }
  const api = { initializeFiscalUi };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FiscalUi = api;
})(globalThis);
