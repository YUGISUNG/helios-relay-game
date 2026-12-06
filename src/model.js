export const VERSION = "0.1.0";
export const LIMITATIONS = [
  "Steady-state power budget in MW; no time-integrated energy or orbital propagation.",
  "All numerical stage efficiencies are hypothetical. Conservation tests establish arithmetic consistency only.",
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
  number(s.incidentSolarMW, "incidentSolarMW", 0, 1e12);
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
  const allowed = ["angle", "radiator", "alignment", "frequency", "route"];
  for (const k of Object.keys(overrides))
    if (!allowed.includes(k)) throw new TypeError(`Unknown control: ${k}`);
  const c = { ...s.controls, ...overrides };
  validateControls(c, s);
  const route = overrides.route ?? s.route;
  if (!["direct", "venus"].includes(route))
    throw new TypeError("Unknown route");
  const e = s.efficiencies;
  let p = s.incidentSolarMW;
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
  const capturedMW = stage(
    "collectionGap",
    "Projected solar capture",
    incidenceFraction(c.angle),
    "geometric principle",
  );
  stage(
    "thermalRejection",
    "Thermal retention proxy",
    e.thermal * (0.85 + (0.15 * c.radiator) / 100),
  );
  stage("solarToElectric", "Solar to electricity", e.solarToElectric);
  stage("conditioning", "Collector conditioning", e.conditioning);
  stage("mercuryLaser", "Electrical to optical", e.laser);
  if (route === "venus") {
    stage("venusCapture", "Venus link capture", e.venusCapture);
    stage("venusReceiver", "Venus optical to electrical", e.venusReceiver);
    stage("venusBuffer", "Venus buffer / conditioning", e.venusBuffer);
    stage("venusRetransmit", "Venus electrical to optical", e.venusRetransmit);
  }
  stage("beamDivergence", "Earth link capture (abstract)", e.spaceCapture);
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
  return {
    simulationVersion: VERSION,
    scenarioName: s.scenarioName,
    route,
    controls: c,
    incidentSolarMW: s.incidentSolarMW,
    capturedMW,
    receivedMW,
    deliveredMW,
    totalLossMW,
    efficiencyPercent: s.incidentSolarMW
      ? (100 * deliveredMW) / s.incidentSolarMW
      : 0,
    efficiencyDenominator:
      "Incident solar power on the face-on reference area (MW)",
    stages,
    assumptions: structuredClone(s.assumptions),
    scenarioInputs: structuredClone(s),
    sources: structuredClone(s.sources),
    limitations: [...LIMITATIONS],
    disclaimer:
      "Conceptual simulation only. Results do not demonstrate physical feasibility or validated hardware performance.",
  };
}
export function reportMarkdown(r) {
  const f = (n) => n.toFixed(6);
  return `# Helios Relay Simulator — simulation report\n\nScenario: ${r.scenarioName}\n\nSimulation version: ${r.simulationVersion}\n\nRoute: ${r.route === "venus" ? "Sun → Mercury → Venus → Earth → Ground" : "Sun → Mercury → Earth → Ground"}\n\n## Results\n\n| Quantity | Value |\n|---|---:|\n| Incident solar power | ${f(r.incidentSolarMW)} MW |\n| Captured solar power | ${f(r.capturedMW)} MW |\n| Earth optical received | ${f(r.receivedMW)} MW |\n| Usable electrical output | ${f(r.deliveredMW)} MW |\n| Total losses | ${f(r.totalLossMW)} MW |\n| End-to-end efficiency | ${f(r.efficiencyPercent)}% |\n\nDenominator: ${r.efficiencyDenominator}.\n\n## Stage ledger\n\n| Stage | Input MW | Output MW | Loss MW | Retained | Basis |\n|---|---:|---:|---:|---:|---|\n${r.stages.map((x) => `| ${x.label} | ${f(x.inputMW)} | ${f(x.outputMW)} | ${f(x.lossMW)} | ${f(x.retained)} | ${x.basis} |`).join("\n")}\n\n## Reproduction inputs\n\n\`\`\`json\n${JSON.stringify({ scenario: r.scenarioInputs, controls: r.controls, route: r.route }, null, 2)}\n\`\`\`\n\n## Interpretation\n\nThe configured fractions retain ${f(r.efficiencyPercent)}% of incident power. This result describes these inputs, not a forecast. Losses include missed capture as well as conversion losses; they are not all heat aboard a spacecraft.\n\n## Limitations\n\n${r.limitations.map((x) => "- " + x).join("\n")}\n\n## Sources\n\n${r.sources.map((x) => `- [${x.title}](${x.url}): ${x.scope}`).join("\n")}\n\n${r.disclaimer}\n`;
}
