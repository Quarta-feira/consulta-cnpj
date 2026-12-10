"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const themeTools = require("../js/theme.js");
const { FakeMediaQuery, FakeStorage, FakeThemeDocument } = require("./fakes.js");

test("resolveTheme usa preferência do sistema sem escolha salva", () => {
  assert.equal(themeTools.resolveTheme(null, true), "dark");
  assert.equal(themeTools.resolveTheme(null, false), "light");
  assert.equal(themeTools.resolveTheme("light", true), "light");
});

test("controlador detecta tema escuro e alterna com persistência", () => {
  const documentRef = new FakeThemeDocument();
  const storage = new FakeStorage();
  const mediaQuery = new FakeMediaQuery(true);
  themeTools.createThemeController({ documentRef, storage, mediaQuery }).initialize();
  assert.equal(documentRef.documentElement.dataset.theme, "dark");
  assert.equal(documentRef.button.attributes["aria-pressed"], "true");
  documentRef.button.click();
  assert.equal(documentRef.documentElement.dataset.theme, "light");
  assert.equal(storage.getItem("consulta-cnpj-theme"), "light");
});

test("controlador acompanha o sistema apenas sem escolha salva", () => {
  const documentRef = new FakeThemeDocument();
  const mediaQuery = new FakeMediaQuery(false);
  themeTools.createThemeController({
    documentRef, storage: new FakeStorage(), mediaQuery
  }).initialize();
  mediaQuery.setMatches(true);
  assert.equal(documentRef.documentElement.dataset.theme, "dark");
  documentRef.button.click();
  mediaQuery.setMatches(true);
  assert.equal(documentRef.documentElement.dataset.theme, "light");
});
