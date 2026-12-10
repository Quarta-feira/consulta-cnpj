(function exposeCnpjTools(root, factory) {
  const tools = factory();
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.CnpjTools = tools;
}(globalThis, function createCnpjTools() {
  "use strict";

  const FIRST_DIGIT_WEIGHTS = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const SECOND_DIGIT_WEIGHTS = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const CNPJ_PATTERN = /^[0-9A-Z]{12}[0-9]{2}$/;

  /** Normaliza um CNPJ sem descartar letras. Exemplo: normalizeCnpj("00.000.000/E08G-12"). */
  function normalizeCnpj(input) {
    return String(input ?? "")
      .trim()
      .toUpperCase()
      .replace(/[.\-/\s]/g, "");
  }

  function characterValue(character) {
    return character.charCodeAt(0) - 48;
  }

  function calculateDigit(characters, weights) {
    const sum = [...characters].reduce((total, character, index) => {
      return total + characterValue(character) * weights[index];
    }, 0);
    const remainder = sum % 11;
    return remainder < 2 ? 0 : 11 - remainder;
  }

  function hasRepeatedNumericDigits(cnpj) {
    return /^([0-9])\1{13}$/.test(cnpj);
  }

  /** Valida formato e DVs numéricos ou alfanuméricos. Exemplo: validateCnpj("00.000.000/E08G-12").valid. */
  function validateCnpj(input) {
    const cnpj = normalizeCnpj(input);
    if (!CNPJ_PATTERN.test(cnpj)) {
      return { cnpj, valid: false, reason: "invalid_format" };
    }
    if (hasRepeatedNumericDigits(cnpj)) {
      return { cnpj, valid: false, reason: "repeated_digits" };
    }
    const firstDigit = calculateDigit(cnpj.slice(0, 12), FIRST_DIGIT_WEIGHTS);
    const secondDigit = calculateDigit(`${cnpj.slice(0, 12)}${firstDigit}`, SECOND_DIGIT_WEIGHTS);
    const received = cnpj.slice(12);
    const expected = `${firstDigit}${secondDigit}`;
    if (received !== expected) {
      return { cnpj, valid: false, reason: "check_digits", expected, received };
    }
    return { cnpj, valid: true, reason: "valid" };
  }

  function splitInput(input) {
    return String(input ?? "").split(/[\s,;]+/).filter(Boolean);
  }

  /** Extrai, valida e deduplica uma entrada em lote. Exemplo: parseCnpjInput("CNPJ1; CNPJ2"). */
  function parseCnpjInput(input) {
    const seen = new Set();
    const entries = [];
    let duplicateCount = 0;
    for (const token of splitInput(input)) {
      const validation = validateCnpj(token);
      if (seen.has(validation.cnpj)) {
        duplicateCount += 1;
        continue;
      }
      seen.add(validation.cnpj);
      entries.push({ original: token, ...validation });
    }
    return {
      entries,
      valid: entries.filter(entry => entry.valid),
      invalid: entries.filter(entry => !entry.valid),
      duplicateCount
    };
  }

  /** Aplica a máscara preservando letras. Exemplo: formatCnpj("00000000E08G12"). */
  function formatCnpj(input) {
    const cnpj = normalizeCnpj(input);
    if (cnpj.length !== 14) return cnpj;
    return `${cnpj.slice(0, 2)}.${cnpj.slice(2, 5)}.${cnpj.slice(5, 8)}`
      + `/${cnpj.slice(8, 12)}-${cnpj.slice(12)}`;
  }

  return { formatCnpj, normalizeCnpj, parseCnpjInput, validateCnpj };
}));
