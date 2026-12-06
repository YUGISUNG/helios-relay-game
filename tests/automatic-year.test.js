import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createAutomaticYear } from "../src/automatic-year.js";
import {
  MERCURY_FLUX_W_M2,
  incidenceFraction,
  simulate,
} from "../src/model.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const scenario = JSON.parse(
  readFileSync(
    new URL("../simulations/baseline-scenario.json", import.meta.url),
  ),
);
const near = (a, b) =>
  assert.ok(
    Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)),
    `${a} differs from ${b}`,
  );

test("The calendar year preserves settings, respects the exposure cap and follows changing sunlight", () => {
  const controls = {
    ...scenario.controls,
    areaM2: 1250,
    collectorCount: 25,
    spaceCapture: 0.12,
    angle: 0,
    radiator: 0,
  };
  const initial = structuredClone(controls);
  const year = createAutomaticYear(
    scenario,
    controls,
    "direct",
    Date.parse("2024-02-29T05:00Z"),
  );
  assert.equal(year.summary.endUTC, "2025-02-28T05:00:00.000Z");
  const angles = new Set(),
    radiator = new Set();
  for (let t = year.start; t <= year.end; t += 3 * DAY) {
    const frame = year.at(t);
    angles.add(frame.angle);
    radiator.add(frame.radiator);
    assert.ok(frame.projectedFluxWm2 <= year.summary.projectedFluxLimitWm2);
    assert.ok(
      incidenceFraction(frame.angle - 1) *
        frame.solarFactor *
        MERCURY_FLUX_W_M2 >
        year.summary.projectedFluxLimitWm2,
    );
    assert.ok(frame.radiator >= 60 && frame.radiator <= 100);
    const reference = simulate(scenario, {
      ...controls,
      angle: frame.angle,
      radiator: frame.radiator,
    });
    near(
      frame.result.incidentSolarMW,
      reference.incidentSolarMW * frame.solarFactor,
    );
    near(
      frame.result.collector.mercuryElectricMW,
      reference.collector.mercuryElectricMW * frame.solarFactor,
    );
    assert.equal(frame.result.collector.areaM2, 1250);
    assert.equal(frame.result.collector.collectorCount, 25);
    assert.equal(frame.result.collector.areaPerSatelliteM2, 50);
    assert.equal(frame.result.collector.spaceCapture, 0.12);
    assert.equal(frame.result.route, "direct");
    if (!frame.blocked)
      near(frame.result.deliveredMW, reference.deliveredMW * frame.solarFactor);
  }
  assert.ok(angles.size > 2 && radiator.size > 2);
  assert.deepEqual(controls, initial);
  assert.deepEqual(year.at(year.start), year.at(year.start));
});

test("A blocked hop curtails transmission while upstream equipment can keep running", () => {
  for (const [route, at, inhibited] of [
    ["direct", "2033-05-07T12:00Z", "mercuryLaser"],
    ["venus", "2032-06-02T12:00Z", "venusRetransmit"],
  ]) {
    const year = createAutomaticYear(scenario, {}, route, Date.parse(at));
    const frame = year.at(year.start),
      result = frame.result;
    const stages = Object.fromEntries(
      result.stages.map((row) => [row.id, row]),
    );
    assert.equal(frame.blocked, true);
    assert.equal(result.deliveredMW, 0);
    assert.ok(stages[inhibited].inputMW > 0);
    assert.equal(stages[inhibited].outputMW, 0);
    assert.equal(stages[inhibited].retained, 0);
    assert.ok(result.collector.mercuryElectricMW > 0);
    if (route === "venus") assert.ok(stages.venusCapture.outputMW > 0);
    near(
      result.stages.reduce((n, s) => n + s.lossMW, 0),
      result.totalLossMW,
    );
    near(result.totalLossMW + result.deliveredMW, result.incidentSolarMW);
    assert.equal(year.at(year.start + HOUR).cumulativeMWh, 0);
    assert.ok(year.at(year.start + DAY).result.deliveredMW > 0);
    assert.ok(year.summary.blockedHours > 0);
  }
});

test("Annual and elapsed grid energy share the same integral regardless of scrubbing", () => {
  const year = createAutomaticYear(
    scenario,
    {},
    "direct",
    Date.parse("2027-01-01T00:00Z"),
  );
  const single = createAutomaticYear(scenario, { collectorCount: 1 }, "direct", year.start);
  near(year.summary.totalMWh, single.summary.totalMWh);
  assert.equal(year.summary.outageCount, 0);
  near(year.at(year.start).cumulativeMWh, 0);
  near(year.at(year.end).cumulativeMWh, year.summary.totalMWh);
  near(
    year.summary.averageGridMW,
    year.summary.totalMWh / year.summary.durationHours,
  );
  const mid = (t) => year.at(year.start + t * HOUR).result.deliveredMW;
  near(
    year.at(year.start + 1.5 * HOUR).cumulativeMWh,
    mid(0.5) + 0.5 * mid(1.5),
  );
  for (const control of [{ areaM2: 0 }, { spaceCapture: 0 }]) {
    const zero = createAutomaticYear(scenario, control, "direct", year.start);
    assert.equal(zero.summary.totalMWh, 0);
    assert.equal(zero.summary.blockedHours, year.summary.blockedHours);
  }
  assert.throws(() => createAutomaticYear(scenario, {}, "direct", NaN));
  assert.throws(() => year.at(NaN));
});
