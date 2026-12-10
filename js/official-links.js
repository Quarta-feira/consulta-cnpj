(function exposeOfficialLinks(root, factory) {
  const cnpjTools = typeof module === "object" && module.exports
    ? require("./cnpj.js") : root.CnpjTools;
  const moduleApi = factory(cnpjTools);
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.OfficialLinks = moduleApi;
}(globalThis, function createOfficialLinksModule(cnpjTools) {
  "use strict";

  const RECEIPT_URL = "https://solucoes.receita.fazenda.gov.br/Servicos/cnpjreva/Cnpjreva_Solicitacao.asp";

  /** Monta o comprovante oficial. Exemplo: createReceiptUrl("00.000.000/0001-91"). */
  function createReceiptUrl(cnpj) {
    const validation = cnpjTools.validateCnpj(cnpj);
    if (!validation.valid) return null;
    return `${RECEIPT_URL}?cnpj=${encodeURIComponent(validation.cnpj)}`;
  }

  return { createReceiptUrl };
}));
