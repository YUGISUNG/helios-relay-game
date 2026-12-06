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

let BASE_SOLAR_MW = 1800;
let CONFIG = null;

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
    title: "Deploy Helios Collector near Mercury's orbital region.",
    body: "Launch the collector into the high-flux solar lane inside Mercury's orbital region.",
    summary:
      "The mission starts by placing a solar collector close to the Sun, near Mercury's orbit, where sunlight is much stronger than it is near Earth. When you deploy it, the network gains a source of energy that can feed every later step.",
    action: "Deploy Helios Collector",
    done: "Collector deployed near Mercury.",
  },
  {
    id: "angle",
    title: "Angle solar arrays toward the Sun.",
    body: "Collector output rises when the array face is square to incoming sunlight.",
    summary:
      "Solar panels work best when their flat faces point directly at the Sun. In this step, you adjust the array angle so more sunlight hits the panels and less energy is wasted before conversion even begins.",
    action: "Lock solar array angle",
    control: "angle",
    done: "Array angle locked.",
  },
  {
    id: "thermal",
    title: "Check the thermal retention assumption.",
    body: "Adjust the illustrative radiator setting; this model does not calculate a physical temperature.",
    summary:
      "Conversion losses include waste heat. Here the radiator control changes an assumed retention factor. The reserve index is a tutorial proxy, not a thermal safety assessment.",
    action: "Confirm radiator setting",
    control: "thermal",
    done: "Radiator assumption recorded.",
  },
  {
    id: "laser",
    title: "Evaluate optical transfer to Earth orbit.",
    body: "The configured route applies collection, conversion, conditioning and abstract link-capture losses.",
    summary:
      "The direct route links Mercury and Earth. The optional Venus route adds reception, buffering and retransmission stages from the recovered calculator. Fixed capture fractions make this a sensitivity comparison, not a proof of the best physical route.",
    action: "Evaluate transfer",
    done: "Configured transfer stages evaluated.",
  },
  {
    id: "align",
    title: "Confirm Earth-orbit receiver acquisition.",
    body: "The alignment proxy reduces the fraction retained at the receiver. It is not an operational pointing model.",
    summary:
      "This control is an abstract sensitivity factor. Real capture depends on geometry, diffraction and tracking that this version does not solve. Optical power received is converted to electricity before microwave conversion.",
    action: "Confirm receiver acquisition",
    control: "alignment",
    done: "Earth-orbit receiver acquisition confirmed.",
  },
  {
    id: "convert",
    title: "Convert laser power to microwave downlink.",
    body: "Gaia Earth Receiver converts laser input into an atmospheric microwave beam.",
    summary:
      "Choose a hypothetical electrical-to-microwave conversion fraction. Receiver conversion and ground-link capture are separate loss stages. These assumptions establish neither propagation performance nor safety.",
    action: "Convert to microwave",
    control: "frequency",
    done: "Microwave conversion online.",
  },
  {
    id: "rectenna",
    title: "Activate ground rectenna.",
    body: "The rectenna field opens its phased receiving grid and prepares grid-scale conversion.",
    summary:
      "A rectenna is a field of antennas that receives microwave energy and turns it into electric current. Activating it prepares the ground system to catch the downlink instead of letting that energy spread out and disappear.",
    action: "Activate rectenna",
    done: "Ground rectenna activated.",
  },
  {
    id: "deliver",
    title: "Deliver usable electricity.",
    body: "A final conditioning fraction converts rectenna output to simulated usable electrical power.",
    summary:
      "The last stage applies a grid-conditioning fraction. The result is simulated usable electrical power; storage, demand and real grid behavior are outside this model.",
    action: "Deliver usable electricity",
    done: "Usable electricity delivered.",
  },
  {
    id: "review",
    title: "Review energy losses and efficiency.",
    body: "Inspect the complete relay chain and compare transfer losses across each stage.",
    summary:
      "No energy system is perfect, so the final review shows where power was lost: collection angle, heat control, solar-to-electric conversion, laser conversion, abstract link capture, receiver pointing, and delivery. The goal is to see how much of the original solar energy became useful electricity.",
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
  return scenarios.baseline;
}

async function init() {
  CONFIG = await loadConfig();
  BASE_SOLAR_MW = CONFIG.incidentSolarMW;
  state.controls = { ...CONFIG.controls };
  const requestedRoute = new URLSearchParams(location.search).get("route");
  state.route = ["direct", "venus"].includes(requestedRoute)
    ? requestedRoute
    : CONFIG.route;
  setupWorkspace();
  initHelp(() => CONFIG);

  els.objectiveList.innerHTML = steps
    .map(
      (step, index) =>
        `<li class="objective-item" data-step="${index}"><span>${index + 1}</span><span>${step.title}</span></li>`,
    )
    .join("");

  els.primaryAction.addEventListener("click", completeCurrentStep);
  els.backAction.addEventListener("click", goBack);
  els.resetAction.addEventListener("click", resetMission);
  computeMetrics();
  render();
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

function resetMission() {
  state.step = 0;
  state.completed = new Set();
  state.controls = { ...CONFIG.controls };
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
  els.directiveBody.textContent = step.body;
  els.summaryBody.textContent = step.summary;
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
  els.reviewCallout.textContent = `${dominant.label} accounts for the largest single loss (${formatPower(dominant.loss)} of ${formatPower(BASE_SOLAR_MW)} incident solar power). See docs/mathematical-model.md for the current model and its limits.`;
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
    integrity: state.completed.has("laser")
      ? CONFIG.efficiencies.spaceCapture * alignmentScore()
      : 0,
    efficiency: state.completed.has("deliver")
      ? fullResult.efficiencyPercent
      : 0,
  };
  renderWorkspace();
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
function setupWorkspace() {
  syncInputs();
  for (const [id, key] of [
    ["array-angle", "angle"],
    ["radiator-extension", "radiator"],
    ["relay-alignment", "alignment"],
    ["downlink-mode", "frequency"],
  ]) {
    document.getElementById(id).addEventListener("input", (event) => {
      state.controls[key] =
        key === "frequency" ? event.target.value : Number(event.target.value);
      computeMetrics();
      render();
    });
  }
  document
    .querySelector("#scenario-select")
    .addEventListener("change", (event) => {
      CONFIG = scenarios[event.target.value];
      BASE_SOLAR_MW = CONFIG.incidentSolarMW;
      resetMission();
    });
  document
    .querySelector("#route-select")
    .addEventListener("change", (event) => {
      state.route = event.target.value;
      resetMission();
    });
  networkMap = createNetworkMap(canvas);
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
      const r = simulate(CONFIG, { ...state.controls, route: state.route });
      const text =
        kind === "md" ? reportMarkdown(r) : JSON.stringify(r, null, 2);
      const url = URL.createObjectURL(
        new Blob([text], {
          type: kind === "md" ? "text/markdown" : "application/json",
        }),
      );
      const a = document.createElement("a");
      a.href = url;
      a.download = `helios-${document.querySelector("#scenario-select").value}-${state.route}.${kind}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  window.helios = {
    snapshot: () => structuredClone(fullResult),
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
function renderWorkspace() {
  if (!fullResult) return;
  const f = (n) => n.toFixed(3);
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
          incidentSolarMW: CONFIG.incidentSolarMW,
          efficiencies: CONFIG.efficiencies,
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
