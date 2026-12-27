"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const parser = require("../js/cnpj.js");
const {
  organizeCnpjs,
  attachInputAssist,
} = require("../js/input-assist.js");
const { FakeFiscalDocument } = require("./fiscal-fakes.js");

test("organização remove duplicados, preserva letras e entradas inválidas", () => {
  assert.equal(
    organizeCnpjs(
      "00000000000191;00.000.000/0001-91;00000000E08G12;123",
      parser,
    ),
    "00.000.000/0001-91\n00.000.000/E08G-12\n123",
  );
});
test("assistente organiza lista, atualiza erros e consulta por atalho", () => {
  const documentRef = new FakeFiscalDocument();
  const editor = documentRef.getElementById("cnpjs");
  const feedback = documentRef.getElementById("inputProblems");
  const revisions = [];
  attachInputAssist(documentRef, parser, (parsed) => revisions.push(parsed));
  editor.value = "123";
  editor.dispatchEvent(new Event("input"));
  assert.deepEqual(revisions, [parser.parseCnpjInput("123")]);
  assert.match(feedback.textContent, /123/);
  assert.equal(editor.attributes["aria-invalid"], "true");
  editor.value = "00000000000191";
  documentRef.getElementById("organizeInput").click();
  assert.equal(editor.value, "00.000.000/0001-91");
  assert.equal(feedback.textContent, "");
  editor.dispatchEvent(new KeyboardEventFake());
  assert.equal(documentRef.getElementById("run").clicked, true);
  editor.disabled = true;
  editor.value = "00000000000191";
  documentRef.getElementById("organizeInput").click();
  assert.equal(editor.value, "00000000000191");
});
class KeyboardEventFake extends Event {
  constructor() {
    super("keydown");
    this.key = "Enter";
    this.ctrlKey = true;
  }
}
