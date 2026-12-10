"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const {
  parseFiscalDecimal,
  formatFiscalScaled,
  convertFiscal,
} = require("../js/fiscal-math.js");
const catalog = require("../js/fiscal-catalog.js");

test("decimal brasileiro preserva seis casas e separadores de milhar", () => {
  assert.equal(parseFiscalDecimal("1.250,123456"), 1250123456n);
  assert.equal(parseFiscalDecimal(" 0 "), 0n);
  assert.equal(formatFiscalScaled(49604n, 2), "496,04");
  assert.equal(formatFiscalScaled(1n, 6), "0,000001");
});

test("entrada inválida não vira zero ou número parcial", () => {
  for (const input of [
    "",
    "-1",
    "1e3",
    "4.9604",
    "1,2345678",
    "NaN",
    "1.00",
    "1,000.50",
    "1000000000000",
  ]) {
    assert.throws(() => parseFiscalDecimal(input), /inválido.*6 decimais/);
  }
});

test("conversão usa toda a precisão da UFIR-RJ", () => {
  assert.equal(convertFiscal("100", "4,9604", "to-real"), "496,04");
  assert.equal(convertFiscal("10000", "4,9604", "to-real"), "49.604,00");
  assert.equal(convertFiscal("496,04", "4,9604", "to-unit"), "100,000000");
  assert.equal(convertFiscal("0", "4,9604", "to-real"), "0,00");
});

test("arredondamento comercial evita imprecisão binária e arredondamento intermediário", () => {
  assert.equal(convertFiscal("1", "1,005", "to-real"), "1,01");
  assert.equal(convertFiscal("1", "1,004999", "to-real"), "1,00");
  assert.equal(convertFiscal("1", "6", "to-unit"), "0,166667");
  assert.equal(convertFiscal("1.250,5", "220,74", "to-real"), "276.035,37");
  assert.equal(
    convertFiscal("999999999999", "999999999999", "to-real"),
    "999.999.999.998.000.000.000.001,00",
  );
});

test("cotação zero e direção desconhecida são rejeitadas", () => {
  assert.throws(
    () => convertFiscal("10", "0", "to-real"),
    /"0".*maior que zero/,
  );
  assert.throws(
    () => convertFiscal("10", "1", "invalid"),
    /"invalid".*to-real ou to-unit/,
  );
});

test("catálogo identifica municípios e mantém fontes por exercício", () => {
  assert.equal(new Set(catalog.map((base) => base.id)).size, catalog.length);
  assert.equal(
    catalog.find((base) => base.id === "ufir-rb").location,
    "Rio Bonito",
  );
  const rioBonito = catalog.find((base) => base.id === "ufir-rb");
  assert.equal(rioBonito.rates.length, 27);
  assert.deepEqual(
    rioBonito.rates.map((rate) => [rate.year, rate.value]),
    [
      [2000, "1,0641"],
      [2001, "1,1283"],
      [2002, "1,1283"],
      [2003, "1,3584"],
      [2004, "1,4924"],
      [2005, "1,6049"],
      [2006, "1,7046"],
      [2007, "1,7548"],
      [2008, "1,8269"],
      [2009, "1,9429"],
      [2010, "2,0243"],
      [2011, "2,1203"],
      [2012, "2,2898"],
      [2013, "2,4520"],
      [2014, "2,5812"],
      [2015, "2,7512"],
      [2016, "2,9837"],
      [2017, "3,2186"],
      [2018, "3,3055"],
      [2019, "3,4561"],
      [2020, "3,5416"],
      [2021, "3,6280"],
      [2022, "3,9723"],
      [2023, "4,3190"],
      [2024, "4,5180"],
      [2025, "4,795"],
      [2027, "5,1602"],
    ],
  );
  const marica = catalog.find((base) => base.id === "ufima");
  assert.equal(marica.rates.find((rate) => rate.year === 2027)?.value, "230,28");
  for (const base of catalog) {
    assert.equal(
      new Set(base.rates.map((rate) => rate.year)).size,
      base.rates.length,
    );
    for (const rate of base.rates) {
      assert.ok(parseFiscalDecimal(rate.value) > 0n);
      if (rate.source) assert.match(rate.source, /^https:\/\//);
      assert.ok(rate.reference);
    }
  }
});
