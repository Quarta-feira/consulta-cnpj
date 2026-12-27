"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const policy = require("../js/source-policy.js");
const resultModel = require("../js/result-model.js");
const {
  BrokenFakeSource, FakeAbortSignal, FakeClock, FakeDeferredTask, FakeSource
} = require("./fakes.js");

test("createSourceScheduler distribui inícios pelo intervalo configurado", async () => {
  const clock = new FakeClock();
  const scheduler = policy.createSourceScheduler(1000, {
    now: () => clock.now(),
    wait: milliseconds => clock.wait(milliseconds)
  });
  await scheduler.run(async () => "primeira");
  await scheduler.run(async () => "segunda");
  assert.deepEqual(clock.waits, [0, 1000]);
});

test("createSourceScheduler evita chamadas durante cooldown", async () => {
  const clock = new FakeClock();
  const scheduler = policy.createSourceScheduler(1000, {
    now: () => clock.now(),
    wait: milliseconds => clock.wait(milliseconds)
  });
  scheduler.suspend(60000);
  const result = await scheduler.run(async () => "não deve executar");
  assert.equal(result.kind, "source_cooldown");
  assert.equal(result.retryAfterMs, 60000);
});

test("createSourceScheduler remove listener de cancelamento após espera normal", async () => {
  const signal = new FakeAbortSignal();
  const scheduler = policy.createSourceScheduler(5, { now: () => 0 });
  await scheduler.run(async () => "primeira", signal);
  await scheduler.run(async () => "segunda", signal);
  assert.equal(signal.listeners.size, 0);
});

test("createSourceScheduler prioriza CNPJ focado sem interromper chamada ativa", async () => {
  const scheduler = policy.createSourceScheduler(0);
  const starts = [];
  const first = new FakeDeferredTask("primeiro", starts);
  const second = new FakeDeferredTask("segundo", starts);
  const focused = new FakeDeferredTask("focado", starts);
  const firstRun = scheduler.run(first.run, null, { cnpj: "1" });
  const secondRun = scheduler.run(second.run, null, { cnpj: "2" });
  const focusedRun = scheduler.run(focused.run, null, { cnpj: "3" });
  scheduler.prioritize("3");
  first.finish();
  await firstRun;
  await Promise.resolve();
  assert.deepEqual(starts, ["primeiro", "focado"]);
  focused.finish();
  await focusedRun;
  second.finish();
  await secondRun;
  assert.deepEqual(starts, ["primeiro", "focado", "segundo"]);
});

test("prepareSources atribui schedulers independentes", () => {
  const created = [];
  const sources = policy.prepareSources([
    { key: "a", minIntervalMs: 1 }, { key: "b", minIntervalMs: 2 }
  ], interval => {
    const scheduler = { interval };
    created.push(scheduler);
    return scheduler;
  });
  assert.notEqual(sources[0].scheduler, sources[1].scheduler);
  assert.deepEqual(created.map(item => item.interval), [1, 2]);
});

test("prepareSources ordena pelo fallback sem usar a prioridade de qualidade", () => {
  const later = { key: "later", minIntervalMs: 1, fallbackPriority: 2, qualityPriority: 1 };
  const first = { key: "first", minIntervalMs: 1, fallbackPriority: 1, qualityPriority: 4 };
  const sources = policy.prepareSources([later, first], () => ({ run() {} }));
  assert.deepEqual(sources.map(source => source.key), ["first", "later"]);
});

test("consultWithFallback encerra no sucesso da fonte primária", async () => {
  const primary = new FakeSource("primaria", [{ kind: "success", status: 200, record: { cnpj: "1" } }]);
  const fallback = new FakeSource("fallback", [{ kind: "success", status: 200, record: { cnpj: "1" } }]);
  const sources = policy.prepareSources([primary, fallback]);
  const result = await policy.consultWithFallback("1", sources);
  assert.equal(result.status, "success");
  assert.equal(result.source, "primaria");
  assert.equal(result.observations[0].sourceKey, "primaria");
  assert.equal(result.consolidation.primarySource, "primaria");
  assert.equal(result.usedFallback, false);
  assert.equal(fallback.calls.length, 0);
});

test("consultWithFallback propaga sinal de cancelamento ao adaptador", async () => {
  const controller = new AbortController();
  const source = new FakeSource("fonte", [{ kind: "cancelled", status: null }]);
  const result = await policy.consultWithFallback("1", policy.prepareSources([source]), {
    signal: controller.signal
  });
  assert.equal(source.options[0].signal, controller.signal);
  assert.equal(result.status, "cancelled");
});

test("consultWithFallback tenta fallback após 404", async () => {
  const primary = new FakeSource("primaria", [{ kind: "not_found", status: 404 }]);
  const fallback = new FakeSource("fallback", [{ kind: "success", status: 200, record: { cnpj: "1" } }]);
  const result = await policy.consultWithFallback("1", policy.prepareSources([primary, fallback]));
  assert.equal(result.status, "success");
  assert.equal(result.source, "fallback");
  assert.equal(result.attempts.length, 2);
  assert.equal(result.usedFallback, true);
});

test("consultWithFallback suspende fonte após erro de transporte opaco", async () => {
  const primary = new FakeSource("primaria", [
    { kind: "transport_error", status: null },
    { kind: "success", status: 200, record: {} }
  ]);
  primary.transportErrorCooldownMs = 60000;
  const fallback = new FakeSource("fallback", [
    { kind: "success", status: 200, record: {} },
    { kind: "success", status: 200, record: {} }
  ]);
  const sources = policy.prepareSources([primary, fallback]);
  const results = await Promise.all([
    policy.consultWithFallback("1", sources),
    policy.consultWithFallback("2", sources)
  ]);
  assert.equal(primary.calls.length, 1);
  assert.deepEqual(results.map(result => result.source), ["fallback", "fallback"]);
});

test("consultWithFallback não usa fallback após HTTP 400", async () => {
  const primary = new FakeSource("primaria", [{ kind: "invalid_request", status: 400 }]);
  const fallback = new FakeSource("fallback", [{ kind: "success", status: 200, record: {} }]);
  const result = await policy.consultWithFallback("1", policy.prepareSources([primary, fallback]));
  assert.equal(result.status, "invalid_cnpj");
  assert.equal(fallback.calls.length, 0);
});

test("consultWithFallback contém erro inesperado do adaptador e usa fallback", async () => {
  const broken = new BrokenFakeSource("quebrada", "payload inesperado");
  const fallback = new FakeSource("fallback", [{ kind: "success", status: 200, record: {} }]);
  const result = await policy.consultWithFallback("1", policy.prepareSources([broken, fallback]));
  assert.equal(result.status, "success");
  assert.equal(result.attempts[0].kind, "adapter_error");
  assert.match(result.attempts[0].message, /payload inesperado/);
});

test("consultWithFallback ignora fonte incompatível", async () => {
  const unsupported = new FakeSource("incompativel", [], false);
  const supported = new FakeSource("compativel", [{ kind: "not_found", status: 404 }]);
  const result = await policy.consultWithFallback("A", policy.prepareSources([unsupported, supported]));
  assert.equal(unsupported.calls.length, 0);
  assert.equal(result.status, "not_found");
});

function companyRecord(cnpj, companyName) {
  const record = resultModel.createEmptyRecord(cnpj);
  record.empresa.razaoSocial = companyName;
  return record;
}

test("consultAllSources consulta todas e apresenta a fonte de maior qualidade", async () => {
  const lower = new FakeSource("baixa", [
    { kind: "success", status: 200, record: companyRecord("1", "BAIXA") }
  ]);
  lower.qualityPriority = 4;
  const higher = new FakeSource("alta", [
    { kind: "success", status: 200, record: companyRecord("1", "ALTA") }
  ]);
  higher.qualityPriority = 1;
  const result = await policy.consultAllSources("1", policy.prepareSources([lower, higher]));
  assert.equal(lower.calls.length, 1);
  assert.equal(higher.calls.length, 1);
  assert.equal(result.source, "alta");
  assert.equal(result.record.empresa.razaoSocial, "ALTA");
  assert.equal(result.observations.length, 2);
  assert.equal(result.consultationComplete, true);
  assert.equal(result.usedFallback, false);
});

test("consultAllSources publica resultado parcial antes da fonte lenta", async () => {
  const slowTask = new FakeDeferredTask("lenta", []);
  const fast = new FakeSource("rapida", [
    { kind: "success", status: 200, record: companyRecord("1", "RÁPIDA") }
  ]);
  const slow = new FakeSource("lenta", [slowTask.promise]);
  const partials = [];
  const consultation = policy.consultAllSources("1", policy.prepareSources([fast, slow]), {
    onPartialResult(result) { partials.push(result); }
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(partials.length, 1);
  assert.equal(partials[0].record.empresa.razaoSocial, "RÁPIDA");
  assert.deepEqual(partials[0].processing, {
    phase: "processing", completed: 1, total: 2, successful: 1, pendingSources: ["lenta"]
  });
  slowTask.finish({ kind: "success", status: 200, record: companyRecord("1", "LENTA") });
  const result = await consultation;
  assert.equal(result.processing.phase, "complete");
  assert.equal(result.processing.completed, 2);
});

test("consultAdditionalSources preserva observação existente e consulta somente as demais", async () => {
  const original = new FakeSource("original", [
    { kind: "success", status: 200, record: companyRecord("1", "ORIGINAL") }
  ]);
  original.qualityPriority = 3;
  const better = new FakeSource("melhor", [
    { kind: "success", status: 200, record: companyRecord("1", "MELHOR") }
  ]);
  better.qualityPriority = 1;
  const sources = policy.prepareSources([original, better]);
  const existing = await policy.consultWithFallback("1", [sources[0]]);
  const result = await policy.consultAdditionalSources(existing, sources);
  assert.equal(original.calls.length, 1);
  assert.equal(better.calls.length, 1);
  assert.equal(result.source, "melhor");
  assert.equal(result.observations.length, 2);
  assert.equal(result.consultationComplete, true);
  assert.equal(result.usedFallback, false);
});

test("análise profunda mantém consulta complementar disponível após falha transitória", async () => {
  const available = new FakeSource("disponivel", [
    { kind: "success", status: 200, record: companyRecord("1", "EMPRESA") }
  ]);
  const limited = new FakeSource("limitada", [
    { kind: "rate_limited", status: 429, retryAfterMs: 60000 }
  ]);
  const result = await policy.consultAllSources("1", policy.prepareSources([available, limited]));
  assert.equal(result.status, "success");
  assert.equal(result.consultationComplete, false);
});

test("consulta complementar não repete fonte que já respondeu não encontrado", async () => {
  const absent = new FakeSource("ausente", [{ kind: "success", status: 200, record: {} }]);
  const existing = {
    cnpj: "1", observations: [], record: null,
    attempts: [{ sourceKey: "ausente", kind: "not_found", status: 404 }]
  };
  const result = await policy.consultAdditionalSources(existing, policy.prepareSources([absent]));
  assert.equal(absent.calls.length, 0);
  assert.equal(result.status, "not_found");
});

test("fila sem prioridade mantém a ordem de chegada dos pedidos", async () => {
  const scheduler = policy.createSourceScheduler(0);
  const started = [];
  const requests = ["A", "B", "C"].map(cnpj =>
    scheduler.run(() => started.push(cnpj), null, { cnpj })
  );
  await Promise.all(requests);
  assert.deepEqual(started, ["A", "B", "C"]);
});
