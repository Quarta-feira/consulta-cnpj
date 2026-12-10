(function (root) {
  "use strict";
  /** @typedef {{original: string, cnpj: string, valid: boolean}} AssistedCnpj
   * @typedef {{parseCnpjInput: (text: string) => {entries: AssistedCnpj[], invalid: AssistedCnpj[]}, formatCnpj: (cnpj: string) => string}} CnpjInputParser */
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
  /** Ativa revisão e atalho na entrada. Exemplo: attachInputAssist(document, CnpjTools).
   * @param {Document} documentRef @param {CnpjInputParser} parser
   * @returns {void} */
  function attachInputAssist(documentRef, parser) {
    const editor = documentRef.getElementById("cnpjs");
    const organize = documentRef.getElementById("organizeInput");
    const feedback = documentRef.getElementById("inputProblems");
    editor.addEventListener("input", () =>
      showInputProblems(editor, feedback, parser),
    );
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
  /** @param {HTMLTextAreaElement} editor @param {HTMLElement} feedback
   * @param {CnpjInputParser} parser @returns {void} */
  function showInputProblems(editor, feedback, parser) {
    const invalid = parser.parseCnpjInput(editor.value).invalid;
    feedback.textContent = invalid.length
      ? `Revise ${invalid.length} entrada(s): ${invalid
          .slice(0, 5)
          .map((entry) => entry.original)
          .join("; ")}${invalid.length > 5 ? "; …" : ""}`
      : "";
    editor.setAttribute("aria-invalid", String(invalid.length > 0));
  }
  const api = { organizeCnpjs, attachInputAssist, showInputProblems };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.InputAssist = api;
})(globalThis);
