"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const tools = require("../js/cnpj.js");

test("normalizeCnpj preserva letras e remove apenas a máscara", () => {
  assert.equal(tools.normalizeCnpj(" 00.000.000/e08g-12 "), "00000000E08G12");
});

test("validateCnpj aceita CNPJs numéricos antes rejeitados pelo protótipo", () => {
  for (const cnpj of ["33.000.167/0001-01", "42.422.253/0001-01", "19.131.243/0001-97"]) {
    assert.equal(tools.validateCnpj(cnpj).valid, true, cnpj);
  }
});

test("validateCnpj aceita o primeiro CNPJ alfanumérico oficial", () => {
  assert.deepEqual(tools.validateCnpj("00.000.000/E08G-12"), {
    cnpj: "00000000E08G12",
    valid: true,
    reason: "valid"
  });
});

test("validateCnpj distingue formato, repetição e dígitos incorretos", () => {
  assert.equal(tools.validateCnpj("ABC").reason, "invalid_format");
  assert.equal(tools.validateCnpj("00.000.000/0000-00").reason, "repeated_digits");
  assert.equal(tools.validateCnpj("33.000.167/0001-02").reason, "check_digits");
});

test("parseCnpjInput deduplica preservando a primeira ocorrência", () => {
  const parsed = tools.parseCnpjInput("33.000.167/0001-01; 33000167000101, inválido");
  assert.equal(parsed.valid.length, 1);
  assert.equal(parsed.invalid.length, 1);
  assert.equal(parsed.duplicateCount, 1);
  assert.equal(parsed.entries[0].original, "33.000.167/0001-01");
});

test("formatCnpj mascara identificadores numéricos e alfanuméricos", () => {
  assert.equal(tools.formatCnpj("00000000E08G12"), "00.000.000/E08G-12");
  assert.equal(tools.formatCnpj("33000167000101"), "33.000.167/0001-01");
});
