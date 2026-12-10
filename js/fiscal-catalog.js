/** Valores por exercício, sem extrapolação automática para anos futuros.
 * @typedef {{year: number, value: string, source?: string, reference: string}} FiscalRate
 * @typedef {{id: string, symbol: string, location: string, scope: string, rates: FiscalRate[]}} FiscalBase */
(function (root) {
  "use strict";
  /** @type {FiscalBase[]} */
  const bases = [
    {
      id: "ufir-rj",
      symbol: "UFIR-RJ",
      location: "Estado do Rio de Janeiro",
      scope: "Estadual",
      rates: [
        {
          year: 2026,
          value: "4,9604",
          source:
            "https://www.tjrj.jus.br/documents/d/cgj/decal_valores_da_ufir",
          reference: "Tabela de valores da UFIR • TJRJ",
        },
        {
          year: 2025,
          value: "4,7508",
          source:
            "https://www.tjrj.jus.br/documents/d/cgj/decal_valores_da_ufir",
          reference: "Tabela de valores da UFIR • TJRJ",
        },
        {
          year: 2024,
          value: "4,5373",
          source:
            "https://www.tjrj.jus.br/documents/d/cgj/decal_valores_da_ufir",
          reference: "Tabela de valores da UFIR • TJRJ",
        },
      ],
    },
    {
      id: "ufir-rb",
      symbol: "UFIR-RB / UFIRB",
      location: "Rio Bonito",
      scope: "Municipal",
      rates: [
        {
          year: 2000,
          value: "1,0641",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2001,
          value: "1,1283",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2002,
          value: "1,1283",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2003,
          value: "1,3584",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2004,
          value: "1,4924",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2005,
          value: "1,6049",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2006,
          value: "1,7046",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2007,
          value: "1,7548",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2008,
          value: "1,8269",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2009,
          value: "1,9429",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2010,
          value: "2,0243",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2011,
          value: "2,1203",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2012,
          value: "2,2898",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2013,
          value: "2,4520",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2014,
          value: "2,5812",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2015,
          value: "2,7512",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2016,
          value: "2,9837",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2017,
          value: "3,2186",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2018,
          value: "3,3055",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2019,
          value: "3,4561",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2020,
          value: "3,5416",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2021,
          value: "3,6280",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2022,
          value: "3,9723",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2023,
          value: "4,3190",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2024,
          value: "4,5180",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2025,
          value: "4,795",
          reference: "Tabela histórica local da UFIRB",
        },
        {
          year: 2027,
          value: "5,1602",
          source:
            "https://diario-oficial.riobonito.rj.gov.br/wp-content/uploads/2026/11/Diario-Oficial-212-Assinado-Digitalmente.pdf#page=3",
          reference: "Decreto 391/2026 • DOE 212, 19/11/2026, p. 3",
        },
      ],
    },
    {
      id: "ufima",
      symbol: "UFIMA",
      location: "Maricá",
      scope: "Municipal",
      rates: [
        {
          year: 2027,
          value: "230,28",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2026/08/DOM_101_13-08-2026_.pdf",
          reference: "Decreto 531/2026 • DOM 101, 13/08/2026, art. 10",
        },
        {
          year: 2026,
          value: "220,74",
          source:
            "https://transparencia.marica.rj.gov.br/storage/files/subcategory-attachment/1769016336-tabela-diarias-2026.pdf",
          reference: "Tabela de diárias 2026 • Prefeitura de Maricá",
        },
        {
          year: 2025,
          value: "209,86",
          source:
            "https://transparencia.marica.rj.gov.br/storage/files/subcategory-attachment/1769016336-tabela-diarias-2026.pdf",
          reference: "Histórico da UFIMA • Prefeitura de Maricá",
        },
        {
          year: 2024,
          value: "202,38",
          source:
            "https://transparencia.marica.rj.gov.br/storage/files/subcategory-attachment/1769016336-tabela-diarias-2026.pdf",
          reference: "Histórico da UFIMA • Prefeitura de Maricá",
        },
      ],
    },
    {
      id: "ufir-q",
      symbol: "UFIR-Q",
      location: "Queimados",
      scope: "Municipal",
      rates: [
        {
          year: 2026,
          value: "5,0444",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2025/doq-dezembro-225-243/doq-231-10-de-dezembro-de-2025-suplementar.pdf/at_download/file",
          reference: "Diário Oficial 231, 10/12/2025 • art. 5º",
        },
      ],
    },
    {
      id: "custom",
      symbol: "Base personalizada",
      location: "Outro município ou estado",
      scope: "Manual",
      rates: [],
    },
  ];
  if (typeof module === "object" && module.exports) module.exports = bases;
  else root.FiscalCatalog = bases;
})(globalThis);
