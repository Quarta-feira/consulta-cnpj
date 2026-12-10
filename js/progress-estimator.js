(function exposeProgressEstimator(root, factory) {
  const moduleApi = factory();
  if (typeof module === "object" && module.exports) module.exports = moduleApi;
  else root.ProgressEstimator = moduleApi;
}(globalThis, function createProgressEstimatorModule() {
  "use strict";

  const DEFAULT_LATENCY_MS = 2000;

  function sourceDurationMs(count, source, latencyMs) {
    if (!count) return 0;
    const spacing = Math.max(source.minIntervalMs || 0, latencyMs);
    return (count - 1) * spacing + latencyMs;
  }

  function compatibleCount(entries, source) {
    return entries.filter(entry => source.supports(entry.cnpj)).length;
  }

  /** Estima a duração inicial pelo gargalo das filas. Exemplo: estimateDurationMs(entries, sources, true). */
  function estimateDurationMs(entries, sources, deepAnalysis, latencyMs = DEFAULT_LATENCY_MS) {
    const selected = deepAnalysis ? sources : sources.slice(0, 1);
    const durations = selected.map(source => {
      return sourceDurationMs(compatibleCount(entries, source), source, latencyMs);
    });
    return Math.max(0, ...durations);
  }

  /** Formata milissegundos como relógio curto. Exemplo: formatDuration(65000) === "01:05". */
  function formatDuration(milliseconds) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor(seconds % 3600 / 60);
    const remainder = seconds % 60;
    const parts = [minutes, remainder].map(value => String(value).padStart(2, "0"));
    return hours ? `${hours}:${parts.join(":")}` : parts.join(":");
  }

  /** Mantém tempo decorrido e restante adaptativo. Exemplo: createEstimator(10000).snapshot(). */
  function createEstimator(initialEstimateMs, dependencies = {}) {
    const now = dependencies.now || (() => performance.now());
    const startedAt = now();
    let completedUnits = 0;
    let totalUnits = 0;
    let addedDelayMs = 0;

    function update(completed, total) {
      completedUnits = completed;
      totalUnits = total;
    }

    function addDelay(milliseconds) {
      addedDelayMs += Math.max(0, milliseconds || 0);
    }

    function snapshot() {
      const elapsedMs = Math.max(0, now() - startedAt);
      const rateEstimate = completedUnits
        ? elapsedMs * totalUnits / completedUnits : initialEstimateMs;
      const totalEstimate = Math.max(initialEstimateMs, rateEstimate) + addedDelayMs;
      return { elapsedMs, remainingMs: Math.max(0, totalEstimate - elapsedMs) };
    }

    return { addDelay, snapshot, update };
  }

  return { createEstimator, estimateDurationMs, formatDuration };
}));
