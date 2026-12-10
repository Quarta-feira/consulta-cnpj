"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createCollapsibleController } = require("../js/collapsible.js");

class FakeCollapseButton {
  constructor() {
    this.attributes = {};
    this.listeners = {};
    this.textContent = "";
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  addEventListener(name, listener) {
    this.listeners[name] = listener;
  }

  click() {
    this.listeners.click();
  }
}

test("controlador inicia expandido e alterna conteúdo e acessibilidade", () => {
  const button = new FakeCollapseButton();
  const body = { hidden: true };
  const controller = createCollapsibleController(button, body).initialize();
  assert.equal(body.hidden, false);
  assert.equal(button.attributes["aria-expanded"], "true");
  controller.toggle();
  assert.equal(body.hidden, true);
  assert.equal(button.textContent, "Expandir");
});

test("controlador aceita estado inicial recolhido e expansão programática", () => {
  const button = new FakeCollapseButton();
  const body = { hidden: false };
  const controller = createCollapsibleController(button, body, {
    initialExpanded: false,
    collapsedLabel: "Mostrar sócios"
  }).initialize();
  assert.equal(body.hidden, true);
  assert.equal(button.textContent, "Mostrar sócios");
  controller.setExpanded(true);
  assert.equal(body.hidden, false);
});
