(function exposeConflictView(root, factory) {
  const moduleApi = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.ConflictView = moduleApi;
}(globalThis, function createConflictViewModule() {
  "use strict";

  const FIELD_LABELS = {
    "empresa.razaoSocial": "Razão social",
    "empresa.nomeFantasia": "Nome fantasia",
    "empresa.situacao": "Situação cadastral",
    "empresa.dataAbertura": "Data de abertura",
    "empresa.naturezaJuridica": "Natureza jurídica",
    "empresa.porte": "Porte",
    "empresa.capitalSocial": "Capital social",
    "empresa.matrizFilial": "Matriz/filial",
    "endereco.logradouro": "Logradouro",
    "endereco.numero": "Número",
    "endereco.complemento": "Complemento",
    "endereco.bairro": "Bairro",
    "endereco.municipio": "Município",
    "endereco.uf": "UF",
    "endereco.cep": "CEP",
    "atividadePrincipal.codigo": "Código do CNAE principal",
    "atividadePrincipal.descricao": "Descrição do CNAE principal",
    "atividadesSecundarias": "CNAEs secundários",
    "regime.simples": "Simples Nacional",
    "regime.mei": "MEI"
  };

  function createElement(documentRef, tag, className, text) {
    const element = documentRef.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function readPath(record, path) {
    return path.split(".").reduce((current, key) => current?.[key], record);
  }

  function displayConflictValue(value) {
    if (value === null || value === undefined || value === "") return "Não informado";
    if (value === true) return "Sim";
    if (value === false) return "Não";
    if (!Array.isArray(value) && typeof value !== "object") return String(value);
    if (Array.isArray(value)) return value.map(displayConflictValue).join("; ");
    return Object.values(value).filter(Boolean).join(" — ") || "Não informado";
  }

  function appendComparisonLine(documentRef, list, label, value, className) {
    const item = createElement(documentRef, "li", className);
    item.appendChild(createElement(documentRef, "strong", "", `${label}: `));
    item.appendChild(createElement(documentRef, "span", "", displayConflictValue(value)));
    list.appendChild(item);
  }

  function createFieldConflict(documentRef, result, path, entries) {
    const card = createElement(documentRef, "li", "conflict-item");
    card.appendChild(createElement(documentRef, "strong", "conflict-field", FIELD_LABELS[path] || path));
    const list = createElement(documentRef, "ul", "conflict-values");
    const sources = result.consolidation.fieldSources?.[path]?.join(", ") || result.source;
    appendComparisonLine(documentRef, list, `Consolidado · ${sources}`, readPath(result.record, path), "conflict-selected");
    entries.forEach(entry => appendComparisonLine(
      documentRef, list, `Divergente · ${entry.sourceName}`, entry.value, "conflict-divergent"
    ));
    card.appendChild(list);
    return card;
  }

  function partnerNames(divergence) {
    return divergence.socios.map(partner => partner.nome || "Sócio sem identificação").join("; ");
  }

  function createPartnerConflict(documentRef, result, divergence) {
    const card = createElement(documentRef, "li", "conflict-item");
    card.appendChild(createElement(documentRef, "strong", "conflict-field", "Quadro societário"));
    const list = createElement(documentRef, "ul", "conflict-values");
    const primary = result.consolidation.partnerSummary.primarySource || result.source;
    appendComparisonLine(documentRef, list, `Consolidado · ${primary}`, `${result.record.socios.length} sócio(s)`, "conflict-selected");
    appendComparisonLine(documentRef, list, `Exclusivo · ${divergence.sourceName}`, partnerNames(divergence), "conflict-divergent");
    card.appendChild(list);
    return card;
  }

  function fieldConflicts(result) {
    return Object.entries(result.consolidation?.conflicts || {});
  }

  function partnerConflicts(result) {
    return result.consolidation?.partnerSummary.divergences || [];
  }

  /** Retorna a quantidade de divergências exibidas. Exemplo: totalConflictCount(result). */
  function totalConflictCount(result) {
    return fieldConflicts(result).length + partnerConflicts(result).length;
  }

  /** Cria a comparação visível de valores conflitantes. Exemplo: createConflictSummary(document, result). */
  function createConflictSummary(documentRef, result) {
    const section = createElement(documentRef, "section", "conflict-summary");
    const count = totalConflictCount(result);
    section.appendChild(createElement(documentRef, "strong", "conflict-title", `⚠ ${count} divergência(s) encontrada(s)`));
    section.appendChild(createElement(documentRef, "p", "conflict-help", "O consolidado mantém o valor da fonte de maior qualidade. Compare abaixo os valores diferentes."));
    const list = createElement(documentRef, "ul", "conflict-list");
    fieldConflicts(result).forEach(([path, entries]) => {
      list.appendChild(createFieldConflict(documentRef, result, path, entries));
    });
    partnerConflicts(result).forEach(item => list.appendChild(createPartnerConflict(documentRef, result, item)));
    section.appendChild(list);
    return section;
  }

  /** Marca um campo apresentado que participa de conflito. Exemplo: markDefinition(dt, dd, [path], result). */
  function markDefinition(term, definition, paths, result) {
    if (!paths.some(path => result.consolidation?.conflicts?.[path])) return;
    term.className = `${term.className} detail-conflict`.trim();
    definition.className = `${definition.className} detail-conflict`.trim();
    term.textContent = `${term.textContent} ⚠`;
  }

  /** Rotula a fonte com a quantidade de campos divergentes observados. Exemplo: sourceLabel(observation, result). */
  function sourceLabel(observation, result) {
    const count = fieldConflicts(result).filter(([, entries]) => {
      return entries.some(entry => entry.sourceName === observation.sourceName);
    }).length + partnerConflicts(result).filter(item => item.sourceName === observation.sourceName).length;
    return count ? `${observation.sourceName} · ${count} divergência(s)` : observation.sourceName;
  }

  return { createConflictSummary, markDefinition, sourceLabel, totalConflictCount };
}));
