(function exposeBrasilApiSource(root, factory) {
  const model = typeof module === "object" && module.exports
    ? require("../result-model.js") : root.ResultModel;
  const receitaData = typeof module === "object" && module.exports
    ? require("./receita-open-data.js") : root.ReceitaOpenData;
  const source = factory(receitaData);
  if (typeof module === "object" && module.exports) module.exports = source;
  else root.BrasilApiSource = source;
}(globalThis, function createBrasilApiModule(receitaData) {
  "use strict";

  const probableLimitPerMinute = 10;
  const safetyFactor = 0.9;
  const minIntervalMs = Math.ceil(60000 / (probableLimitPerMinute * safetyFactor));

  /** Normaliza a resposta da BrasilAPI. Exemplo: normalizeBrasilApi(payload, cnpj). */
  function normalizeBrasilApi(payload, cnpj) {
    return receitaData.normalizeReceitaPayload(payload, cnpj);
  }

  /** Cria o adaptador da BrasilAPI com HTTP injetado. Exemplo: createBrasilApiSource(requestJson). */
  function createBrasilApiSource(requestJson) {
    return {
      key: "brasilapi",
      name: "BrasilAPI",
      fallbackPriority: 2,
      qualityPriority: 4,
      probableLimitPerMinute,
      safetyFactor,
      minIntervalMs,
      rateLimitCooldownMs: 60000,
      transportErrorCooldownMs: 60000,
      supports: () => true,
      async fetchCnpj(cnpj, options = {}) {
        const url = `https://brasilapi.com.br/api/cnpj/v1/${encodeURIComponent(cnpj)}`;
        const attempt = await requestJson(url, { timeoutMs: 15000, signal: options.signal });
        if (attempt.kind !== "success") return { ...attempt, url };
        if (!receitaData.hasExpectedPayload(attempt.payload)) {
          return { ...attempt, kind: "invalid_payload", url };
        }
        return { ...attempt, url, record: normalizeBrasilApi(attempt.payload, cnpj) };
      }
    };
  }

  return { createBrasilApiSource, normalizeBrasilApi };
}));
