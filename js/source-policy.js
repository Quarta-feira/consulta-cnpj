(function exposeSourcePolicy(root, factory) {
  const multiSourceModel = typeof module === "object" && module.exports
    ? require("./multi-source-model.js") : root.MultiSourceModel;
  const policy = factory(multiSourceModel);
  if (typeof module === "object" && module.exports) module.exports = policy;
  else root.SourcePolicy = policy;
}(globalThis, function createSourcePolicyModule(multiSourceModel) {
  "use strict";

  function waitWithSignal(milliseconds, signal) {
    return new Promise(resolve => {
      if (milliseconds <= 0 || signal?.aborted) return resolve();
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        signal?.removeEventListener("abort", finish);
        resolve();
      };
      const timer = setTimeout(finish, milliseconds);
      signal?.addEventListener("abort", finish, { once: true });
    });
  }

  /** Agenda chamadas sequenciais para uma fonte. Exemplo: createSourceScheduler(1000).run(task). */
  function createSourceScheduler(minIntervalMs, dependencies = {}) {
    const now = dependencies.now || (() => Date.now());
    const wait = dependencies.wait || waitWithSignal;
    let nextAllowedAt = 0;
    let suspendedUntil = 0;
    let focusedCnpj = null;
    let running = false;
    const pending = [];

    async function execute(item) {
      if (suspendedUntil > now()) {
        return { kind: "source_cooldown", status: null, retryAfterMs: suspendedUntil - now() };
      }
      await wait(Math.max(0, nextAllowedAt - now()), item.signal);
      if (item.signal?.aborted) return { kind: "cancelled", status: null };
      nextAllowedAt = now() + minIntervalMs;
      return item.task();
    }

    function takeNext() {
      if (!focusedCnpj) return pending.shift();
      const focusedIndex = pending.findIndex(item => item.cnpj === focusedCnpj);
      return focusedIndex < 0 ? pending.shift() : pending.splice(focusedIndex, 1)[0];
    }

    async function pump() {
      if (running) return;
      running = true;
      while (pending.length) {
        const item = takeNext();
        try { item.resolve(await execute(item)); }
        catch (error) { item.reject(error); }
      }
      running = false;
    }

    function run(task, signal, metadata = {}) {
      return new Promise((resolve, reject) => {
        pending.push({ task, signal, cnpj: metadata.cnpj, resolve, reject });
        pump();
      });
    }

    function prioritize(cnpj) {
      focusedCnpj = cnpj || null;
    }

    function defer(milliseconds) {
      nextAllowedAt = Math.max(nextAllowedAt, now() + milliseconds);
    }

    function suspend(milliseconds) {
      suspendedUntil = Math.max(suspendedUntil, now() + milliseconds);
    }

    return { defer, prioritize, run, suspend };
  }

  /** Adiciona um scheduler independente a cada fonte. Exemplo: prepareSources([source]). */
  function prepareSources(sources, schedulerFactory = createSourceScheduler) {
    const ordered = [...sources].sort((left, right) => {
      return (left.fallbackPriority ?? Number.MAX_SAFE_INTEGER)
        - (right.fallbackPriority ?? Number.MAX_SAFE_INTEGER);
    });
    return ordered.map(source => {
      const scheduledSource = Object.create(source);
      scheduledSource.scheduler = schedulerFactory(source.minIntervalMs);
      return scheduledSource;
    });
  }

  function publicAttempt(source, attempt) {
    return {
      sourceKey: source.key,
      sourceName: source.name,
      kind: attempt.kind,
      status: attempt.status,
      elapsedMs: attempt.elapsedMs ?? null,
      retryAfterMs: attempt.retryAfterMs ?? null,
      url: attempt.url,
      message: attempt.message ?? null
    };
  }

  function finalFailureStatus(attempts) {
    if (attempts.some(attempt => attempt.kind === "invalid_request")) {
      return "invalid_cnpj";
    }
    if (attempts.length && attempts.every(attempt => attempt.kind === "not_found")) {
      return "not_found";
    }
    if (attempts.some(attempt => attempt.kind === "cancelled")) return "cancelled";
    return "all_sources_failed";
  }

  function shouldStop(attempt) {
    return attempt.kind === "invalid_request" || attempt.kind === "cancelled";
  }

  function applySourceCooldown(source, attempt) {
    if (attempt.kind === "rate_limited") {
      source.scheduler.suspend(attempt.retryAfterMs || source.rateLimitCooldownMs || 60000);
    }
    if (attempt.kind === "transport_error" && source.transportErrorCooldownMs) {
      source.scheduler.suspend(source.transportErrorCooldownMs);
    }
  }

  async function executeSource(source, cnpj, signal) {
    try {
      return await source.scheduler.run(async () => {
        const attempt = await source.fetchCnpj(cnpj, { signal });
        applySourceCooldown(source, attempt);
        return attempt;
      }, signal, { cnpj });
    } catch (error) {
      return {
        kind: "adapter_error",
        status: null,
        message: `Fonte "${source.name}" falhou para "${cnpj}"; esperado resultado normalizado: ${error.message || error}`
      };
    }
  }

  function sourceObservation(source, attempt) {
    const consultedAt = new Date().toISOString();
    return multiSourceModel.createSourceObservation(source, attempt.record, consultedAt);
  }

  function successfulResult(cnpj, observations, attempts, consultationComplete, usedFallback = false) {
    const consolidation = multiSourceModel.consolidateObservations(observations);
    return {
      cnpj,
      status: "success",
      source: consolidation.primarySource,
      attempts,
      record: consolidation.record,
      observations: consolidation.observations,
      consolidation,
      consultationComplete,
      usedFallback,
      consultedAt: observations.at(-1)?.consultedAt || null
    };
  }

  async function runSourceAttempt(source, cnpj, options) {
    options.onAttemptStart?.({ cnpj, sourceKey: source.key, sourceName: source.name });
    const attempt = await executeSource(source, cnpj, options.signal);
    const visibleAttempt = publicAttempt(source, attempt);
    options.onAttemptEnd?.({ cnpj, ...visibleAttempt });
    return { attempt, visibleAttempt };
  }

  function failedResult(cnpj, attempts, consultationComplete = true) {
    return {
      cnpj,
      status: finalFailureStatus(attempts),
      source: null,
      attempts,
      record: null,
      observations: [],
      consolidation: null,
      consultationComplete,
      usedFallback: false
    };
  }

  /** Consulta fontes compatíveis até o primeiro sucesso. Exemplo: consultWithFallback(cnpj, sources). */
  async function consultWithFallback(cnpj, sources, options = {}) {
    const attempts = [];
    for (const source of sources) {
      if (!source.supports(cnpj)) continue;
      const { attempt, visibleAttempt } = await runSourceAttempt(source, cnpj, options);
      attempts.push(visibleAttempt);
      if (attempt.kind === "success") {
        const observation = sourceObservation(source, attempt);
        const compatibleCount = sources.filter(item => item.supports(cnpj)).length;
        return successfulResult(cnpj, [observation], attempts, compatibleCount === 1, attempts.length > 1);
      }
      if (shouldStop(attempt)) break;
    }
    return failedResult(cnpj, attempts);
  }

  async function collectSourceResults(cnpj, sources, options) {
    const compatible = sources.filter(source => source.supports(cnpj));
    const settled = [];
    const executions = compatible.map(async source => {
      const result = await runSourceAttempt(source, cnpj, options);
      const execution = { source, ...result };
      settled.push(execution);
      emitPartialResult(cnpj, settled, compatible, options);
      return execution;
    });
    return Promise.all(executions);
  }

  function processingState(executions, compatible, phase) {
    const completed = phase === "interrupted"
      ? executions.filter(item => item.attempt.kind !== "cancelled") : executions;
    const completedKeys = new Set(completed.map(item => item.source.key));
    return {
      phase,
      completed: completed.length,
      total: compatible.length,
      successful: completed.filter(item => item.attempt.kind === "success").length,
      pendingSources: compatible.filter(source => !completedKeys.has(source.key)).map(source => source.name)
    };
  }

  function resultFromExecutions(cnpj, executions, compatible, phase) {
    const attempts = executions.map(item => item.visibleAttempt);
    const observations = observationsFromExecutions(executions);
    const result = observations.length
      ? successfulResult(cnpj, observations, attempts, false)
      : { ...failedResult(cnpj, attempts, false), status: "processing" };
    result.processing = processingState(executions, compatible, phase);
    return result;
  }

  function emitPartialResult(cnpj, executions, compatible, options) {
    if (!options.onPartialResult || options.signal?.aborted) return;
    options.onPartialResult(resultFromExecutions(cnpj, executions, compatible, "processing"));
  }

  function observationsFromExecutions(executions) {
    return executions.filter(item => item.attempt.kind === "success").map(item => {
      return sourceObservation(item.source, item.attempt);
    });
  }

  function executionsComplete(executions) {
    return executions.every(item => isTerminalAttempt(item.attempt.kind));
  }

  function isTerminalAttempt(kind) {
    return kind === "success" || kind === "not_found" || kind === "invalid_request";
  }

  function completedSourceKeys(existingResult) {
    const keys = existingResult.attempts.filter(attempt => isTerminalAttempt(attempt.kind))
      .map(attempt => attempt.sourceKey);
    existingResult.observations?.forEach(observation => keys.push(observation.sourceKey));
    return new Set(keys);
  }

  /** Consulta todas as fontes compatíveis e consolida por qualidade. Exemplo: consultAllSources(cnpj, sources). */
  async function consultAllSources(cnpj, sources, options = {}) {
    const compatible = sources.filter(source => source.supports(cnpj));
    const executions = await collectSourceResults(cnpj, compatible, options);
    const attempts = executions.map(item => item.visibleAttempt);
    const observations = observationsFromExecutions(executions);
    const complete = executionsComplete(executions);
    const result = observations.length
      ? successfulResult(cnpj, observations, attempts, complete)
      : failedResult(cnpj, attempts);
    const phase = options.signal?.aborted ? "interrupted" : (complete ? "complete" : "partial");
    result.processing = processingState(executions, compatible, phase);
    return result;
  }

  /** Completa um resultado com fontes ainda sem resposta válida. Exemplo: consultAdditionalSources(result, sources). */
  async function consultAdditionalSources(existingResult, sources, options = {}) {
    const completedKeys = completedSourceKeys(existingResult);
    const pending = sources.filter(source => !completedKeys.has(source.key));
    const executions = await collectSourceResults(existingResult.cnpj, pending, options);
    const attempts = [...existingResult.attempts, ...executions.map(item => item.visibleAttempt)];
    const observations = [
      ...(existingResult.observations || []),
      ...observationsFromExecutions(executions)
    ];
    if (!observations.length) return failedResult(existingResult.cnpj, attempts);
    return successfulResult(
      existingResult.cnpj, observations, attempts,
      executionsComplete(executions), existingResult.usedFallback
    );
  }

  /** Prioriza as chamadas ainda não iniciadas de um CNPJ. Exemplo: prioritizeCnpj(sources, "..."). */
  function prioritizeCnpj(sources, cnpj) {
    sources.forEach(source => source.scheduler.prioritize(cnpj));
  }

  return {
    consultAdditionalSources, consultAllSources, consultWithFallback,
    createSourceScheduler, prepareSources, prioritizeCnpj
  };
}));
