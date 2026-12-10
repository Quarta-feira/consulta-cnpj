(function (root) {
  "use strict";
  /** Lê decimal brasileiro sem perder precisão. Exemplo: parseFiscalDecimal("1.250,5").
   * @param {string} input @returns {bigint} Valor em milionésimos. */
  function parseFiscalDecimal(input) {
    const text = String(input).trim();
    if (!/^(?:\d{1,12}|\d{1,3}(?:\.\d{3}){1,3})(?:,\d{1,6})?$/.test(text)) {
      throw new Error(
        `Valor "${input}" inválido. Use até 12 dígitos inteiros e 6 decimais, como 1.250,50.`,
      );
    }
    const [whole, fraction = ""] = text.replaceAll(".", "").split(",");
    return BigInt(whole) * 1000000n + BigInt(fraction.padEnd(6, "0"));
  }
  /** Formata um inteiro escalado. Exemplo: formatFiscalScaled(49604n, 2) retorna "496,04".
   * @param {bigint} amount @param {number} places @returns {string} */
  function formatFiscalScaled(amount, places) {
    const digits = amount.toString().padStart(places + 1, "0");
    const whole = digits
      .slice(0, -places)
      .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    return `${whole},${digits.slice(-places)}`;
  }
  /** Converte e arredonda uma única vez, metade para cima. Exemplo: convertFiscal("100", "4,9604", "to-real").
   * @param {string} input @param {string} rate @param {"to-real"|"to-unit"} direction @returns {string} */
  function convertFiscal(input, rate, direction) {
    const amount = parseFiscalDecimal(input);
    const unit = parseFiscalDecimal(rate);
    if (unit === 0n)
      throw new Error(
        `Cotação "${rate}" inválida. Esperado valor maior que zero.`,
      );
    if (!["to-real", "to-unit"].includes(direction)) {
      throw new Error(
        `Conversão "${direction}" inválida. Esperado to-real ou to-unit.`,
      );
    }
    const numerator =
      direction === "to-real" ? amount * unit : amount * 1000000n;
    const denominator = direction === "to-real" ? 10000000000n : unit;
    const rounded = (numerator * 2n + denominator) / (denominator * 2n);
    return formatFiscalScaled(rounded, direction === "to-real" ? 2 : 6);
  }
  const api = { parseFiscalDecimal, formatFiscalScaled, convertFiscal };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.FiscalMath = api;
})(globalThis);
