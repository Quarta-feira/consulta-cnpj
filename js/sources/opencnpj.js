(function exposeOpenCnpjSource(root, factory) {
  const model = typeof module === "object" && module.exports
    ? require("../result-model.js") : root.ResultModel;
  const moduleApi = factory(model);
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.OpenCnpjSource = moduleApi;
}(globalThis, function createOpenCnpjModule(model) {
  "use strict";

  function normalizeActivity(activity) {
    return {
      codigo: model.optionalText(activity?.codigo),
      descricao: model.optionalText(activity?.descricao)
    };
  }

  function normalizeCapital(value) {
    if (typeof value === "number") return model.optionalNumber(value);
    const normalized = String(value ?? "").replaceAll(".", "").replace(",", ".");
    return model.optionalNumber(normalized);
  }

  function normalizePartner(partner) {
    return {
      nome: model.optionalText(partner.nome_socio),
      tipo: model.optionalText(partner.identificador_socio),
      documento: model.optionalText(partner.cnpj_cpf_socio),
      qualificacao: model.optionalText(partner.qualificacao_socio),
      dataEntrada: model.optionalText(partner.data_entrada_sociedade),
      representanteNome: model.optionalText(partner.nome_representante),
      representanteDocumento: model.optionalText(partner.representante_legal)
    };
  }

  function fillCompany(record, payload) {
    record.empresa = {
      razaoSocial: model.optionalText(payload.razao_social),
      nomeFantasia: model.optionalText(payload.nome_fantasia),
      situacao: model.optionalText(payload.situacao_cadastral),
      dataAbertura: model.optionalText(payload.data_inicio_atividade),
      naturezaJuridica: model.optionalText(payload.natureza_juridica),
      porte: model.normalizeCompanySize(payload.porte_empresa),
      capitalSocial: normalizeCapital(payload.capital_social),
      matrizFilial: model.optionalText(payload.matriz_filial)
    };
  }

  function fillAddress(record, payload) {
    record.endereco = {
      logradouro: model.optionalText([payload.tipo_logradouro, payload.logradouro].filter(Boolean).join(" ")),
      numero: model.optionalText(payload.numero),
      complemento: model.optionalText(payload.complemento),
      bairro: model.optionalText(payload.bairro),
      municipio: model.optionalText(payload.municipio),
      uf: model.optionalText(payload.uf),
      cep: model.optionalText(payload.cep)
    };
  }

  function qsaCoverage(payload) {
    if (!Array.isArray(payload.QSA)) return "unavailable";
    return payload.QSA.length ? "present" : "empty";
  }

  /** Normaliza a resposta da OpenCNPJ. Exemplo: normalizeOpenCnpj(payload, cnpj). */
  function normalizeOpenCnpj(payload, cnpj) {
    const record = model.createEmptyRecord(cnpj);
    const activities = model.listOrEmpty(payload.cnaes);
    fillCompany(record, payload);
    fillAddress(record, payload);
    record.atividadePrincipal = normalizeActivity(activities.find(activity => activity.is_principal)
      || { codigo: payload.cnae_principal });
    record.atividadesSecundarias = activities.filter(activity => !activity.is_principal).map(normalizeActivity);
    record.regime = {
      simples: model.optionalBoolean(payload.opcao_simples),
      mei: model.optionalBoolean(payload.opcao_mei)
    };
    record.atualizadoEm = model.optionalText(payload.updated_at);
    record.socios = model.listOrEmpty(payload.QSA).map(normalizePartner);
    record.cobertura.socios = qsaCoverage(payload);
    return record;
  }

  function hasExpectedPayload(payload) {
    return payload && typeof payload === "object" && Boolean(payload.razao_social);
  }

  /** Cria o adaptador da OpenCNPJ. Exemplo: createOpenCnpjSource(requestJson). */
  function createOpenCnpjSource(requestJson) {
    return {
      key: "opencnpj",
      name: "OpenCNPJ",
      fallbackPriority: 1,
      qualityPriority: 1,
      minIntervalMs: 1000,
      rateLimitCooldownMs: 60000,
      transportErrorCooldownMs: 30000,
      supports: () => true,
      async fetchCnpj(cnpj, options = {}) {
        const url = `https://api.opencnpj.org/${encodeURIComponent(cnpj)}`;
        const attempt = await requestJson(url, { timeoutMs: 15000, signal: options.signal });
        if (attempt.kind !== "success") return { ...attempt, url };
        if (!hasExpectedPayload(attempt.payload)) {
          return { ...attempt, kind: "invalid_payload", url };
        }
        return { ...attempt, url, record: normalizeOpenCnpj(attempt.payload, cnpj) };
      }
    };
  }

  return { createOpenCnpjSource, normalizeOpenCnpj };
}));
