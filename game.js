import { createAutomaticYear } from "./src/automatic-year.js";
import { createAutomaticPlayer } from "./src/automatic-player.js";
import { createMissionReview } from "./src/mission-review.js";
import { availabilityMarkdown } from "./src/route-availability.js";
import { createOrbitPlayer } from "./src/orbit-player.js";
import {
  evidenceMarkdown,
  evidenceReport,
  TECHNOLOGY_PRESETS,
} from "./src/technology-evidence.js";
import { renderTechnologyView } from "./src/technology-view.js";
import { initHelp } from "./src/tooltips.js";
import { createNetworkMap } from "./src/network-map.js";
import {
  simulate,
  validateScenario,
  incidenceFraction,
  reportMarkdown,
} from "./src/model.js";
let scenarios = {},
  fullResult = null,
  spacecraftView = null;
const canvas = document.querySelector("#sim-canvas");
let networkMap;
let orbitPlayer;
let previewScale = null;
let blockedLinkMessage = "";
const defaultResults = new WeakMap();
const powerNumber = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 3,
});
const percentNumber = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 1,
});
const controlEffects = [
  {
    field: "#effect-angle",
    stage: "collectionGap",
    meaning: "of face-on sunlight collected",
  },
  {
    field: "#effect-radiator",
    stage: "thermalRejection",
    meaning: "of collected power left after heat losses",
  },
  {
    field: "#effect-alignment",
    stage: "receiverPointing",
    atGaia: true,
    meaning: "of arriving light collected at Gaia",
  },
  {
    field: "#effect-conversion",
    stage: "microwaveConversion",
    atGaia: true,
    meaning: "of Gaia’s electricity sent as microwaves",
  },
].map((effect) => ({
  ...effect,
  element: document.querySelector(effect.field),
}));

const els = {
  hudEfficiency: document.querySelector("#hud-efficiency"),
  hudDelivered: document.querySelector("#hud-delivered"),
  hudThermal: document.querySelector("#hud-thermal"),
  stepKicker: document.querySelector("#step-kicker"),
  directiveTitle: document.querySelector("#directive-title"),
  directiveBody: document.querySelector("#directive-body"),
  summaryBody: document.querySelector("#summary-body"),
  stepControls: document.querySelector("#step-controls"),
  primaryAction: document.querySelector("#primary-action"),
  backAction: document.querySelector("#back-action"),
  resetAction: document.querySelector("#reset-action"),
  stepFeedback: document.querySelector("#step-feedback"),
  objectiveList: document.querySelector("#objective-list"),
  routeList: document.querySelector("#route-list"),
  reviewPanel: document.querySelector("#review-panel"),
  reviewTitle: document.querySelector("#review-title"),
  reviewCallout: document.querySelector("#review-callout"),
  lossList: document.querySelector("#loss-list"),
  metricCaptured: document.querySelector("#metric-captured"),
  metricIntegrity: document.querySelector("#metric-integrity"),
  metricEarth: document.querySelector("#metric-earth"),
  metricOutput: document.querySelector("#metric-output"),
};

let missionReview;
let automaticPlayer;
let automaticFrame;
let manualSession;
let CONFIG = null;
const scenarioSelect = document.getElementById("scenario-select");
const technologyView = document.getElementById("technology-view");
let technologyPreset = "today";
let technologyArea = 1;
let reopenOrbit = false;

// Mission route stages; optional Venus relay is handled by renderRoute.
const ROUTE_TO_ZONE = {
  sun: 0,
  deploy: 1,
  angle: 1,
  thermal: 1,
  laser: 2,
  align: 2,
  convert: 2,
  rectenna: 3,
  deliver: 3,
  review: 3,
};

const steps = [
  {
    id: "deploy",
    title: "Place Helios in orbit around Mercury.",
    body: "Deploy Helios so its solar collectors can begin gathering sunlight.",
    summary:
      "The panels make electricity from sunlight, just like solar panels on a roof. Aboard Helios, that electricity powers a laser. Its light carries energy to the next spacecraft without a wire between them.",
    action: "Deploy Helios",
    done: "Helios deployed in orbit around Mercury.",
  },
  {
    id: "angle",
    title: "Turn the solar panels toward the Sun.",
    body: "Move the panel slider to see how much sunlight the panels catch.",
    summary:
      "Imagine holding a sheet of paper up to a light. The broad face catches more light than the thin edge. At 0° the panels face the Sun. At 90° only their edges face it.",
    action: "Lock solar array angle",
    control: "angle",
    done: "Array angle locked.",
  },
  {
    id: "thermal",
    title: "Adjust how much heat the collector sheds.",
    body: "Choose a radiator setting for the collector.",
    summary:
      "Some of the energy becomes heat. A radiator lets the spacecraft release heat into space. In this simulation, a higher setting leaves more power for the laser. The reserve score is a guide for this step.",
    action: "Confirm radiator setting",
    control: "thermal",
    done: "Radiator setting recorded.",
  },
  {
    id: "laser",
    title: "Send energy as laser light.",
    body: "Use the electricity from the solar panels to power the laser.",
    summary:
      "A laser makes a narrow beam of light that carries energy across space. On this route, Gaia receives the beam near Earth.",
    action: "Send laser light",
    done: "The laser is sending light.",
    venusSummary:
      "On this route, Helios sends light to a relay orbiting Venus. The relay turns the incoming laser light back into electricity, then uses it to power a second laser. That beam travels to Gaia near Earth.",
  },
  {
    id: "align",
    title: "Receive the laser light at Gaia.",
    body: "Use the alignment slider to see how much light Gaia catches.",
    summary:
      "Gaia is a spacecraft orbiting Earth. The part of the beam that misses Gaia cannot supply the ground station. In this model, setting the slider to zero gives the best reception.",
    action: "Confirm reception",
    control: "alignment",
    done: "Gaia is receiving laser light.",
  },
  {
    id: "convert",
    title: "Send energy from Gaia to the ground.",
    body: "Choose how much of Gaia’s electricity goes into the microwave signal.",
    summary:
      "Gaia first turns the laser light it receives into electricity. That electricity powers a transmitter, which sends the energy down to Earth as microwaves. Microwaves are a type of radio wave.",
    action: "Send microwaves",
    control: "frequency",
    done: "Gaia is sending microwaves to Earth.",
  },
  {
    id: "rectenna",
    title: "Receive the microwaves on Earth.",
    body: "Switch on the field of receiving antennas.",
    summary:
      "This field is called a rectenna. Its antennas collect some of the microwaves from Gaia and turn that energy back into electricity.",
    action: "Switch on the antennas",
    done: "The ground antennas are receiving power.",
  },
  {
    id: "deliver",
    title: "Deliver electricity to the grid.",
    body: "Connect the ground station’s electrical output to the power grid.",
    summary:
      "The grid is the network of lines that carries electricity to homes and businesses. The ground station uses some power to prepare its electricity for the grid. What remains is the amount shown as usable output.",
    action: "Deliver usable electricity",
    done: "Usable electricity delivered.",
  },
  {
    id: "review",
    title: "See how much power reached the grid.",
    body: "Compare the sunlight Helios started with and the electricity the grid received.",
    summary:
      "At each stop, only part of the incoming power makes it to the next one. Some energy becomes heat, and receivers catch only part of what was sent. The report shows where the biggest losses occurred.",
    action: "Run efficiency review",
    done: "Efficiency review complete.",
  },
];

const state = {
  step: 0,
  completed: new Set(),
  controls: {
    angle: 15,
    radiator: 80,
    alignment: 0,
    frequency: "reference",
  },
  feedback: "",
  metrics: {},
  reviewOpen: false,
};

async function loadConfig() {
  await Promise.all(
    ["baseline", "failure", "improved"].map(async (name) => {
      const response = await fetch(`simulations/${name}-scenario.json`);
      if (!response.ok) throw Error(`Scenario ${name}: ${response.status}`);
      scenarios[name] = validateScenario(await response.json());
    }),
  );
}

async function init() {
  await loadConfig();
  const params = new URLSearchParams(location.search);
  const scenarioId = params.get("scenario");
  scenarioSelect.value = Object.hasOwn(scenarios, scenarioId)
    ? scenarioId
    : "baseline";
  CONFIG = scenarios[scenarioSelect.value];
  state.controls = { ...CONFIG.controls };
  const requestedRoute = params.get("route");
  state.route = ["direct", "venus"].includes(requestedRoute)
    ? requestedRoute
    : CONFIG.route;
  setupWorkspace();
  initHelp(
    () => CONFIG,
    () => fullResult?.collector,
  );

  els.objectiveList.innerHTML = steps
    .map(
      (step, index) =>
        `<li class="objective-item" data-step="${index}"><span>${index + 1}</span><span>${step.title}</span></li>`,
    )
    .join("");

  els.primaryAction.addEventListener("click", completeCurrentStep);
  els.backAction.addEventListener("click", goBack);
  els.resetAction.addEventListener("click", () => resetMission());
  computeMetrics();
  render();
  if (scenarioId === "technology") {
    const requested = params.get("benchmark");
    if (TECHNOLOGY_PRESETS.some((preset) => preset.id === requested))
      technologyPreset = requested;
    scenarioSelect.value = "technology";
    selectScenario();
  } else {
    if (location.hash === "#review-collector")
      document.getElementById("review-collector").open = true;
    if (params.get("autoplay") === "1") automaticPlayer.start();
    else if (params.get("orbits") === "1")
      document.getElementById("orbit-open").click();
  }
}

function completeCurrentStep() {
  const step = steps[state.step];
  if (!canComplete(step)) {
    state.feedback = readinessMessage(step);
    render();
    return;
  }

  state.completed.add(step.id);
  state.feedback = step.done;

  if (step.id === "review") {
    state.reviewOpen = true;
  } else {
    state.step = Math.min(state.step + 1, steps.length - 1);
  }

  computeMetrics();
  render();
}

function goBack() {
  state.step = Math.max(0, state.step - 1);
  state.feedback = "";
  state.reviewOpen = false;
  render();
}

function resetMission(controls = CONFIG.controls) {
  state.step = 0;
  state.completed = new Set();
  state.controls = { ...controls };
  state.feedback = "";
  state.reviewOpen = false;
  syncInputs();
  computeMetrics();
  render();
}

function canComplete(step) {
  if (step.control === "angle") {
    return arrayScore() >= 88;
  }
  if (step.control === "thermal") {
    return thermalMargin() >= 12;
  }
  if (step.control === "alignment") {
    return alignmentScore() >= 94;
  }
  if (step.control === "frequency") {
    return Boolean(state.controls.frequency);
  }
  return true;
}

function readinessMessage(step) {
  if (step.control === "angle") {
    return "Solar yield needs at least 88% before lock.";
  }
  if (step.control === "thermal") {
    return "Tutorial reserve index needs at least 12 before transfer.";
  }
  if (step.control === "alignment") {
    return "Alignment retention proxy needs at least 94% before conversion.";
  }
  if (step.control === "frequency") {
    return "Select a downlink mode before conversion.";
  }
  return "";
}

function render() {
  const step = steps[state.step];
  els.stepKicker.textContent = `Step ${state.step + 1} of ${steps.length}`;
  els.directiveTitle.textContent = step.title;
  const { collectorCount } = fullResult.collector;
  els.directiveBody.textContent = step.id === "deploy" && collectorCount > 1
    ? `Deploy ${collectorCount.toLocaleString("en-US")} separate satellites around Mercury. Their solar panels contribute to one combined power reading.`
    : step.body;
  els.summaryBody.textContent =
    state.route === "venus" && step.venusSummary
      ? step.venusSummary
      : step.summary;
  els.primaryAction.textContent = step.action;
  els.primaryAction.disabled = !canComplete(step);
  els.backAction.disabled = state.step === 0;
  els.stepFeedback.textContent = state.feedback || readinessMessage(step);

  renderControls(step);
  renderObjectives();
  renderRoute();
  renderMetrics();
  renderReview();
  networkMap.update(state, fullResult, formatPower);
}

function renderControls(step) {
  els.stepControls.innerHTML = `<div class="readout"><div class="readout-line"><span data-help="projectedCapture" aria-describedby="help-projectedCapture" tabindex="0">Projected capture</span><strong>${arrayScore().toFixed(1)}%</strong></div><div class="readout-line"><span data-help="missionState" aria-describedby="help-missionState" tabindex="0">Mission state</span><strong>${networkStatus()}</strong></div></div>`;
}

function renderObjectives() {
  document.querySelectorAll(".objective-item").forEach((item, index) => {
    const step = steps[index];
    const marker = item.querySelector("span:first-child");
    item.classList.toggle("active", index === state.step);
    item.classList.toggle("complete", state.completed.has(step.id));
    marker.textContent = state.completed.has(step.id) ? "" : String(index + 1);
  });
}

function renderRoute() {
  const zone = ROUTE_TO_ZONE[steps[state.step].id] ?? 0;
  const order = ["sun", "mercury", "earth", "ground"];
  els.routeList.querySelectorAll("li").forEach((item) => {
    const name = item.dataset.zone;
    item.hidden = name === "venus" && state.route !== "venus";
    const idx = order.indexOf(name);
    item.classList.toggle(
      "active",
      name === "venus" ? zone === 2 : idx === zone,
    );
    item.classList.toggle("complete", idx >= 0 && idx < zone);
  });
}

function renderMetrics() {
  const m = state.metrics;
  els.hudEfficiency.textContent = formatPercent(m.efficiency);
  els.hudDelivered.textContent = formatPower(m.delivered);
  els.hudThermal.textContent =
    state.completed.has("thermal") || steps[state.step].id === "thermal"
      ? formatMargin(thermalMargin())
      : "--";
  els.metricCaptured.textContent = formatPower(m.captured);
  els.metricIntegrity.textContent = formatPercent(m.integrity);
  els.metricEarth.textContent = formatPower(m.received);
  els.metricOutput.textContent = formatPower(m.delivered);
}

function renderReview() {
  if (!state.reviewOpen) {
    els.reviewPanel.classList.add("hidden");
    return;
  }

  els.reviewPanel.classList.remove("hidden");
  const m = state.metrics;
  els.reviewTitle.textContent = `${formatPower(m.delivered)} delivered at ${formatPercent(m.efficiency)} end-to-end efficiency`;
  const rows = lossRows();
  const maxLoss = Math.max(...rows.map((row) => row.loss), 1);
  const dominant = rows.reduce((a, b) => (b.loss > a.loss ? b : a), rows[0]);
  els.reviewCallout.textContent = `${dominant.label} accounts for the largest single loss (${formatPower(dominant.loss)} of ${formatPower(fullResult.incidentSolarMW)} incident solar power). See docs/mathematical-model.md for the current model and its limits.`;
  els.lossList.innerHTML = rows
    .map((row) => {
      const pct = Math.round((row.loss / maxLoss) * 100);
      return `
      <div class="loss-row">
        <div class="loss-row-main">
          <span class="loss-label"><button type="button" class="term-help" data-help="${row.id}" aria-describedby="help-${row.id}">${row.label}</button><span class="basis-tag basis-${row.basis}" tabindex="0" data-help="${row.basis === "hypothetical" ? "hypothetical" : "geometric"}" aria-describedby="help-${row.basis === "hypothetical" ? "hypothetical" : "geometric"}">${row.basis}</span></span>
          <div class="loss-bar"><div class="loss-fill" style="width: ${pct}%"></div></div>
          <strong>${formatPower(row.loss)}</strong>
        </div>
        <p class="loss-note">${row.note}</p>
      </div>`;
    })
    .join("");
}

function computeMetrics() {
  fullResult = simulate(CONFIG, { ...state.controls, route: state.route });
  updateMissionMetrics();
  renderWorkspace();
}

function updateMissionMetrics() {
  const out = (id) => fullResult.stages.find((x) => x.id === id)?.outputMW ?? 0;
  const at = (gate, id) => (state.completed.has(gate) ? out(id) : 0);
  state.metrics = {
    captured: at("deploy", "collectionGap"),
    thermaled: at("thermal", "thermalRejection"),
    electric: at("laser", "solarToElectric"),
    laserOut: at("laser", "mercuryLaser"),
    relayOut: at("laser", "venusRetransmit"),
    diverged: at("laser", "beamDivergence"),
    received: at("align", "receiverPointing"),
    microwave: at("convert", "microwaveConversion"),
    rectenna: at("rectenna", "rectenna"),
    delivered: at("deliver", "gridHandoff"),
    integrity:
      state.completed.has("laser") && !automaticFrame?.blocked
        ? fullResult.collector.spaceCapture * alignmentScore()
        : 0,
    efficiency: state.completed.has("deliver")
      ? fullResult.efficiencyPercent
      : 0,
  };
}

function lossRows() {
  return fullResult.stages.map((x) => ({
    id: x.id,
    label: x.label,
    loss: x.lossMW,
    basis: x.basis,
    note: `Retained ${(x.retained * 100).toFixed(2)}% of this stage's input. ${x.basis === "hypothetical" ? "Sensitivity input; not validated performance." : "Projected area only; no shadowing model."}`,
  }));
}

function arrayScore() {
  return incidenceFraction(state.controls.angle) * 100;
}

function thermalMargin() {
  return Math.round((state.controls.radiator - 52) * 0.72);
}

function alignmentScore() {
  return Math.max(0, 1 - Math.abs(state.controls.alignment) / 12) * 100;
}

function networkStatus() {
  if (state.completed.has("deliver")) {
    return "Power delivery";
  }
  if (state.completed.has("convert")) {
    return "Earth routing";
  }
  if (state.completed.has("laser")) {
    return "Laser transfer";
  }
  if (state.completed.has("deploy")) {
    return "Collector online";
  }
  return "Pre-deploy";
}

function formatPower(valueMw) {
  if (valueMw >= 10) {
    return `${Math.round(valueMw).toLocaleString()} MW`;
  }
  if (valueMw >= 1) {
    return `${valueMw.toFixed(1)} MW`;
  }
  const watts = valueMw * 1e6;
  if (watts >= 1000) {
    return `${(watts / 1000).toFixed(1)} kW`;
  }
  if (watts >= 1) {
    return `${watts.toFixed(1)} W`;
  }
  const milliwatts = watts * 1000;
  if (milliwatts >= 1) {
    return `${milliwatts.toFixed(1)} mW`;
  }
  const microwatts = milliwatts * 1000;
  if (microwatts >= 1) {
    return `${microwatts.toFixed(1)} µW`;
  }
  const nanowatts = microwatts * 1000;
  if (nanowatts >= 1) {
    return `${nanowatts.toFixed(1)} nW`;
  }
  if (watts > 0) {
    return `${watts.toExponential(2)} W`;
  }
  return "0 W";
}

function formatPercent(value) {
  if (value <= 0) {
    return "0%";
  }
  if (value >= 1) {
    return `${value.toFixed(2)}%`;
  }
  if (value >= 0.01) {
    return `${value.toFixed(2)}%`;
  }
  if (value >= 0.000001) {
    return `${value.toFixed(6)}%`;
  }
  return `${value.toExponential(2)}%`;
}

function formatMargin(value) {
  return `${value} index`;
}

function syncInputs() {
  for (const [id, key] of [
    ["array-angle", "angle"],
    ["radiator-extension", "radiator"],
    ["relay-alignment", "alignment"],
    ["downlink-mode", "frequency"],
  ])
    document.getElementById(id).value = state.controls[key];
  document.querySelector("#route-select").value = state.route;
}
function showTechnologyPreset() {
  renderTechnologyView(
    technologyView,
    evidenceReport(technologyPreset, technologyArea),
    TECHNOLOGY_PRESETS,
    (id) => {
      technologyPreset = id;
      showTechnologyPreset();
      updateScenarioLink();
    },
    (areaM2) => {
      technologyArea = areaM2;
      showTechnologyPreset();
    },
  );
}

function updateScenarioLink() {
  const url = new URL(location.href);
  if (scenarioSelect.value === "baseline") url.searchParams.delete("scenario");
  else url.searchParams.set("scenario", scenarioSelect.value);
  if (!technologyView.hidden && technologyPreset !== "today")
    url.searchParams.set("benchmark", technologyPreset);
  else url.searchParams.delete("benchmark");
  history.replaceState(null, "", url);
}

function selectScenario() {
  document.getElementById("automatic-start-error").hidden = true;
  const selected = scenarioSelect.value;
  const evidence = selected === "technology";
  const leavingEvidence = !technologyView.hidden;
  if (evidence) {
    reopenOrbit = !document.getElementById("orbit-panel").hidden;
    if (reopenOrbit) document.getElementById("orbit-close").click();
    showTechnologyPreset();
  }
  technologyView.hidden = !evidence;
  for (const region of document.querySelectorAll("[data-mission-only]"))
    region.hidden = evidence;
  if (!evidence) {
    if (CONFIG !== scenarios[selected]) {
      CONFIG = scenarios[selected];
      resetMission();
    }
    if (leavingEvidence && reopenOrbit) {
      document.getElementById("orbit-open").click();
      reopenOrbit = false;
    }
  }
  if (leavingEvidence || reopenOrbit)
    scenarioSelect.focus({ preventScroll: true });
  updateScenarioLink();
}

function currentReport() {
  if (automaticFrame) {
    const { limitations: automaticLimitations, ...year } =
      automaticPlayer.report();
    return {
      ...fullResult,
      ...year,
      automaticLimitations,
      mode: "automatic-year",
      cumulativeMWh: automaticFrame.cumulativeMWh,
      projectedFluxWm2: automaticFrame.projectedFluxWm2,
      blocked: automaticFrame.blocked,
      operatingReason: automaticFrame.reason,
    };
  }
  return technologyView.hidden
    ? fullResult
    : evidenceReport(technologyPreset, technologyArea);
}

const lockedDuringAutomatic = [
  "#scenario-select",
  "#route-select",
  "#array-angle",
  "#radiator-extension",
  "#relay-alignment",
  "#downlink-mode",
  "#review-collector-count",
  "#review-area",
  "#review-capture",
  "#review-orbits",
  "#review-technology",
  "#orbit-open",
];

function setAutomaticLayout(active) {
  document.body.classList.toggle("automatic-running", active);
  for (const selector of lockedDuringAutomatic)
    document.querySelector(selector).disabled = active;
  document
    .querySelector(".mission-metrics")
    .setAttribute("aria-live", active ? "off" : "polite");
}

function startAutomaticMission() {
  const start = orbitPlayer.currentTimestamp();
  // The orbit fit is published through 2050. A full year must fit inside it.
  if (start > Date.UTC(2050, 0, 1)) {
    document.getElementById("automatic-start-error").hidden = false;
    return null;
  }
  document.getElementById("automatic-start-error").hidden = true;
  const engine = createAutomaticYear(
    CONFIG,
    state.controls,
    state.route,
    start,
  );
  manualSession = {
    controls: state.controls,
    completed: state.completed,
    reopenOrbit: !document.getElementById("orbit-panel").hidden,
  };
  if (manualSession.reopenOrbit) document.getElementById("orbit-close").click();
  state.completed = new Set(steps.map((step) => step.id));
  setAutomaticLayout(true);
  return engine;
}

function displayAutomaticFrame(frame) {
  automaticFrame = frame;
  fullResult = frame.result;
  state.controls = fullResult.controls;
  updateMissionMetrics();
  syncInputs();
  updateControlReadings();
  renderControlEffects();
  renderMetrics();
  networkMap.update(state, fullResult, formatPower);
  renderLedger();
}

function leaveAutomaticMission() {
  automaticFrame = null;
  state.controls = manualSession.controls;
  state.completed = manualSession.completed;
  setAutomaticLayout(false);
  syncInputs();
  computeMetrics();
  render();
  if (manualSession.reopenOrbit) document.getElementById("orbit-open").click();
  manualSession = null;
}

function automaticMarkdown(report) {
  const fmt = (value) => powerNumber.format(value);
  const lines = [
    "# Helios automatic mission year",
    "",
    `Scenario: ${report.scenarioName}. Route: ${report.route}.`,
    `Period: ${report.startUTC} to ${report.endUTC}.`,
    `Helios collectors: ${fmt(report.collector.collectorCount)}. Total collecting area: ${fmt(report.collector.areaM2)} m². Collecting area per satellite: ${fmt(report.collector.areaPerSatelliteM2)} m².`,
    "",
    `Estimated energy for the full year: ${fmt(report.totalMWh)} MWh.`,
    `Average grid power: ${fmt(report.averageGridMW)} MW. Solar blockage: ${fmt(report.blockedHours)} hours.`,
    "",
    "## Selected instant",
    "",
    `${report.selectedUTC} · ${report.operatingReason}`,
    `Panel tilt: ${fmt(report.controls.angle)}°. Cooling setting: ${fmt(report.controls.radiator)}%.`,
    `Sunlight on the panel: ${fmt(report.projectedFluxWm2)} W/m². Grid output: ${fmt(report.deliveredMW)} MW.`,
    `Energy delivered since the beginning of this run: ${fmt(report.cumulativeMWh)} MWh.`,
    "",
    "| Stage | Input (MW) | Output (MW) |",
    "|---|---:|---:|",
    ...report.stages.map(
      (row) => `| ${row.label} | ${fmt(row.inputMW)} | ${fmt(row.outputMW)} |`,
    ),
    "",
    "## Operating assumptions",
    "",
    `Illustrative panel exposure limit: ${fmt(report.projectedFluxLimitWm2)} W/m².`,
    report.policy,
    report.method,
    report.automaticLimitations,
    "",
    "The JSON download includes the scenario and the inputs used for this run.",
    `[${report.source.title}](${report.source.url})`,
  ];
  return lines.join("\n");
}

function setupWorkspace() {
  automaticPlayer = createAutomaticPlayer(
    document.getElementById("automatic-demo"),
    {
      onStart: startAutomaticMission,
      onFrame: displayAutomaticFrame,
      onExit: leaveAutomaticMission,
    },
  );
  function changeControl(key, value) {
    state.controls[key] = value;
    computeMetrics();
    render();
  }
  missionReview = createMissionReview(
    document.getElementById("mission-review"),
    {
      onArea: (area) => changeControl("areaM2", area),
      onCollectorCount: (count) => changeControl("collectorCount", count),
      onCapture: (fraction) => changeControl("spaceCapture", fraction),
      onTechnology() {
        scenarioSelect.value = "technology";
        selectScenario();
        document.getElementById("technology-preset-select").focus();
      },
      onOrbits() {
        if (document.getElementById("orbit-panel").hidden)
          document.getElementById("orbit-open").click();
        if (document.getElementById("orbit-body").hidden)
          document.getElementById("orbit-fold").click();
        const availability = document.getElementById("orbit-availability");
        availability.open = true;
        availability.querySelector("summary").focus();
      },
    },
  );
  syncInputs();
  for (const [id, key] of [
    ["array-angle", "angle"],
    ["radiator-extension", "radiator"],
    ["relay-alignment", "alignment"],
    ["downlink-mode", "frequency"],
  ]) {
    document.getElementById(id).addEventListener("input", (event) => {
      changeControl(
        key,
        key === "frequency" ? event.target.value : Number(event.target.value),
      );
    });
  }
  scenarioSelect.addEventListener("change", selectScenario);
  document
    .querySelector("#route-select")
    .addEventListener("change", (event) => {
      state.route = event.target.value;
      resetMission(state.controls);
    });
  networkMap = createNetworkMap(canvas);
  orbitPlayer = createOrbitPlayer((factor, blocked = "") => {
    if (factor === previewScale && blocked === blockedLinkMessage) return;
    previewScale = factor;
    blockedLinkMessage = blocked;
    renderControlEffects();
  });
  const panel = document.querySelector(".simulation-panel");
  const host = document.querySelector("#spacecraft-view");
  const status = document.querySelector("#scene-status");
  const mapStatus = status.textContent;
  const spacecraftButton = document.querySelector("#view-spacecraft");
  let loading,
    unavailable = false;

  function showNetwork(network) {
    document.querySelector("#network-view").hidden = !network;
    host.hidden = network;
    panel.classList.toggle("network", network);
    for (const selector of [".scene-heading", ".scene-options", "#orbit-hint"])
      document.querySelector(selector).hidden = network;
    document.querySelector("#map-credits").hidden = !network;
    for (const [id, selected] of [
      ["view-network", network],
      ["view-spacecraft", !network],
    ]) {
      const button = document.getElementById(id);
      button.classList.toggle("selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    status.textContent = network
      ? unavailable
        ? "3D unavailable. Network simulation remains available."
        : mapStatus
      : spacecraftView?.diagnostics().textureStatus === "unavailable"
        ? "Earth texture unavailable; basic globe shown"
        : spacecraftView
          ? "Earth imagery: NASA Earth Observatory"
          : "Loading spacecraft…";
    networkMap.setVisible(network);
  }
  document
    .querySelector("#view-network")
    .addEventListener("click", () => showNetwork(true));
  spacecraftButton.addEventListener("click", async () => {
    showNetwork(false);
    if (loading) return;
    loading = import("./src/spacecraft.js").then(({ createSpacecraftView }) =>
      createSpacecraftView(host, () => state),
    );
    try {
      spacecraftView = await loading;
      if (!host.hidden) showNetwork(false);
    } catch (error) {
      console.warn("3D view unavailable", error);
      unavailable = true;
      spacecraftButton.disabled = true;
      showNetwork(true);
    }
  });
  document.querySelector("#reset-view").addEventListener("click", () => {
    if (host.hidden) networkMap.reset();
  });
  for (const kind of ["md", "json"])
    document.querySelector(`#export-${kind}`).addEventListener("click", () => {
      const current = currentReport();
      const evidence = current.mode === "technology-evidence";
      const automatic = current.mode === "automatic-year";
      const report =
        evidence || automatic
          ? current
          : { ...current, routeAvailability: orbitPlayer.availability() };
      let text;
      if (kind === "json") text = JSON.stringify(report, null, 2);
      else if (automatic) text = automaticMarkdown(report);
      else if (evidence) text = evidenceMarkdown(report);
      else
        text =
          reportMarkdown(report) +
          "\n" +
          availabilityMarkdown(report.routeAvailability);
      const url = URL.createObjectURL(
        new Blob([text], {
          type: kind === "md" ? "text/markdown" : "application/json",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      const suffix = evidence ? report.presetId : state.route;
      a.download = `helios-${automatic ? "automatic-year" : scenarioSelect.value}-${suffix}.${kind}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  window.helios = {
    snapshot: () => structuredClone(currentReport()),
    diagnostics: () => spacecraftView?.diagnostics() ?? null,
    mission: () => ({
      step: state.step,
      completed: [...state.completed],
      metrics: { ...state.metrics },
    }),
  };
}
function escapeHTML(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
// Keep the comparison anchored to the selected scenario and route even after
// multiple edits. In the orbit preview both sides use the same sunlight factor.
function defaultGridPower() {
  let byRoute = defaultResults.get(CONFIG);
  if (!byRoute) {
    byRoute = new Map();
    defaultResults.set(CONFIG, byRoute);
  }
  if (!byRoute.has(state.route))
    byRoute.set(
      state.route,
      simulate(CONFIG, { route: state.route }).deliveredMW,
    );
  return byRoute.get(state.route);
}

function renderControlEffects() {
  if (!fullResult) return;
  const scale = previewScale ?? 1;
  for (const effect of controlEffects) {
    const stage = fullResult.stages.find((row) => row.id === effect.stage);
    const stageScale = effect.atGaia && blockedLinkMessage ? 0 : scale;
    const value = powerNumber.format(stage.outputMW * stageScale);
    effect.element.textContent = `${percentNumber.format(100 * stage.retained)}% ${effect.meaning} · ${value} MW`;
  }
  const gridScale = blockedLinkMessage ? 0 : scale;
  const grid = fullResult.deliveredMW * gridScale;
  document.getElementById("effect-grid-value").textContent =
    powerNumber.format(grid) + " MW";
  if (automaticFrame) {
    document.getElementById("effect-grid-change").textContent =
      automaticFrame.blocked
        ? "Transfer paused by the Sun"
        : "Selected route operating";
    document.getElementById("effect-basis").textContent =
      "Power at the automatic playback date";
    document.getElementById("effect-zero").hidden = true;
    return;
  }
  const difference = (fullResult.deliveredMW - defaultGridPower()) * gridScale;
  const roundedDifference = powerNumber.format(Math.abs(difference));
  document.getElementById("effect-grid-change").textContent =
    roundedDifference === "0"
      ? "0 MW change from scenario defaults"
      : `${difference > 0 ? "+" : "−"}${roundedDifference} MW vs. scenario defaults`;
  const zeroReason = document.getElementById("effect-zero");
  const blockers = blockedLinkMessage ? [blockedLinkMessage] : [];
  if (state.controls.angle === 90)
    blockers.push(
      "The panels are edge-on to the Sun. Lower the panel angle to collect sunlight.",
    );
  if (Math.abs(state.controls.alignment) === 12)
    blockers.push(
      "Gaia receives no power at this offset. Move alignment toward zero to receive light.",
    );
  zeroReason.textContent = blockers.join(" ");
  zeroReason.hidden = blockers.length === 0;
  document.getElementById("effect-basis").textContent =
    previewScale === null
      ? "Full route at Mercury’s reference distance"
      : "Full route at the orbit playback date";
}

function renderWorkspace() {
  if (!fullResult) return;
  missionReview.update(fullResult);
  const { collectorCount, areaPerSatelliteM2 } = fullResult.collector;
  document.getElementById("craft-context").textContent = collectorCount > 1
    ? `One of ${collectorCount.toLocaleString("en-US")} satellites · ${powerNumber.format(areaPerSatelliteM2)} m² of collecting area each`
    : `Single collector · ${powerNumber.format(areaPerSatelliteM2)} m² of collecting area`;
  const otherRoute = state.route === "direct" ? "venus" : "direct";
  const alternate = simulate(CONFIG, { ...state.controls, route: otherRoute });
  orbitPlayer.update(fullResult, defaultGridPower(), {
    [state.route]: fullResult.deliveredMW,
    [otherRoute]: alternate.deliveredMW,
  });
  renderControlEffects();
  updateControlReadings();
  renderScenarioAnalysis();
  renderLedger();
}

function updateControlReadings() {
  document
    .getElementById("relay-alignment")
    .setAttribute("aria-valuetext", state.controls.alignment + " model units");
  document
    .getElementById("radiator-extension")
    .setAttribute("aria-valuetext", state.controls.radiator + " percent");
  document
    .getElementById("array-angle")
    .setAttribute("aria-valuetext", state.controls.angle + " degrees");
  document.querySelector("#angle-value").textContent =
    state.controls.angle + "°";
  document.querySelector("#radiator-value").textContent =
    state.controls.radiator + "%";
  document.querySelector("#alignment-value").textContent =
    state.controls.alignment;
}

function renderScenarioAnalysis() {
  const f = (n) => n.toFixed(3);
  document.querySelector("#scenario-description").textContent =
    CONFIG.description;
  document.querySelector("#assumptions").innerHTML =
    "<ul>" +
    CONFIG.assumptions
      .map(
        (a) =>
          `<li><strong>${escapeHTML(a.basis)}:</strong> ${escapeHTML(a.statement)}</li>`,
      )
      .join("") +
    "</ul><pre>" +
    escapeHTML(
      JSON.stringify(
        {
          incidentSolarMW: fullResult.incidentSolarMW,
          collectorAreaM2: fullResult.collector.areaM2,
          collectorCount: fullResult.collector.collectorCount,
          areaPerSatelliteM2: fullResult.collector.areaPerSatelliteM2,
          efficiencies: {
            ...CONFIG.efficiencies,
            spaceCapture: fullResult.collector.spaceCapture,
          },
          downlinkModes: CONFIG.downlinkModes,
        },
        null,
        2,
      ),
    ) +
    "</pre>";
  const comparison = ["baseline", "failure", "improved"].map((id) => {
    const s = scenarios[id];
    return { id, r: simulate(s, { ...state.controls, route: state.route }) };
  });
  const max = Math.max(...comparison.map((x) => x.r.deliveredMW), 1e-9);
  document.querySelector("#comparison").innerHTML = comparison
    .map(
      ({ id, r }) =>
        `<div class="comparison-row ${id === document.querySelector("#scenario-select").value ? "active" : ""}"><span>${escapeHTML(r.scenarioName)}</span><strong>${f(r.deliveredMW)} MW · ${r.efficiencyPercent.toFixed(3)}%</strong><div class="comparison-track"><i style="width:${(100 * r.deliveredMW) / max}%"></i></div></div>`,
    )
    .join("");
}

function renderLedger() {
  const f = (n) => n.toFixed(3);
  document.querySelector("#stage-ledger").innerHTML = fullResult.stages
    .map(
      (x) =>
        `<tr><td><button class="term-help" type="button" data-help="${x.id}" aria-describedby="help-${x.id}">${escapeHTML(x.label)}</button></td><td>${f(x.inputMW)}</td><td>${f(x.outputMW)}</td><td>${f(x.lossMW)}</td><td>${(x.retained * 100).toFixed(2)}%</td></tr>`,
    )
    .join("");
  document.querySelector("#budget-summary").textContent =
    `${f(fullResult.deliveredMW)} MW usable / ${fullResult.efficiencyPercent.toFixed(3)}% of incident power`;
}

init().catch((error) => {
  console.error("Helios failed to load scenario configuration.", error);
  const message = document.createElement("p");
  message.style.cssText = "color:#ff6f7d;padding:24px;font-weight:700;";
  message.textContent =
    "Could not load simulations/baseline-scenario.json. Serve this folder over HTTP (e.g. `python -m http.server 8000`) rather than opening index.html directly.";
  document.body.prepend(message);
});
