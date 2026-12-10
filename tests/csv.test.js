"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const csv = require("../js/csv.js");
const model = require("../js/result-model.js");
const multiSource = require("../js/multi-source-model.js");

function successfulResult() {
  const record = model.createEmptyRecord("33000167000101");
  record.empresa.razaoSocial = "=EMPRESA; TESTE";
  record.socios.push({
    nome: "+SÓCIO", tipo: "PF", documento: null, qualificacao: "Sócio",
    dataEntrada: null, representanteNome: null, representanteDocumento: null
  });
  return { record, source: "BrasilAPI", consultedAt: "2026-08-24T00:00:00.000Z" };
}

test("serializeCsv usa BOM, ponto e vírgula, aspas e proteção de fórmula", () => {
  const output = csv.serializeCsv([["nome", "valor"], ["A;B", "=2+2"]]);
  assert.ok(output.startsWith("\uFEFF"));
  assert.match(output, /"A;B";'=2\+2/);
});

test("createCompaniesCsv exporta uma empresa por resultado válido", () => {
  const output = csv.createCompaniesCsv([successfulResult(), { record: null }]);
  assert.match(output, /cnpj;razao_social/);
  assert.match(output, /33000167000101/);
  assert.match(output, /'=EMPRESA/);
});

test("createPartnersCsv exporta um sócio por linha", () => {
  const output = csv.createPartnersCsv([successfulResult()]);
  assert.match(output, /cnpj;razao_social;socio/);
  assert.match(output, /'\+SÓCIO/);
});

test("createPartnersCsv preserva múltiplas fontes que confirmam o sócio", () => {
  const result = successfulResult();
  result.record.socios[0].fontes = ["OpenCNPJ", "CNPJ.ws"];
  const output = csv.createPartnersCsv([result]);
  assert.match(output, /OpenCNPJ, CNPJ\.ws/);
});

function auditResult() {
  const openRecord = model.createEmptyRecord("42422253000101");
  openRecord.empresa.razaoSocial = "EMPRESA";
  openRecord.empresa.nomeFantasia = "PRINCIPAL";
  openRecord.cobertura.socios = "present";
  openRecord.atividadesSecundarias = [
    { codigo: "111", descricao: "COMUM" }, { codigo: "222", descricao: "SÓ PRINCIPAL" }
  ];
  openRecord.socios = [{ nome: "ANA", documento: "***123456**", qualificacao: "Administradora" }];
  const wsRecord = model.createEmptyRecord("42422253000101");
  wsRecord.empresa.razaoSocial = "empresa";
  wsRecord.empresa.nomeFantasia = "DIVERGENTE";
  wsRecord.endereco.uf = "RJ";
  wsRecord.cobertura.socios = "present";
  wsRecord.atividadesSecundarias = [
    { codigo: "111", descricao: "COMUM" }, { codigo: "333", descricao: "SÓ ALTERNATIVA" }
  ];
  wsRecord.socios = [{ nome: "ANA", documento: "***123456**", qualificacao: "Sócia" }];
  const observations = [
    multiSource.createSourceObservation({ key: "open", name: "OpenCNPJ", qualityPriority: 1 }, openRecord, "2026-08-24T00:00:00Z"),
    multiSource.createSourceObservation({ key: "ws", name: "CNPJ.ws", qualityPriority: 2 }, wsRecord, "2026-08-24T00:01:00Z")
  ];
  const consolidation = multiSource.consolidateObservations(observations);
  return {
    cnpj: openRecord.cnpj, source: consolidation.primarySource,
    record: consolidation.record, observations, consolidation
  };
}

test("createAuditCsv exporta todos os valores observados e classifica diferenças", () => {
  const output = csv.createAuditCsv([auditResult()]);
  assert.match(output, /cnpj;fonte;qualidade;categoria;item;campo;valor_observado/);
  assert.match(output, /OpenCNPJ;1;empresa;;razaoSocial;EMPRESA;EMPRESA;confirmado/);
  assert.match(output, /CNPJ\.ws;2;empresa;;nomeFantasia;DIVERGENTE;PRINCIPAL;divergente/);
  assert.match(output, /CNPJ\.ws;2;endereco;;uf;RJ;RJ;exclusivo/);
  assert.match(output, /CNPJ\.ws;2;atividade_secundaria;111;descricao;COMUM;COMUM;confirmado/);
  assert.match(output, /CNPJ\.ws;2;atividade_secundaria;333;descricao;SÓ ALTERNATIVA;;divergente/);
  assert.match(output, /CNPJ\.ws;2;socio;document:123456;qualificacao;Sócia;Administradora;divergente/);
});
