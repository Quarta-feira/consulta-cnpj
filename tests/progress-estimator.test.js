"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const estimator = require("../js/progress-estimator.js");
const { FakeClock, FakeEstimateSource } = require("./fakes.js");

test("estimateDurationMs usa a fonte mais lenta na análise profunda", () => {
  const entries = [{ cnpj: "1" }, { cnpj: "2" }, { cnpj: "3" }];
  const fast = new FakeEstimateSource(1000, ["1", "2", "3"]);
  const slow = new FakeEstimateSource(22000, ["1", "2", "3"]);
  assert.equal(estimator.estimateDurationMs(entries, [fast, slow], true, 2000), 46000);
  assert.equal(estimator.estimateDurationMs(entries, [fast, slow], false, 2000), 6000);
});

test("estimateDurationMs considera compatibilidade por fonte", () => {
  const entries = [{ cnpj: "NUM" }, { cnpj: "ALFA" }];
  const fast = new FakeEstimateSource(1000, ["NUM", "ALFA"]);
  const numericOnly = new FakeEstimateSource(22000, ["NUM"]);
  assert.equal(estimator.estimateDurationMs(entries, [fast, numericOnly], true, 2000), 4000);
});

test("createEstimator amplia previsão quando o ritmo observado é menor", () => {
  const clock = new FakeClock();
  const progress = estimator.createEstimator(10000, { now: clock.now.bind(clock) });
  clock.current = 6000;
  progress.update(1, 4);
  assert.deepEqual(progress.snapshot(), { elapsedMs: 6000, remainingMs: 18000 });
  progress.addDelay(5000);
  assert.deepEqual(progress.snapshot(), { elapsedMs: 6000, remainingMs: 23000 });
});

test("formatDuration produz relógio curto e arredonda segundos para cima", () => {
  assert.equal(estimator.formatDuration(0), "00:00");
  assert.equal(estimator.formatDuration(65001), "01:06");
  assert.equal(estimator.formatDuration(3661000), "1:01:01");
});
