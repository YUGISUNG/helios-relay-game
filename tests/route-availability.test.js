import assert from "node:assert/strict";
import test from "node:test";
import {
  findSolarOutages,
  weightedSunHours,
  forecastRoute,
  periodReport,
  availabilityMarkdown,
} from "../src/route-availability.js";

const HOUR = 3_600_000;

test("Grazing sub-hour solar outages are clipped to the window and overlapping hops count once", () => {
  const margin = (hours, center) => (hours - center) ** 2 - 0.1 ** 2;
  const gaps = findSolarOutages(0, 24 * HOUR, (ms) => {
    const h = ms / HOUR;
    return [
      Math.min(margin(h, 0.06), margin(h, 8.32), margin(h, 23.96)),
      margin(h, 8.43),
    ];
  });
  assert.equal(gaps.length, 3);
  for (const [i, wanted] of [
    [0, [0, 0.16]],
    [1, [8.22, 8.53]],
    [2, [23.86, 24]],
  ]) {
    gaps[i].forEach((days, j) =>
      assert.ok(Math.abs(days * 24 - wanted[j]) < 1 / 3600),
    );
  }
});

test("The energy integral weights the actual outage interval in the daily sunlight curve", () => {
  assert.equal(weightedSunHours([1, 2, 3], []), 96);
  assert.equal(weightedSunHours([1, 2, 3], [[0, 2]]), 0);
  // From midday until 1.5 days the linear sunlight factor averages 2.
  assert.equal(weightedSunHours([1, 2, 3], [[0.5, 1.5]]), 48);
});

test("A known direct solar blockage is independent of selected power and its Venus comparison", () => {
  const start = Date.parse("2033-05-07T12:00:00Z");
  const span = 2;
  const forecasts = {
    direct: forecastRoute(start, span, "direct"),
    venus: forecastRoute(start, span, "venus"),
  };
  const report = periodReport(start, span, forecasts, { direct: 0, venus: 3 });
  assert.equal(report.durationHours, 48);
  assert.equal(report.routes.direct.totalMWh, 0);
  assert.ok(report.routes.direct.longestSolarBlockage.durationHours > 0);
  assert.equal(
    report.routes.direct.longestSolarBlockage.startUTC,
    report.startUTC,
  );
  assert.equal(report.routes.venus.longestSolarBlockage.startUTC, null);
  assert.ok(report.routes.venus.totalMWh > 0);
  assert.equal(
    report.routes.venus.totalMWh,
    report.routes.venus.averageGridMW * 48,
  );
  const second = periodReport(start, span, forecasts, { direct: 2, venus: 6 });
  assert.deepEqual(
    second.routes.direct.longestSolarBlockage,
    report.routes.direct.longestSolarBlockage,
  );
  assert.equal(second.routes.venus.totalMWh, 2 * report.routes.venus.totalMWh);
  assert.match(availabilityMarkdown(second), /Total grid energy \(MWh\)/);
  assert.match(availabilityMarkdown(second), /2033-05-07T12:00:00.000Z/);
});
