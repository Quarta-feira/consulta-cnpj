"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createJsonRequester } = require("../js/request.js");
const { FakePendingFetch, FakeResponse } = require("./fakes.js");

test("createJsonRequester classifica HTTP e lê JSON", async () => {
  const requester = createJsonRequester(async () => new FakeResponse(404, { erro: "ausente" }));
  const result = await requester("https://example.test/cnpj");
  assert.equal(result.kind, "not_found");
  assert.equal(result.payload.erro, "ausente");
});

test("createJsonRequester preserva erro de JSON sem lançar exceção", async () => {
  const requester = createJsonRequester(async () => new FakeResponse(200, "{inválido"));
  const result = await requester("https://example.test/cnpj");
  assert.equal(result.kind, "success");
  assert.equal(result.payload, null);
  assert.match(result.parseError, /JSON/);
});

test("createJsonRequester interpreta Retry-After em segundos", async () => {
  const response = new FakeResponse(429, {}, { "Retry-After": "7" });
  const requester = createJsonRequester(async () => response);
  const result = await requester("https://example.test/cnpj");
  assert.equal(result.kind, "rate_limited");
  assert.equal(result.retryAfterMs, 7000);
});

test("createJsonRequester usa X-RateLimit-Reset em segundos como fallback", async () => {
  const response = new FakeResponse(429, {}, { "X-RateLimit-Reset": "59" });
  const requester = createJsonRequester(async () => response);
  const result = await requester("https://example.test/cnpj");
  assert.equal(result.kind, "rate_limited");
  assert.equal(result.retryAfterMs, 59000);
});

test("createJsonRequester prioriza Retry-After sobre X-RateLimit-Reset", async () => {
  const response = new FakeResponse(429, {}, { "Retry-After": "12", "X-RateLimit-Reset": "59" });
  const requester = createJsonRequester(async () => response);
  const result = await requester("https://example.test/cnpj");
  assert.equal(result.retryAfterMs, 12000);
});

test("createJsonRequester interpreta X-RateLimit-Reset como timestamp Unix", async () => {
  const futureEpochSeconds = Math.floor(Date.now() / 1000) + 30;
  const response = new FakeResponse(429, {}, { "X-RateLimit-Reset": String(futureEpochSeconds) });
  const requester = createJsonRequester(async () => response);
  const result = await requester("https://example.test/cnpj");
  assert.ok(result.retryAfterMs > 25000 && result.retryAfterMs <= 31000);
});

test("createJsonRequester trata casos de borda de Retry-After e X-RateLimit-Reset", async () => {
  const requester = headers => createJsonRequester(async () => new FakeResponse(429, {}, headers))("https://example.test");
  assert.equal((await requester({ "Retry-After": "   ", "X-RateLimit-Reset": "15" })).retryAfterMs, 15000);
  assert.equal((await requester({ "Retry-After": "invalido", "X-RateLimit-Reset": "20" })).retryAfterMs, 20000);
  assert.equal((await requester({ "X-RateLimit-Reset": "   " })).retryAfterMs, null);
  assert.equal((await requester({ "X-RateLimit-Reset": "-5" })).retryAfterMs, null);
  assert.equal((await requester({ "X-RateLimit-Reset": "1000000000" })).retryAfterMs, 0);
  const futureEpochMs = Date.now() + 25000;
  const msResult = await requester({ "X-RateLimit-Reset": String(futureEpochMs) });
  assert.ok(msResult.retryAfterMs > 20000 && msResult.retryAfterMs <= 26000);
});

test("createJsonRequester classifica falha de transporte", async () => {
  const requester = createJsonRequester(async () => {
    throw new TypeError("Failed to fetch");
  });
  const result = await requester("https://example.test/cnpj");
  assert.equal(result.kind, "transport_error");
  assert.match(result.message, /Failed to fetch/);
});

test("createJsonRequester cancela fetch ativo sem aguardar timeout", async () => {
  const pendingFetch = new FakePendingFetch();
  const controller = new AbortController();
  const requester = createJsonRequester(pendingFetch.fetch, { now: () => 0 });
  const resultPromise = requester("https://example.test", {
    timeoutMs: 60000,
    signal: controller.signal
  });
  controller.abort();
  const result = await resultPromise;
  assert.equal(result.kind, "cancelled");
  assert.equal(pendingFetch.calls[0].options.signal.aborted, true);
});
