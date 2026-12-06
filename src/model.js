import { MERCURY_REFERENCE_AU } from "./orbit-scene.js";

export const MAX_COLLECTOR_COUNT = 10_000;
export const EARTH_FLUX_W_M2 = 1361;
export const MERCURY_FLUX_W_M2 = EARTH_FLUX_W_M2 / MERCURY_REFERENCE_AU ** 2;
const WATTS_PER_MW = 1e6;
const MAX_INCIDENT_MW = 1e12;

export function referenceCollectorArea(incidentSolarMW) {
  return (incidentSolarMW * WATTS_PER_MW) / MERCURY_FLUX_W_M2;
}
export const MAX_COLLECTOR_AREA_M2 = referenceCollectorArea(MAX_INCIDENT_MW);

const solarSources = [
  {
    title: "NASA Goddard · Solar irradiance",
    url: "https://earth.gsfc.nasa.gov/climate/projects/solar-irradiance/science",
    scope: "Reference sunlight at Earth's distance, rounded to 1,361 W/m².",
  },
  {
    title: "NASA/JPL · Approximate positions of the planets, Table 1",
    url: "https://ssd.jpl.nasa.gov/planets/approx_pos.html",
    scope:
      "Mercury reference distance of 0.38709927 AU used for the inverse-square comparison.",
  },
];
export const VERSION = "0.1.0";
export const LIMITATIONS = [
  "The stage ledger reports instantaneous power at the reference distance. Orbit playback and period estimates use separate time samples.",
  "Mission conversion and transmission efficiencies are assumptions. The collector comparison uses the same thermal retention at both locations and does not predict equipment temperature.",
  "The collector model divides the total collecting area equally among spacecraft. It gives them identical sunlight, controls and availability. Each spacecraft contributes an equal share of the aggregate output. Individual outages, spacecraft power needs and changes in link capture with swarm size are outside the model.",
  "No diffraction, pointing dynamics, eclipses, atmospheric weather, thermal balance, structural design, or cost validation.",
  "Spacecraft and Earth are illustrative and not to scale. The Earth inspection backdrop does not relocate the Mercury collector.",
];
const keys = [
  "thermal",
  "solarToElectric",
  "conditioning",
  "laser",
  "spaceCapture",
  "receiver",
  "downlinkCapture",
  "rectenna",
  "grid",
  "venusCapture",
  "venusReceiver",
  "venusBuffer",
  "venusRetransmit",
];
function number(v, name, min, max) {
  if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max)
    throw new RangeError(`${name} must be finite and within ${min}–${max}`);
  return v;
}
export function validateScenario(s) {
  if (
    !s ||
    s.schemaVersion !== 1 ||
    s.simulationOnly !== true ||
    typeof s.scenarioName !== "string" ||
    !s.scenarioName.trim()
  )
    throw new TypeError("Invalid conceptual scenario");
  number(s.incidentSolarMW, "incidentSolarMW", 0, MAX_INCIDENT_MW);
  for (const k of keys) number(s.efficiencies?.[k], k, 0, 1);
  for (const k of ["conservative", "reference", "optimistic"])
    number(s.downlinkModes?.[k], k, 0, 1);
  if (!Array.isArray(s.assumptions) || !Array.isArray(s.sources))
    throw new TypeError("Document assumptions and sources");
  validateControls(s.controls, s);
  if (!["direct", "venus"].includes(s.route))
    throw new TypeError("Unknown route");
  return s;
}
function validateControls(c, s) {
  if (Object.hasOwn(c ?? {}, "collectorCount")) {
    number(c.collectorCount, "collectorCount", 1, MAX_COLLECTOR_COUNT);
    if (!Number.isInteger(c.collectorCount))
      throw new RangeError("collectorCount must be a whole number");
  }
  if (Object.hasOwn(c ?? {}, "areaM2"))
    number(c.areaM2, "areaM2", 0, MAX_COLLECTOR_AREA_M2);
  if (Object.hasOwn(c ?? {}, "spaceCapture"))
    number(c.spaceCapture, "spaceCapture", 0, 1);
  number(c?.angle, "angle", 0, 90);
  number(c?.radiator, "radiator", 0, 100);
  number(c?.alignment, "alignment", -12, 12);
  if (!Object.hasOwn(s.downlinkModes, c?.frequency))
    throw new TypeError("Unknown conversion mode");
}
export function incidenceFraction(angle) {
  number(angle, "angle", 0, 90);
  return angle === 90 ? 0 : Math.cos((angle * Math.PI) / 180);
}
export function simulate(s, overrides = {}) {
  validateScenario(s);
  const allowed = [
    "angle",
    "radiator",
    "alignment",
    "frequency",
    "route",
    "areaM2",
    "collectorCount",
    "spaceCapture",
  ];
  for (const k of Object.keys(overrides))
    if (!allowed.includes(k)) throw new TypeError(`Unknown control: ${k}`);
  const referenceAreaM2 = referenceCollectorArea(s.incidentSolarMW);
  const c = {
    areaM2: referenceAreaM2,
    collectorCount: 1,
    spaceCapture: s.efficiencies.spaceCapture,
    ...s.controls,
    ...overrides,
  };
  validateControls(c, s);
  const route = overrides.route ?? s.route;
  if (!["direct", "venus"].includes(route))
    throw new TypeError("Unknown route");
  const e = s.efficiencies;
  // Use the original input exactly for a scenario's reference area.
  const incidentSolarMW =
    c.areaM2 === referenceAreaM2
      ? s.incidentSolarMW
      : (c.areaM2 * MERCURY_FLUX_W_M2) / WATTS_PER_MW;
  let p = incidentSolarMW;
  const stages = [];
  function stage(id, label, retained, basis = "hypothetical") {
    const inputMW = p;
    p *= retained;
    stages.push({
      id,
      label,
      inputMW,
      outputMW: p,
      lossMW: inputMW - p,
      retained,
      basis,
    });
    return p;
  }
  const projection = incidenceFraction(c.angle);
  const thermalRetention = e.thermal * (0.85 + (0.15 * c.radiator) / 100);
  const capturedMW = stage(
    "collectionGap",
    "Projected solar capture",
    projection,
    "geometric principle",
  );
  stage("thermalRejection", "Thermal retention proxy", thermalRetention);
  const mercuryElectricMW = stage(
    "solarToElectric",
    "Solar to electricity",
    e.solarToElectric,
  );
  stage("conditioning", "Collector conditioning", e.conditioning);
  stage("mercuryLaser", "Electrical to optical", e.laser);
  if (route === "venus") {
    stage("venusCapture", "Venus link capture", e.venusCapture);
    stage("venusReceiver", "Venus optical to electrical", e.venusReceiver);
    stage("venusBuffer", "Venus buffer / conditioning", e.venusBuffer);
    stage("venusRetransmit", "Venus electrical to optical", e.venusRetransmit);
  }
  stage("beamDivergence", "Earth link capture (abstract)", c.spaceCapture);
  const receivedMW = stage(
    "receiverPointing",
    "Receiver alignment proxy",
    Math.max(0, 1 - Math.abs(c.alignment) / 12),
  );
  stage("receiverConversion", "Receiver optical to electrical", e.receiver);
  stage(
    "microwaveConversion",
    "Electrical to microwave",
    s.downlinkModes[c.frequency],
  );
  stage("downlinkCapture", "Ground link capture", e.downlinkCapture);
  stage("rectenna", "Rectenna conversion", e.rectenna);
  const deliveredMW = stage("gridHandoff", "Grid conditioning", e.grid);
  const totalLossMW = stages.reduce((sum, x) => sum + x.lossMW, 0);
  const faceOnEarthMW = (c.areaM2 * EARTH_FLUX_W_M2) / WATTS_PER_MW;
  return {
    simulationVersion: VERSION,
    scenarioName: s.scenarioName,
    route,
    controls: c,
    incidentSolarMW,
    collector: {
      areaM2: c.areaM2,
      collectorCount: c.collectorCount,
      areaPerSatelliteM2: c.areaM2 / c.collectorCount,
      referenceAreaM2,
      mercuryReferenceAU: MERCURY_REFERENCE_AU,
      solarFluxMercuryWm2: MERCURY_FLUX_W_M2,
      solarFluxEarthWm2: EARTH_FLUX_W_M2,
      faceOnEarthMW,
      earthElectricMW:
        faceOnEarthMW * projection * thermalRetention * e.solarToElectric,
      mercuryElectricMW,
      spaceCapture: c.spaceCapture,
      comparisonBasis:
        "Same collecting area, tilt, thermal retention and conversion efficiency. Electrical output is at the collector before power conditioning. Actual panel temperatures and cell coverage are unknown.",
    },
    capturedMW,
    receivedMW,
    deliveredMW,
    totalLossMW,
    efficiencyPercent: incidentSolarMW
      ? (100 * deliveredMW) / incidentSolarMW
      : 0,
    efficiencyDenominator:
      "Incident solar power on the selected collecting area facing the Sun (MW)",
    stages,
    assumptions: structuredClone(s.assumptions),
    scenarioInputs: structuredClone(s),
    sources: structuredClone([...s.sources, ...solarSources]),
    limitations: [...LIMITATIONS],
    disclaimer:
      "Conceptual simulation only. Results do not demonstrate physical feasibility or validated hardware performance.",
  };
}
export function reportMarkdown(r) {
  const f = (n) => n.toFixed(6);
  const collector = r.collector;
  const count = collector?.collectorCount ?? 1;
  const collectorSection = collector
    ? [
        "## Collector comparison",
        "",
        `Helios uses ${count} collector spacecraft with ${(collector.areaPerSatelliteM2 ?? collector.areaM2).toFixed(2)} m² each. Power figures cover the total collecting area.`,
        "",
        `The selected collecting area is ${collector.areaM2} m². The scenario reference is ${collector.referenceAreaM2.toFixed(1)} m².`,
        "",
        `A face-on collector receives ${collector.solarFluxEarthWm2} W/m² near Earth (1 AU), ${collector.solarFluxMercuryWm2.toFixed(1)} W/m² at the Mercury reference distance (${collector.mercuryReferenceAU} AU). Sunlight in MW = area × flux ÷ 1,000,000.`,
        "",
        `The collector produces a modeled ${f(collector.earthElectricMW)} MW near Earth and ${f(collector.mercuryElectricMW)} MW near Mercury.`,
        "",
        collector.comparisonBasis,
        "",
        `The final optical link assumes a capture fraction of ${(100 * collector.spaceCapture).toFixed(3)}%. Actual grid delivery remains unknown.`,
        "",
        "",
      ].join("\n")
    : "";
  return `# Helios Relay Simulator — simulation report\n\nScenario: ${r.scenarioName}\n\nSimulation version: ${r.simulationVersion}\n\nRoute: ${r.route === "venus" ? "Sun → Mercury → Venus → Earth → Ground" : "Sun → Mercury → Earth → Ground"}\n\n## Results\n\n| Quantity | Value |\n|---|---:|\n| Incident solar power | ${f(r.incidentSolarMW)} MW |\n| Captured solar power | ${f(r.capturedMW)} MW |\n| Earth optical received | ${f(r.receivedMW)} MW |\n| Usable electrical output | ${f(r.deliveredMW)} MW |\n| Total losses | ${f(r.totalLossMW)} MW |\n| End-to-end efficiency | ${f(r.efficiencyPercent)}% |\n\nDenominator: ${r.efficiencyDenominator}.\n\n${collectorSection}## Stage ledger\n\n| Stage | Input MW | Output MW | Loss MW | Retained | Basis |\n|---|---:|---:|---:|---:|---|\n${r.stages.map((x) => `| ${x.label} | ${f(x.inputMW)} | ${f(x.outputMW)} | ${f(x.lossMW)} | ${f(x.retained)} | ${x.basis} |`).join("\n")}\n\n## Reproduction inputs\n\n\`\`\`json\n${JSON.stringify({ scenario: r.scenarioInputs, controls: r.controls, route: r.route }, null, 2)}\n\`\`\`\n\n## Interpretation\n\nThe configured fractions retain ${f(r.efficiencyPercent)}% of incident power. This result describes these inputs, not a forecast. Losses include missed capture as well as conversion losses; they are not all heat aboard a spacecraft.\n\n## Limitations\n\n${r.limitations.map((x) => "- " + x).join("\n")}\n\n## Sources\n\n${r.sources.map((x) => `- [${x.title}](${x.url}): ${x.scope}`).join("\n")}\n\n${r.disclaimer}\n`;
}
