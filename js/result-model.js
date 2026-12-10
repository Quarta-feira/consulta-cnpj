(function exposeResultModel(root, factory) {
  const model = factory();
  if (typeof module === "object" && module.exports) module.exports = model;
  else root.ResultModel = model;
}(globalThis, function createResultModel() {
  "use strict";

  /** Converte valor opcional em texto ou null. Exemplo: optionalText(" nome ") retorna "nome". */
  function optionalText(value) {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    return text || null;
  }

  /** Converte valor opcional em número finito ou null. Exemplo: optionalNumber("10.5") retorna 10.5. */
  function optionalNumber(value) {
    if (value === null || value === undefined || value === "") return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  /** Converte indicadores comuns em booleano ou null. Exemplo: optionalBoolean("SIM") retorna true. */
  function optionalBoolean(value) {
    if (typeof value === "boolean") return value;
    const indicator = typeof value === "string" ? value.trim().toUpperCase() : value;
    if (indicator === 1 || indicator === "1" || indicator === "SIM" || indicator === "S") return true;
    if (indicator === 0 || indicator === "0" || indicator === "NÃO" || indicator === "NAO" || indicator === "N") return false;
    return null;
  }

  /** Uniformiza portes equivalentes entre APIs. Exemplo: normalizeCompanySize("MICRO EMPRESA") retorna "Microempresa (ME)". */
  function normalizeCompanySize(value) {
    const original = optionalText(value);
    if (!original) return null;
    const comparable = original.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Z0-9]/gi, "").toUpperCase();
    const labels = {
      ME: "Microempresa (ME)", MICROEMPRESA: "Microempresa (ME)",
      EPP: "Empresa de Pequeno Porte (EPP)",
      EMPRESADEPEQUENOPORTE: "Empresa de Pequeno Porte (EPP)",
      DEMAIS: "Demais"
    };
    return labels[comparable] || original;
  }

  /** Garante uma lista para payloads opcionais. Exemplo: listOrEmpty(null) retorna []. */
  function listOrEmpty(value) {
    return Array.isArray(value) ? value : [];
  }

  /** Cria o contrato interno vazio de um CNPJ. Exemplo: createEmptyRecord("19131243000197"). */
  function createEmptyRecord(cnpj) {
    return {
      cnpj,
      empresa: {
        razaoSocial: null, nomeFantasia: null, situacao: null,
        dataAbertura: null, naturezaJuridica: null, porte: null,
        capitalSocial: null, matrizFilial: null
      },
      endereco: {
        logradouro: null, numero: null, complemento: null, bairro: null,
        municipio: null, uf: null, cep: null
      },
      atividadePrincipal: { codigo: null, descricao: null },
      atividadesSecundarias: [],
      regime: { simples: null, mei: null },
      atualizadoEm: null,
      socios: [],
      cobertura: { socios: "unavailable" }
    };
  }

  return {
    createEmptyRecord, listOrEmpty, normalizeCompanySize,
    optionalBoolean, optionalNumber, optionalText
  };
}));
