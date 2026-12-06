import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  simulate,
  validateScenario,
  incidenceFraction,
  reportMarkdown,
} from "../src/model.js";
const load = (name) =>
  JSON.parse(
    readFileSync(
      new URL(`../simulations/${name}-scenario.json`, import.meta.url),
      "utf8",
    ),
  );
const near = (a, b) =>
  assert.ok(Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a)), `${a} != ${b}`);
for (const name of ["baseline", "failure", "improved"])
  for (const route of ["direct", "venus"])
    test(`${name}/${route}: conservation, stages and repeatability`, () => {
      const s = load(name),
        r = simulate(s, { route });
      assert.deepEqual(r, simulate(s, { route }));
      near(r.incidentSolarMW, r.deliveredMW + r.totalLossMW);
      near(r.efficiencyPercent, (100 * r.deliveredMW) / r.incidentSolarMW);
      let prev = r.incidentSolarMW;
      for (const x of r.stages) {
        near(x.inputMW, prev);
        near(x.inputMW, x.outputMW + x.lossMW);
        assert.ok(x.lossMW >= 0 && x.outputMW >= 0 && x.outputMW <= x.inputMW);
        prev = x.outputMW;
      }
      near(prev, r.deliveredMW);
    });
test("Known arithmetic budget, including receiver and ground capture", () => {
  const s = load("baseline");
  s.incidentSolarMW = 1000;
  for (const k in s.efficiencies) s.efficiencies[k] = 1;
  s.downlinkModes.reference = 1;
  s.controls = {
    angle: 0,
    radiator: 100,
    alignment: 0,
    frequency: "reference",
  };
  near(simulate(s).deliveredMW, 1000);
  s.efficiencies.receiver = 0.5;
  s.efficiencies.downlinkCapture = 0.8;
  near(simulate(s).deliveredMW, 400);
});
test("Cosine incidence endpoints and sixty degrees", () => {
  near(incidenceFraction(0), 1);
  near(incidenceFraction(60), 0.5);
  assert.equal(incidenceFraction(90), 0);
  near(simulate(load("baseline"), { angle: 90 }).deliveredMW, 0);
});
test("Zero input has zero losses and defined zero efficiency", () => {
  const s = load("baseline");
  s.incidentSolarMW = 0;
  const r = simulate(s);
  assert.equal(r.efficiencyPercent, 0);
  assert.equal(r.totalLossMW, 0);
});
test("Every invalid stage fraction is rejected", () => {
  for (const k in load("baseline").efficiencies)
    for (const v of [-0.1, 1.01, NaN, Infinity, "0.5", null]) {
      const s = load("baseline");
      s.efficiencies[k] = v;
      assert.throws(() => simulate(s), RangeError);
    }
});
test("Invalid controls and route fail explicitly", () => {
  for (const c of [
    { angle: -1 },
    { angle: 91 },
    { radiator: 101 },
    { radiator: null },
    { alignment: 13 },
    { frequency: "unknown" },
    { route: "unknown" },
    { angle: Infinity },
    { newControl: 2 },
  ])
    assert.throws(() => simulate(load("baseline"), c));
});
test("Missing schema, efficiencies, assumptions and input power fail", () => {
  for (const key of [
    "schemaVersion",
    "efficiencies",
    "assumptions",
    "incidentSolarMW",
  ]) {
    const s = load("baseline");
    delete s[key];
    assert.throws(() => validateScenario(s));
  }
});
test("Improved and degraded scenarios follow their input ordering", () => {
  assert.ok(
    simulate(load("failure")).deliveredMW <
      simulate(load("baseline")).deliveredMW,
  );
  assert.ok(
    simulate(load("baseline")).deliveredMW <
      simulate(load("improved")).deliveredMW,
  );
});
test("Engine does not mutate scenario or controls", () => {
  const s = load("baseline"),
    before = structuredClone(s),
    c = { angle: 30 };
  simulate(s, c);
  assert.deepEqual(s, before);
  assert.deepEqual(c, { angle: 30 });
});
test("Reports retain complete reproduction inputs and stage values", () => {
  const s = load("failure"),
    r = simulate(s, { angle: 33, route: "venus" });
  const text = reportMarkdown(r);
  assert.ok(text.includes(r.deliveredMW.toFixed(6)));
  assert.ok(text.includes("Venus optical to electrical"));
  assert.ok(text.includes("Incident solar power"));
  const roundtrip = JSON.parse(JSON.stringify(r));
  assert.deepEqual(
    simulate(roundtrip.scenarioInputs, {
      ...roundtrip.controls,
      route: roundtrip.route,
    }),
    r,
  );
});
test("Deterministic boundary sweep conserves power", () => {
  for (const angle of [0, 15, 60, 90])
    for (const radiator of [0, 50, 100])
      for (const alignment of [-12, 0, 12]) {
        const r = simulate(load("baseline"), { angle, radiator, alignment });
        near(r.deliveredMW + r.totalLossMW, r.incidentSolarMW);
        assert.ok(r.efficiencyPercent >= 0 && r.efficiencyPercent <= 100);
      }
});
test("Recovered Python calculator agrees with shared conversion chain", () => {
  for (const route of ["direct", "venus"]) {
    const r = simulate(load("baseline"), { route });
    const script = `import sys,json\nfrom src.power import calculate_helios_power,calculate_aphrodite_relay,calculate_gaia_orbit_delivery,calculate_ground_delivery\nr=json.load(sys.stdin)\ns=r['scenarioInputs'];e=s['efficiencies'];c=r['controls']\nh=calculate_helios_power(r['capturedMW']*1e6*e['thermal']*(.85+.15*c['radiator']/100),1,e['solarToElectric'],e['conditioning'],e['laser'])\np=h['laser_output_kw']\nif r['route']=='venus': p=calculate_aphrodite_relay(p,e['venusCapture'],e['venusReceiver'],e['venusBuffer'],e['venusRetransmit'])['outbound_laser_kw']\ng=calculate_gaia_orbit_delivery(p,e['spaceCapture']*(1-abs(c['alignment'])/12),e['receiver'],1)\nout=calculate_ground_delivery(g['delivered_orbit_power_kw'],s['downlinkModes'][c['frequency']],e['downlinkCapture'],e['rectenna'])\nprint(out['delivered_ground_power_kw']*e['grid']/1000)`;
    const p = Number(
      execFileSync("python", ["-c", script], {
        cwd: "helios-relay-network",
        input: JSON.stringify(r),
        encoding: "utf8",
      }),
    );
    near(p, r.deliveredMW);
  }
});
