"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const catalog = require("../js/fiscal-catalog.js");
const regions = require("../js/fiscal-regions.js");
const { parseFiscalDecimal } = require("../js/fiscal-math.js");

const ufSiglas = new Set([
  "AC",
  "AL",
  "AM",
  "AP",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MG",
  "MS",
  "MT",
  "PA",
  "PB",
  "PE",
  "PI",
  "PR",
  "RJ",
  "RN",
  "RO",
  "RR",
  "RS",
  "SC",
  "SE",
  "SP",
  "TO",
]);

const baseById = Object.fromEntries(regions.map((base) => [base.id, base]));

test("módulo exporta as bases fora do Rio com ids específicos", () => {
  assert.deepEqual(
    regions.map((base) => base.id),
    [
      "vrte-es",
      "upf-rs",
      "ufm-porto-alegre",
      "ufirce",
      "upfal",
      "ufr-pi",
      "ufm-manaus",
    ],
  );
  for (const base of regions) assert.ok(catalog.includes(base), base.id);
  assert.equal(new Set(regions.map((base) => base.id)).size, regions.length);
});

test("cada base declara UF válida, escopo e localização coerentes", () => {
  for (const base of regions) {
    assert.ok(ufSiglas.has(base.state), `${base.id}: UF inválida`);
    assert.ok(
      base.scope === "Estadual" || base.scope === "Municipal",
      `${base.id}: escopo ${base.scope}`,
    );
    if (base.scope === "Estadual") {
      assert.match(base.location, /^Estado d[eo] /, base.id);
    } else {
      assert.doesNotMatch(base.location, /Estado do/, base.id);
      assert.doesNotMatch(base.location, /-|,/, `${base.id}: cidade sem UF`);
    }
    assert.ok(base.rates.length > 0, `${base.id}: sem exercícios`);
  }
});

test("exercícios por base são únicos, decrescentes e crescem a partir de 1997", () => {
  for (const base of regions) {
    const years = base.rates.map((rate) => rate.year);
    assert.deepEqual([...new Set(years)], years, `${base.id}: ano repetido`);
    assert.deepEqual(
      years,
      [...years].sort((a, b) => b - a),
      `${base.id}: ordem não decrescente`,
    );
    assert.ok(
      years[years.length - 1] >= 1997,
      `${base.id}: série antes de 1997`,
    );
  }
});

const mirrors = new Map([
  ["upf-rs 2000", "LEFISC"],
  ["upf-rs 2001", "LEFISC"],
  ["upf-rs 2002", "LEFISC"],
  ["upfal 2021", "LegisWeb"],
  ["upfal 2022", "LegisWeb"],
  ["upfal 2025", "LegisWeb"],
  ["upfal 2027", "LegisWeb"],
  ["ufr-pi 2027", "LegisWeb"],
  ["ufm-manaus 2026", "LegisWeb"],
  ["ufm-manaus 2027", "LegisWeb"],
]);

test("todo exercício tem valor monetário válido e referência com fonte", () => {
  for (const base of regions) {
    for (const rate of base.rates) {
      const label = `${base.id} ${rate.year}`;
      assert.ok(
        parseFiscalDecimal(rate.value) > 0n,
        `${label}: valor ${rate.value} não é positivo`,
      );
      assert.ok(rate.reference.length > 0, `${label}: sem referência`);
      assert.ok(rate.source, label);
      const url = new URL(rate.source);
      assert.equal(url.protocol, "https:", label);
      if (/\.(gov|leg)\.br$/.test(url.hostname)) continue;
      if (
        base.id === "ufm-porto-alegre" &&
        /^(www\.)?prefeitura\.poa\.br$/.test(url.hostname)
      )
        continue;
      const mirror = mirrors.get(label);
      assert.ok(mirror, label);
      assert.equal(
        url.hostname,
        "www." + mirror.toLowerCase() + ".com.br",
        label,
      );
      assert.ok(rate.reference.includes("reprodução " + mirror), label);
    }
  }
});

test("cotações do exercício 2026 conferem com os atos oficiais", () => {
  const valores2026 = Object.fromEntries(
    regions.map((base) => [
      base.id,
      base.rates.find((rate) => rate.year === 2026)?.value,
    ]),
  );
  assert.deepEqual(valores2026, {
    "vrte-es": "4,9383",
    "upf-rs": "28,3264",
    "ufm-porto-alegre": "6,0411",
    ufirce: "6,29872",
    upfal: "37,62",
    "ufr-pi": "4,95",
    "ufm-manaus": "152,78",
  });
});

test("bases fora do Rio usam as cotações oficiais de 2027", () => {
  const valores2027 = Object.fromEntries(
    regions.map((base) => [
      base.id,
      base.rates.find((rate) => rate.year === 2027)?.value,
    ]),
  );
  assert.deepEqual(valores2027, {
    "vrte-es": "5,1669",
    "upf-rs": "29,7654",
    "ufm-porto-alegre": "6,3208",
    ufirce: "6,60208",
    upfal: "39,53",
    "ufr-pi": "5,19",
    "ufm-manaus": "159,34",
  });
});

test("UFIRCE de 2022 preserva as cinco casas decimais", () => {
  assert.equal(
    baseById.ufirce.rates.find((rate) => rate.year === 2022)?.value,
    "5,18625",
  );
});

test("séries de tabela contínua cobrem todos os exercícios publicados", () => {
  const cobertura = {
    "vrte-es": [2027, 1997],
    "upf-rs": [2027, 2000],
    "ufm-porto-alegre": [2027, 2009],
  };
  for (const [id, [ultimo, primeiro]] of Object.entries(cobertura)) {
    const anos = baseById[id].rates.map((rate) => rate.year);
    const esperados = [];
    for (let ano = ultimo; ano >= primeiro; ano -= 1) esperados.push(ano);
    assert.deepEqual(anos, esperados, `${id}: série com lacuna`);
  }
});

test("candidatos com atos avulsos listam apenas exercícios comprovados", () => {
  const exercicios = Object.fromEntries(
    regions.map((base) => [base.id, base.rates.map((rate) => rate.year)]),
  );
  assert.deepEqual(exercicios.ufirce, [2027, 2026, 2025, 2024, 2023, 2022, 2021]);
  assert.deepEqual(
    exercicios.upfal,
    [2027, 2026, 2025, 2024, 2023, 2022, 2021, 2020],
  );
  assert.deepEqual(exercicios["ufr-pi"], [2027, 2026, 2025, 2024]);
  assert.deepEqual(
    exercicios["ufm-manaus"],
    [2027, 2026, 2025, 2024, 2023, 2022],
  );
});

test("UPF-RS distingue as fontes das três faixas históricas", () => {
  const rates = baseById["upf-rs"].rates;
  for (const [year, value, host] of [
    [2000, "6,0755", "www.lefisc.com.br"],
    [2003, "7,7568", "www.sefaz.rs.gov.br"],
    [2008, "10,4257", "atendimento.receita.rs.gov.br"],
  ]) {
    const rate = rates.find((entry) => entry.year === year);
    assert.equal(rate.value, value);
    assert.equal(new URL(rate.source).hostname, host);
  }
});
