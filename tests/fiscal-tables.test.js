"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const tables = require("../js/fiscal-tables.js");

for (const [id, uf, start, end, first, last] of [
  ["ufica", "RJ", 1997, 2027, "32,25", "187,80"],
  ["ufm-barra-mansa", "RJ", 2003, 2026, "1,12", "4,05"],
  ["ufesp", "SP", 1997, 2026, "7,93", "38,42"],
  ["ufemg", "MG", 2002, 2027, "1,0641", "6,0580"],
  ["ufm-passo-fundo", "RS", 1999, 2026, "0,9770", "5,1214"],
  ["ufm-criciuma", "SC", 2001, 2026, "31,92", "180,69"],
]) {
  test(`${id} mantém a série anual de ${start} a ${end} com fontes oficiais`, () => {
    const base = tables.find((item) => item.id === id);
    assert.equal(base.state, uf);
    assert.deepEqual(
      base.rates.map((rate) => rate.year),
      Array.from({ length: end - start + 1 }, (_, offset) => end - offset),
    );
    assert.equal(base.rates.at(-1).value, first);
    assert.equal(base.rates[0].value, last);
    for (const rate of base.rates) {
      assert.match(rate.source, /^https:\/\/[^/]+\.gov\.br\//);
      assert.ok(rate.reference);
    }
  });
}

test("as seis tabelas anuais estão disponíveis no catálogo da calculadora", () => {
  const catalog = require("../js/fiscal-catalog.js");
  assert.equal(tables.length, 6);
  for (const base of tables) {
    assert.ok(catalog.includes(base), base.id);
  }
});

test("UFEMG de 2002 remete à lei que antecede a série de resoluções", () => {
  const minas = tables.find((base) => base.id === "ufemg");
  const rate = minas.rates.find((item) => item.year === 2002);
  assert.equal(new URL(rate.source).hostname, "www.almg.gov.br");
  assert.match(rate.reference, /Lei 14\.136\/2001, art\. 6º/);
});
