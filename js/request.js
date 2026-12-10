(function exposeRequestTools(root, factory) {
  const tools = factory();
  if (typeof module === "object" && module.exports) module.exports = tools;
  else root.RequestTools = tools;
}(globalThis, function createRequestTools() {
  "use strict";

  function classifyStatus(status) {
    if (status >= 200 && status < 300) return "success";
    if (status === 400) return "invalid_request";
    if (status === 404) return "not_found";
    if (status === 429) return "rate_limited";
    if (status >= 500) return "server_error";
    return "http_error";
  }

  function parseRateLimitReset(value, nowMs) {
    const trimmed = String(value).trim();
    if (!trimmed) return null;
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric) || numeric < 0) return null;
    // Valores >= 1e12 representam epoch em ms; >= 1e9 representam epoch em s; menores são delta em s.
    if (numeric >= 1e9) {
      const resetMs = numeric >= 1e12 ? numeric : numeric * 1000;
      return Math.max(0, resetMs - nowMs);
    }
    return numeric * 1000;
  }

  function retryAfterMilliseconds(response, nowMs = Date.now()) {
    const retryAfter = response.headers?.get?.("Retry-After")?.trim();
    if (retryAfter) {
      const seconds = Number(retryAfter);
      if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
      const date = Date.parse(retryAfter);
      if (!Number.isNaN(date)) return Math.max(0, date - nowMs);
    }
    const rateLimitReset = response.headers?.get?.("X-RateLimit-Reset")?.trim();
    return rateLimitReset ? parseRateLimitReset(rateLimitReset, nowMs) : null;
  }

  async function readJson(response) {
    const text = await response.text();
    if (!text) return { payload: null, parseError: null };
    try {
      return { payload: JSON.parse(text), parseError: null };
    } catch (error) {
      return { payload: null, parseError: String(error.message || error) };
    }
  }

  function transportFailure(error, abortContext, elapsedMs) {
    return {
      kind: abortContext.cancelled ? "cancelled"
        : (abortContext.timedOut ? "timeout" : "transport_error"),
      status: null,
      elapsedMs,
      message: String(error?.message || error || "Falha de transporte")
    };
  }

  function createAbortContext(timeoutMs, externalSignal) {
    const context = { controller: new AbortController(), cancelled: false, timedOut: false };
    const cancel = () => {
      context.cancelled = true;
      context.controller.abort();
    };
    const timer = setTimeout(() => {
      context.timedOut = true;
      context.controller.abort();
    }, timeoutMs);
    externalSignal?.addEventListener("abort", cancel, { once: true });
    if (externalSignal?.aborted) cancel();
    context.dispose = () => {
      clearTimeout(timer);
      externalSignal?.removeEventListener("abort", cancel);
    };
    return context;
  }

  async function performRequest(fetchImplementation, clock, url, timeoutMs, externalSignal) {
    const abortContext = createAbortContext(timeoutMs, externalSignal);
    const startedAt = clock.now();
    try {
      const response = await fetchImplementation(url, {
        signal: abortContext.controller.signal,
        cache: "no-store"
      });
      const body = await readJson(response);
      return {
        kind: classifyStatus(response.status), status: response.status,
        elapsedMs: Math.round(clock.now() - startedAt), payload: body.payload,
        parseError: body.parseError, retryAfterMs: retryAfterMilliseconds(response)
      };
    } catch (error) {
      return transportFailure(error, abortContext, Math.round(clock.now() - startedAt));
    } finally {
      abortContext.dispose();
    }
  }

  /** Cria um cliente JSON com timeout e fetch injetável. Exemplo: createJsonRequester(fetch)(url, options). */
  function createJsonRequester(fetchImplementation, clock = performance) {
    return function requestJson(url, options = {}) {
      const timeoutMs = options.timeoutMs ?? 15000;
      return performRequest(fetchImplementation, clock, url, timeoutMs, options.signal);
    };
  }

  return { createJsonRequester };
}));
