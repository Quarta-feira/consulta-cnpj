(function exposeMinhaReceitaSource(root, factory) {
  const receitaData = typeof module === "object" && module.exports
    ? require("./receita-open-data.js") : root.ReceitaOpenData;
  const moduleApi = factory(receitaData);
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.MinhaReceitaSource = moduleApi;
}(globalThis, function createMinhaReceitaModule(receitaData) {
  "use strict";

  /** Normaliza a resposta da Minha Receita. Exemplo: normalizeMinhaReceita(payload, cnpj). */
  function normalizeMinhaReceita(payload, cnpj) {
    return receitaData.normalizeReceitaPayload(payload, cnpj);
  }

  /** Cria o adaptador da Minha Receita. Exemplo: createMinhaReceitaSource(requestJson). */
  function createMinhaReceitaSource(requestJson) {
    return {
      key: "minhareceita",
      name: "Minha Receita",
      fallbackPriority: 3,
      qualityPriority: 3,
      minIntervalMs: 1000,
      rateLimitCooldownMs: 60000,
      transportErrorCooldownMs: 30000,
      supports: () => true,
      async fetchCnpj(cnpj, options = {}) {
        const url = `https://minhareceita.org/${encodeURIComponent(cnpj)}`;
        const attempt = await requestJson(url, { timeoutMs: 15000, signal: options.signal });
        if (attempt.kind !== "success") return { ...attempt, url };
        if (!receitaData.hasExpectedPayload(attempt.payload)) {
          return { ...attempt, kind: "invalid_payload", url };
        }
        return { ...attempt, url, record: normalizeMinhaReceita(attempt.payload, cnpj) };
      }
    };
  }

  return { createMinhaReceitaSource, normalizeMinhaReceita };
}));
