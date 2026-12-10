"use strict";
class FakeFiscalElement {
  constructor() {
    this.value = "";
    this.textContent = "";
    this.listeners = {};
    this.children = [];
    this.attributes = {};
  }
  addEventListener(name, callback) {
    this.listeners[name] = callback;
  }
  appendChild(child) {
    this.children.push(child);
  }
  replaceChildren(...children) {
    this.children = children;
  }
  dispatchEvent(event) {
    return this.listeners[event.type]?.(event);
  }
  setAttribute(name, value) {
    this.attributes[name] = value;
  }
  focus() {
    this.focused = true;
  }
  click() {
    this.clicked = true;
    return this.listeners.click?.();
  }
}
class FakeFiscalDocument {
  constructor() {
    this.elements = new Map();
  }
  getElementById(id) {
    if (!this.elements.has(id)) this.elements.set(id, new FakeFiscalElement());
    return this.elements.get(id);
  }
  createElement() {
    return new FakeFiscalElement();
  }
}
class FakeFiscalClipboard {
  constructor() {
    this.text = "";
    this.fail = false;
  }
  async writeText(text) {
    if (this.fail) throw new Error("Clipboard denied");
    this.text = text;
  }
}
module.exports = { FakeFiscalDocument, FakeFiscalClipboard };
