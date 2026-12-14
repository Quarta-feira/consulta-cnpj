(function (root) {
  "use strict";
  /** @typedef {import('./fiscal-catalog.js').FiscalBase} FiscalBase */
  /** @typedef {{documentRef: Document, catalog: FiscalBase[], convert: (input:string, rate:string, direction:string)=>string, copy: (text:string)=>Promise<void>, currentYear?: number, storage?: Pick<Storage, "getItem" | "setItem">}} FiscalDependencies */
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
  /** @param {FiscalBase} base @returns {string} */
  function fiscalLocality(base) {
    return base.state ? `${base.location} (${base.state})` : base.location;
  }
  /** @param {FiscalDependencies} deps @param {FiscalBase} base @returns {HTMLButtonElement} */
  function fiscalBaseButton(deps, base) {
    const button = deps.documentRef.createElement("button");
    button.type = "button";
    button.className = "button secondary catalog-choice";
    button.disabled = base.id === fiscalValue(deps, "fiscalBase");
    button.textContent = button.disabled ? "Selecionada" : "Usar unidade";
    button.setAttribute(
      "aria-label",
      `${button.textContent} · ${base.symbol} · ${fiscalLocality(base)}`,
    );
    button.addEventListener("click", () => {
      fiscalElement(deps, "fiscalBase").value = base.id;
      changeFiscalUnit(deps);
      const manual = !fiscalElement(deps, "manualFields").hidden;
      fiscalElement(deps, manual ? "manualRate" : "fiscalAmount").focus();
    });
    return button;
  }
  /** @param {FiscalDependencies} deps @param {FiscalBase} base @param {number} year @returns {HTMLElement} */
  function fiscalCatalogCard(deps, base, year) {
    const rate = base.rates.find((item) => item.year === year);
    const card = deps.documentRef.createElement("article");
    card.className = "catalog-item";
    appendFiscalFacts(deps, card, [
      ["span", `${base.state} · ${base.scope}`],
      ["h3", base.symbol],
      ["p", base.location],
      ["strong", rate ? `R$ ${rate.value}` : "Cotação manual"],
      ["p", `Exercício ${year}`],
    ]);
    card.appendChild(fiscalCatalogSource(deps, base, rate));
    card.appendChild(fiscalBaseButton(deps, base));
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
  /** @param {FiscalDependencies} deps @param {FiscalBase} base @param {FiscalBase["rates"][number] | undefined} rate @returns {HTMLElement} */
  function fiscalCatalogSource(deps, base, rate) {
    if (rate?.source) {
      const link = fiscalSourceLink(deps, rate.source, "Consultar fonte ↗");
      link.setAttribute(
        "aria-label",
        `Consultar fonte de ${fiscalLocality(base)} em ${rate.year}`,
      );
      return link;
    }
    const label = deps.documentRef.createElement("span");
    label.className = "field-hint";
    label.textContent =
      rate?.reference ?? "Sem valor cadastrado para este exercício";
    return label;
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function renderFiscalReference(deps) {
    const selected = fiscalSelection(deps);
    fiscalElement(deps, "rateLocation").textContent = fiscalLocality(
      selected.base,
    );
    fiscalElement(deps, "rateYear").textContent = String(selected.year);
    configureFiscalFields(deps, selected);
    if (selected.manual) {
      clearManualSummary(deps);
      return;
    }
    fiscalElement(deps, "rateValue").textContent = `R$ ${selected.value}`;
    const reference = fiscalElement(deps, "rateReference");
    if (selected.source) {
      reference.textContent = "";
      reference.replaceChildren(
        fiscalSourceLink(deps, selected.source, selected.reference),
      );
    } else {
      reference.replaceChildren();
      reference.textContent = selected.reference;
    }
  }
  /** @param {FiscalDependencies} deps @param {FiscalSelection} selected @returns {void} */
  function configureFiscalFields(deps, selected) {
    fiscalElement(deps, "manualFields").hidden = !selected.manual;
    const reason = `Sem valor cadastrado para ${selected.base.symbol} em ${selected.year}.`;
    fiscalElement(deps, "manualNotice").textContent =
      `${reason} Informe a cotação e sua referência. O resultado será identificado como manual.`;
    fiscalElement(deps, "amountLabel").textContent =
      fiscalValue(deps, "fiscalDirection") === "to-real"
        ? "Quantidade de unidades"
        : "Valor em reais";
    fiscalElement(deps, "fiscalCatalog").replaceChildren(
      ...visibleFiscalBases(deps)
        .filter((base) => base.id !== "custom")
        .map((base) => fiscalCatalogCard(deps, base, selected.year)),
    );
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function clearManualSummary(deps) {
    fiscalElement(deps, "rateValue").textContent = "Informado manualmente";
    fiscalElement(deps, "rateReference").textContent =
      "Sem cotação oficial cadastrada para este exercício.";
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function clearFiscalResult(deps) {
    if (!fiscalElement(deps, "manualFields").hidden) clearManualSummary(deps);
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
      .filter(Boolean)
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
  /** @type {Record<string, string>} */
  const stateNames = {
    AL: "Alagoas",
    AM: "Amazonas",
    CE: "Ceará",
    ES: "Espírito Santo",
    MG: "Minas Gerais",
    PI: "Piauí",
    RJ: "Rio de Janeiro",
    RS: "Rio Grande do Sul",
    SC: "Santa Catarina",
    SP: "São Paulo",
  };
  /** @param {FiscalDependencies} deps @param {string} value @param {string} label @returns {HTMLOptionElement} */
  function fiscalOption(deps, value, label) {
    const option = deps.documentRef.createElement("option");
    option.value = value;
    option.textContent = label;
    return option;
  }
  /** @param {FiscalDependencies} deps @param {string} fallback @param {string} [state] @returns {void} */
  function populateFiscalStates(deps, fallback, state) {
    const states = new Set(
      deps.catalog.map((base) => base.state).filter(Boolean),
    );
    const options = [...states]
      .sort()
      .map((uf) =>
        fiscalOption(
          deps,
          uf,
          stateNames[uf] ? `${uf} · ${stateNames[uf]}` : uf,
        ),
      );
    const select = fiscalElement(deps, "fiscalState");
    select.replaceChildren(
      fiscalOption(deps, "", "Todos os estados"),
      ...options,
    );
    select.value = state === "" || states.has(state) ? state : fallback;
  }
  /** @param {FiscalDependencies} deps @returns {FiscalBase[]} */
  function visibleFiscalBases(deps) {
    const state = fiscalValue(deps, "fiscalState");
    return deps.catalog
      .filter((base) => !state || !base.state || base.state === state)
      .sort(
        (left, right) =>
          (left.state || "ZZ").localeCompare(right.state || "ZZ") ||
          left.scope.localeCompare(right.scope) ||
          left.location.localeCompare(right.location, "pt-BR"),
      );
  }
  /** @param {FiscalDependencies} deps @param {string} selected @returns {void} */
  function populateFiscalBases(deps, selected) {
    const bases = visibleFiscalBases(deps);
    const options = bases.map((base) => {
      const label = base.state
        ? `${base.symbol} · ${fiscalLocality(base)}`
        : base.symbol;
      return fiscalOption(deps, base.id, label);
    });
    const select = fiscalElement(deps, "fiscalBase");
    select.replaceChildren(...options);
    select.value = bases.some((base) => base.id === selected)
      ? selected
      : bases[0].id;
  }
  /** @param {FiscalDependencies} deps @param {FiscalBase} base @param {number} current @returns {HTMLOptionElement[]} */
  function fiscalYearOptions(deps, base, current) {
    const years = new Set([current]);
    deps.catalog.forEach((item) =>
      item.rates.forEach((rate) => years.add(rate.year)),
    );
    const available = new Set(base.rates.map((rate) => rate.year));
    return [...years]
      .sort((a, b) => b - a)
      .map((year) =>
        fiscalOption(
          deps,
          String(year),
          available.has(year) ? String(year) : `${year} · manual`,
        ),
      );
  }
  /** @param {FiscalDependencies} deps @param {string} [selected] @returns {void} */
  function populateFiscalYears(
    deps,
    selected = fiscalValue(deps, "fiscalYear"),
  ) {
    const current = deps.currentYear ?? new Date().getFullYear();
    if (selected === "current") selected = String(current);
    const base = deps.catalog.find(
      (item) => item.id === fiscalValue(deps, "fiscalBase"),
    );
    const options = fiscalYearOptions(deps, base, current);
    const select = fiscalElement(deps, "fiscalYear");
    select.replaceChildren(...options);
    select.value = options.some((option) => option.value === selected)
      ? selected
      : String(defaultFiscalYear(base, current));
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function changeFiscalUnit(deps) {
    populateFiscalYears(deps);
    changeFiscalYear(deps);
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function changeFiscalYear(deps) {
    clearFiscalResult(deps);
    fiscalElement(deps, "manualRate").value = "";
    fiscalElement(deps, "manualReference").value = "";
    renderFiscalReference(deps);
    saveFiscalPreferences(deps);
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function bindFiscalSelection(deps) {
    fiscalElement(deps, "fiscalState").addEventListener("change", () => {
      const selected = fiscalValue(deps, "fiscalBase");
      populateFiscalBases(deps, selected === "custom" ? "" : selected);
      changeFiscalUnit(deps);
    });
    fiscalElement(deps, "fiscalBase").addEventListener("change", () =>
      changeFiscalUnit(deps),
    );
    fiscalElement(deps, "fiscalYear").addEventListener("change", () =>
      changeFiscalYear(deps),
    );
    fiscalElement(deps, "fiscalDirection").addEventListener("change", () => {
      clearFiscalResult(deps);
      renderFiscalReference(deps);
      saveFiscalPreferences(deps);
    });
  }
  const fiscalPreferenceKey = "consulta-cnpj.fiscal.v1";
  /** @typedef {{state?: string, base?: string, year?: string, direction?: string}} FiscalPreferences */
  /** @param {FiscalDependencies} deps @returns {FiscalPreferences} */
  function readFiscalPreferences(deps) {
    try {
      const saved = JSON.parse(
        deps.storage?.getItem(fiscalPreferenceKey) ?? "null",
      );
      if (!saved || typeof saved !== "object" || Array.isArray(saved))
        return {};
      return saved;
    } catch {
      return {};
    }
  }
  /** @param {FiscalDependencies} deps @returns {void} */
  function saveFiscalPreferences(deps) {
    const year = fiscalValue(deps, "fiscalYear");
    const current = deps.currentYear ?? new Date().getFullYear();
    const preferences = {
      state: fiscalValue(deps, "fiscalState"),
      base: fiscalValue(deps, "fiscalBase"),
      year: year === String(current) ? "current" : year,
      direction: fiscalValue(deps, "fiscalDirection"),
    };
    try {
      deps.storage?.setItem(fiscalPreferenceKey, JSON.stringify(preferences));
    } catch {
      // A calculadora continua disponível mesmo com armazenamento bloqueado.
    }
  }
  /** Inicializa a calculadora com dependências injetadas. Exemplo: initializeFiscalUi(dependencies).
   * @param {FiscalDependencies} deps @returns {void} */
  function initializeFiscalUi(deps) {
    const selected = fiscalValue(deps, "fiscalBase");
    const initial =
      deps.catalog.find((base) => base.id === selected) ?? deps.catalog[0];
    const saved = readFiscalPreferences(deps);
    populateFiscalStates(deps, initial.state, saved.state);
    populateFiscalBases(deps, saved.base ?? initial.id);
    populateFiscalYears(deps, saved.year ?? "");
    if (saved.direction === "to-unit" || saved.direction === "to-real")
      fiscalElement(deps, "fiscalDirection").value = saved.direction;
    bindFiscalEvents(deps);
    renderFiscalReference(deps);
    if (!fiscalSelection(deps).manual) return calculateFiscalForm(deps);
    clearFiscalResult(deps);
    fiscalElement(deps, "fiscalFormula").textContent =
      "Informe os valores para calcular.";
  }
  const api = { initializeFiscalUi };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FiscalUi = api;
})(globalThis);
