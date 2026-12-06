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
const ctx = canvas.getContext("2d");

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

const points = {
  collector: { x: 342, y: 304 },
  receiver: { x: 912, y: 270 },
  rectenna: { x: 1082, y: 575 },
  city: { x: 1192, y: 588 },
};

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
  particles: [],
  stars: [],
  startedAt: performance.now(),
  lastFrame: performance.now(),
  collectorProgress: 0,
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
  state.route = CONFIG.route;
  setupWorkspace();

  state.stars = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 0.6 + Math.random() * 1.6,
    a: 0.22 + Math.random() * 0.68,
  }));

  els.objectiveList.innerHTML = steps
    .map(
      (step, index) =>
        `<li class="objective-item" data-step="${index}"><span>${index + 1}</span><span>${step.title}</span></li>`,
    )
    .join("");

  els.primaryAction.addEventListener("click", completeCurrentStep);
  els.backAction.addEventListener("click", goBack);
  els.resetAction.addEventListener("click", resetMission);
  canvas.addEventListener("pointerdown", () =>
    canvas.focus({ preventScroll: true }),
  );

  computeMetrics();
  render();
  requestAnimationFrame(loop);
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

  if (step.id === "deploy") {
    state.collectorProgress = Math.max(state.collectorProgress, 0.1);
  }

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
  state.collectorProgress = 0;
  state.reviewOpen = false;
  state.particles = [];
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
}

function renderControls(step) {
  els.stepControls.innerHTML = `<div class="readout"><div class="readout-line"><span>Projected capture</span><strong>${arrayScore().toFixed(1)}%</strong></div><div class="readout-line"><span>Mission state</span><strong>${networkStatus()}</strong></div></div>`;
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
          <span class="loss-label">${row.label}<span class="basis-tag basis-${row.basis}">${row.basis}</span></span>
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

function thermalScore() {
  return (
    CONFIG.efficiencies.thermal *
    (0.85 + (0.15 * state.controls.radiator) / 100) *
    100
  );
}

function alignmentScore() {
  return Math.max(0, 1 - Math.abs(state.controls.alignment) / 12) * 100;
}

function stage(id) {
  return fullResult.stages.find((s) => s.id === id);
}

function fixedRetainedFraction(id) {
  return stage(id).retained;
}

function beamDivergenceRetainedFraction() {
  return CONFIG.efficiencies.spaceCapture;
}

function frequencyEfficiency() {
  return CONFIG.downlinkModes[state.controls.frequency];
}

function frequencyLabel() {
  return state.controls.frequency;
}

function frequencyFit() {
  return "Hypothetical";
}

function activeZoneLabel() {
  const zoneIndex = ROUTE_TO_ZONE[steps[state.step].id] ?? 0;
  return ["Sun", "Mercury", "Earth orbit", "Ground"][zoneIndex];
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

function loop(now) {
  const dt = Math.min((now - state.lastFrame) / 1000, 0.05);
  state.lastFrame = now;

  if (state.completed.has("deploy")) {
    state.collectorProgress = Math.min(1, state.collectorProgress + dt * 1.1);
  }

  if (!document.hidden && !canvas.hidden) {
    updateParticles(dt);
    draw(now / 1000);
  }
  requestAnimationFrame(loop);
}

function updateParticles(dt) {
  const activePaths = [];
  if (state.completed.has("laser")) {
    if (state.route === "venus") {
      activePaths.push(
        [points.collector, { x: 625, y: 190 }, "#ff6f7d"],
        [{ x: 625, y: 190 }, points.receiver, "#ff6f7d"],
      );
    } else activePaths.push([points.collector, points.receiver, "#ff6f7d"]);
  }
  if (state.completed.has("convert")) {
    activePaths.push([points.receiver, points.rectenna, "#5fd4ff"]);
  }
  if (state.completed.has("deliver")) {
    activePaths.push([points.rectenna, points.city, "#66e0a3"]);
  }

  for (const path of activePaths) {
    if (Math.random() < dt * 8) {
      state.particles.push({
        a: path[0],
        b: path[1],
        t: 0,
        speed: 0.55 + Math.random() * 0.45,
        color: path[2],
        size: 2 + Math.random() * 2,
      });
    }
  }

  for (const particle of state.particles) {
    particle.t += dt * particle.speed;
  }
  state.particles = state.particles.filter((particle) => particle.t <= 1);
}

function draw(time) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawSpace(time);
  drawSolarWind(time);
  drawRouteBands();
  drawSun(time);
  drawOrbitLanes();
  drawPlanets(time);
  drawInfrastructure(time);
  drawBeams(time);
  drawLossMarkers();
  drawParticles();
  drawEnergyFlowPanel(time);
  drawCurrentFocus(time);
  ctx.fillStyle = "#b0c0cc";
  ctx.font = "12px system-ui";
  ctx.fillText(
    "Schematic connections · not visible beams or real scale",
    20,
    700,
  );
}

function drawSpace(time) {
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
  gradient.addColorStop(0, "#090a0d");
  gradient.addColorStop(0.55, "#101115");
  gradient.addColorStop(1, "#070707");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (const star of state.stars) {
    ctx.globalAlpha = star.a + Math.sin(time * 1.8 + star.x) * 0.08;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSolarWind(time) {
  ctx.save();
  ctx.strokeStyle = "rgba(255, 209, 90, 0.08)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 18; i += 1) {
    const y = 76 + i * 35 + Math.sin(time * 0.9 + i) * 10;
    ctx.beginPath();
    ctx.moveTo(68, y);
    ctx.bezierCurveTo(290, y - 70, 590, y + 55, 840, y - 18);
    ctx.bezierCurveTo(1000, y - 58, 1120, y + 36, 1268, y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRouteBands() {
  const bands = [
    { x: 0, w: 260, label: "Sun" },
    { x: 260, w: 320, label: "Mercury Zone" },
    { x: 580, w: 460, label: "Earth Orbit" },
    { x: 1040, w: 240, label: "Ground Rectenna" },
  ];
  ctx.save();
  ctx.font = "700 16px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const band of bands) {
    ctx.fillStyle = "rgba(255,255,255,0.025)";
    ctx.fillRect(band.x, 0, band.w, canvas.height);
    ctx.strokeStyle = "rgba(255,255,255,0.08)";
    ctx.beginPath();
    ctx.moveTo(band.x + band.w, 0);
    ctx.lineTo(band.x + band.w, canvas.height);
    ctx.stroke();
    ctx.fillStyle = "rgba(247,244,236,0.62)";
    ctx.fillText(band.label, band.x + band.w / 2, 18);
  }
  ctx.restore();
}

function drawSun(time) {
  const x = 92;
  const y = 360;
  const radius = 96 + Math.sin(time * 2) * 4;
  const glow = ctx.createRadialGradient(x, y, 20, x, y, 190);
  glow.addColorStop(0, "rgba(255, 232, 129, 0.98)");
  glow.addColorStop(0.34, "rgba(255, 159, 67, 0.8)");
  glow.addColorStop(1, "rgba(255, 111, 125, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, 190, 0, Math.PI * 2);
  ctx.fill();

  const core = ctx.createRadialGradient(x - 22, y - 22, 12, x, y, radius);
  core.addColorStop(0, "#fff1a6");
  core.addColorStop(0.62, "#ffd15a");
  core.addColorStop(1, "#ff8a3d");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "rgba(255, 232, 129, 0.52)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = time * 0.22 + i * Math.PI * 0.25;
    const r1 = radius + 8 + Math.sin(time * 2 + i) * 8;
    const r2 = radius + 26 + Math.cos(time * 2.4 + i) * 10;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8, r1 + (i % 2) * 5, a, a + 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.quadraticCurveTo(
      Math.cos(a + 0.14) * r2,
      Math.sin(a + 0.14) * r2,
      Math.cos(a + 0.28) * r1,
      Math.sin(a + 0.28) * r1,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawOrbitLanes() {
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.11)";
  ctx.lineWidth = 1;
  for (const lane of [
    [92, 360, 290, 126],
    [92, 360, 870, 310],
  ]) {
    ctx.beginPath();
    ctx.ellipse(lane[0], lane[1], lane[2], lane[3], -0.04, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlanets(time) {
  drawPlanet(302, 424, 13, "#c8a47a", "Mercury", time);
  drawPlanet(910, 426, 32, "#5fd4ff", "Earth", time + 1.4);
  if (state.route === "venus")
    drawPlanet(625, 190, 18, "#d8af77", "Venus relay (illustrative)", time);
  drawGround();
}

function drawPlanet(x, y, r, color, label, time) {
  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.arc(x, y, r + 9 + Math.sin(time * 2) * 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.beginPath();
  ctx.arc(x + r * 0.28, y - r * 0.22, r * 0.92, 0, Math.PI * 2);
  ctx.fill();

  if (label === "Mercury") {
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    for (const crater of [
      [-4, -3, 3],
      [5, 4, 2],
      [1, -7, 2],
    ]) {
      ctx.beginPath();
      ctx.arc(x + crater[0], y + crater[1], crater[2], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (label === "Earth") {
    ctx.fillStyle = "rgba(102,224,163,0.55)";
    ctx.beginPath();
    ctx.ellipse(x - 8, y - 5, r * 0.25, r * 0.13, 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 10, y + 6, r * 0.22, r * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r + 13, -0.7, Math.PI * 1.25);
    ctx.stroke();
  }

  ctx.font = "700 14px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(247,244,236,0.76)";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + r + 24);
  ctx.restore();
}

function drawGround() {
  ctx.save();
  ctx.fillStyle = "#14110f";
  ctx.fillRect(1018, 612, 262, 108);
  ctx.fillStyle = "rgba(102,224,163,0.12)";
  for (let x = 1042; x < 1168; x += 18) {
    ctx.fillRect(x, 555, 11, 58);
  }
  ctx.strokeStyle = "rgba(102,224,163,0.18)";
  ctx.lineWidth = 1;
  for (let x = 1038; x <= 1170; x += 12) {
    ctx.beginPath();
    ctx.moveTo(x, 552);
    ctx.lineTo(x - 22, 612);
    ctx.stroke();
  }
  ctx.strokeStyle = "rgba(102,224,163,0.42)";
  ctx.lineWidth = 2;
  for (let y = 565; y < 610; y += 12) {
    ctx.beginPath();
    ctx.moveTo(1038, y);
    ctx.lineTo(1170, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#262a22";
  ctx.fillRect(1176, 558, 58, 54);
  ctx.fillStyle = "#1a241f";
  ctx.fillRect(1238, 580, 30, 32);
  ctx.fillStyle = "rgba(102,224,163,0.74)";
  for (let i = 0; i < 3; i += 1) {
    ctx.fillRect(1243 + i * 8, 588, 4, 15);
  }
  ctx.fillStyle = "#ffd15a";
  ctx.fillRect(1184, 568, 10, 12);
  ctx.fillRect(1200, 568, 10, 12);
  ctx.fillRect(1216, 568, 10, 12);
  ctx.font = "700 14px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(247,244,236,0.76)";
  ctx.textAlign = "center";
  ctx.fillText("Rectenna Field", 1090, 640);
  ctx.fillText("Grid Tie", 1210, 640);
  ctx.restore();
}

function drawInfrastructure(time) {
  drawCollector(time);
  drawReceiver(time);
}

function drawCollector(time) {
  if (!state.completed.has("deploy") && steps[state.step].id !== "deploy") {
    return;
  }

  const start = { x: 208, y: 620 };
  const p = easeOutCubic(state.collectorProgress);
  const x = lerp(start.x, points.collector.x, p);
  const y = lerp(start.y, points.collector.y, p);
  const angle = (state.controls.angle / 180) * Math.PI;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "rgba(95,212,255,0.18)";
  roundRect(-108, -32, 84, 64, 4);
  ctx.fill();
  roundRect(24, -32, 84, 64, 4);
  ctx.fill();
  ctx.strokeStyle = "rgba(95,212,255,0.72)";
  ctx.lineWidth = 2;
  for (const sx of [-108, 24]) {
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx + i * 21, -32);
      ctx.lineTo(sx + i * 21, 32);
      ctx.stroke();
    }
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(sx, i * 16);
      ctx.lineTo(sx + 84, i * 16);
      ctx.stroke();
    }
  }
  ctx.restore();

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#f7f4ec";
  roundRect(-24, -18, 48, 36, 7);
  ctx.fill();
  ctx.fillStyle = "#ff9f43";
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#16100a";
  ctx.fillRect(13, -4, 18, 8);
  if (state.completed.has("thermal") || steps[state.step].id === "thermal") {
    ctx.strokeStyle =
      thermalMargin() >= 12
        ? "rgba(102,224,163,0.76)"
        : "rgba(255,111,125,0.76)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-34 - i * 6, -26);
      ctx.lineTo(-34 - i * 6, 26);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(34 + i * 6, -26);
      ctx.lineTo(34 + i * 6, 26);
      ctx.stroke();
    }
  }
  ctx.restore();

  drawSubsystemLabel(x - 112, y - 56, "solar array", arrayScore() + "%");
  drawSubsystemLabel(
    x + 44,
    y + 50,
    "laser aperture",
    state.completed.has("laser") ? "evaluated" : "standby",
  );
  if (state.completed.has("thermal") || steps[state.step].id === "thermal") {
    drawSubsystemLabel(
      x - 78,
      y + 68,
      "radiators",
      formatMargin(thermalMargin()),
    );
  }

  if (state.completed.has("angle") || steps[state.step].id === "angle") {
    ctx.save();
    ctx.strokeStyle = `rgba(255,209,90,${0.28 + arrayScore() / 170})`;
    ctx.lineWidth = 2;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(150, y + i * 28);
      ctx.lineTo(x - 80, y + i * 10);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawReceiver(time) {
  const active =
    state.completed.has("laser") ||
    state.completed.has("align") ||
    state.completed.has("convert") ||
    ["laser", "align", "convert"].includes(steps[state.step].id);
  ctx.save();
  ctx.translate(points.receiver.x, points.receiver.y);
  ctx.strokeStyle = active ? "rgba(95,212,255,0.74)" : "rgba(255,255,255,0.22)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 34 + Math.sin(time * 3) * 2, -0.4, Math.PI * 1.3);
  ctx.stroke();
  ctx.fillStyle = active ? "#5fd4ff" : "#59616d";
  roundRect(-18, -14, 36, 28, 7);
  ctx.fill();
  ctx.strokeStyle = active ? "rgba(247,244,236,0.6)" : "rgba(255,255,255,0.2)";
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(-38, i * 10);
    ctx.lineTo(38, i * 10);
    ctx.stroke();
  }
  ctx.fillStyle = "#f7f4ec";
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "700 14px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(247,244,236,0.76)";
  ctx.textAlign = "center";
  ctx.fillText("Gaia Receiver", 0, 58);
  ctx.restore();
  if (active) {
    drawSubsystemLabel(
      points.receiver.x - 92,
      points.receiver.y - 58,
      "laser input",
      state.completed.has("align") ? "locked" : "waiting",
    );
    drawSubsystemLabel(
      points.receiver.x + 42,
      points.receiver.y + 40,
      "converter",
      state.completed.has("convert") ? frequencyLabel() : "offline",
    );
  }
}

function drawSubsystemLabel(x, y, label, value) {
  ctx.save();
  ctx.fillStyle = "rgba(8, 9, 11, 0.72)";
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  roundRect(x, y, 104, 34, 6);
  ctx.fill();
  ctx.stroke();
  ctx.font = "700 10px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(185,189,195,0.92)";
  ctx.textAlign = "left";
  ctx.fillText(label.toUpperCase(), x + 8, y + 12);
  ctx.fillStyle = "#f7f4ec";
  ctx.fillText(value, x + 8, y + 26);
  ctx.restore();
}

function drawBeams(time) {
  if (state.completed.has("laser")) {
    if (state.route === "venus") {
      drawLaser(points.collector, { x: 625, y: 190 }, "#ff6f7d", 0.78);
      drawLaser({ x: 625, y: 190 }, points.receiver, "#ff6f7d", 0.6);
    } else drawLaser(points.collector, points.receiver, "#ff6f7d", 0.78);
  }
  if (state.completed.has("convert")) {
    drawMicrowave(points.receiver, points.rectenna, time);
  }
  if (state.completed.has("deliver")) {
    drawPowerLine(points.rectenna, points.city, time);
  }
}

function drawLossMarkers() {
  if (state.completed.has("laser")) {
    drawLossMarker(
      380,
      246,
      "solar to electric",
      `${formatPercent((1 - fixedRetainedFraction("solarToElectric")) * 100)} loss`,
      "#ffd15a",
    );
    drawLossMarker(
      420,
      322,
      "electrical to laser",
      `${formatPercent((1 - fixedRetainedFraction("mercuryLaser")) * 100)} loss`,
      "#ff6f7d",
    );
    drawLossMarker(
      600,
      350,
      "link capture proxy",
      `${formatPercent((1 - beamDivergenceRetainedFraction("collectorToEarthHop")) * 100)} loss`,
      "#ff3b30",
    );
  }
  if (state.completed.has("align")) {
    drawLossMarker(
      760,
      292,
      "receiver pointing",
      `${Math.max(0, 100 - alignmentScore())}% miss`,
      "#ffb44c",
    );
  }
  if (state.completed.has("convert")) {
    drawLossMarker(
      996,
      454,
      "conversion",
      `${formatPercent((1 - frequencyEfficiency()) * 100)} loss`,
      "#5fd4ff",
    );
  }
  if (state.completed.has("rectenna")) {
    drawLossMarker(
      1098,
      520,
      "rectenna",
      `${formatPercent((1 - fixedRetainedFraction("rectenna")) * 100)} loss`,
      "#66e0a3",
    );
  }
}

function drawLossMarker(x, y, label, value, color) {
  ctx.save();
  ctx.fillStyle = "rgba(8, 9, 11, 0.68)";
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  roundRect(x, y, 118, 38, 7);
  ctx.fill();
  ctx.stroke();
  ctx.font = "700 10px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(185,189,195,0.92)";
  ctx.fillText(label.toUpperCase(), x + 9, y + 14);
  ctx.fillStyle = "#f7f4ec";
  ctx.fillText(value, x + 9, y + 29);
  ctx.restore();
}

function drawLaser(a, b, color, alpha) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

function drawMicrowave(a, b, time) {
  ctx.save();
  ctx.strokeStyle = "rgba(95,212,255,0.72)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    const spread = (i - 2) * 18 + Math.sin(time * 3 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(a.x + i * 2, a.y + i * 3);
    ctx.quadraticCurveTo(1000 + spread, 408, b.x + spread, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPowerLine(a, b, time) {
  ctx.save();
  ctx.strokeStyle = "rgba(102,224,163,0.82)";
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 14]);
  ctx.lineDashOffset = -time * 38;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}

function drawEnergyFlowPanel(time) {
  const stages = [
    ["COLLECT", state.metrics.captured / BASE_SOLAR_MW, "#ffd15a"],
    ["COOL", state.metrics.thermaled / BASE_SOLAR_MW, "#66e0a3"],
    ["LASER", state.metrics.diverged / BASE_SOLAR_MW, "#ff6f7d"],
    ["ORBIT", state.metrics.received / BASE_SOLAR_MW, "#ffb44c"],
    ["GROUND", state.metrics.delivered / BASE_SOLAR_MW, "#5fd4ff"],
  ];

  ctx.save();
  ctx.fillStyle = "rgba(8, 9, 11, 0.72)";
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 1;
  roundRect(26, 628, 505, 66, 8);
  ctx.fill();
  ctx.stroke();
  ctx.font = "800 11px Inter, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(247,244,236,0.82)";
  ctx.fillText("ENERGY FLOW", 42, 650);

  stages.forEach((stage, index) => {
    const x = 42 + index * 92;
    const pct = clamp(stage[1], 0, 1);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    roundRect(x, 662, 72, 10, 999);
    ctx.fill();
    ctx.fillStyle = stage[2];
    roundRect(x, 662, 72 * pct, 10, 999);
    ctx.fill();
    ctx.fillStyle = "rgba(185,189,195,0.96)";
    ctx.font = "800 9px Inter, system-ui, sans-serif";
    ctx.fillText(stage[0], x, 687);
    if (index < stages.length - 1) {
      ctx.strokeStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.moveTo(x + 76, 667);
      ctx.lineTo(x + 88, 667);
      ctx.stroke();
    }
  });

  if (state.completed.has("deliver")) {
    ctx.fillStyle = `rgba(102,224,163,${0.5 + Math.sin(time * 5) * 0.18})`;
    ctx.beginPath();
    ctx.arc(502, 646, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles() {
  ctx.save();
  for (const particle of state.particles) {
    const x = lerp(particle.a.x, particle.b.x, particle.t);
    const y = lerp(particle.a.y, particle.b.y, particle.t);
    ctx.fillStyle = particle.color;
    ctx.globalAlpha = Math.sin(particle.t * Math.PI);
    ctx.beginPath();
    ctx.arc(x, y, particle.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawCurrentFocus(time) {
  const step = steps[state.step];
  const focus = {
    deploy: points.collector,
    angle: points.collector,
    thermal: points.collector,
    laser: points.collector,
    align: points.receiver,
    convert: points.receiver,
    rectenna: points.rectenna,
    deliver: points.city,
    review: points.receiver,
  }[step.id];

  if (!focus) {
    return;
  }

  ctx.save();
  ctx.strokeStyle = "rgba(255,209,90,0.88)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(focus.x, focus.y, 44 + Math.sin(time * 4) * 5, 0, Math.PI * 2);
  ctx.stroke();

  if (step.id === "align") {
    ctx.strokeStyle =
      alignmentScore() >= 94
        ? "rgba(102,224,163,0.72)"
        : "rgba(255,111,125,0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(focus.x - 62, focus.y);
    ctx.lineTo(focus.x + 62, focus.y);
    ctx.moveTo(focus.x + state.controls.alignment * 4, focus.y - 62);
    ctx.lineTo(focus.x + state.controls.alignment * 4, focus.y + 62);
    ctx.stroke();
  }
  ctx.restore();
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

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

function roundRect(x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + r, y, r);
  ctx.closePath();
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
  const toggleView = (network) => {
    canvas.hidden = !network;
    document.querySelector("#spacecraft-view").hidden = network;
    document
      .querySelector(".simulation-panel")
      .classList.toggle("network", network);
    for (const [id, active] of [
      ["view-network", network],
      ["view-spacecraft", !network],
    ]) {
      document.getElementById(id).classList.toggle("selected", active);
      document.getElementById(id).setAttribute("aria-pressed", String(active));
    }
    document.querySelector("#scene-status").textContent = network
      ? "Schematic energy route · illustrative links"
      : "Earth imagery: NASA Earth Observatory";
  };
  document
    .querySelector("#view-network")
    .addEventListener("click", () => toggleView(true));
  document
    .querySelector("#view-spacecraft")
    .addEventListener("click", () => toggleView(false));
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
  import("./src/spacecraft.js")
    .then((m) =>
      m.createSpacecraftView(
        document.querySelector("#spacecraft-view"),
        () => state,
      ),
    )
    .then((view) => {
      spacecraftView = view;
      document.querySelector("#scene-status").textContent =
        "Earth imagery: NASA Earth Observatory";
    })
    .catch((error) => {
      console.warn("3D view unavailable", error);
      toggleView(true);
      document.querySelector("#scene-status").textContent =
        "3D unavailable. Network simulation remains available.";
      document.querySelector("#view-spacecraft").disabled = true;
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
        `<tr><td>${escapeHTML(x.label)}</td><td>${f(x.inputMW)}</td><td>${f(x.outputMW)}</td><td>${f(x.lossMW)}</td><td>${(x.retained * 100).toFixed(2)}%</td></tr>`,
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
