(function exposeMultiSourceModel(root, factory) {
  const resultModel = typeof module === "object" && module.exports
    ? require("./result-model.js") : root.ResultModel;
  const moduleApi = factory(resultModel);
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.MultiSourceModel = moduleApi;
}(globalThis, function createMultiSourceModel(resultModel) {
  "use strict";

  const CONSOLIDATED_PATHS = [
    "empresa.razaoSocial", "empresa.nomeFantasia", "empresa.situacao",
    "empresa.dataAbertura", "empresa.naturezaJuridica", "empresa.porte",
    "empresa.capitalSocial", "empresa.matrizFilial", "endereco.logradouro",
    "endereco.numero", "endereco.complemento", "endereco.bairro",
    "endereco.municipio", "endereco.uf", "endereco.cep",
    "atividadePrincipal.codigo", "atividadePrincipal.descricao",
    "atividadesSecundarias", "regime.simples", "regime.mei"
  ];

  function cloneValue(value) {
    if (value === undefined) return undefined;
    return JSON.parse(JSON.stringify(value));
  }

  function readPath(record, path) {
    return path.split(".").reduce((current, key) => current?.[key], record);
  }

  function writePath(record, path, value) {
    const keys = path.split(".");
    const lastKey = keys.pop();
    const parent = keys.reduce((current, key) => current[key], record);
    parent[lastKey] = cloneValue(value);
  }

  function isMissing(value) {
    if (value === null || value === undefined || value === "") return true;
    return Array.isArray(value) && value.length === 0;
  }

  function comparableText(value) {
    return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ").trim().toUpperCase();
  }

  function comparableValue(value) {
    if (typeof value === "string") return comparableText(value);
    if (Array.isArray(value)) return value.map(comparableValue);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(Object.entries(value).map(([key, item]) => {
      return [key, comparableValue(item)];
    }));
  }

  function valuesMatch(left, right) {
    return JSON.stringify(comparableValue(left)) === JSON.stringify(comparableValue(right));
  }

  function qualityPriority(observation) {
    return Number.isFinite(observation.qualityPriority)
      ? observation.qualityPriority : Number.MAX_SAFE_INTEGER;
  }

  function sortByQuality(observations) {
    return [...observations].sort((left, right) => qualityPriority(left) - qualityPriority(right));
  }

  /** Registra uma resposta preservando fonte e qualidade. Exemplo: createSourceObservation(source, record). */
  function createSourceObservation(source, record, consultedAt = null) {
    return {
      sourceKey: source.key,
      sourceName: source.name,
      qualityPriority: source.qualityPriority,
      consultedAt,
      record
    };
  }

  function availableValues(observations, path) {
    return observations.map(observation => ({
      observation,
      value: readPath(observation.record, path)
    })).filter(entry => !isMissing(entry.value));
  }

  function fieldConflict(entry) {
    return {
      sourceKey: entry.observation.sourceKey,
      sourceName: entry.observation.sourceName,
      value: cloneValue(entry.value)
    };
  }

  function consolidatePath(target, observations, path, fieldSources, conflicts) {
    const entries = availableValues(observations, path);
    if (!entries.length) return;
    const selected = entries[0];
    writePath(target, path, selected.value);
    fieldSources[path] = entries.filter(entry => valuesMatch(entry.value, selected.value))
      .map(entry => entry.observation.sourceName);
    const divergent = entries.filter(entry => !valuesMatch(entry.value, selected.value));
    if (divergent.length) conflicts[path] = divergent.map(fieldConflict);
  }

  function normalizedDocument(document) {
    return String(document ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  }

  function informativeDocument(document) {
    const normalized = normalizedDocument(document);
    if (normalized.length < 6 || /^0+$/.test(normalized)) return null;
    return normalized;
  }

  function partnerIdentity(partner) {
    const document = informativeDocument(partner.documento);
    if (document) return `document:${document}`;
    if (!partner.nome) return null;
    const fields = [partner.nome, partner.tipo, partner.qualificacao, partner.dataEntrada];
    return `tuple:${fields.map(value => comparableText(String(value ?? ""))).join("|")}`;
  }

  function qsaAvailable(observation) {
    return observation.record.cobertura?.socios !== "unavailable"
      && Array.isArray(observation.record.socios);
  }

  function canonicalPartner(partner, sourceName) {
    return { ...cloneValue(partner), fontes: [sourceName] };
  }

  function matchingCanonicalPartner(partners, candidate) {
    const identity = partnerIdentity(candidate);
    if (!identity) return null;
    return partners.find(partner => partnerIdentity(partner) === identity) || null;
  }

  function comparePartnerObservation(canonical, observation) {
    const unmatched = [];
    for (const partner of observation.record.socios) {
      const match = matchingCanonicalPartner(canonical, partner);
      if (!match) unmatched.push(cloneValue(partner));
      else if (!match.fontes.includes(observation.sourceName)) match.fontes.push(observation.sourceName);
    }
    return unmatched;
  }

  function partnerCounts(observations) {
    return Object.fromEntries(observations.filter(qsaAvailable).map(observation => {
      return [observation.sourceName, observation.record.socios.length];
    }));
  }

  function consolidatePartners(observations) {
    const primary = observations.find(qsaAvailable) || null;
    if (!primary) return { partners: [], primarySource: null, countsBySource: {}, divergences: [] };
    const partners = primary.record.socios.map(partner => canonicalPartner(partner, primary.sourceName));
    const divergences = observations.filter(item => item !== primary && qsaAvailable(item)).flatMap(item => {
      const socios = comparePartnerObservation(partners, item);
      return socios.length ? [{ sourceKey: item.sourceKey, sourceName: item.sourceName, socios }] : [];
    });
    return {
      partners,
      primarySource: primary.sourceName,
      countsBySource: partnerCounts(observations),
      divergences
    };
  }

  function assertObservations(observations) {
    if (Array.isArray(observations) && observations.length) return;
    throw new Error(`Observações "${JSON.stringify(observations)}" inválidas; esperada lista não vazia`);
  }

  /** Consolida respostas por qualidade sem apagar conflitos. Exemplo: consolidateObservations([observation]). */
  function consolidateObservations(observations) {
    assertObservations(observations);
    const ordered = sortByQuality(observations);
    const record = resultModel.createEmptyRecord(ordered[0].record.cnpj);
    const fieldSources = {};
    const conflicts = {};
    for (const path of CONSOLIDATED_PATHS) {
      consolidatePath(record, ordered, path, fieldSources, conflicts);
    }
    const partnerResult = consolidatePartners(ordered);
    record.atualizadoEm = ordered[0].record.atualizadoEm ?? null;
    record.socios = partnerResult.partners;
    record.cobertura.socios = partnerResult.primarySource
      ? (record.socios.length ? "present" : "empty") : "unavailable";
    return {
      record,
      primarySource: ordered[0].sourceName,
      observations: ordered,
      fieldSources,
      conflicts,
      partnerSummary: {
        primarySource: partnerResult.primarySource,
        count: partnerResult.partners.length,
        countsBySource: partnerResult.countsBySource,
        divergences: partnerResult.divergences
      }
    };
  }

  return {
    consolidateObservations, createSourceObservation, partnerIdentity, sortByQuality,
    valuesMatch
  };
}));
