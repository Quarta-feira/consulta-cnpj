(function startApplication(root) {
  "use strict";

  const ui = root.ConsultaUi.createUi(document, {
    onConsultAdditional: consultAdditionalSources,
    onDetailFocus: prioritizeOpenCnpj
  });
  const requestJson = root.RequestTools.createJsonRequester(fetch.bind(root));
  const sourceDefinitions = [
    root.OpenCnpjSource.createOpenCnpjSource(requestJson),
    root.BrasilApiSource.createBrasilApiSource(requestJson),
    root.MinhaReceitaSource.createMinhaReceitaSource(requestJson),
    root.CnpjWsSource.createCnpjWsSource(requestJson)
  ];
  const sources = root.SourcePolicy.prepareSources(sourceDefinitions);
  const theme = root.ThemeTools.createThemeController({
    documentRef: document,
    storage: localStorage,
    mediaQuery: matchMedia("(prefers-color-scheme: dark)")
  });
  const state = {
    controller: null, estimator: null, focusedCnpj: null, progress: null,
    results: [], order: new Map(), timer: null
  };
  const byId = id => document.getElementById(id);
  const inputCollapse = root.CollapsibleTools.createCollapsibleController(
    byId("inputToggle"), byId("inputEditor")
  );
  const partnersCollapse = root.CollapsibleTools.createCollapsibleController(
    byId("partnersToggle"), byId("partnersBody"), {
      initialExpanded: false,
      expandedLabel: "Recolher sócios",
      collapsedLabel: "Mostrar sócios"
    }
  );

  function parsedInput() {
    return root.CnpjTools.parseCnpjInput(byId("cnpjs").value);
  }

  function sortedResults() {
    return [...state.results].sort((left, right) => {
      return state.order.get(left.cnpj) - state.order.get(right.cnpj);
    });
  }

  function renderInitialResults(done, total) {
    ui.renderResults(sortedResults());
    renderProgress(done, total);
  }

  function renderUpdatedResult(result, done, total) {
    ui.upsertResult(result, sortedResults());
    renderProgress(done, total);
  }

  function renderProgress(done, total) {
    const sourcesProgress = state.progress?.deepAnalysis ? {
      completed: state.progress.sourcesDone, total: state.progress.sourcesTotal
    } : null;
    ui.renderProgress(done, total, sourcesProgress);
    const unitsDone = state.progress?.deepAnalysis ? state.progress.sourcesDone : done;
    const unitsTotal = state.progress?.deepAnalysis ? state.progress.sourcesTotal : total;
    state.estimator?.update(unitsDone, unitsTotal);
  }

  function invalidResult(entry) {
    return {
      cnpj: entry.cnpj || entry.original,
      status: "invalid_cnpj",
      source: null,
      attempts: [],
      record: null,
      consultedAt: null
    };
  }

  function compatibleSources(cnpj) {
    return sources.filter(source => source.supports(cnpj));
  }

  function placeholderResult(entry, deepAnalysis) {
    const compatible = compatibleSources(entry.cnpj);
    return {
      cnpj: entry.cnpj, status: "processing", source: null, attempts: [], record: null,
      observations: [], consolidation: null, consultationComplete: false,
      processing: {
        phase: "queued", completed: 0, total: deepAnalysis ? compatible.length : 1,
        successful: 0, pendingSources: compatible.map(source => source.name)
      }
    };
  }

  function consultationOptions(cnpj, progress, streamPartial = false) {
    return {
      signal: state.controller.signal,
      onAttemptStart: event => {
        if (progress) markAttemptStarted(cnpj, event.sourceName, progress);
        ui.setActivity(`Consultando ${root.CnpjTools.formatCnpj(cnpj)} via ${event.sourceName}...`);
      },
      onAttemptEnd: event => {
        if (progress) markAttemptFinished(event, progress);
        const result = event.status ? `HTTP ${event.status}` : event.kind;
        ui.setActivity(`${event.sourceName}: ${result}.`);
      },
      onPartialResult: streamPartial ? partial => applyPartialResult(partial, progress) : null
    };
  }

  function markAttemptStarted(cnpj, sourceName, progress) {
    const current = state.results.find(result => result.cnpj === cnpj);
    if (!current?.processing || !["queued", "processing"].includes(current.processing.phase)) return;
    current.processing = { ...current.processing, phase: "processing", activeSource: sourceName };
    ui.upsertResult(current, sortedResults());
    renderProgress(progress.done, progress.total);
  }

  function markAttemptFinished(event, progress) {
    if (progress.deepAnalysis && event.kind !== "cancelled") progress.sourcesDone += 1;
    renderProgress(progress.done, progress.total);
  }

  function applyPartialResult(partial, progress) {
    partial.processing.prioritized = state.focusedCnpj === partial.cnpj;
    replaceResult(partial.cnpj, partial);
    renderUpdatedResult(partial, progress.done, progress.total);
  }

  async function consultEntry(entry, progress, deepAnalysis) {
    const consultation = deepAnalysis
      ? root.SourcePolicy.consultAllSources : root.SourcePolicy.consultWithFallback;
    const options = consultationOptions(entry.cnpj, progress, deepAnalysis);
    const result = await consultation(entry.cnpj, sources, options);
    replaceResult(entry.cnpj, result);
    clearFinishedPriority(entry.cnpj);
    progress.done += 1;
    renderUpdatedResult(result, progress.done, progress.total);
  }

  function sourceUnitTotal(entries, deepAnalysis) {
    if (!deepAnalysis) return 0;
    return entries.reduce((total, entry) => {
      return total + compatibleSources(entry.cnpj).length;
    }, 0);
  }

  function createRunProgress(parsed, deepAnalysis) {
    return {
      deepAnalysis, done: parsed.invalid.length, total: parsed.entries.length,
      sourcesDone: 0, sourcesTotal: sourceUnitTotal(parsed.valid, deepAnalysis)
    };
  }

  function initializeRun(parsed, deepAnalysis) {
    state.controller = new AbortController();
    state.focusedCnpj = null;
    root.SourcePolicy.prioritizeCnpj(sources, null);
    state.order = new Map(parsed.entries.map((entry, index) => [entry.cnpj, index]));
    state.results = parsed.entries.map(entry => {
      return entry.valid ? placeholderResult(entry, deepAnalysis) : invalidResult(entry);
    });
    state.progress = createRunProgress(parsed, deepAnalysis);
    startProgressTimer(parsed.valid, deepAnalysis);
    ui.setRunning(true);
    inputCollapse.setExpanded(false);
    ui.setActivity("Preparando as consultas...");
    renderInitialResults(parsed.invalid.length, parsed.entries.length);
  }

  async function runConsultation() {
    const parsed = parsedInput();
    ui.renderInputStats(parsed);
    if (!parsed.entries.length) {
      ui.setActivity("Informe pelo menos um CNPJ.");
      return;
    }
    const deepAnalysis = byId("deepAnalysis").checked;
    initializeRun(parsed, deepAnalysis);
    const progress = state.progress;
    await Promise.all(parsed.valid.map(entry => consultEntry(entry, progress, deepAnalysis)));
    const interrupted = state.controller.signal.aborted;
    state.controller = null;
    state.focusedCnpj = null;
    root.SourcePolicy.prioritizeCnpj(sources, null);
    stopProgressTimer(interrupted);
    ui.setActivity(interrupted ? "Consulta interrompida." : "Consulta concluída.");
    ui.setRunning(false);
  }

  function replaceResult(cnpj, replacement) {
    const index = state.results.findIndex(result => result.cnpj === cnpj);
    if (index < 0) return false;
    state.results[index] = replacement;
    return true;
  }

  function prioritizeOpenCnpj(cnpj, expanded) {
    if (!state.controller) return;
    if (!expanded && state.focusedCnpj !== cnpj) return;
    const current = state.results.find(result => result.cnpj === cnpj);
    const eligible = expanded && current?.processing?.phase === "processing";
    state.focusedCnpj = eligible ? cnpj : null;
    root.SourcePolicy.prioritizeCnpj(sources, state.focusedCnpj);
    if (!current?.processing) return;
    current.processing.prioritized = eligible;
    ui.upsertResult(current, sortedResults());
  }

  function clearFinishedPriority(cnpj) {
    if (state.focusedCnpj !== cnpj) return;
    state.focusedCnpj = null;
    root.SourcePolicy.prioritizeCnpj(sources, null);
  }

  function startProgressTimer(entries, deepAnalysis) {
    const estimate = root.ProgressEstimator.estimateDurationMs(entries, sources, deepAnalysis);
    state.estimator = root.ProgressEstimator.createEstimator(estimate);
    updateProgressTiming();
    state.timer = setInterval(updateProgressTiming, 1000);
  }

  function updateProgressTiming() {
    const timing = state.estimator?.snapshot();
    if (!timing) return;
    const elapsed = root.ProgressEstimator.formatDuration(timing.elapsedMs);
    const remaining = `~${root.ProgressEstimator.formatDuration(timing.remainingMs)}`;
    ui.renderTiming(elapsed, remaining);
  }

  function stopProgressTimer(interrupted) {
    clearInterval(state.timer);
    state.timer = null;
    const timing = state.estimator?.snapshot();
    const elapsed = root.ProgressEstimator.formatDuration(timing?.elapsedMs || 0);
    ui.renderTiming(elapsed, interrupted ? "—" : "00:00");
  }

  function beginAdditionalConsultation(existing, cnpj) {
    existing.enriching = true;
    state.controller = new AbortController();
    ui.setRunning(true);
    ui.upsertResult(existing, sortedResults());
    ui.setActivity(`Consultando outras fontes para ${root.CnpjTools.formatCnpj(cnpj)}...`);
  }

  function finishAdditionalConsultation(cnpj, updated) {
    updated.enriching = false;
    replaceResult(cnpj, updated);
    const interrupted = state.controller.signal.aborted;
    state.controller = null;
    ui.upsertResult(updated, sortedResults());
    ui.setActivity(interrupted ? "Consulta complementar interrompida." : "Fontes complementares consultadas.");
    ui.setRunning(false);
  }

  async function consultAdditionalSources(cnpj) {
    if (state.controller) return;
    const existing = state.results.find(result => result.cnpj === cnpj);
    if (!existing?.record || existing.consultationComplete) return;
    beginAdditionalConsultation(existing, cnpj);
    const updated = await root.SourcePolicy.consultAdditionalSources(
      existing, sources, consultationOptions(cnpj, null)
    );
    finishAdditionalConsultation(cnpj, updated);
  }

  function downloadFile(filename, content) {
    const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }

  function updateEnvironmentNotice() {
    const isLocalFile = location.protocol === "file:";
    byId("environmentBadge").textContent = isLocalFile ? "Aberto localmente" : "Hospedado por HTTP";
    byId("localNotice").hidden = !isLocalFile;
  }

  function loadSamples() {
    byId("cnpjs").value = [
      "00.000.000/0001-91",
      "33.000.167/0001-01",
      "42.422.253/0001-01",
      "00.000.000/E08G-12"
    ].join("\n");
    ui.renderInputStats(parsedInput());
    byId("cnpjs").dispatchEvent(new Event("input", { bubbles: true }));
  }

  byId("cnpjs").addEventListener("input", () => ui.renderInputStats(parsedInput()));
  byId("loadSamples").addEventListener("click", loadSamples);
  byId("clearInput").addEventListener("click", () => {
    byId("cnpjs").value = "";
    ui.renderInputStats(parsedInput());
    byId("cnpjs").dispatchEvent(new Event("input", { bubbles: true }));
    byId("cnpjs").focus();
  });
  byId("run").addEventListener("click", runConsultation);
  byId("stop").addEventListener("click", () => state.controller?.abort());
  byId("downloadCompanies").addEventListener("click", () => {
    downloadFile("empresas.csv", root.CsvTools.createCompaniesCsv(state.results));
  });
  byId("downloadPartners").addEventListener("click", () => {
    downloadFile("socios.csv", root.CsvTools.createPartnersCsv(state.results));
  });
  byId("downloadAudit").addEventListener("click", () => {
    downloadFile("auditoria-fontes.csv", root.CsvTools.createAuditCsv(state.results));
  });

  inputCollapse.initialize();
  partnersCollapse.initialize();
  theme.initialize();
  updateEnvironmentNotice();
  ui.renderInputStats(parsedInput());
}(globalThis));
