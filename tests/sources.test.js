"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const brasil = require("../js/sources/brasilapi.js");
const cnpjws = require("../js/sources/cnpjws.js");
const minha = require("../js/sources/minhareceita.js");
const open = require("../js/sources/opencnpj.js");
const { FakeJsonRequester } = require("./fakes.js");

test("normalizeBrasilApi converte empresa, CNAE e QSA", () => {
  const record = brasil.normalizeBrasilApi({
    razao_social: "EMPRESA A", municipio: "NITERÓI", uf: "RJ",
    porte: "MICRO EMPRESA", descricao_tipo_de_logradouro: "AVENIDA",
    logradouro: "CENTRAL",
    cnae_fiscal: 123, cnae_fiscal_descricao: "Atividade",
    opcao_pelo_simples: true,
    qsa: [{ nome_socio: "SÓCIO A", qualificacao_socio: "Administrador" }]
  }, "33000167000101");
  assert.equal(record.empresa.razaoSocial, "EMPRESA A");
  assert.equal(record.endereco.municipio, "NITERÓI");
  assert.equal(record.endereco.logradouro, "AVENIDA CENTRAL");
  assert.equal(record.empresa.porte, "Microempresa (ME)");
  assert.equal(record.atividadePrincipal.codigo, "123");
  assert.equal(record.socios[0].nome, "SÓCIO A");
});

test("createBrasilApiSource aceita alfanumérico e detecta payload inválido", async () => {
  const source = brasil.createBrasilApiSource(async () => ({ kind: "success", status: 200, payload: {} }));
  assert.equal(source.supports("00000000E08G12"), true);
  assert.equal(source.probableLimitPerMinute, 10);
  assert.equal(source.safetyFactor, 0.9);
  assert.equal(source.minIntervalMs, 6667);
  assert.equal((await source.fetchCnpj("00000000E08G12")).kind, "invalid_payload");
});

test("normalizeCnpjWs converte estruturas aninhadas", () => {
  const record = cnpjws.normalizeCnpjWs({
    razao_social: "EMPRESA B", capital_social: "12.50",
    atualizado_em: "2026-11-14T03:00:00.000Z",
    natureza_juridica: { descricao: "Limitada" },
    simples: { simples: "SIM", mei: "NÃO" },
    socios: [{ nome: "SÓCIO B", qualificacao_socio: { descricao: "Sócio" } }],
    estabelecimento: {
      situacao_cadastral: "ATIVA", estado: { sigla: "RJ" },
      cidade: { nome: "NITERÓI" }, atividade_principal: { id: "123", descricao: "Atividade" }
    }
  }, "42422253000101");
  assert.equal(record.empresa.capitalSocial, 12.5);
  assert.equal(record.endereco.uf, "RJ");
  assert.equal(record.regime.simples, true);
  assert.equal(record.atualizadoEm, "2026-11-14T03:00:00.000Z");
  assert.equal(record.socios[0].qualificacao, "Sócio");
});

test("createCnpjWsSource aceita CNPJ numérico e alfanumérico", async () => {
  const source = cnpjws.createCnpjWsSource(async () => ({ kind: "not_found", status: 404 }));
  assert.equal(source.supports("42422253000101"), true);
  assert.equal(source.supports("00000000E08G12"), true);
  assert.equal((await source.fetchCnpj("00000000E08G12")).kind, "not_found");
});

test("normalizeOpenCnpj converte capital brasileiro, CNAEs e QSA", () => {
  const record = open.normalizeOpenCnpj({
    razao_social: "EMPRESA OPEN", capital_social: "1.234,50",
    updated_at: "2026-11-17T19:30:37.6310295Z",
    tipo_logradouro: "RUA", logradouro: "DAS FLORES",
    cnaes: [
      { codigo: "111", descricao: "Principal", is_principal: true },
      { codigo: "222", descricao: "Secundária", is_principal: false }
    ],
    QSA: [{ nome_socio: "SÓCIO OPEN", cnpj_cpf_socio: "***123456**" }]
  }, "42422253000101");
  assert.equal(record.empresa.capitalSocial, 1234.5);
  assert.equal(record.endereco.logradouro, "RUA DAS FLORES");
  assert.equal(record.atividadePrincipal.codigo, "111");
  assert.equal(record.atividadesSecundarias[0].codigo, "222");
  assert.equal(record.atualizadoEm, "2026-11-17T19:30:37.6310295Z");
  assert.equal(record.cobertura.socios, "present");
});

test("normalizeMinhaReceita reutiliza schema aberto e traduz o tipo de sócio", () => {
  const record = minha.normalizeMinhaReceita({
    razao_social: "EMPRESA MINHA", descricao_situacao_cadastral: "ATIVA",
    cnae_fiscal: 123,
    qsa: [{ nome_socio: "SÓCIO MINHA", identificador_de_socio: 2 }]
  }, "42422253000101");
  assert.equal(record.empresa.razaoSocial, "EMPRESA MINHA");
  assert.equal(record.empresa.situacao, "ATIVA");
  assert.equal(record.atividadePrincipal.codigo, "123");
  assert.equal(record.socios[0].tipo, "Pessoa Física");
  assert.equal(record.cobertura.socios, "present");
});

test("as quatro fontes expõem prioridades de fallback e qualidade independentes", () => {
  const fake = new FakeJsonRequester({ kind: "not_found", status: 404 });
  const sources = [
    open.createOpenCnpjSource(fake.request), brasil.createBrasilApiSource(fake.request),
    minha.createMinhaReceitaSource(fake.request), cnpjws.createCnpjWsSource(fake.request)
  ];
  assert.deepEqual(sources.map(source => source.fallbackPriority), [1, 2, 3, 4]);
  assert.deepEqual(sources.map(source => source.qualityPriority), [1, 4, 3, 2]);
});
