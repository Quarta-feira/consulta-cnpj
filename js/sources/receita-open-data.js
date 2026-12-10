(function exposeReceitaOpenData(root, factory) {
  const model = typeof module === "object" && module.exports
    ? require("../result-model.js") : root.ResultModel;
  const moduleApi = factory(model);
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.ReceitaOpenData = moduleApi;
}(globalThis, function createReceitaOpenDataModule(model) {
  "use strict";

  function normalizeActivity(code, description) {
    return {
      codigo: model.optionalText(code),
      descricao: model.optionalText(description)
    };
  }

  function partnerType(partner) {
    const labels = { 1: "Pessoa Jurídica", 2: "Pessoa Física", 3: "Estrangeiro" };
    return model.optionalText(partner.descricao_identificador_de_socio)
      || labels[partner.identificador_de_socio] || null;
  }

  function normalizePartner(partner) {
    return {
      nome: model.optionalText(partner.nome_socio),
      tipo: partnerType(partner),
      documento: model.optionalText(partner.cnpj_cpf_do_socio),
      qualificacao: model.optionalText(partner.qualificacao_socio),
      dataEntrada: model.optionalText(partner.data_entrada_sociedade),
      representanteNome: model.optionalText(partner.nome_representante_legal),
      representanteDocumento: model.optionalText(partner.cpf_representante_legal)
    };
  }

  function fillCompany(record, payload) {
    record.empresa = {
      razaoSocial: model.optionalText(payload.razao_social),
      nomeFantasia: model.optionalText(payload.nome_fantasia),
      situacao: model.optionalText(payload.descricao_situacao_cadastral),
      dataAbertura: model.optionalText(payload.data_inicio_atividade),
      naturezaJuridica: model.optionalText(payload.natureza_juridica),
      porte: model.normalizeCompanySize(payload.porte),
      capitalSocial: model.optionalNumber(payload.capital_social),
      matrizFilial: model.optionalText(payload.descricao_identificador_matriz_filial)
    };
  }

  function fillAddress(record, payload) {
    record.endereco = {
      logradouro: model.optionalText([
        payload.descricao_tipo_de_logradouro, payload.logradouro
      ].filter(Boolean).join(" ")),
      numero: model.optionalText(payload.numero),
      complemento: model.optionalText(payload.complemento),
      bairro: model.optionalText(payload.bairro),
      municipio: model.optionalText(payload.municipio),
      uf: model.optionalText(payload.uf),
      cep: model.optionalText(payload.cep)
    };
  }

  function qsaCoverage(payload) {
    if (!Array.isArray(payload.qsa)) return "unavailable";
    return payload.qsa.length ? "present" : "empty";
  }

  /** Normaliza o schema aberto da Receita. Exemplo: normalizeReceitaPayload(payload, cnpj). */
  function normalizeReceitaPayload(payload, cnpj) {
    const record = model.createEmptyRecord(cnpj);
    fillCompany(record, payload);
    fillAddress(record, payload);
    record.atividadePrincipal = normalizeActivity(payload.cnae_fiscal, payload.cnae_fiscal_descricao);
    record.atividadesSecundarias = model.listOrEmpty(payload.cnaes_secundarios).map(activity => {
      return normalizeActivity(activity.codigo, activity.descricao);
    });
    record.regime = {
      simples: model.optionalBoolean(payload.opcao_pelo_simples),
      mei: model.optionalBoolean(payload.opcao_pelo_mei)
    };
    record.socios = model.listOrEmpty(payload.qsa).map(normalizePartner);
    record.cobertura.socios = qsaCoverage(payload);
    return record;
  }

  function hasExpectedPayload(payload) {
    return payload && typeof payload === "object" && Boolean(payload.razao_social);
  }

  return { hasExpectedPayload, normalizeReceitaPayload };
}));
