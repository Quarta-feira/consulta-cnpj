/** Valores por exercício, sem extrapolação automática para anos futuros.
 * @typedef {{year: number, value: string, source?: string, reference: string}} FiscalRate
 * @typedef {{id: string, symbol: string, state: string, location: string, scope: string, rates: FiscalRate[]}} FiscalBase */
(function (root) {
  "use strict";
  const tables =
    typeof module === "object" && module.exports
      ? require("./fiscal-tables.js")
      : root.FiscalTables;
  const regions =
    typeof module === "object" && module.exports
      ? require("./fiscal-regions.js")
      : root.FiscalRegions;
  const rioHistory = {
    source: "https://portal.fazenda.rj.gov.br/pagamentos/ufir-rj/",
    reference: "Tabela da UFIR-RJ • SEFAZ-RJ",
  };
  const earlyRioBonitoHistory = {
    reference:
      "Tabela local • anterior à criação da UFIR-RB em dezembro de 2003",
  };
  const localHistory = {
    reference: "Tabela local de Rio Bonito • sem ato oficial verificado",
  };
  /** @type {FiscalBase[]} */
  const bases = [
    {
      id: "ufir-rj",
      symbol: "UFIR-RJ",
      state: "RJ",
      location: "Estado do Rio de Janeiro",
      scope: "Estadual",
      rates: [
        {
          year: 2027,
          value: "5,2122",
          source: "https://www.legisweb.com.br/legislacao/?id=506999",
          reference:
            "Resolução SEFAZ 935/2026 • DOE 28/12/2026 • reprodução LegisWeb",
        },
        { year: 2026, value: "4,9604", ...rioHistory },
        { year: 2025, value: "4,7508", ...rioHistory },
        { year: 2024, value: "4,5373", ...rioHistory },
        { year: 2023, value: "4,3329", ...rioHistory },
        { year: 2022, value: "4,0915", ...rioHistory },
        { year: 2021, value: "3,7053", ...rioHistory },
        { year: 2020, value: "3,5550", ...rioHistory },
        { year: 2019, value: "3,4211", ...rioHistory },
        { year: 2018, value: "3,2939", ...rioHistory },
        { year: 2017, value: "3,1999", ...rioHistory },
        { year: 2016, value: "3,0023", ...rioHistory },
        { year: 2015, value: "2,7119", ...rioHistory },
        { year: 2014, value: "2,5473", ...rioHistory },
        { year: 2013, value: "2,4066", ...rioHistory },
        { year: 2012, value: "2,2752", ...rioHistory },
        { year: 2011, value: "2,1352", ...rioHistory },
        { year: 2010, value: "2,0183", ...rioHistory },
        { year: 2009, value: "1,9372", ...rioHistory },
        { year: 2008, value: "1,8258", ...rioHistory },
        { year: 2007, value: "1,7495", ...rioHistory },
        { year: 2006, value: "1,6992", ...rioHistory },
        { year: 2005, value: "1,6049", ...rioHistory },
        { year: 2004, value: "1,4924", ...rioHistory },
        { year: 2003, value: "1,3584", ...rioHistory },
        { year: 2002, value: "1,2130", ...rioHistory },
        { year: 2001, value: "1,1283", ...rioHistory },
        {
          year: 2000,
          value: "1,0641",
          ...rioHistory,
          reference:
            "Somente nov. e dez. de 2000 • Decreto 27.518/2000, art. 1º",
        },
      ],
    },
    {
      id: "ufir-rb",
      symbol: "UFIR-RB / UFIRB",
      state: "RJ",
      location: "Rio Bonito",
      scope: "Municipal",
      rates: [
        {
          year: 2027,
          value: "5,1602",
          source:
            "https://diario-oficial.riobonito.rj.gov.br/wp-content/uploads/2026/11/Diario-Oficial-212-Assinado-Digitalmente.pdf#page=3",
          reference: "Decreto 391/2026 • DOE 212, 19/11/2026, p. 3",
        },
        {
          year: 2026,
          value: "4,9511",
          source:
            "https://legislacao.riobonito.rj.gov.br/wp-content/uploads/legislacao/2025/decreto-105-2025.pdf",
          reference: "Decreto 105/2025 • Rio Bonito, arts. 1º e 2º",
        },
        {
          year: 2025,
          value: "4,7095",
          reference: "Rio Bonito • Referência histórica removida do site",
        },
        {
          year: 2024,
          value: "4,5180",
          source:
            "https://legislacao.riobonito.rj.gov.br/wp-content/uploads/legislacao/2023/decreto-381-2023.pdf",
          reference: "Decreto 381/2023 • Rio Bonito, arts. 1º e 2º",
        },
        { year: 2023, value: "4,3190", ...localHistory },
        {
          year: 2022,
          value: "3,9723",
          source:
            "https://legislacao.riobonito.rj.gov.br/wp-content/uploads/legislacao/2021/decreto-119-2021.pdf",
          reference: "Decreto 119/2021 • Rio Bonito, arts. 1º e 2º",
        },
        { year: 2021, value: "3,6280", ...localHistory },
        { year: 2020, value: "3,5416", ...localHistory },
        { year: 2019, value: "3,4561", ...localHistory },
        { year: 2018, value: "3,3055", ...localHistory },
        { year: 2017, value: "3,2186", ...localHistory },
        { year: 2016, value: "2,9837", ...localHistory },
        { year: 2015, value: "2,7512", ...localHistory },
        { year: 2014, value: "2,5812", ...localHistory },
        { year: 2013, value: "2,4520", ...localHistory },
        { year: 2012, value: "2,2898", ...localHistory },
        { year: 2011, value: "2,1203", ...localHistory },
        { year: 2010, value: "2,0243", ...localHistory },
        { year: 2009, value: "1,9429", ...localHistory },
        { year: 2008, value: "1,8269", ...localHistory },
        { year: 2007, value: "1,7548", ...localHistory },
        { year: 2006, value: "1,7046", ...localHistory },
        { year: 2005, value: "1,6049", ...localHistory },
        { year: 2004, value: "1,4924", ...localHistory },
        {
          year: 2003,
          value: "1,3584",
          reference:
            "Tabela local • UFIR-RB instituída em 19/12/2003, sem cotação oficial verificada",
        },
        { year: 2002, value: "1,1283", ...earlyRioBonitoHistory },
        { year: 2001, value: "1,1283", ...earlyRioBonitoHistory },
        { year: 2000, value: "1,0641", ...earlyRioBonitoHistory },
      ],
    },
    {
      id: "ufima",
      symbol: "UFIMA",
      state: "RJ",
      location: "Maricá",
      scope: "Municipal",
      rates: [
        {
          year: 2027,
          value: "230,28",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2026/08/DOM_101_13-08-2026_.pdf#page=3",
          reference: "Decreto 531/2026 • DOM 101, 13/08/2026, art. 10",
        },
        {
          year: 2026,
          value: "220,74",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2025/08/JOM_1774-27-08-2025.pdf#page=6",
          reference: "Decreto 173/2025 • Maricá, art. 10º",
        },
        {
          year: 2025,
          value: "209,86",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2025/04/DECRETO-1501-DE-08-08-24-CATRIMA_2025.pdf#page=4",
          reference: "Decreto 1501/2024 • Maricá, art. 8º",
        },
        {
          year: 2024,
          value: "202,38",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2023/11/JOM_1521_08-11-2023.pdf#page=7",
          reference: "Decreto 1263/2023 • Maricá, art. 8º",
        },
        {
          year: 2023,
          value: "196,48",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2025/04/Decreto-no-895-de-08-09-22-CATRIMA_2023-VF.pdf#page=3",
          reference: "Decreto 895/2022 • Maricá, art. 8º",
        },
        {
          year: 2022,
          value: "175,56",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2024/09/Decreto-no-735-2021-Catrima-2022.pdf#page=1",
          reference: "Decreto 735/2021 • Maricá, art. 8º",
        },
        {
          year: 2021,
          value: "160,75",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2020/10/JOM_ESP_294_16-10-2020.pdf#page=6",
          reference: "Decreto 598/2020 • Maricá, art. 8º",
        },
        {
          year: 2020,
          value: "157,06",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2024/09/Decreto-no-372-2019-Catrima-2020.pdf#page=1",
          reference: "Decreto 372/2019 • Maricá, art. 8º",
        },
        {
          year: 2019,
          value: "152,87",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2024/09/Decreto-no-263-2018_Catrima-2019.pdf#page=1",
          reference: "Decreto 263/2018 • Maricá, art. 8º",
        },
        {
          year: 2018,
          value: "147,03",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2017/12/JOM_820_27-12-2017.pdf#page=5",
          reference: "Decreto 99/2017 • Maricá, art. 8º",
        },
        {
          year: 2017,
          value: "144,67",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2024/09/Decreto-no-090-2016-Catrima-2017.pdf#page=1",
          reference: "Decreto 90/2016 • Maricá, art. 7º",
        },
        {
          year: 2016,
          value: "132,54",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2015/12/jom-623.pdf#page=4",
          reference: "Decreto 97/2015 • JOM 623 • p. 4",
        },
        {
          year: 2015,
          value: "120,60",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2015/01/jom-especial-140.pdf#page=2",
          reference: "Decreto 188/2014 • JOM especial 140, p. 2",
        },
        {
          year: 2014,
          value: "113,15",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2013/11/jom-418.pdf#page=3",
          reference: "Decreto 198/2013 • JOM 418 • p. 3",
        },
        {
          year: 2013,
          value: "107,06",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2012/11/jom-330.pdf#page=5",
          reference: "Decreto 116/2012 • JOM 330 • p. 5",
        },
        {
          year: 2012,
          value: "101,41",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2011/11/jom-279.pdf#page=1",
          reference: "Decreto 155/2011 • JOM 279 • p. 1",
        },
        {
          year: 2010,
          value: "89,34",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2010/01/jom-183.pdf#page=4",
          reference: "Portaria 01/2010 • JOM 183 • p. 4",
        },
        {
          year: 2009,
          value: "85,75",
          source:
            "https://www.marica.rj.gov.br/wp-content/uploads/2009/01/jom-especial-015.pdf#page=11",
          reference: "Portaria 01/2009 • JOM especial 015 • p. 11",
        },
      ],
    },
    {
      id: "ufir-q",
      symbol: "UFIR-Q",
      state: "RJ",
      location: "Queimados",
      scope: "Municipal",
      rates: [
        {
          year: 2026,
          value: "5,0444",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2025/doq-dezembro-225-243/doq-231-10-de-dezembro-de-2025-suplementar.pdf/at_download/file#page=14",
          reference: "Decreto 3319/2025, art. 5º • DOQ 231",
        },
        {
          year: 2025,
          value: "4,7896",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2024/doq-dezembro-2024-226-244/doq-244-30-de-dezembro-de-2024.pdf#page=3",
          reference: "Decreto 3175/2024, art. 5º • DOQ 244",
        },
        {
          year: 2024,
          value: "4,6001",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2023/doq-dezembro-2023-222-240/doq-231-15-12-23.pdf/%40%40download/file/DOQ%20-%20231%20%2015.12.23.pdf#page=7",
          reference: "Decreto 3031/2023, art. 5º • DOQ 231",
        },
        {
          year: 2023,
          value: "4,3819",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2022/doq-dezembro-2022/doq-243-28-12-2022.pdf#page=3",
          reference: "Decreto 2860/2022, art. 5º • DOQ 243",
        },
        {
          year: 2022,
          value: "4,0588",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2021/doq-dezembro-de-2021-229/doq-245-27-12-2021.pdf#page=3",
          reference: "Decreto 2731/2021, art. 5º • DOQ 245",
        },
        {
          year: 2021,
          value: "3,6881",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2020/dezembro-2020/doq-966-29-12-2020.pdf#page=3",
          reference: "Decreto 2588/2020, art. 5º • DOQ 966",
        },
        {
          year: 2020,
          value: "3,5929",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2019/doq-706-19.pdf#page=3",
          reference: "Decreto 2445/2019, art. 5º • DOQ 706",
        },
        {
          year: 2019,
          value: "3,4808",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2018/doq-477.pdf#page=3",
          reference: "Decreto 2346/2018, art. 5º • DOQ 477",
        },
        {
          year: 2018,
          value: "3,3379",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2017/doq-232-1.pdf#page=6",
          reference: "Decreto 2217/2017, art. 5º • DOQ 232",
        },
        {
          year: 2017,
          value: "3,2546",
          source:
            "https://www.queimados.rj.leg.br/processo-legislativo/diario-oficial/diario-oficial-2016/doq-938.pdf#page=72",
          reference: "Decreto 2070/2016, art. 5º • DOQ 938",
        },
      ],
    },
    ...tables,
    ...regions,
    {
      id: "custom",
      symbol: "Base personalizada",
      state: "",
      location: "Outro município ou estado",
      scope: "Manual",
      rates: [],
    },
  ];
  if (typeof module === "object" && module.exports) module.exports = bases;
  else root.FiscalCatalog = bases;
})(globalThis);
