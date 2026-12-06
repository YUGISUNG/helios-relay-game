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

test("Reference area reproduces the original input and both routes scale with collector size", () => {
  const s = load("baseline");
  for (const route of ["direct", "venus"]) {
    const ref = simulate(s, { route });
    const { areaM2, referenceAreaM2 } = ref.collector;
    near(areaM2, 198179.66252913975);
    assert.equal(areaM2, referenceAreaM2);
    assert.equal(ref.incidentSolarMW, 1800);
    assert.deepEqual(ref, simulate(s, { route, areaM2, spaceCapture: 0.35 }));
    const half = simulate(s, { route, areaM2: areaM2 / 2 });
    near(half.incidentSolarMW, 900);
    near(half.deliveredMW, ref.deliveredMW / 2);
    near(half.totalLossMW + half.deliveredMW, half.incidentSolarMW);
    near(ref.efficiencyPercent, half.efficiencyPercent);
    const empty = simulate(s, { route, areaM2: 0 });
    assert.equal(empty.incidentSolarMW, 0);
    assert.equal(empty.deliveredMW, 0);
    assert.equal(empty.efficiencyPercent, 0);
  }
});

test("Equal-area Earth comparison holds collection settings constant and stops at DC output", () => {
  const s = load("baseline");
  const c = { areaM2: 1000, angle: 60, radiator: 100 };
  const r = simulate(s, c);
  near(r.collector.faceOnEarthMW, 1.361);
  near(r.collector.earthElectricMW, 1.361 * 0.5 * 0.93 * 0.32);
  near(r.incidentSolarMW, r.collector.faceOnEarthMW / 0.38709927 ** 2);
  near(
    r.collector.mercuryElectricMW,
    r.collector.earthElectricMW / 0.38709927 ** 2,
  );
  near(
    r.collector.mercuryElectricMW,
    r.stages.find((stage) => stage.id === "solarToElectric").outputMW,
  );
  assert.equal(simulate(s, { ...c, angle: 90 }).collector.earthElectricMW, 0);
});

test("Final capture changes only the downstream chain and survives export and replay", () => {
  const s = load("baseline");
  for (const route of ["direct", "venus"]) {
    const ref = simulate(s, { route, areaM2: 7000 });
    const reduced = simulate(s, { route, areaM2: 7000, spaceCapture: 0.035 });
    near(reduced.collector.mercuryElectricMW, ref.collector.mercuryElectricMW);
    near(reduced.deliveredMW, ref.deliveredMW / 10);
    assert.equal(simulate(s, { route, spaceCapture: 0 }).deliveredMW, 0);
    const saved = JSON.parse(JSON.stringify(reduced));
    assert.deepEqual(reduced, simulate(saved.scenarioInputs, saved.controls));
    const md = reportMarkdown(reduced);
    assert.ok(md.includes("7000 m²"));
    assert.ok(md.includes("3.500%"));
    assert.ok(md.includes("Actual grid delivery remains unknown"));
    assert.ok(md.includes("https://earth.gsfc.nasa.gov/"));
  }
});
test("Collector inputs reject invalid numbers and accept zero", () => {
  const s = load("baseline");
  for (const areaM2 of [null, -1, Infinity, NaN, 1e15, "10"])
    assert.throws(() => simulate(s, { areaM2 }), RangeError);
  for (const spaceCapture of [null, -1, Infinity, NaN, 1.5, "0.35"])
    assert.throws(() => simulate(s, { spaceCapture }), RangeError);
  s.incidentSolarMW = 0;
  near(simulate(s, { areaM2: 100 }).incidentSolarMW, 0.9082667600845942);
});

test("One collector or a swarm shares a fixed area and power budget", () => {
  for (const name of ["baseline", "failure", "improved"]) {
    const scenario = load(name);
    for (const route of ["direct", "venus"]) {
      const preset = simulate(scenario, { route });
      assert.equal(preset.controls.collectorCount, 2000);
      for (const count of [1, 12, 2000, 10_000]) {
        const result = simulate(scenario, { route, collectorCount: count });
        assert.equal(result.collector.collectorCount, count);
        near(
          result.collector.areaPerSatelliteM2 * count,
          preset.collector.areaM2,
        );
        assert.deepEqual(result.stages, preset.stages);
        assert.equal(result.deliveredMW, preset.deliveredMW);
      }
    }
  }
});

test("Swarm counts survive exports, validate whole units and respect legacy inputs", () => {
  const scenario = load("baseline");
  const single = simulate(scenario, { collectorCount: 1 });
  delete scenario.controls.collectorCount;
  assert.deepEqual(simulate(scenario).collector, single.collector);
  for (const collectorCount of [0, -1, 2.5, 10001, null, "2", Infinity])
    assert.throws(() => simulate(scenario, { collectorCount }), RangeError);
  const swarm = simulate(scenario, { collectorCount: 40, areaM2: 1750 });
  assert.equal(swarm.collector.areaPerSatelliteM2, 43.75);
  assert.equal(
    simulate(scenario, { collectorCount: 3, areaM2: 0 }).collector
      .areaPerSatelliteM2,
    0,
  );
  const restored = JSON.parse(JSON.stringify(swarm));
  assert.deepEqual(simulate(restored.scenarioInputs, restored.controls), swarm);
  assert.ok(
    reportMarkdown(swarm).includes("Helios uses 40 collector spacecraft"),
  );
  assert.ok(reportMarkdown(swarm).includes("43.75 m²"));
  assert.ok(reportMarkdown(swarm).includes("1750 m²"));
});
