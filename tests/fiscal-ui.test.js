"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { initializeFiscalUi } = require("../js/fiscal-ui.js");
const { convertFiscal } = require("../js/fiscal-math.js");
const catalog = require("../js/fiscal-catalog.js");
const {
  FakeFiscalDocument,
  FakeFiscalClipboard,
} = require("./fiscal-fakes.js");

function fiscalFixture(options = {}) {
  const documentRef = new FakeFiscalDocument();
  const clipboard = new FakeFiscalClipboard();
  const el = (id) => documentRef.getElementById(id);
  for (const [id, value] of [
    ["fiscalBase", options.base ?? "ufir-rj"],
    ["fiscalYear", options.year ?? "2026"],
    ["fiscalDirection", "to-real"],
    ["fiscalAmount", "100"],
  ])
    el(id).value = value;
  initializeFiscalUi({
    documentRef,
    catalog: options.catalog ?? catalog,
    convert: convertFiscal,
    copy: clipboard.writeText.bind(clipboard),
    currentYear: options.currentYear ?? 2026,
  });
  return { el, clipboard };
}

test("inicialização calcula, mostra fonte e permite copiar", async () => {
  const { el, clipboard } = fiscalFixture();
  assert.equal(el("fiscalResult").textContent, "R$ 496,04");
  assert.equal(el("manualFields").hidden, true);
  assert.equal(
    el("fiscalCatalog").children.length,
    catalog.filter((base) => base.state === "RJ").length,
  );
  const years = new Set(
    catalog.flatMap((base) => base.rates.map((rate) => rate.year)),
  );
  assert.deepEqual(
    el("fiscalYear").children.map((option) => Number(option.value)),
    [...years].sort((a, b) => b - a),
  );
  assert.match(
    el("rateReference").children[0].href,
    /portal\.fazenda\.rj\.gov\.br/,
  );
  await el("copyCalculation").click();
  assert.match(clipboard.text, /496,04/);
  assert.equal(el("copyFeedback").textContent, "Cálculo copiado.");
  clipboard.fail = true;
  await el("copyCalculation").click();
  assert.match(el("copyFeedback").textContent, /bloqueou/);
});

test("ano padrão seleciona o ano atual quando disponível ou o último disponível da base", () => {
  const in2026 = fiscalFixture({ base: "", year: "", currentYear: 2026 });
  assert.equal(in2026.el("fiscalBase").value, "ufir-rj");
  assert.equal(in2026.el("fiscalYear").value, "2026");
  assert.equal(in2026.el("fiscalResult").textContent, "R$ 496,04");

  const in2025 = fiscalFixture({ base: "", year: "", currentYear: 2025 });
  assert.equal(in2025.el("fiscalYear").value, "2025");
  assert.equal(in2025.el("fiscalResult").textContent, "R$ 475,08");

  const in2027Fallback = fiscalFixture({
    base: "",
    year: "",
    currentYear: 2027,
  });
  assert.equal(in2027Fallback.el("fiscalYear").value, "2026");
  assert.equal(in2027Fallback.el("fiscalResult").textContent, "R$ 496,04");

  const in2028Fallback = fiscalFixture({
    base: "",
    year: "",
    currentYear: 2028,
  });
  assert.equal(in2028Fallback.el("fiscalYear").value, "2026");
  assert.equal(in2028Fallback.el("fiscalYear").children[0].value, "2028");

  const maricaIn2027 = fiscalFixture({
    base: "ufima",
    year: "",
    currentYear: 2027,
  });
  assert.equal(maricaIn2027.el("fiscalYear").value, "2027");
  assert.equal(maricaIn2027.el("fiscalResult").textContent, "R$ 23.028,00");

  const customIn2026 = fiscalFixture({
    base: "custom",
    year: "",
    currentYear: 2026,
  });
  assert.equal(customIn2026.el("fiscalError").textContent, "");
  assert.equal(customIn2026.el("fiscalYear").value, "2026");
});

test("trocar ano ou valor invalida o resultado e não reutiliza cotação", () => {
  const { el } = fiscalFixture();
  el("fiscalYear").value = "2025";
  el("fiscalYear").dispatchEvent({ type: "change" });
  assert.equal(el("fiscalResult").textContent, "—");
  assert.equal(el("copyCalculation").disabled, true);
  assert.equal(el("rateValue").textContent, "R$ 4,7508");
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 475,08");
  el("fiscalForm").dispatchEvent(new Event("input"));
  assert.equal(el("fiscalResult").textContent, "—");
});

test("ano sem cotação exige referência e registra cálculo manual", () => {
  const { el } = fiscalFixture({ base: "ufir-rb", year: "2027" });
  el("fiscalBase").value = "ufir-rj";
  el("fiscalBase").dispatchEvent({ type: "change" });
  assert.equal(el("manualFields").hidden, false);
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.match(el("fiscalError").textContent, /Referência vazia/);
  el("manualReference").value = "Cotação de teste";
  el("manualRate").value = "2,5";
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 250,00");
  assert.match(el("fiscalFormula").textContent, /UFIR-RJ.*Cotação manual/);
  el("fiscalDirection").value = "to-unit";
  el("fiscalDirection").dispatchEvent({ type: "change" });
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.match(el("fiscalResult").textContent, /^40,000000/);
});

test("UFIRB alterna entre decretos e a referência histórica de 2025", () => {
  const { el } = fiscalFixture();
  el("fiscalBase").value = "ufir-rb";
  el("fiscalYear").value = "2024";
  el("fiscalYear").dispatchEvent({ type: "change" });
  el("fiscalAmount").value = "100";
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 451,80");
  el("fiscalYear").value = "2025";
  el("fiscalYear").dispatchEvent({ type: "change" });
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 470,95");
  assert.equal(el("manualFields").hidden, true);
  assert.match(
    el("rateReference").textContent,
    /Referência histórica removida/,
  );
  assert.equal(el("rateReference").children.length, 0);
  assert.equal(el("copyCalculation").disabled, false);
  el("fiscalYear").value = "2027";
  el("fiscalYear").dispatchEvent({ type: "change" });
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 516,02");
  assert.match(el("rateReference").children[0].href, /riobonito\.rj\.gov\.br/);
});

test("ano sem fonte e base personalizada ficam no modo manual", () => {
  const { el } = fiscalFixture();
  el("fiscalBase").value = "ufir-q";
  el("fiscalYear").value = "2000";
  el("fiscalYear").dispatchEvent({ type: "change" });
  assert.equal(el("manualFields").hidden, false);
  el("fiscalBase").value = "custom";
  el("fiscalBase").dispatchEvent({ type: "change" });
  el("manualReference").value = "Teste";
  el("manualRate").value = "0";
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "—");
  assert.equal(el("copyCalculation").disabled, true);
  assert.match(el("fiscalError").textContent, /maior que zero/);
});

test("UFIRB de 2026 usa o decreto municipal sem entrada manual", () => {
  const { el } = fiscalFixture({ base: "ufir-rb", year: "2026" });
  assert.equal(el("manualFields").hidden, true);
  assert.equal(el("rateValue").textContent, "R$ 4,9511");
  assert.equal(el("fiscalResult").textContent, "R$ 495,11");
  assert.match(el("rateReference").children[0].href, /decreto-105-2025\.pdf$/);
});

test("UFIR-RJ de 2000 informa a vigência limitada a novembro e dezembro", () => {
  const { el } = fiscalFixture({ year: "2000" });
  assert.equal(el("fiscalResult").textContent, "R$ 106,41");
  assert.match(el("rateReference").children[0].textContent, /nov\. e dez\./);
});

test("UFIRB distingue registros anteriores à criação da unidade municipal", () => {
  const { el } = fiscalFixture({ base: "ufir-rb", year: "2002" });
  assert.match(el("rateReference").textContent, /anterior à criação/);
  el("fiscalYear").value = "2003";
  el("fiscalYear").dispatchEvent({ type: "change" });
  assert.match(el("rateReference").textContent, /19\/12\/2003/);
});

test("filtrar o estado troca a base e mantém exercício e quantidade", () => {
  const { el } = fiscalFixture({ year: "2025" });
  assert.equal(el("fiscalState").value, "RJ");
  el("fiscalAmount").value = "10";
  el("fiscalState").value = "SP";
  el("fiscalState").dispatchEvent({ type: "change" });
  assert.equal(el("fiscalBase").value, "ufesp");
  assert.equal(el("fiscalYear").value, "2025");
  assert.equal(
    el("fiscalCatalog").children.length,
    catalog.filter((base) => base.state === "SP").length,
  );
  assert.equal(el("rateLocation").textContent, "Estado de São Paulo (SP)");
  assert.equal(el("copyCalculation").disabled, true);
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 370,20");
});

test("todos os estados distingue UFMs e permite escolher uma pelo cartão", async () => {
  const { el, clipboard } = fiscalFixture({ base: "ufm-criciuma" });
  assert.equal(el("fiscalState").value, "SC");
  el("fiscalState").value = "";
  el("fiscalState").dispatchEvent({ type: "change" });
  assert.equal(el("fiscalBase").value, "ufm-criciuma");
  const cards = el("fiscalCatalog").children;
  assert.equal(cards.length, catalog.length - 1);
  const card = cards.find(
    (item) => item.children[2].textContent === "Passo Fundo",
  );
  assert.equal(card.children[0].textContent, "RS · Municipal");
  card.children.at(-1).click();
  assert.equal(el("fiscalBase").value, "ufm-passo-fundo");
  assert.equal(el("fiscalAmount").focused, true);
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 512,14");
  await el("copyCalculation").click();
  assert.match(clipboard.text, /Passo Fundo \(RS\)/);
});

test("a troca de UF descarta valores manuais e indica anos sem cotação", () => {
  const { el } = fiscalFixture({ base: "custom", year: "1997" });
  el("manualRate").value = "1,50";
  el("manualReference").value = "Tabela de teste";
  el("fiscalState").value = "MG";
  el("fiscalState").dispatchEvent({ type: "change" });
  assert.equal(el("fiscalBase").value, "ufemg");
  assert.equal(el("manualRate").value, "");
  assert.equal(el("manualReference").value, "");
  assert.equal(
    el("fiscalYear").children.find((option) => option.value === "1997")
      .textContent,
    "1997 · manual",
  );
  assert.equal(el("fiscalBase").children.at(-1).value, "custom");
  el("fiscalYear").value = "2002";
  el("fiscalYear").dispatchEvent({ type: "change" });
  assert.equal(el("manualFields").hidden, true);
  assert.equal(el("rateValue").textContent, "R$ 1,0641");
});

test("cartão sem cotação mantém o exercício e leva ao campo manual", () => {
  const { el } = fiscalFixture({ base: "ufica", year: "1997" });
  const cards = el("fiscalCatalog").children;
  const card = cards.find((item) => item.children[2].textContent === "Maricá");
  card.children.at(-1).click();
  assert.equal(el("fiscalYear").value, "1997");
  assert.equal(el("manualRate").focused, true);
  assert.equal(el("copyCalculation").disabled, true);
});

test("editar uma cotação manual limpa o resumo mesmo após erro", async () => {
  const { el, clipboard } = fiscalFixture({ base: "custom" });
  el("manualRate").value = "2,50";
  el("manualReference").value = "Referência de teste";
  el("fiscalForm").dispatchEvent(new Event("submit"));
  await el("copyCalculation").click();
  assert.ok(clipboard.text.endsWith("Referência de teste"));
  el("manualRate").value = "0";
  el("fiscalForm").dispatchEvent(new Event("input"));
  assert.equal(el("rateValue").textContent, "Informado manualmente");
  assert.doesNotMatch(el("rateReference").textContent, /de teste/);
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.match(el("fiscalError").textContent, /maior que zero/);
  assert.equal(el("copyCalculation").disabled, true);
  assert.doesNotMatch(el("rateValue").textContent, /2,50/);
});

test("o cartão ativo identifica a unidade e a cópia contém a fonte oficial", async () => {
  const { el, clipboard } = fiscalFixture({ base: "ufesp" });
  const card = el("fiscalCatalog").children.find(
    (item) => item.children[1].textContent === "UFESP",
  );
  const button = card.children.at(-1);
  assert.equal(button.disabled, true);
  assert.equal(button.textContent, "Selecionada");
  assert.match(button.attributes["aria-label"], /UFESP.*São Paulo/);
  assert.match(
    card.children.at(-2).attributes["aria-label"],
    /São Paulo.*2026/,
  );
  button.click();
  await el("copyCalculation").click();
  assert.equal(clipboard.text.split("\n").length, 5);
  assert.match(
    clipboard.text,
    /Valores da UFESP • SEFAZ-SP\nhttps:\/\/legislacao\.fazenda\.sp\.gov\.br/,
  );
});

test("mudar o exercício preserva as opções do seletor focado", () => {
  const { el } = fiscalFixture();
  const year = el("fiscalYear");
  const option = year.children[0];
  year.value = "2024";
  year.dispatchEvent({ type: "change" });
  assert.equal(year.children[0], option);
  assert.equal(el("rateYear").textContent, "2024");
});

test("UFIRB calcula automaticamente ao iniciar em 2025", () => {
  const { el } = fiscalFixture({
    base: "ufir-rb",
    year: "",
    currentYear: 2025,
  });
  assert.equal(el("fiscalError").textContent, "");
  assert.equal(el("fiscalYear").value, "2025");
  assert.equal(el("manualFields").hidden, true);
  assert.equal(el("fiscalResult").textContent, "R$ 470,95");
});

test("filtro do RS distingue a UPF estadual das duas UFMs municipais", () => {
  const { el } = fiscalFixture();
  el("fiscalState").value = "RS";
  el("fiscalState").dispatchEvent({ type: "change" });
  assert.equal(el("fiscalBase").value, "upf-rs");
  const labels = el("fiscalBase").children.map((option) => option.textContent);
  assert.ok(labels.includes("UFM · Porto Alegre (RS)"));
  assert.ok(labels.includes("UFM · Passo Fundo (RS)"));
  el("fiscalBase").value = "ufm-porto-alegre";
  el("fiscalBase").dispatchEvent({ type: "change" });
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 604,11");
  assert.equal(el("rateLocation").textContent, "Porto Alegre (RS)");
});

test("cartão de Rio Bonito mostra a cotação histórica de 2025", () => {
  const { el } = fiscalFixture({ year: "2025" });
  const card = el("fiscalCatalog").children.find(
    (item) => item.children[2].textContent === "Rio Bonito",
  );
  assert.match(card.textContent, /4,7095.*Referência histórica/);
  card.children.at(-1).click();
  assert.equal(el("fiscalError").textContent, "");
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 470,95");
});
