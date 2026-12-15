const fiscalStorage = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
};
FiscalUi.initializeFiscalUi({
  documentRef: document,
  storage: fiscalStorage,
  catalog: FiscalCatalog,
  convert: FiscalMath.convertFiscal,
  copy: (text) => navigator.clipboard.writeText(text),
});
ThemeTools.createThemeController({
  documentRef: document,
  storage: fiscalStorage,
  mediaQuery: matchMedia("(prefers-color-scheme: dark)"),
}).initialize();
