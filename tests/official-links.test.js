"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createReceiptUrl } = require("../js/official-links.js");

test("createReceiptUrl preenche o CNPJ numérico na rota oficial", () => {
  assert.equal(
    createReceiptUrl("00.000.000/0001-91"),
    "https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp?cnpj=00000000000191"
  );
});

test("createReceiptUrl preserva CNPJ alfanumérico normalizado", () => {
  assert.match(createReceiptUrl("00.000.000/e08g-12"), /cnpj=00000000E08G12$/);
});

test("createReceiptUrl rejeita CNPJ inválido antes de criar o link", () => {
  assert.equal(createReceiptUrl("123"), null);
});
