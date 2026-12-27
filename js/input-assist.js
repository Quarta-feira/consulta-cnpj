(function (root) {
  "use strict";
  /** @typedef {{original: string, cnpj: string, valid: boolean}} AssistedCnpj
   * @typedef {{parseCnpjInput: (text: string) => {entries: AssistedCnpj[], valid: AssistedCnpj[], invalid: AssistedCnpj[], duplicateCount: number}, formatCnpj: (cnpj: string) => string}} CnpjInputParser */
  /** Organiza a entrada sem apagar itens inválidos. Exemplo: organizeCnpjs(text, CnpjTools).
   * @param {string} text @param {CnpjInputParser} parser
   * @returns {string} */
  function organizeCnpjs(text, parser) {
    return parser
      .parseCnpjInput(text)
      .entries.map((entry) =>
        entry.valid ? parser.formatCnpj(entry.cnpj) : entry.original,
      )
      .join("\n");
  }
  /** Ativa revisão e atalho na entrada. Exemplo: attachInputAssist(document, CnpjTools, ui.renderInputStats).
   * @param {Document} documentRef @param {CnpjInputParser} parser
   * @param {(parsed: ReturnType<CnpjInputParser["parseCnpjInput"]>) => void} [renderStats]
   * @returns {void} */
  function attachInputAssist(documentRef, parser, renderStats) {
    const editor = documentRef.getElementById("cnpjs");
    const organize = documentRef.getElementById("organizeInput");
    const feedback = documentRef.getElementById("inputProblems");
    editor.addEventListener("input", () => {
      const parsed = showInputProblems(editor, feedback, parser);
      renderStats?.(parsed);
    });
    organize.addEventListener("click", () => {
      if (editor.disabled) return;
      editor.value = organizeCnpjs(editor.value, parser);
      editor.dispatchEvent(new Event("input", { bubbles: true }));
      editor.focus();
    });
    bindCnpjShortcut(documentRef, editor);
  }
  /** @param {Document} documentRef @param {HTMLTextAreaElement} editor @returns {void} */
  function bindCnpjShortcut(documentRef, editor) {
    editor.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      documentRef.getElementById("run").click();
    });
  }
  /** Compartilha a análise com as estatísticas. Exemplo: showInputProblems(editor, feedback, CnpjTools).
   * @param {HTMLTextAreaElement} editor @param {HTMLElement} feedback
   * @param {CnpjInputParser} parser @returns {ReturnType<CnpjInputParser["parseCnpjInput"]>} */
  function showInputProblems(editor, feedback, parser) {
    const parsed = parser.parseCnpjInput(editor.value);
    const { invalid } = parsed;
    feedback.textContent = invalid.length
      ? `Revise ${invalid.length} entrada(s): ${invalid
          .slice(0, 5)
          .map((entry) => entry.original)
          .join("; ")}${invalid.length > 5 ? "; …" : ""}`
      : "";
    editor.setAttribute("aria-invalid", String(invalid.length > 0));
    return parsed;
  }
  const api = { organizeCnpjs, attachInputAssist, showInputProblems };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.InputAssist = api;
})(globalThis);
