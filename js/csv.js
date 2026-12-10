(function exposeCsvTools(root, factory) {
  const multiSourceModel = typeof module === "object" && module.exports
    ? require("./multi-source-model.js") : root.MultiSourceModel;
  const tools = factory(multiSourceModel);
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.CsvTools = tools;
}(globalThis, function createCsvTools(multiSourceModel) {
  "use strict";

  function protectFormula(value) {
    const text = String(value ?? "");
    return /^[=+\-@]/.test(text) ? `'${text}` : text;
  }

  function escapeCell(value) {
    const text = protectFormula(value);
    if (!/[;"\r\n]/.test(text)) return text;
    return `"${text.replaceAll('"', '""')}"`;
  }

  /** Serializa linhas como CSV UTF-8 para planilhas brasileiras. Exemplo: serializeCsv([["a", "b"]]). */
  function serializeCsv(rows) {
    const lines = rows.map(row => row.map(escapeCell).join(";"));
    return `\uFEFF${lines.join("\r\n")}`;
  }

  function booleanLabel(value) {
    if (value === true) return "Sim";
    if (value === false) return "Não";
    return "";
  }

  function companyRow(result) {
    const record = result.record;
    return [
      record.cnpj, record.empresa.razaoSocial, record.empresa.nomeFantasia,
      record.empresa.situacao, record.empresa.dataAbertura,
      record.empresa.naturezaJuridica, record.empresa.porte,
      record.empresa.capitalSocial, record.empresa.matrizFilial,
      record.endereco.logradouro, record.endereco.numero,
      record.endereco.complemento, record.endereco.bairro,
      record.endereco.municipio, record.endereco.uf, record.endereco.cep,
      record.atividadePrincipal.codigo, record.atividadePrincipal.descricao,
      booleanLabel(record.regime.simples), booleanLabel(record.regime.mei),
      result.source, result.consultedAt
    ];
  }

  /** Gera o CSV de empresas consultadas com sucesso. Exemplo: createCompaniesCsv(results). */
  function createCompaniesCsv(results) {
    const header = [
      "cnpj", "razao_social", "nome_fantasia", "situacao", "data_abertura",
      "natureza_juridica", "porte", "capital_social", "matriz_filial",
      "logradouro", "numero", "complemento", "bairro", "municipio", "uf",
      "cep", "cnae_principal", "cnae_principal_descricao", "simples", "mei",
      "fonte", "consultado_em"
    ];
    const rows = results.filter(result => result.record).map(companyRow);
    return serializeCsv([header, ...rows]);
  }

  function partnerRow(result, partner) {
    return [
      result.record.cnpj, result.record.empresa.razaoSocial, partner.nome,
      partner.tipo, partner.documento, partner.qualificacao, partner.dataEntrada,
      partner.representanteNome, partner.representanteDocumento,
      partner.fontes?.join(", ") || result.source, result.consultedAt
    ];
  }

  /** Gera um CSV relacional com um sócio por linha. Exemplo: createPartnersCsv(results). */
  function createPartnersCsv(results) {
    const header = [
      "cnpj", "razao_social", "socio", "tipo", "documento", "qualificacao",
      "data_entrada", "representante", "documento_representante", "fonte",
      "consultado_em"
    ];
    const rows = results.flatMap(result => {
      return result.record?.socios.map(partner => partnerRow(result, partner)) || [];
    });
    return serializeCsv([header, ...rows]);
  }

  const AUDIT_FIELDS = [
    ["empresa.razaoSocial", "empresa"], ["empresa.nomeFantasia", "empresa"],
    ["empresa.situacao", "empresa"], ["empresa.dataAbertura", "empresa"],
    ["empresa.naturezaJuridica", "empresa"], ["empresa.porte", "empresa"],
    ["empresa.capitalSocial", "empresa"], ["empresa.matrizFilial", "empresa"],
    ["endereco.logradouro", "endereco"], ["endereco.numero", "endereco"],
    ["endereco.complemento", "endereco"], ["endereco.bairro", "endereco"],
    ["endereco.municipio", "endereco"], ["endereco.uf", "endereco"],
    ["endereco.cep", "endereco"], ["atividadePrincipal.codigo", "atividade_principal"],
    ["atividadePrincipal.descricao", "atividade_principal"],
    ["regime.simples", "regime"], ["regime.mei", "regime"],
    ["cobertura.socios", "cobertura"]
  ];

  const PARTNER_FIELDS = [
    "nome", "tipo", "documento", "qualificacao", "dataEntrada",
    "representanteNome", "representanteDocumento"
  ];

  function readPath(record, path) {
    return path.split(".").reduce((current, key) => current?.[key], record);
  }

  function observed(value) {
    if (value === null || value === undefined || value === "") return false;
    return !Array.isArray(value) || value.length > 0;
  }

  function auditValue(value) {
    if (value === true) return "Sim";
    if (value === false) return "Não";
    return value ?? "";
  }

  function auditStatus(result, path, value) {
    if (result.consolidation?.conflicts?.[path]) return "divergente";
    const matching = result.observations.filter(observation => {
      const other = readPath(observation.record, path);
      return observed(other) && multiSourceModel.valuesMatch(other, value);
    });
    return matching.length > 1 ? "confirmado" : "exclusivo";
  }

  function auditRow(result, observation, category, item, field, value, consolidated, status) {
    return [
      result.cnpj, observation.sourceName, observation.qualityPriority,
      category, item, field, auditValue(value), auditValue(consolidated),
      status, observation.consultedAt || result.consultedAt
    ];
  }

  function simpleAuditRows(result, observation) {
    return AUDIT_FIELDS.flatMap(([path, category]) => {
      const value = readPath(observation.record, path);
      if (!observed(value)) return [];
      const consolidated = readPath(result.record, path);
      const field = path.split(".").at(-1);
      return [auditRow(result, observation, category, "", field, value, consolidated, auditStatus(result, path, value))];
    });
  }

  function matchingActivity(record, activity) {
    return record.atividadesSecundarias.find(candidate => {
      return multiSourceModel.valuesMatch(candidate, activity);
    }) || null;
  }

  function activityStatus(result, activity) {
    if (!matchingActivity(result.record, activity)) return "divergente";
    const confirmations = result.observations.filter(observation => {
      return Boolean(matchingActivity(observation.record, activity));
    }).length;
    return confirmations > 1 ? "confirmado" : "exclusivo";
  }

  function activityAuditRows(result, observation) {
    return observation.record.atividadesSecundarias.flatMap((activity, index) => {
      const canonical = matchingActivity(result.record, activity);
      const item = activity.codigo || `atividade-${index + 1}`;
      return ["codigo", "descricao"].flatMap(field => {
        if (!observed(activity[field])) return [];
        return [auditRow(result, observation, "atividade_secundaria", item, field,
          activity[field], canonical?.[field], activityStatus(result, activity))];
      });
    });
  }

  function matchingPartner(record, partner) {
    const identity = multiSourceModel.partnerIdentity(partner);
    if (!identity) return null;
    return record.socios.find(candidate => multiSourceModel.partnerIdentity(candidate) === identity) || null;
  }

  function partnerFieldStatus(canonical, partner, field) {
    if (!canonical || !multiSourceModel.valuesMatch(canonical[field], partner[field])) return "divergente";
    return canonical.fontes?.length > 1 ? "confirmado" : "exclusivo";
  }

  function partnerAuditRows(result, observation) {
    return observation.record.socios.flatMap((partner, index) => {
      const canonical = matchingPartner(result.record, partner);
      const item = multiSourceModel.partnerIdentity(partner) || partner.nome || `socio-${index + 1}`;
      return PARTNER_FIELDS.flatMap(field => {
        if (!observed(partner[field])) return [];
        const status = partnerFieldStatus(canonical, partner, field);
        return [auditRow(result, observation, "socio", item, field,
          partner[field], canonical?.[field], status)];
      });
    });
  }

  function resultAuditRows(result) {
    if (!result.record || !result.observations?.length) return [];
    return result.observations.flatMap(observation => [
      ...simpleAuditRows(result, observation),
      ...activityAuditRows(result, observation),
      ...partnerAuditRows(result, observation)
    ]);
  }

  /** Gera um CSV longo com todos os valores observados por fonte. Exemplo: createAuditCsv(results). */
  function createAuditCsv(results) {
    const header = [
      "cnpj", "fonte", "qualidade", "categoria", "item", "campo",
      "valor_observado", "valor_consolidado", "situacao", "consultado_em"
    ];
    return serializeCsv([header, ...results.flatMap(resultAuditRows)]);
  }

  return { createAuditCsv, createCompaniesCsv, createPartnersCsv, serializeCsv };
}));
