/** Bases fiscais fora do Rio de Janeiro, por exercício, sem extrapolação.
 * Cada cotação indica a tabela ou o ato consultado. As referências identificam
 * as reproduções para que seja possível distingui-las das publicações oficiais.
 */
(function (root) {
  "use strict";
  const vrteEs = {
    source: "https://internet.sefaz.es.gov.br/informacoes/indices_vrte.php",
    reference: "Tabela da VRTE • SEFAZ-ES",
  };
  const vrteHistory = {
    source: "https://sefaz.es.gov.br/indices-vrte",
    reference:
      "Série histórica da SEFAZ-ES • conversão de UFIR em VRTE pela Lei 6.556/2000",
  };
  const upfHistory = {
    source: "https://www.sefaz.rs.gov.br/ASP/SEF_ROOT/INF/ipva-index.htm",
    reference: "SEFAZ-RS • IPVA • nota 1 sobre a UPF-RS",
  };
  const upfAppendix = {
    source: "https://www.lefisc.com.br/regulamentos/in45/apendiceXXIV.asp",
    reference: "IN DRP 45/1998 • Apêndice XXIV • reprodução LEFISC",
  };
  const upfRs = {
    source: "https://atendimento.receita.rs.gov.br/upf-rs",
    reference: "Tabela da UPF-RS • Receita Estadual do RS",
  };
  const ufmPoa = {
    source:
      "https://www.prefeitura.poa.br/smf/unidade-financeira-municipal-ufm",
    reference: "Tabela da UFM • SMF de Porto Alegre",
  };
  /** @type {import("./fiscal-catalog.js").FiscalBase[]} */
  const bases = [
    {
      id: "vrte-es",
      symbol: "VRTE",
      state: "ES",
      location: "Estado do Espírito Santo",
      scope: "Estadual",
      rates: [
        {
          year: 2027,
          value: "5,1669",
          source:
            "https://sefaz.es.gov.br/vrte-tera-valor-de-r-5-1669-no-espirito-santo-em-2027",
          reference: "Decreto 6.546-R/2026 • SEFAZ-ES",
        },
        {
          year: 2026,
          value: "4,9383",
          ...vrteEs,
          reference: "Tabela da VRTE • SEFAZ-ES • Decreto 6.265-R/2025",
        },
        { year: 2025, value: "4,7175", ...vrteEs },
        { year: 2024, value: "4,5032", ...vrteEs },
        { year: 2023, value: "4,2961", ...vrteEs },
        { year: 2022, value: "4,0350", ...vrteEs },
        { year: 2021, value: "3,6459", ...vrteEs },
        { year: 2020, value: "3,5084", ...vrteEs },
        { year: 2019, value: "3,4217", ...vrteEs },
        { year: 2018, value: "3,2726", ...vrteEs },
        { year: 2017, value: "3,1865", ...vrteEs },
        { year: 2016, value: "2,9539", ...vrteEs },
        { year: 2015, value: "2,6871", ...vrteEs },
        { year: 2014, value: "2,5210", ...vrteEs },
        { year: 2013, value: "2,3820", ...vrteEs },
        { year: 2012, value: "2,2589", ...vrteEs },
        { year: 2011, value: "2,1117", ...vrteEs },
        { year: 2010, value: "2,0074", ...vrteEs },
        { year: 2009, value: "1,9270", ...vrteEs },
        { year: 2008, value: "1,8113", ...vrteEs },
        { year: 2007, value: "1,7534", ...vrteEs },
        { year: 2006, value: "1,6918", ...vrteEs },
        { year: 2005, value: "1,5907", ...vrteEs },
        { year: 2004, value: "1,4886", ...vrteEs },
        { year: 2003, value: "1,3644", ...vrteEs },
        { year: 2002, value: "1,2375", ...vrteEs },
        { year: 2001, value: "1,1545", ...vrteEs },
        { year: 2000, value: "1,0641", ...vrteHistory },
        { year: 1999, value: "0,9770", ...vrteHistory },
        { year: 1998, value: "0,9611", ...vrteHistory },
        { year: 1997, value: "0,9108", ...vrteHistory },
      ],
    },
    {
      id: "upf-rs",
      symbol: "UPF-RS",
      state: "RS",
      location: "Estado do Rio Grande do Sul",
      scope: "Estadual",
      rates: [
        { year: 2027, value: "29,7654", ...upfRs },
        { year: 2026, value: "28,3264", ...upfRs },
        { year: 2025, value: "27,1300", ...upfRs },
        { year: 2024, value: "25,9097", ...upfRs },
        { year: 2023, value: "24,7419", ...upfRs },
        { year: 2022, value: "23,3635", ...upfRs },
        { year: 2021, value: "21,1581", ...upfRs },
        { year: 2020, value: "20,2994", ...upfRs },
        { year: 2019, value: "19,5356", ...upfRs },
        { year: 2018, value: "18,8094", ...upfRs },
        { year: 2017, value: "18,2722", ...upfRs },
        { year: 2016, value: "17,1441", ...upfRs },
        { year: 2015, value: "15,4856", ...upfRs },
        { year: 2014, value: "14,5459", ...upfRs },
        { year: 2013, value: "13,7420", ...upfRs },
        { year: 2012, value: "12,9911", ...upfRs },
        { year: 2011, value: "12,1913", ...upfRs },
        { year: 2010, value: "11,5241", ...upfRs },
        { year: 2009, value: "11,0617", ...upfRs },
        { year: 2008, value: "10,4257", ...upfRs },
        { year: 2007, value: "9,9901", ...upfHistory },
        { year: 2006, value: "9,7029", ...upfHistory },
        { year: 2005, value: "9,1641", ...upfHistory },
        { year: 2004, value: "8,5216", ...upfHistory },
        { year: 2003, value: "7,7568", ...upfHistory },
        { year: 2002, value: "6,9263", ...upfAppendix },
        { year: 2001, value: "6,4425", ...upfAppendix },
        { year: 2000, value: "6,0755", ...upfAppendix },
      ],
    },
    {
      id: "ufm-porto-alegre",
      symbol: "UFM",
      state: "RS",
      location: "Porto Alegre",
      scope: "Municipal",
      rates: [
        {
          year: 2027,
          value: "6,3208",
          source:
            "https://prefeitura.poa.br/smf/noticias/prefeitura-divulga-calendario-fiscal-para-2027",
          reference:
            "Calendário fiscal de 2027 • Prefeitura de Porto Alegre • 11/12/2026",
        },
        { year: 2026, value: "6,0411", ...ufmPoa },
        { year: 2025, value: "5,771", ...ufmPoa },
        { year: 2024, value: "5,5089", ...ufmPoa },
        { year: 2023, value: "5,2556", ...ufmPoa },
        { year: 2022, value: "4,9362", ...ufmPoa },
        { year: 2021, value: "4,4602", ...ufmPoa },
        { year: 2020, value: "4,2920", ...ufmPoa },
        { year: 2019, value: "4,1771", ...ufmPoa },
        { year: 2018, value: "4,0145", ...ufmPoa },
        { year: 2017, value: "3,9052", ...ufmPoa },
        { year: 2016, value: "3,6501", ...ufmPoa },
        { year: 2015, value: "3,3039", ...ufmPoa },
        { year: 2014, value: "3,1005", ...ufmPoa },
        { year: 2013, value: "2,9314", ...ufmPoa },
        { year: 2012, value: "2,7778", ...ufmPoa },
        { year: 2011, value: "2,6048", ...ufmPoa },
        { year: 2010, value: "2,4657", ...ufmPoa },
        { year: 2009, value: "2,3659", ...ufmPoa },
      ],
    },
    {
      id: "ufirce",
      symbol: "UFIRCE",
      state: "CE",
      location: "Estado do Ceará",
      scope: "Estadual",
      rates: [
        {
          year: 2027,
          value: "6,60208",
          source:
            "https://www.ce.gov.br/2026/12/31/sefaz-ce-divulga-valor-da-ufirce-para-2027/",
          reference: "IN SEFAZ 125/2026 • DOE 16/12/2026",
        },
        {
          year: 2026,
          value: "6,29872",
          source:
            "https://www.ce.gov.br/2025/12/23/sefaz-ce-divulga-valor-da-ufirce-para-2026/",
          reference: "IN SEFAZ 152/2025 • DOE 16/12/2025",
        },
        {
          year: 2025,
          value: "6,02969",
          source:
            "https://www.ce.gov.br/2024/12/17/fazenda-divulga-valor-da-ufirce-para-2025/",
          reference: "IN SEFAZ 155/2024 • DOE 16/12/2024",
        },
        {
          year: 2024,
          value: "5,74952",
          source:
            "https://www.ce.gov.br/2023/12/19/sefaz-divulga-valor-da-ufirce-para-2024/",
          reference: "IN SEFAZ 143/2023 • DOE dez. 2023",
        },
        {
          year: 2023,
          value: "5,49228",
          source:
            "https://www.ce.gov.br/sefaz/2022/12/23/sefaz-ceara-divulga-valor-da-ufirce-para-2023/",
          reference: "IN SEFAZ 116/2022 • DOE dez. 2022",
        },
        {
          year: 2022,
          value: "5,18625",
          source:
            "https://www.sefaz.ce.gov.br/wp-content/uploads/sites/61/2021/12/Instrucao-Normativa-no119-DE-2021.pdf",
          reference: "IN SEFAZ 119/2021 • art. 1º • DOE 20/12/2021",
        },
        {
          year: 2021,
          value: "4,68333",
          source:
            "https://www.ce.gov.br/sefaz/2020/12/30/fazenda-divulga-o-valor-da-ufirce-para-2021/",
          reference: "IN SEFAZ 93/2020 • DOE 28/12/2020",
        },
      ],
    },
    {
      id: "upfal",
      symbol: "UPFAL",
      state: "AL",
      location: "Estado de Alagoas",
      scope: "Estadual",
      rates: [
        {
          year: 2027,
          value: "39,53",
          source: "https://www.legisweb.com.br/legislacao/?id=507229",
          reference:
            "IN SEFAZ 97/2026 • DOE 29/12/2026 • reprodução LegisWeb",
        },
        {
          year: 2026,
          value: "37,62",
          source:
            "https://diario.imprensaoficial.al.gov.br/apinova/api/editions/viewPdf/51246",
          reference: "Portaria SEFAZ 2.452/2025 • art. 1º • DOE 30/12/2025",
        },
        {
          year: 2025,
          value: "36,03",
          source: "https://www.legisweb.com.br/legislacao/?id=471393",
          reference: "Portaria SEFAZ 2.075/2024 • reprodução LegisWeb",
        },
        {
          year: 2024,
          value: "34,41",
          source:
            "https://diario.imprensaoficial.al.gov.br/apinova/api/editions/downloadPdf/49654#page=27",
          reference: "Portaria SEFAZ 2.853/2023 • DOE dez. 2023",
        },
        {
          year: 2023,
          value: "32,86",
          source:
            "https://www.sefaz.al.gov.br/noticias/item/3253-unidade-padrao-fiscal-e-atualizada-para-r-32-86-durante-o-ano-de-2023",
          reference: "Portaria SEF 1.979/2022 • SEFAZ-AL",
        },
        {
          year: 2022,
          value: "31,03",
          source: "https://www.legisweb.com.br/legislacao/?id=425462",
          reference: "Portaria SEFAZ 2.053/2021 • reprodução LegisWeb",
        },
        {
          year: 2021,
          value: "28,11",
          source: "https://www.legisweb.com.br/legislacao/?id=407071",
          reference: "Portaria SEFAZ 2.521/2020 • reprodução LegisWeb",
        },
        {
          year: 2020,
          value: "26,97",
          source:
            "https://www.sefaz.al.gov.br/noticias/item/2521-unidade-padrao-fiscal-e-atualizada-para-r-26-97-durante-o-ano-de-2020",
          reference: "Portaria SEF 3.010/2019 • SEFAZ-AL",
        },
      ],
    },
    {
      id: "ufr-pi",
      symbol: "UFR-PI",
      state: "PI",
      location: "Estado do Piauí",
      scope: "Estadual",
      rates: [
        {
          year: 2027,
          value: "5,19",
          source: "https://www.legisweb.com.br/legislacao/?id=506132",
          reference:
            "Decreto 24.879/2026 • DOE 14/12/2026 • reprodução LegisWeb",
        },
        {
          year: 2026,
          value: "4,95",
          source:
            "https://www.diario.pi.gov.br/doe/files/diarios/anexo/2ed8a648-2cd8-4cf2-919a-3e79dff88c2e/DOEPI_242_2025.pdf#page=26",
          reference: "Decreto 24.258/2025 • art. 1º • efeitos 01/01/2026",
        },
        {
          year: 2025,
          value: "4,74",
          source:
            "https://www.diario.pi.gov.br/doe/files/diarios/anexo/5e6827cd-88b0-4247-82a7-2c3a0f867bbc/DOEPI_246_2024.pdf#page=8",
          reference: "Decreto 23.474/2024 • art. 1º • DOE 246/2024",
        },
        {
          year: 2024,
          value: "4,52",
          source:
            "https://www.diario.pi.gov.br/doe/files/diarios/anexo/979415a4-845b-4a3e-86db-e16ffad33b8b/DOEEPI_246_2023.pdf#page=97",
          reference: "Decreto 22.603/2023 • UFR-PI exercício 2024",
        },
      ],
    },
    {
      id: "ufm-manaus",
      symbol: "UFM",
      state: "AM",
      location: "Manaus",
      scope: "Municipal",
      rates: [
        {
          year: 2027,
          value: "159,34",
          source: "https://www.legisweb.com.br/legislacao/?id=504018",
          reference:
            "Decreto 6.940/2026 • Manaus, art. 1º • reprodução LegisWeb",
        },
        {
          year: 2026,
          value: "152,78",
          source: "https://www.legisweb.com.br/legislacao/?id=486145",
          reference:
            "Decreto 6.259/2025 • Manaus, art. 1º • reprodução LegisWeb",
        },
        {
          year: 2025,
          value: "145,37",
          source:
            "https://www.manaus.am.gov.br/noticia/financas/unidade-fiscal-do-municipio-passara-a-valer-r-14537-em-2025/",
          reference: "Decreto 6.021/2024 • Manaus • DOM 31/10/2024",
        },
        {
          year: 2024,
          value: "139,82",
          source:
            "https://www.manaus.am.gov.br/semef/2023/12/07/unidade-fiscal-do-municipio-passa-a-valer-r-13982-em-2024/",
          reference: "Decreto 5.743/2023 • Manaus, art. 1º",
        },
        {
          year: 2023,
          value: "134,77",
          source:
            "https://www.manaus.am.gov.br/noticia/financas/unidade-fiscal-do-municipio-tera-reajuste-de-597-para-2023/",
          reference: "Decreto 5.441/2022 • Manaus • DOM 22/12/2022",
        },
        {
          year: 2022,
          value: "127,17",
          source:
            "https://www.manaus.am.gov.br/noticia/financas/unidade-fiscal-do-municipio-tera-reajuste-de-597-para-2023/",
          reference:
            "Decreto 5.195/2021 • Manaus • valor citado na notícia oficial do reajuste de 2023",
        },
      ],
    },
  ];
  if (typeof module === "object" && module.exports) module.exports = bases;
  else root.FiscalRegions = bases;
})(globalThis);
