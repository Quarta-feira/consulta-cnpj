"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const conflictView = require("../js/conflict-view.js");
const { FakeUiDocument } = require("./fakes.js");

function conflictingResult() {
  return {
    source: "OpenCNPJ",
    record: { empresa: { nomeFantasia: "PRINCIPAL" }, socios: [] },
    consolidation: {
      fieldSources: { "empresa.nomeFantasia": ["OpenCNPJ"] },
      conflicts: {
        "empresa.nomeFantasia": [{ sourceName: "CNPJ.ws", value: "ALTERNATIVO" }]
      },
      partnerSummary: {
        primarySource: "OpenCNPJ",
        divergences: [{ sourceName: "CNPJ.ws", socios: [{ nome: "SÓCIO EXCLUSIVO" }] }]
      }
    }
  };
}

test("resumo identifica campo, valor consolidado e valor divergente", () => {
  const documentRef = new FakeUiDocument();
  const summary = conflictView.createConflictSummary(documentRef, conflictingResult());
  assert.match(summary.children[0].textContent, /2 divergência/);
  const fieldCard = summary.children[2].children[0];
  assert.equal(fieldCard.children[0].textContent, "Nome fantasia");
  assert.match(fieldCard.children[1].children[0].children[0].textContent, /Consolidado/);
  assert.match(fieldCard.children[1].children[1].children[0].textContent, /CNPJ.ws/);
});

test("campo e fonte envolvidos recebem marcação explícita", () => {
  const result = conflictingResult();
  const term = { className: "", textContent: "Nome fantasia" };
  const definition = { className: "" };
  conflictView.markDefinition(term, definition, ["empresa.nomeFantasia"], result);
  assert.match(term.className, /detail-conflict/);
  assert.match(term.textContent, /⚠/);
  const observation = { sourceName: "CNPJ.ws" };
  assert.equal(conflictView.sourceLabel(observation, result), "CNPJ.ws · 2 divergência(s)");
});
