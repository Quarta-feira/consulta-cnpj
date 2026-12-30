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
  assert.equal(rioBonito.rates.length, 28);
  assert.deepEqual(
    rioBonito.rates.map((rate) => [rate.year, rate.value]),
    [
      [2027, "5,1602"],
      [2026, "4,9511"],
      [2025, "4,7095"],
      [2024, "4,5180"],
      [2023, "4,3190"],
      [2022, "3,9723"],
      [2021, "3,6280"],
      [2020, "3,5416"],
      [2019, "3,4561"],
      [2018, "3,3055"],
      [2017, "3,2186"],
      [2016, "2,9837"],
      [2015, "2,7512"],
      [2014, "2,5812"],
      [2013, "2,4520"],
      [2012, "2,2898"],
      [2011, "2,1203"],
      [2010, "2,0243"],
      [2009, "1,9429"],
      [2008, "1,8269"],
      [2007, "1,7548"],
      [2006, "1,7046"],
      [2005, "1,6049"],
      [2004, "1,4924"],
      [2003, "1,3584"],
      [2002, "1,1283"],
      [2001, "1,1283"],
      [2000, "1,0641"],
    ],
  );
  const marica = catalog.find((base) => base.id === "ufima");
  assert.equal(
    marica.rates.find((rate) => rate.year === 2027)?.value,
    "230,28",
  );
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

test("UFIR-RJ mantém a série estadual sem lacunas nem valores municipais", () => {
  const { rates } = catalog.find((base) => base.id === "ufir-rj");
  assert.deepEqual(
    rates.map((rate) => rate.year).sort(),
    Array.from({ length: 28 }, (_, index) => 2000 + index),
  );
  assert.equal(rates.find((rate) => rate.year === 2002).value, "1,2130");
  assert.equal(rates.find((rate) => rate.year === 2027).value, "5,2122");
  for (const rate of rates) {
    const expectedSource =
      rate.year === 2027
        ? "https://www.legisweb.com.br/legislacao/?id=506999"
        : "https://portal.fazenda.rj.gov.br/pagamentos/ufir-rj/";
    assert.equal(rate.source, expectedSource, `UFIR-RJ ${rate.year}`);
  }
});

test("cotações históricas preservam o valor publicado e a fonte do exercício", () => {
  for (const [id, year, value, document] of [
    ["ufir-rb", 2022, "3,9723", "decreto-119-2021.pdf"],
    ["ufir-rb", 2024, "4,5180", "decreto-381-2023.pdf"],
    ["ufima", 2009, "85,75", "jom-especial-015.pdf"],
    ["ufima", 2015, "120,60", "jom-especial-140.pdf"],
    ["ufima", 2017, "144,67", "Decreto-no-090-2016-Catrima-2017.pdf"],
    ["ufir-q", 2017, "3,2546", "doq-938.pdf"],
    ["ufir-q", 2021, "3,6881", "doq-966-29-12-2020.pdf"],
    ["ufir-q", 2025, "4,7896", "doq-244-30-de-dezembro-de-2024.pdf"],
  ]) {
    const base = catalog.find((item) => item.id === id);
    const rate = base.rates.find((item) => item.year === year);
    assert.equal(rate?.value, value, `${id} ${year}`);
    assert.ok(rate.source.includes(document), `${id} ${year} — ${rate.source}`);
  }
});

test("UFIR-Q de 2022 aponta para a republicação com o número corrigido", () => {
  const { rates } = catalog.find((base) => base.id === "ufir-q");
  const rate = rates.find((item) => item.year === 2022);
  assert.equal(rate.value, "4,0588");
  assert.match(rate.reference, /2731\/2021/);
  assert.ok(rate.source.endsWith("doq-245-27-12-2021.pdf#page=3"));
});

test("todas as unidades cadastradas identificam UF, localidade e esfera", () => {
  for (const base of catalog.filter((item) => item.id !== "custom")) {
    assert.match(base.state, /^[A-Z]{2}$/, base.id);
    assert.match(base.symbol, /\S/, base.id);
    assert.match(base.location, /\S/, base.id);
    assert.match(base.scope, /^(Estadual|Municipal)$/, base.id);
  }
});
