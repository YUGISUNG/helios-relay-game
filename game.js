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
  metricOutput: document.querySelector("#metric-output")
};

const AU_METERS = 1.495978707e11;
let BASE_SOLAR_MW = 1800;
let CONFIG = null;
const ROUTE_TO_ZONE = {
  sun: 0,
  deploy: 1,
  angle: 1,
  thermal: 1,
  laser: 2,
  align: 2,
  route: 3,
  convert: 3,
  rectenna: 4,
  deliver: 4,
  review: 4
};

const steps = [
  {
    id: "deploy",
    title: "Deploy Helios Collector near Mercury's orbital region.",
    body: "Launch the collector into the high-flux solar lane inside Mercury's orbital region.",
    summary: "The mission starts by placing a solar collector close to the Sun, near Mercury's orbit, where sunlight is much stronger than it is near Earth. When you deploy it, the network gains a source of energy that can feed every later step.",
    action: "Deploy Helios Collector",
    done: "Collector deployed near Mercury."
  },
  {
    id: "angle",
    title: "Angle solar arrays toward the Sun.",
    body: "Collector output rises when the array face is square to incoming sunlight.",
    summary: "Solar panels work best when their flat faces point directly at the Sun. In this step, you adjust the array angle so more sunlight hits the panels and less energy is wasted before the relay even begins.",
    action: "Lock solar array angle",
    control: "angle",
    done: "Array angle locked."
  },
  {
    id: "thermal",
    title: "Check thermal margin.",
    body: "Radiators must reject waste heat before the collector can transmit high-density power.",
    summary: "Collecting this much sunlight makes the spacecraft heat up. The radiator setting shows whether the collector can dump extra heat into space, which keeps the equipment from overheating during laser transfer.",
    action: "Approve thermal margin",
    control: "thermal",
    done: "Thermal margin approved."
  },
  {
    id: "laser",
    title: "Authorize laser transfer to Aphrodite Relay.",
    body: "The collector can now send a tightly collimated laser beam toward the Venus relay.",
    summary: "After the collector is aimed and cooled, it changes collected solar energy into a narrow laser beam. The laser is used because it can carry a lot of power across space while staying focused over long distances.",
    action: "Authorize laser transfer",
    done: "Mercury-to-Venus laser transfer active."
  },
  {
    id: "align",
    title: "Confirm relay alignment.",
    body: "Aphrodite Relay needs a clean bearing lock before it forwards power outward.",
    summary: "The Venus-zone relay has to point very accurately. Even a small angle error can make the beam miss part of the next receiver, so this step checks that the relay satellite is lined up before sending power farther out.",
    action: "Confirm relay alignment",
    control: "alignment",
    done: "Relay alignment confirmed."
  },
  {
    id: "route",
    title: "Route energy to Gaia Earth Receiver.",
    body: "Aphrodite Relay forwards the beam to the orbital receiver stationed near Earth.",
    summary: "Now the Venus relay acts like a space power router. It receives the incoming laser, conditions it, and sends the energy toward Gaia Earth Receiver so the power reaches the part of the system near Earth.",
    action: "Route to Gaia Receiver",
    done: "Venus-to-Earth route established."
  },
  {
    id: "convert",
    title: "Convert laser power to microwave downlink.",
    body: "Gaia Earth Receiver converts laser input into an atmospheric microwave beam.",
    summary: "A laser is useful in space, but a microwave beam is better for sending power through Earth's atmosphere to a wide receiving field. This step chooses the downlink mode and converts the energy into a safer, broader beam.",
    action: "Convert to microwave",
    control: "frequency",
    done: "Microwave conversion online."
  },
  {
    id: "rectenna",
    title: "Activate ground rectenna.",
    body: "The rectenna field opens its phased receiving grid and prepares grid-scale conversion.",
    summary: "A rectenna is a field of antennas that receives microwave energy and turns it into electric current. Activating it prepares the ground system to catch the downlink instead of letting that energy spread out and disappear.",
    action: "Activate rectenna",
    done: "Ground rectenna activated."
  },
  {
    id: "deliver",
    title: "Deliver usable electricity.",
    body: "Conditioned output moves from rectenna storage into the terrestrial grid.",
    summary: "The electricity from the rectenna is cleaned up, stored briefly, and sent into a grid connection. This is the point where space-collected solar power becomes usable electricity for homes, labs, or industry.",
    action: "Deliver usable electricity",
    done: "Usable electricity delivered."
  },
  {
    id: "review",
    title: "Review energy losses and efficiency.",
    body: "Inspect the complete relay chain and compare transfer losses across each stage.",
    summary: "No energy system is perfect, so the final review shows where power was lost: collection angle, heat control, laser spread, relay pointing, conversion, and grid delivery. The goal is to see how much of the original solar energy became useful electricity.",
    action: "Run efficiency review",
    done: "Efficiency review complete."
  }
];

const points = {
  collector: { x: 342, y: 304 },
  relay: { x: 620, y: 365 },
  receiver: { x: 912, y: 270 },
  rectenna: { x: 1082, y: 575 },
  city: { x: 1192, y: 588 }
};

const state = {
  step: 0,
  completed: new Set(),
  controls: {
    angle: 70,
    radiator: 58,
    alignment: 7,
    frequency: ""
  },
  feedback: "",
  metrics: {},
  particles: [],
  stars: [],
  startedAt: performance.now(),
  lastFrame: performance.now(),
  collectorProgress: 0,
  reviewOpen: false
};

async function loadConfig() {
  const response = await fetch("simulations/baseline-scenario.json");
  if (!response.ok) {
    throw new Error(`Failed to load scenario config: ${response.status}`);
  }
  const scenario = await response.json();
  return { ...scenario, stages: new Map(scenario.stages.map((stage) => [stage.id, stage])) };
}

async function init() {
  CONFIG = await loadConfig();
  BASE_SOLAR_MW = CONFIG.solarCaptureMW;

  state.stars = Array.from({ length: 140 }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    r: 0.6 + Math.random() * 1.6,
    a: 0.22 + Math.random() * 0.68
  }));

  els.objectiveList.innerHTML = steps
    .map((step, index) => `<li class="objective-item" data-step="${index}"><span>${index + 1}</span><span>${step.title}</span></li>`)
    .join("");

  els.primaryAction.addEventListener("click", completeCurrentStep);
  els.backAction.addEventListener("click", goBack);
  els.resetAction.addEventListener("click", resetMission);
  canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }));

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
  state.controls.angle = 70;
  state.controls.radiator = 58;
  state.controls.alignment = 7;
  state.controls.frequency = "";
  state.feedback = "";
  state.collectorProgress = 0;
  state.reviewOpen = false;
  state.particles = [];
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
    return "Thermal margin needs at least +12 C before transfer.";
  }
  if (step.control === "alignment") {
    return "Relay accuracy needs at least 94% before routing.";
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
  if (step.control === "angle") {
    els.stepControls.innerHTML = `
      <div class="control-field">
        <label for="array-angle"><span>Solar array angle</span><strong>${state.controls.angle}&deg;</strong></label>
        <input id="array-angle" type="range" min="55" max="120" value="${state.controls.angle}" step="1">
      </div>
      <div class="readout">
        <div class="readout-line"><span>Array yield</span><strong>${arrayScore()}%</strong></div>
        <div class="readout-line"><span>Collector potential</span><strong>${formatPower(BASE_SOLAR_MW * arrayScore() / 100)}</strong></div>
      </div>`;
    document.querySelector("#array-angle").addEventListener("input", (event) => {
      state.controls.angle = Number(event.target.value);
      computeMetrics();
      render();
    });
    return;
  }

  if (step.control === "thermal") {
    els.stepControls.innerHTML = `
      <div class="control-field">
        <label for="radiator-extension"><span>Radiator extension</span><strong>${state.controls.radiator}%</strong></label>
        <input id="radiator-extension" type="range" min="35" max="100" value="${state.controls.radiator}" step="1">
      </div>
      <div class="readout">
        <div class="readout-line"><span>Thermal margin</span><strong>${formatMargin(thermalMargin())}</strong></div>
        <div class="readout-line"><span>Heat rejection</span><strong>${thermalScore()}%</strong></div>
      </div>`;
    document.querySelector("#radiator-extension").addEventListener("input", (event) => {
      state.controls.radiator = Number(event.target.value);
      computeMetrics();
      render();
    });
    return;
  }

  if (step.control === "alignment") {
    els.stepControls.innerHTML = `
      <div class="control-field">
        <label for="relay-alignment"><span>Relay bearing correction</span><strong>${state.controls.alignment.toFixed(1)}&deg;</strong></label>
        <input id="relay-alignment" type="range" min="-12" max="12" value="${state.controls.alignment}" step="0.5">
      </div>
      <div class="readout">
        <div class="readout-line"><span>Alignment accuracy</span><strong>${alignmentScore()}%</strong></div>
        <div class="readout-line"><span>Pointing loss</span><strong>${Math.max(0, 100 - alignmentScore())}%</strong></div>
      </div>`;
    document.querySelector("#relay-alignment").addEventListener("input", (event) => {
      state.controls.alignment = Number(event.target.value);
      computeMetrics();
      render();
    });
    return;
  }

  if (step.control === "frequency") {
    const options = [
      ["2.45", "2.45 GHz"],
      ["5.8", "5.8 GHz"],
      ["adaptive", "Adaptive"]
    ];
    els.stepControls.innerHTML = `
      <div class="control-label"><span>Downlink mode</span><strong>${frequencyLabel()}</strong></div>
      <div class="segmented">
        ${options.map(([value, label]) => `<button type="button" data-frequency="${value}" class="${state.controls.frequency === value ? "selected" : ""}">${label}</button>`).join("")}
      </div>
      <div class="readout">
        <div class="readout-line"><span>Conversion efficiency</span><strong>${Math.round(frequencyEfficiency() * 100)}%</strong></div>
        <div class="readout-line"><span>Atmospheric fit</span><strong>${frequencyFit()}</strong></div>
      </div>`;
    document.querySelectorAll("[data-frequency]").forEach((button) => {
      button.addEventListener("click", () => {
        state.controls.frequency = button.dataset.frequency;
        computeMetrics();
        render();
      });
    });
    return;
  }

  els.stepControls.innerHTML = `
    <div class="readout">
      <div class="readout-line"><span>Active zone</span><strong>${activeZoneLabel()}</strong></div>
      <div class="readout-line"><span>Network status</span><strong>${networkStatus()}</strong></div>
    </div>`;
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
  const activeZone = ROUTE_TO_ZONE[steps[state.step].id] ?? 0;
  els.routeList.querySelectorAll("li").forEach((item, index) => {
    item.classList.toggle("active", index === activeZone);
    item.classList.toggle("complete", index < activeZone);
  });
}

function renderMetrics() {
  const m = state.metrics;
  els.hudEfficiency.textContent = formatPercent(m.efficiency);
  els.hudDelivered.textContent = formatPower(m.delivered);
  els.hudThermal.textContent = state.completed.has("thermal") || steps[state.step].id === "thermal" ? formatMargin(thermalMargin()) : "--";
  els.metricCaptured.textContent = formatPower(m.captured);
  els.metricIntegrity.textContent = formatPercent(m.integrity);
  els.metricEarth.textContent = formatPower(m.earth);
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
  els.reviewCallout.textContent = `${dominant.label} accounts for the overwhelming majority of total loss (${formatPower(dominant.loss)} of ${formatPower(BASE_SOLAR_MW)} captured potential). See docs/technical-concept.md for the derivation.`;
  els.lossList.innerHTML = rows.map((row) => {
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
  }).join("");
}

function computeMetrics() {
  const done = (id) => state.completed.has(id);
  const captured = done("deploy") ? BASE_SOLAR_MW * (done("angle") ? arrayScore() / 100 : 0.22) : 0;
  const thermaled = done("thermal") ? captured * (thermalScore() / 100) : 0;
  const laserOne = done("laser") ? thermaled * fixedRetainedFraction("mercuryLaser") : 0;
  const diverged = done("laser") ? laserOne * beamDivergenceRetainedFraction("mercuryToVenusHop") : 0;
  const relay = done("align") ? diverged * (alignmentScore() / 100) : 0;
  const earth = done("route") ? relay * beamDivergenceRetainedFraction("venusToEarthHop") : 0;
  const microwave = done("convert") ? earth * frequencyEfficiency() : 0;
  const rectenna = done("rectenna") ? microwave * fixedRetainedFraction("rectenna") : 0;
  const delivered = done("deliver") ? rectenna * fixedRetainedFraction("gridHandoff") : 0;
  const integrity = done("laser")
    ? beamDivergenceRetainedFraction("mercuryToVenusHop") * (done("align") ? alignmentScore() / 100 : 1) * 100
    : 0;
  const efficiency = delivered ? (delivered / BASE_SOLAR_MW) * 100 : 0;

  state.metrics = {
    captured,
    thermaled,
    laserOne,
    diverged,
    relay,
    earth,
    microwave,
    rectenna,
    delivered,
    integrity,
    efficiency
  };
}

function lossRows() {
  const m = state.metrics;
  const rows = [
    ["collectionGap", Math.max(0, BASE_SOLAR_MW - m.captured)],
    ["thermalRejection", Math.max(0, m.captured - m.thermaled)],
    ["mercuryLaser", Math.max(0, m.thermaled - m.laserOne)],
    ["beamDivergence", Math.max(0, m.laserOne - m.diverged)],
    ["relayPointing", Math.max(0, m.diverged - m.relay)],
    ["earthTransfer", Math.max(0, m.relay - m.earth)],
    ["microwaveConversion", Math.max(0, m.earth - m.microwave)],
    ["rectenna", Math.max(0, m.microwave - m.rectenna)],
    ["gridHandoff", Math.max(0, m.rectenna - m.delivered)]
  ];
  return rows.map(([id, loss]) => {
    const meta = stage(id);
    return { label: meta.label, loss, basis: meta.basis, note: meta.note };
  });
}

function arrayScore() {
  return clamp(Math.round(100 - Math.abs(state.controls.angle - 88) * 2.7), 42, 99);
}

function thermalMargin() {
  return Math.round((state.controls.radiator - 52) * 0.72 - (100 - arrayScore()) * 0.08);
}

function thermalScore() {
  return clamp(Math.round(90 + Math.min(thermalMargin(), 30) * 0.23), 86, 97);
}

function alignmentScore() {
  return clamp(Math.round(100 - Math.abs(state.controls.alignment) * 5.8), 30, 100);
}

function stage(id) {
  return CONFIG.stages.get(id);
}

function fixedRetainedFraction(id) {
  return 1 - stage(id).lossFraction;
}

function beamDivergenceRetainedFraction(hopKey) {
  const a = CONFIG.beamAssumptions[hopKey];
  const wavelengthM = a.wavelengthNm * 1e-9;
  const distanceM = a.distanceAU * AU_METERS;
  const spotDiameterM = (2.44 * wavelengthM * distanceM) / a.transmitApertureM;
  return Math.min(1, Math.pow(a.receiveApertureM / spotDiameterM, 2));
}

function frequencyEfficiency() {
  if (state.controls.frequency === "2.45") {
    return 0.91;
  }
  if (state.controls.frequency === "5.8") {
    return 0.94;
  }
  if (state.controls.frequency === "adaptive") {
    return 0.96;
  }
  return 0;
}

function frequencyLabel() {
  if (state.controls.frequency === "2.45") {
    return "2.45 GHz";
  }
  if (state.controls.frequency === "5.8") {
    return "5.8 GHz";
  }
  if (state.controls.frequency === "adaptive") {
    return "Adaptive";
  }
  return "Not selected";
}

function frequencyFit() {
  if (state.controls.frequency === "2.45") {
    return "Wide beam";
  }
  if (state.controls.frequency === "5.8") {
    return "Focused";
  }
  if (state.controls.frequency === "adaptive") {
    return "Balanced";
  }
  return "Pending";
}

function activeZoneLabel() {
  const zoneIndex = ROUTE_TO_ZONE[steps[state.step].id] ?? 0;
  return ["Sun", "Mercury", "Venus", "Earth orbit", "Ground"][zoneIndex];
}

function networkStatus() {
  if (state.completed.has("deliver")) {
    return "Power delivery";
  }
  if (state.completed.has("route")) {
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

  updateParticles(dt);
  draw(now / 1000);
  requestAnimationFrame(loop);
}

function updateParticles(dt) {
  const activePaths = [];
  if (state.completed.has("laser")) {
    activePaths.push([points.collector, points.relay, "#ff6f7d"]);
  }
  if (state.completed.has("route")) {
    activePaths.push([points.relay, points.receiver, "#ffb44c"]);
  }
  if (state.completed.has("convert")) {
    activePaths.push([points.receiver, points.rectenna, "#5fd4ff"]);
  }
  if (state.completed.has("deliver")) {
    activePaths.push([points.rectenna, points.city, "#66e0a3"]);
  }

  for (const path of activePaths) {
    if (Math.random() < dt * 8) {
      state.particles.push({ a: path[0], b: path[1], t: 0, speed: 0.55 + Math.random() * 0.45, color: path[2], size: 2 + Math.random() * 2 });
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
    { x: 0, w: 230, label: "Sun" },
    { x: 230, w: 250, label: "Mercury Zone" },
    { x: 480, w: 270, label: "Venus Zone" },
    { x: 750, w: 290, label: "Earth Orbit" },
    { x: 1040, w: 240, label: "Ground Rectenna" }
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
    ctx.arc(Math.cos(a) * 8, Math.sin(a) * 8, r1 + i % 2 * 5, a, a + 0.28);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
    ctx.quadraticCurveTo(Math.cos(a + 0.14) * r2, Math.sin(a + 0.14) * r2, Math.cos(a + 0.28) * r1, Math.sin(a + 0.28) * r1);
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
    [92, 360, 565, 216],
    [92, 360, 870, 310]
  ]) {
    ctx.beginPath();
    ctx.ellipse(lane[0], lane[1], lane[2], lane[3], -0.04, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlanets(time) {
  drawPlanet(302, 424, 13, "#c8a47a", "Mercury", time);
  drawPlanet(560, 466, 28, "#e1a85d", "Venus", time + 0.7);
  drawPlanet(910, 426, 32, "#5fd4ff", "Earth", time + 1.4);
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
    for (const crater of [[-4, -3, 3], [5, 4, 2], [1, -7, 2]]) {
      ctx.beginPath();
      ctx.arc(x + crater[0], y + crater[1], crater[2], 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (label === "Venus") {
    ctx.strokeStyle = "rgba(255,255,255,0.23)";
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.ellipse(x, y + i * 8, r * 0.82, r * 0.18, -0.18, 0, Math.PI * 2);
      ctx.stroke();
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
  drawRelay(time);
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
  const angle = ((state.controls.angle - 88) / 180) * Math.PI;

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
    ctx.strokeStyle = thermalMargin() >= 12 ? "rgba(102,224,163,0.76)" : "rgba(255,111,125,0.76)";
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
  drawSubsystemLabel(x + 44, y + 50, "laser aperture", state.completed.has("laser") ? "armed" : "standby");
  if (state.completed.has("thermal") || steps[state.step].id === "thermal") {
    drawSubsystemLabel(x - 78, y + 68, "radiators", formatMargin(thermalMargin()));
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

function drawRelay(time) {
  const active = state.completed.has("laser") || state.completed.has("align") || steps[state.step].id === "laser" || steps[state.step].id === "align";
  drawSatellite(points.relay.x, points.relay.y, active ? "#ffb44c" : "#7a6f65", "Aphrodite Relay", time);
  if (active) {
    drawSubsystemLabel(points.relay.x - 86, points.relay.y - 76, "optics", alignmentScore() + "%");
    drawSubsystemLabel(points.relay.x + 36, points.relay.y + 34, "buffer", state.completed.has("route") ? "routing" : "charging");
  }
}

function drawReceiver(time) {
  const active = state.completed.has("route") || state.completed.has("convert") || steps[state.step].id === "route" || steps[state.step].id === "convert";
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
    drawSubsystemLabel(points.receiver.x - 92, points.receiver.y - 58, "laser input", state.completed.has("route") ? "locked" : "waiting");
    drawSubsystemLabel(points.receiver.x + 42, points.receiver.y + 40, "converter", state.completed.has("convert") ? frequencyLabel() : "offline");
  }
}

function drawSatellite(x, y, color, label, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(time * 0.7) * 0.08);
  ctx.fillStyle = color;
  roundRect(-22, -17, 44, 34, 6);
  ctx.fill();
  ctx.fillStyle = "rgba(247,244,236,0.78)";
  ctx.fillRect(-10, -7, 20, 5);
  ctx.fillRect(-10, 4, 20, 5);
  ctx.fillStyle = "rgba(95,212,255,0.16)";
  ctx.fillRect(-74, -13, 42, 26);
  ctx.fillRect(32, -13, 42, 26);
  ctx.strokeStyle = "rgba(247,244,236,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.lineTo(32, 0);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.font = "700 14px Inter, system-ui, sans-serif";
  ctx.fillStyle = "rgba(247,244,236,0.76)";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 58);
  ctx.restore();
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
    drawLaser(points.collector, points.relay, "#ff6f7d", 0.78);
  }
  if (state.completed.has("route")) {
    drawLaser(points.relay, points.receiver, "#ffb44c", 0.74);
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
    drawLossMarker(420, 322, "mercury laser", `${formatPercent((1 - fixedRetainedFraction("mercuryLaser")) * 100)} loss`, "#ff6f7d");
    drawLossMarker(482, 380, "beam divergence", `${formatPercent((1 - beamDivergenceRetainedFraction("mercuryToVenusHop")) * 100)} loss`, "#ff3b30");
  }
  if (state.completed.has("align")) {
    drawLossMarker(626, 292, "relay pointing", `${Math.max(0, 100 - alignmentScore())}% miss`, "#ffb44c");
  }
  if (state.completed.has("route")) {
    drawLossMarker(786, 304, "beam divergence", `${formatPercent((1 - beamDivergenceRetainedFraction("venusToEarthHop")) * 100)} loss`, "#ff3b30");
  }
  if (state.completed.has("convert")) {
    drawLossMarker(996, 454, "conversion", `${formatPercent((1 - frequencyEfficiency()) * 100)} loss`, "#5fd4ff");
  }
  if (state.completed.has("rectenna")) {
    drawLossMarker(1098, 520, "rectenna", `${formatPercent((1 - fixedRetainedFraction("rectenna")) * 100)} loss`, "#66e0a3");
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
    ["LASER", state.metrics.relay / BASE_SOLAR_MW, "#ff6f7d"],
    ["ORBIT", state.metrics.earth / BASE_SOLAR_MW, "#ffb44c"],
    ["GROUND", state.metrics.delivered / BASE_SOLAR_MW, "#5fd4ff"]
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
    align: points.relay,
    route: points.relay,
    convert: points.receiver,
    rectenna: points.rectenna,
    deliver: points.city,
    review: points.receiver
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
    ctx.strokeStyle = alignmentScore() >= 94 ? "rgba(102,224,163,0.72)" : "rgba(255,111,125,0.72)";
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
    return `${Math.round(value)}%`;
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
  return `${value >= 0 ? "+" : ""}${value} C`;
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

init().catch((error) => {
  console.error("Helios failed to load scenario configuration.", error);
  const message = document.createElement("p");
  message.style.cssText = "color:#ff6f7d;padding:24px;font-weight:700;";
  message.textContent = "Could not load simulations/baseline-scenario.json. Serve this folder over HTTP (e.g. `python -m http.server 8000`) rather than opening index.html directly.";
  document.body.prepend(message);
});
