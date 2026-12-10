(function exposeCnpjWsSource(root, factory) {
  const model = typeof module === "object" && module.exports
    ? require("../result-model.js") : root.ResultModel;
  const source = factory(model);
  if (typeof module === "object" && module.exports) module.exports = source;
  else root.CnpjWsSource = source;
}(globalThis, function createCnpjWsModule(model) {
  "use strict";

  function nestedDescription(value) {
    return model.optionalText(value?.descricao);
  }

  function normalizeActivity(activity) {
    return {
      codigo: model.optionalText(activity?.id),
      descricao: model.optionalText(activity?.descricao)
    };
  }

  function normalizePartner(partner) {
    return {
      nome: model.optionalText(partner.nome),
      tipo: model.optionalText(partner.tipo),
      documento: model.optionalText(partner.cpf_cnpj_socio),
      qualificacao: nestedDescription(partner.qualificacao_socio),
      dataEntrada: model.optionalText(partner.data_entrada),
      representanteNome: model.optionalText(partner.nome_representante),
      representanteDocumento: model.optionalText(partner.cpf_representante_legal)
    };
  }

  function fillCompany(record, payload, establishment) {
    record.empresa = {
      razaoSocial: model.optionalText(payload.razao_social),
      nomeFantasia: model.optionalText(establishment.nome_fantasia),
      situacao: model.optionalText(establishment.situacao_cadastral),
      dataAbertura: model.optionalText(establishment.data_inicio_atividade),
      naturezaJuridica: nestedDescription(payload.natureza_juridica),
      porte: model.normalizeCompanySize(nestedDescription(payload.porte)),
      capitalSocial: model.optionalNumber(payload.capital_social),
      matrizFilial: model.optionalText(establishment.tipo)
    };
  }

  function fillAddress(record, establishment) {
    record.endereco = {
      logradouro: model.optionalText([establishment.tipo_logradouro, establishment.logradouro].filter(Boolean).join(" ")),
      numero: model.optionalText(establishment.numero),
      complemento: model.optionalText(establishment.complemento),
      bairro: model.optionalText(establishment.bairro),
      municipio: model.optionalText(establishment.cidade?.nome),
      uf: model.optionalText(establishment.estado?.sigla),
      cep: model.optionalText(establishment.cep)
    };
  }

  /** Normaliza a resposta da CNPJ.ws. Exemplo: normalizeCnpjWs(payload, cnpj). */
  function normalizeCnpjWs(payload, cnpj) {
    const record = model.createEmptyRecord(cnpj);
    const establishment = payload.estabelecimento || {};
    fillCompany(record, payload, establishment);
    fillAddress(record, establishment);
    record.atividadePrincipal = normalizeActivity(establishment.atividade_principal);
    record.atividadesSecundarias = model.listOrEmpty(establishment.atividades_secundarias).map(normalizeActivity);
    record.regime = {
      simples: model.optionalBoolean(payload.simples?.simples),
      mei: model.optionalBoolean(payload.simples?.mei)
    };
    record.atualizadoEm = model.optionalText(payload.atualizado_em) ?? model.optionalText(establishment.atualizado_em);
    record.socios = model.listOrEmpty(payload.socios).map(normalizePartner);
    record.cobertura.socios = Array.isArray(payload.socios)
      ? (payload.socios.length ? "present" : "empty") : "unavailable";
    return record;
  }

  function hasExpectedPayload(payload) {
    return payload && typeof payload === "object" && Boolean(payload.razao_social);
  }

  /** Cria o adaptador da CNPJ.ws com HTTP injetado. Exemplo: createCnpjWsSource(requestJson). */
  function createCnpjWsSource(requestJson) {
    return {
      key: "cnpjws",
      name: "CNPJ.ws",
      fallbackPriority: 4,
      qualityPriority: 2,
      minIntervalMs: 22223,
      supports: () => true,
      async fetchCnpj(cnpj, options = {}) {
        const url = `https://publica.cnpj.ws/cnpj/${encodeURIComponent(cnpj)}`;
        const attempt = await requestJson(url, { timeoutMs: 15000, signal: options.signal });
        if (attempt.kind !== "success") return { ...attempt, url };
        if (!hasExpectedPayload(attempt.payload)) {
          return { ...attempt, kind: "invalid_payload", url };
        }
        return { ...attempt, url, record: normalizeCnpjWs(attempt.payload, cnpj) };
      }
    };
  }

  return { createCnpjWsSource, normalizeCnpjWs };
}));
