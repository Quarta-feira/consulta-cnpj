"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const resultModel = require("../js/result-model.js");
const multiSource = require("../js/multi-source-model.js");

function source(key, name, qualityPriority) {
  return { key, name, qualityPriority };
}

function observation(sourceDefinition, configure) {
  const record = resultModel.createEmptyRecord("42422253000101");
  configure(record);
  return multiSource.createSourceObservation(sourceDefinition, record, "2026-08-24T00:00:00.000Z");
}

test("sortByQuality não confunde qualidade com ordem recebida", () => {
  const lower = { sourceName: "Baixa", qualityPriority: 4 };
  const higher = { sourceName: "Alta", qualityPriority: 1 };
  assert.deepEqual(multiSource.sortByQuality([lower, higher]), [higher, lower]);
});

test("consolidação prioriza qualidade, preenche ausências e preserva conflitos", () => {
  const open = observation(source("open", "OpenCNPJ", 1), record => {
    record.empresa.razaoSocial = "EMPRESA Á";
    record.empresa.nomeFantasia = "PRINCIPAL";
  });
  const ws = observation(source("ws", "CNPJ.ws", 2), record => {
    record.empresa.razaoSocial = "empresa a";
    record.empresa.nomeFantasia = "DIVERGENTE";
    record.endereco.uf = "RJ";
  });
  const result = multiSource.consolidateObservations([ws, open]);
  assert.equal(result.primarySource, "OpenCNPJ");
  assert.equal(result.record.empresa.nomeFantasia, "PRINCIPAL");
  assert.equal(result.record.endereco.uf, "RJ");
  assert.deepEqual(result.fieldSources["empresa.razaoSocial"], ["OpenCNPJ", "CNPJ.ws"]);
  assert.equal(result.conflicts["empresa.nomeFantasia"][0].value, "DIVERGENTE");
});

test("sócio confirmado acumula fontes e sócio exclusivo permanece divergência", () => {
  const open = observation(source("open", "OpenCNPJ", 1), record => {
    record.cobertura.socios = "present";
    record.socios = [{ nome: "ANA", documento: "***123456**", tipo: "PF" }];
  });
  const ws = observation(source("ws", "CNPJ.ws", 2), record => {
    record.cobertura.socios = "present";
    record.socios = [
      { nome: "ANA SILVA", documento: "***123456**", tipo: "PF" },
      { nome: "BRUNO", documento: "***654321**", tipo: "PF" }
    ];
  });
  const result = multiSource.consolidateObservations([ws, open]);
  assert.equal(result.partnerSummary.count, 1);
  assert.deepEqual(result.record.socios[0].fontes, ["OpenCNPJ", "CNPJ.ws"]);
  assert.equal(result.partnerSummary.divergences[0].socios[0].nome, "BRUNO");
  assert.deepEqual(result.partnerSummary.countsBySource, { OpenCNPJ: 1, "CNPJ.ws": 2 });
});

test("QSA vazio da melhor fonte não incorpora sócios exclusivos de outra base", () => {
  const open = observation(source("open", "OpenCNPJ", 1), record => {
    record.cobertura.socios = "empty";
  });
  const ws = observation(source("ws", "CNPJ.ws", 2), record => {
    record.cobertura.socios = "present";
    record.socios = [{ nome: "SÓCIO ANTIGO", documento: "***999999**" }];
  });
  const result = multiSource.consolidateObservations([ws, open]);
  assert.equal(result.partnerSummary.primarySource, "OpenCNPJ");
  assert.equal(result.partnerSummary.count, 0);
  assert.equal(result.partnerSummary.divergences[0].sourceName, "CNPJ.ws");
});

test("QSA indisponível permite usar a próxima fonte que declarou cobertura", () => {
  const open = observation(source("open", "OpenCNPJ", 1), () => {});
  const ws = observation(source("ws", "CNPJ.ws", 2), record => {
    record.cobertura.socios = "present";
    record.socios = [{ nome: "SÓCIO ATUAL", documento: "***777777**" }];
  });
  const result = multiSource.consolidateObservations([open, ws]);
  assert.equal(result.partnerSummary.primarySource, "CNPJ.ws");
  assert.equal(result.record.socios[0].nome, "SÓCIO ATUAL");
});

test("partnerIdentity exige tupla completa quando não existe documento informativo", () => {
  const first = { nome: "ANA", tipo: "PF", qualificacao: "Sócia", dataEntrada: "2020-01-01" };
  const changed = { ...first, qualificacao: "Administradora" };
  assert.notEqual(multiSource.partnerIdentity(first), multiSource.partnerIdentity(changed));
});

test("atualizadoEm acompanha a fonte principal sem gerar divergência", () => {
  const open = observation(source("opencnpj", "OpenCNPJ", 1), record => {
    record.empresa.razaoSocial = "ACME";
    record.atualizadoEm = "2026-11-17T19:30:37Z";
  });
  const ws = observation(source("cnpjws", "CNPJ.ws", 2), record => {
    record.empresa.razaoSocial = "ACME";
    record.atualizadoEm = "2026-11-14T03:00:00Z";
  });
  const result = multiSource.consolidateObservations([ws, open]);
  assert.equal(result.record.atualizadoEm, "2026-11-17T19:30:37Z");
  assert.deepEqual(result.conflicts, {});

  const openWithoutDate = observation(source("opencnpj", "OpenCNPJ", 1), record => {
    record.empresa.razaoSocial = "ACME";
  });
  const withoutPrimaryDate = multiSource.consolidateObservations([ws, openWithoutDate]);
  assert.equal(withoutPrimaryDate.record.atualizadoEm, null);
});
