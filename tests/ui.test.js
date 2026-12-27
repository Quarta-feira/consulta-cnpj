"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createUi } = require("../js/ui.js");
const model = require("../js/result-model.js");
const { FakeUiDocument } = require("./fakes.js");

test("createUi expõe apenas as operações usadas pelo aplicativo", () => {
  const ui = createUi({ getElementById() { return null; } });
  assert.deepEqual(Object.keys(ui).sort(), [
    "renderInputStats", "renderProgress", "renderResults", "renderTiming", "setActivity",
    "setRunning", "upsertResult"
  ]);
});

function multifonteResult(cnpj = "42422253000101", companyName = "EMPRESA") {
  const record = model.createEmptyRecord(cnpj);
  record.empresa.razaoSocial = companyName;
  record.cobertura.socios = "present";
  record.socios = [{
    nome: "SÓCIO", tipo: "PF", documento: "***123456**",
    qualificacao: "Administrador", dataEntrada: null,
    representanteNome: null, representanteDocumento: null,
    fontes: ["OpenCNPJ", "CNPJ.ws"]
  }];
  return {
    cnpj: record.cnpj, status: "success", source: "OpenCNPJ", attempts: [], usedFallback: true,
    record, consultationComplete: false, observations: [
      { sourceKey: "open", sourceName: "OpenCNPJ", record }
    ],
    consolidation: {
      conflicts: { "empresa.nomeFantasia": [{ sourceName: "CNPJ.ws", value: "OUTRO" }] },
      partnerSummary: { count: 1, divergences: [{ sourceName: "CNPJ.ws", socios: [{}] }] }
    }
  };
}

test("renderResults mostra contagem, fontes do sócio e ação complementar", () => {
  const documentRef = new FakeUiDocument();
  let requestedCnpj = null;
  const ui = createUi(documentRef, {
    onConsultAdditional(cnpj) { requestedCnpj = cnpj; }
  });
  ui.renderResults([multifonteResult()]);
  assert.equal(documentRef.elements.summary.children[1].textContent, "fallback: 1");
  const companyCells = documentRef.companyBody.children[0].children;
  assert.equal(companyCells[4].textContent, "1 ⚠");
  assert.equal(companyCells[6].children[1].textContent, "⚠ 2 divergência(s)");
  assert.equal(companyCells[7].className, "actions-stack");
  assert.equal(companyCells[7].children.length, 2);
  assert.equal(companyCells[7].children[0].textContent, "Receita Federal");
  assert.equal(companyCells[7].children[0].attributes["aria-label"],
    "Emitir comprovante na Receita Federal");
  companyCells[7].children[1].click();
  assert.equal(requestedCnpj, "42422253000101");
  const detailRow = documentRef.companyBody.children[1];
  assert.equal(detailRow.hidden, true);
  assert.equal(detailRow.children[0].attributes.colspan, "9");
  documentRef.companyTableShell.scrollLeft = 300;
  companyCells[8].children[0].click();
  assert.equal(detailRow.hidden, false);
  assert.equal(companyCells[8].children[0].hidden, false);
  assert.equal(companyCells[8].children[0].textContent, "Ocultar dados");
  assert.equal(documentRef.companyTableShell.scrollLeft, 0);
  const sourceBreakdown = detailRow.children[0].children[0].children[1];
  assert.match(sourceBreakdown.children[0].textContent, /2 divergência/);
  assert.match(sourceBreakdown.children[1].children[0].textContent, /2 divergência/);
  companyCells[8].children[0].click();
  assert.equal(detailRow.hidden, true);
  assert.equal(companyCells[8].children[0].textContent, "Ver dados");
  const partnerCells = documentRef.partnerBody.children[0].children;
  assert.equal(partnerCells[6].textContent, "OpenCNPJ, CNPJ.ws");
});

test("upsertResult preserva linhas e detalhes abertos de outros CNPJs", () => {
  const documentRef = new FakeUiDocument();
  const ui = createUi(documentRef);
  const first = multifonteResult();
  ui.renderResults([first]);
  const originalCompanyRow = documentRef.companyBody.children[0];
  const originalDetailRow = documentRef.companyBody.children[1];
  const originalPartnerRow = documentRef.partnerBody.children[0];
  originalCompanyRow.children[8].children[0].click();
  const second = multifonteResult("33000167000101", "SEGUNDA EMPRESA");
  ui.upsertResult(second, [first, second]);
  assert.equal(documentRef.companyBody.children[0], originalCompanyRow);
  assert.equal(documentRef.companyBody.children[1], originalDetailRow);
  assert.equal(documentRef.partnerBody.children[0], originalPartnerRow);
  assert.equal(originalDetailRow.hidden, false);
  assert.equal(documentRef.companyBody.children[2].children[1].textContent, "SEGUNDA EMPRESA");
});

test("upsertResult mantém expansão ao atualizar o próprio CNPJ", () => {
  const documentRef = new FakeUiDocument();
  const ui = createUi(documentRef);
  const original = multifonteResult();
  ui.renderResults([original]);
  documentRef.companyBody.children[0].children[8].children[0].click();
  const updated = multifonteResult(original.cnpj, "EMPRESA ATUALIZADA");
  ui.upsertResult(updated, [updated]);
  const nextCompanyRow = documentRef.companyBody.children[0];
  const nextDetailRow = documentRef.companyBody.children[1];
  assert.equal(nextCompanyRow.children[1].textContent, "EMPRESA ATUALIZADA");
  assert.equal(nextCompanyRow.children[8].children[0].textContent, "Ocultar dados");
  assert.equal(nextDetailRow.hidden, false);
});

test("upsertResult mantém a ordem de entrada com respostas fora de ordem", () => {
  const documentRef = new FakeUiDocument();
  const ui = createUi(documentRef);
  const first = multifonteResult("00000000000191", "PRIMEIRA EMPRESA");
  const second = multifonteResult("33000167000101", "SEGUNDA EMPRESA");
  ui.renderResults([]);
  ui.upsertResult(second, [second]);
  ui.upsertResult(first, [first, second]);
  assert.equal(documentRef.companyBody.children[0].children[1].textContent, "PRIMEIRA EMPRESA");
  assert.equal(documentRef.companyBody.children[2].children[1].textContent, "SEGUNDA EMPRESA");
  assert.equal(documentRef.partnerBody.children[0].children[0].textContent, "00.000.000/0001-91");
  assert.equal(documentRef.partnerBody.children[1].children[0].textContent, "33.000.167/0001-01");
});

test("resultado parcial mostra progresso, prioriza detalhes e anima atualização", () => {
  const documentRef = new FakeUiDocument();
  const createElement = documentRef.createElement.bind(documentRef);
  documentRef.createElement = tagName => {
    const element = createElement(tagName);
    element.focus = () => { documentRef.activeElement = element; };
    return element;
  };
  const focusEvents = [];
  const ui = createUi(documentRef, {
    onDetailFocus(cnpj, expanded) { focusEvents.push({ cnpj, expanded }); }
  });
  const partial = multifonteResult();
  partial.processing = {
    phase: "processing", completed: 1, total: 4, successful: 1,
    pendingSources: ["BrasilAPI", "Minha Receita", "CNPJ.ws"], prioritized: true
  };
  ui.renderResults([partial]);
  const companyRow = documentRef.companyBody.children[0];
  const toggle = companyRow.children[8].children[0];
  assert.equal(companyRow.attributes["aria-busy"], "true");
  assert.match(companyRow.className, /company-row-prioritized/);
  assert.equal(companyRow.attributes["aria-label"], "Empresa priorizada para consulta");
  assert.equal(companyRow.children[6].children[0].children[0].textContent, "Processando");
  assert.equal(companyRow.children[6].children[0].children[1].textContent, "1/4 fontes");
  toggle.focus();
  toggle.click();
  assert.deepEqual(focusEvents, [{ cnpj: partial.cnpj, expanded: true }]);
  partial.processing.completed = 2;
  ui.upsertResult(partial, [partial]);
  const refreshedPanel = documentRef.companyBody.children[1].children[0].children[0];
  assert.match(refreshedPanel.className, /company-details-refresh/);
  assert.equal(documentRef.companyBody.children[1].hidden, false);
  assert.equal(documentRef.activeElement, documentRef.companyBody.children[0].children[8].children[0]);
});

test("resultado concluído mostra estado principal e sublinha de fontes", () => {
  const documentRef = new FakeUiDocument();
  const result = multifonteResult();
  result.processing = { phase: "complete", completed: 4, total: 4 };
  createUi(documentRef).renderResults([result]);
  const status = documentRef.companyBody.children[0].children[6].children[0];
  assert.equal(status.children[0].textContent, "Consultado");
  assert.equal(status.children[1].textContent, "4/4 fontes");
  assert.equal(documentRef.companyBody.children[0].attributes["aria-busy"], "false");
});

test("renderProgress apresenta unidades por fonte e cronômetro", () => {
  const documentRef = new FakeUiDocument();
  const ui = createUi(documentRef);
  ui.renderProgress(2, 5, { completed: 7, total: 18 });
  ui.renderTiming("00:12", "~01:30");
  assert.equal(documentRef.elements.sourceProgress.textContent, "Fontes: 7/18 concluídas");
  assert.equal(documentRef.elements.progressTiming.textContent,
    "Decorrido: 00:12 · Restante estimado: ~01:30");
});

test("renderResults exibe data de atualização da fonte formatada em DD/MM/AAAA", () => {
  const documentRef = new FakeUiDocument();
  const result = multifonteResult();
  result.record.atualizadoEm = "2026-11-17T19:30:37.6310295Z";
  result.observations[0].record.atualizadoEm = "2026-11-17T19:30:37.6310295Z";
  createUi(documentRef).renderResults([result]);
  const collectText = node => [node.textContent || "", ...(node.children || []).map(collectText)].join(" ");
  const detailText = collectText(documentRef.companyBody.children[1]);
  assert.match(detailText, /Atualização na fonte/);
  assert.match(detailText, /17\/11\/2026/);
});

test("resumo e exportações acompanham resultado parcial e remoção dos sócios", () => {
  const documentRef = new FakeUiDocument();
  const ui = createUi(documentRef);
  const partial = multifonteResult();
  partial.processing = { phase: "processing", completed: 1, total: 2 };
  const invalid = { cnpj: "invalido", status: "invalid_cnpj", attempts: [] };
  ui.renderResults([partial, invalid]);
  const controls = documentRef.elements;
  assert.deepEqual(controls.summary.children.map(item => item.textContent),
    ["sucesso: 1", "fallback: 1", "erros: 1", "processando: 1"]);
  assert.equal(controls.downloadPartners.disabled, false);
  assert.equal(controls.downloadAudit.disabled, false);
  const final = multifonteResult();
  final.record.socios = [];
  final.observations = [];
  ui.upsertResult(final, [final, invalid]);
  assert.equal(controls.partnersEmpty.hidden, false);
  assert.equal(controls.downloadPartners.disabled, true);
  assert.equal(controls.downloadAudit.disabled, true);
  assert.equal(controls.downloadCompanies.disabled, false);
});
