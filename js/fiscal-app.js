FiscalUi.initializeFiscalUi({
  documentRef: document,
  catalog: FiscalCatalog,
  convert: FiscalMath.convertFiscal,
  copy: (text) => navigator.clipboard.writeText(text),
});
ThemeTools.createThemeController({
  documentRef: document,
  storage: {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
  },
  mediaQuery: matchMedia("(prefers-color-scheme: dark)"),
}).initialize();
