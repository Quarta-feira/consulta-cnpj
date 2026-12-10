"use strict";

class FakeHeaders {
  constructor(values = {}) {
    this.values = Object.fromEntries(
      Object.entries(values).map(([key, value]) => [key.toLowerCase(), value])
    );
  }

  get(name) {
    return this.values[String(name).toLowerCase()] ?? null;
  }
}

class FakeResponse {
  constructor(status, payload, headers = {}) {
    this.status = status;
    this.payload = payload;
    this.headers = new FakeHeaders(headers);
  }

  async text() {
    if (this.payload === undefined) return "";
    if (typeof this.payload === "string") return this.payload;
    return JSON.stringify(this.payload);
  }
}

class FakeJsonRequester {
  constructor(attempt) {
    this.attempt = attempt;
    this.calls = [];
    this.request = this.request.bind(this);
  }

  async request(url, options) {
    this.calls.push({ url, options });
    return this.attempt;
  }
}

class FakePendingFetch {
  constructor() {
    this.calls = [];
    this.fetch = this.fetch.bind(this);
  }

  fetch(url, options) {
    this.calls.push({ url, options });
    return new Promise((resolve, reject) => {
      options.signal.addEventListener("abort", () => {
        reject(new Error("requisição cancelada pelo teste"));
      }, { once: true });
    });
  }
}

class FakeClock {
  constructor() {
    this.current = 0;
    this.waits = [];
  }

  now() {
    return this.current;
  }

  async wait(milliseconds) {
    this.waits.push(milliseconds);
    this.current += milliseconds;
  }
}

class FakeDeferredTask {
  constructor(label, starts) {
    this.label = label;
    this.starts = starts;
    this.promise = new Promise(resolve => { this.resolve = resolve; });
    this.run = this.run.bind(this);
  }

  run() {
    this.starts.push(this.label);
    return this.promise;
  }

  finish(value = this.label) {
    this.resolve(value);
  }
}

class FakeEstimateSource {
  constructor(minIntervalMs, supportedCnpjs) {
    this.minIntervalMs = minIntervalMs;
    this.supportedCnpjs = new Set(supportedCnpjs);
  }

  supports(cnpj) {
    return this.supportedCnpjs.has(cnpj);
  }
}

class FakeAbortSignal {
  constructor() {
    this.aborted = false;
    this.listeners = new Set();
  }

  addEventListener(name, listener) {
    if (name === "abort") this.listeners.add(listener);
  }

  removeEventListener(name, listener) {
    if (name === "abort") this.listeners.delete(listener);
  }
}

class FakeSource {
  constructor(key, attempts, supports = true) {
    this.key = key;
    this.name = key;
    this.minIntervalMs = 0;
    this.attempts = [...attempts];
    this.calls = [];
    this.options = [];
    this.isSupported = supports;
  }

  supports() {
    return this.isSupported;
  }

  async fetchCnpj(cnpj, options = {}) {
    this.calls.push(cnpj);
    this.options.push(options);
    return this.attempts.shift();
  }
}

class BrokenFakeSource extends FakeSource {
  constructor(key, message) {
    super(key, []);
    this.failureMessage = message;
  }

  async fetchCnpj() {
    throw new Error(this.failureMessage);
  }
}

class FakeStorage {
  constructor(values = {}) {
    this.values = { ...values };
  }

  getItem(key) {
    return this.values[key] ?? null;
  }

  setItem(key, value) {
    this.values[key] = value;
  }
}

class FakeThemeButton {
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

class FakeThemeDocument {
  constructor() {
    this.documentElement = { dataset: {} };
    this.button = new FakeThemeButton();
  }

  getElementById(id) {
    if (id !== "themeToggle") throw new Error(`Elemento "${id}" inesperado; esperado "themeToggle"`);
    return this.button;
  }
}

class FakeMediaQuery {
  constructor(matches) {
    this.matches = matches;
    this.listener = null;
  }

  addEventListener(name, listener) {
    if (name === "change") this.listener = listener;
  }

  setMatches(matches) {
    this.matches = matches;
    this.listener?.({ matches });
  }
}

class FakeDomElement {
  constructor(tagName = "div") {
    this.tagName = tagName.toUpperCase();
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.dataset = {};
    this.style = {};
    this.className = "";
    this.textContent = "";
    this.hidden = false;
    this.disabled = false;
    this.parentElement = null;
    this.scrollLeft = 0;
  }

  appendChild(child) {
    this.children.push(child);
    child.parentElement = this;
    return child;
  }

  insertBefore(child, reference) {
    if (!reference) return this.appendChild(child);
    const index = this.children.indexOf(reference);
    if (index < 0) throw new Error("Referência ausente; esperado filho do elemento falso");
    this.children.splice(index, 0, child);
    child.parentElement = this;
    return child;
  }

  remove() {
    if (!this.parentElement) return;
    const siblings = this.parentElement.children;
    const index = siblings.indexOf(this);
    if (index >= 0) siblings.splice(index, 1);
    this.parentElement = null;
  }

  replaceChildren(...children) {
    this.children.forEach(child => { child.parentElement = null; });
    this.children = children;
    children.forEach(child => { child.parentElement = this; });
  }

  setAttribute(name, value) {
    this.attributes[name] = value;
  }

  addEventListener(name, listener) {
    this.listeners[name] = listener;
  }

  click() {
    this.listeners.click?.();
  }
}

class FakeUiDocument {
  constructor() {
    const ids = [
      "companiesEmpty", "partnersEmpty", "summary", "downloadCompanies",
      "downloadPartners", "downloadAudit", "inputStats", "progressText", "progressBar",
      "progressTrack", "sourceProgress", "progressTiming", "run", "stop", "cnpjs", "loadSamples", "clearInput",
      "deepAnalysis", "currentActivity"
    ];
    this.elements = Object.fromEntries(ids.map(id => [id, new FakeDomElement()]));
    this.elements.companiesTable = new FakeDomElement("table");
    this.companyTableShell = new FakeDomElement("div");
    this.companyTableShell.appendChild(this.elements.companiesTable);
    this.companyBody = new FakeDomElement("tbody");
    this.partnerBody = new FakeDomElement("tbody");
  }

  createElement(tagName) {
    return new FakeDomElement(tagName);
  }

  getElementById(id) {
    return this.elements[id] || null;
  }

  querySelector(selector) {
    if (selector === "#companiesTable tbody") return this.companyBody;
    if (selector === "#partnersTable tbody") return this.partnerBody;
    throw new Error(`Seletor "${selector}" inesperado; esperada tabela conhecida`);
  }

  querySelectorAll() {
    return [];
  }
}

module.exports = {
  BrokenFakeSource, FakeAbortSignal, FakeClock, FakeHeaders, FakeJsonRequester, FakeMediaQuery,
  FakeDeferredTask, FakeEstimateSource, FakePendingFetch, FakeResponse, FakeSource, FakeStorage,
  FakeThemeDocument, FakeUiDocument
};
