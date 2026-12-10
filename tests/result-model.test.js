"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const model = require("../js/result-model.js");

test("optionalText remove espaços e preserva zero", () => {
  assert.equal(model.optionalText(" nome "), "nome");
  assert.equal(model.optionalText(0), "0");
  assert.equal(model.optionalText(" "), null);
});

test("optionalNumber aceita apenas números finitos", () => {
  assert.equal(model.optionalNumber("10.5"), 10.5);
  assert.equal(model.optionalNumber("texto"), null);
  assert.equal(model.optionalNumber(""), null);
});

test("optionalBoolean reconhece indicadores documentados", () => {
  assert.equal(model.optionalBoolean("SIM"), true);
  assert.equal(model.optionalBoolean("NÃO"), false);
  assert.equal(model.optionalBoolean("Não"), false);
  assert.equal(model.optionalBoolean(null), null);
});

test("normalizeCompanySize une representações equivalentes sem apagar valores desconhecidos", () => {
  assert.equal(model.normalizeCompanySize("MICRO EMPRESA"), "Microempresa (ME)");
  assert.equal(model.normalizeCompanySize("Microempresa (ME)"), "Microempresa (ME)");
  assert.equal(model.normalizeCompanySize("EMPRESA DE PEQUENO PORTE"), "Empresa de Pequeno Porte (EPP)");
  assert.equal(model.normalizeCompanySize("PORTE ESPECIAL"), "PORTE ESPECIAL");
});

test("listOrEmpty impede que valores escalares virem listas", () => {
  assert.deepEqual(model.listOrEmpty([1]), [1]);
  assert.deepEqual(model.listOrEmpty({ 0: 1 }), []);
});

test("createEmptyRecord cria listas independentes e contrato completo", () => {
  const first = model.createEmptyRecord("1");
  const second = model.createEmptyRecord("2");
  first.socios.push({ nome: "A" });
  assert.equal(second.socios.length, 0);
  assert.equal(first.empresa.razaoSocial, null);
  assert.equal(first.cnpj, "1");
});
