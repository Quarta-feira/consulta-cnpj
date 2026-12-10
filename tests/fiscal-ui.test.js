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

function fiscalFixture() {
  const documentRef = new FakeFiscalDocument();
  const clipboard = new FakeFiscalClipboard();
  const el = (id) => documentRef.getElementById(id);
  for (const [id, value] of [
    ["fiscalBase", "ufir-rj"],
    ["fiscalYear", "2026"],
    ["fiscalDirection", "to-real"],
    ["fiscalAmount", "100"],
  ])
    el(id).value = value;
  initializeFiscalUi({
    documentRef,
    catalog,
    convert: convertFiscal,
    copy: clipboard.writeText.bind(clipboard),
  });
  return { el, clipboard };
}

test("inicialização calcula, mostra fonte e permite copiar", async () => {
  const { el, clipboard } = fiscalFixture();
  assert.equal(el("fiscalResult").textContent, "R$ 496,04");
  assert.equal(el("manualFields").hidden, true);
  assert.equal(el("fiscalCatalog").children.length, 4);
  assert.equal(el("fiscalYear").children.length, 27);
  assert.equal(el("fiscalYear").children.at(-1).value, "2000");
  assert.match(el("rateReference").children[0].href, /tjrj/);
  await el("copyCalculation").click();
  assert.match(clipboard.text, /496,04/);
  assert.equal(el("copyFeedback").textContent, "Cálculo copiado.");
  clipboard.fail = true;
  await el("copyCalculation").click();
  assert.match(el("copyFeedback").textContent, /bloqueou/);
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

test("Rio Bonito exige cotação e referência próprias e registra cálculo manual", () => {
  const { el } = fiscalFixture();
  el("fiscalBase").value = "ufir-rb";
  el("fiscalBase").dispatchEvent({ type: "change" });
  assert.equal(el("manualFields").hidden, false);
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.match(el("fiscalError").textContent, /Referência vazia/);
  el("manualReference").value = "Cotação de teste";
  el("manualRate").value = "2,5";
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.equal(el("fiscalResult").textContent, "R$ 250,00");
  assert.match(el("fiscalFormula").textContent, /UFIR-RB.*Cotação manual/);
  el("fiscalDirection").value = "to-unit";
  el("fiscalDirection").dispatchEvent({ type: "change" });
  el("fiscalForm").dispatchEvent(new Event("submit"));
  assert.match(el("fiscalResult").textContent, /^40,000000/);
});

test("UFIRB usa a série da tabela em 2024 e 2025", () => {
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
  assert.equal(el("fiscalResult").textContent, "R$ 479,50");
  assert.equal(
    el("rateReference").textContent,
    "Tabela histórica local da UFIRB",
  );
});

test("ano sem fonte e base personalizada ficam no modo manual", () => {
  const { el } = fiscalFixture();
  el("fiscalBase").value = "ufir-q";
  el("fiscalYear").value = "2024";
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
