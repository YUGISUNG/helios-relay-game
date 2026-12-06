import { drawOrbitScene, orbitRouteLabels } from "./orbit-scene.js";

const DAY = 86_400_000;
const utcDate = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric",
  year: "numeric",
});
const figures = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 4 });
const power = (mw) =>
  mw !== 0 && mw < 0.001
    ? figures.format(mw * 1e6) + " W"
    : mw !== 0 && mw < 1
      ? figures.format(mw * 1e3) + " kW"
      : figures.format(mw) + " MW";

export function createAutomaticPlayer(root, { onStart, onFrame, onExit }) {
  root.innerHTML = `
    <header class="auto-heading">
      <div><h2>Automatic mission</h2>
        <p>Watch Helios adjust its panels and cooling through one simulated year.</p>
      </div>
      <button type="button" id="auto-start" aria-controls="auto-body" aria-expanded="false">Run one year</button>
    </header>
    <div id="auto-body" hidden>
      <div class="auto-workspace">
        <figure class="auto-orbits">
          <canvas id="auto-scene" width="360" height="198" role="img" aria-label="Simulated spacecraft positions along the selected route"></canvas>
          <figcaption id="auto-route"></figcaption>
        </figure>
        <div class="auto-readings">
          <div class="auto-dateline"><time id="auto-date"></time><span id="auto-state" role="status"></span></div>
          <p id="auto-reason"></p>
          <dl class="auto-current">
            <div><dt>Panel tilt</dt><dd id="auto-angle"></dd></div>
            <div><dt>Cooling setting</dt><dd id="auto-cooling"></dd></div>
            <div><dt>Sunlight on tilted panels</dt><dd id="auto-flux"></dd></div>
            <div><dt>Grid power now</dt><dd id="auto-grid"></dd></div>
          </dl>
          <p id="auto-assumed"></p>
        </div>
      </div>
      <div class="auto-timeline">
        <label for="auto-time">Simulation date</label><input id="auto-time" aria-label="Automatic mission timeline" type="range" min="0" value="0" step="0.01">
        <div class="auto-endpoints"><span id="auto-from"></span><span id="auto-to"></span></div>
      </div>
      <div class="auto-actions">
        <button type="button" id="auto-play">Pause</button>
        <label for="auto-speed">Speed</label>
        <select id="auto-speed"><option value="1">1 day/s</option><option value="10" selected>10 days/s</option><option value="30">30 days/s</option></select>
        <button type="button" id="auto-exit">Return to manual</button>
      </div>
      <div class="auto-year"><h3>Modeled grid delivery</h3><dl>
        <div><dt>Energy delivered so far</dt><dd id="auto-accrued"></dd></div>
        <div><dt>Full-year energy</dt><dd id="auto-total"></dd></div>
        <div><dt>Full-year average power</dt><dd id="auto-average"></dd></div>
      </dl></div>
      <details class="auto-notes"><summary>Operating rules and assumptions</summary>
        <p id="auto-policy"></p><p id="auto-method"></p><p id="auto-limits"></p><p><a id="auto-source" target="_blank" rel="noopener noreferrer"></a></p>
      </details>
    </div>`;

  const el = (id) => root.querySelector("#auto-" + id);
  const startButton = el("start"),
    body = el("body"),
    toggle = el("play"),
    exitButton = el("exit");
  const timeline = el("time"),
    speed = el("speed"),
    clock = el("date"),
    status = el("state"),
    scene = el("scene");
  const reason = el("reason"),
    tilt = el("angle"),
    cooling = el("cooling"),
    grid = el("grid"),
    accrued = el("accrued");
  let run = null,
    frame = null,
    playing = false,
    animation = 0,
    last = null;

  function playbackStatus() {
    return frame.timestamp >= run.end
      ? "complete"
      : playing
        ? "playing"
        : "paused";
  }

  function setPlaybackState() {
    const state = playbackStatus();
    const label =
      state === "playing"
        ? "Playing"
        : state === "complete"
          ? "Year complete"
          : "Paused";
    if (status.textContent !== label) status.textContent = label;
    toggle.textContent =
      state === "playing"
        ? "Pause"
        : state === "complete"
          ? "Replay year"
          : "Resume";
  }

  function draw() {
    if (frame && !document.hidden) {
      drawOrbitScene(
        scene,
        frame.timestamp,
        frame.result.route,
        frame,
        frame.result.collector.collectorCount,
      );
    }
  }

  function showAt(ms) {
    frame = run.at(Math.min(run.end, Math.max(run.start, Math.round(ms))));
    timeline.value = String((frame.timestamp - run.start) / DAY);
    const iso = new Date(frame.timestamp).toISOString();
    clock.dateTime = iso;
    clock.textContent =
      utcDate.format(frame.timestamp) + " · " + iso.slice(11, 16) + " UTC";
    timeline.setAttribute("aria-valuetext", clock.textContent);
    reason.textContent = frame.reason;
    tilt.textContent = figures.format(frame.angle) + "°";
    cooling.textContent = figures.format(frame.radiator) + "%";
    el("flux").textContent = figures.format(frame.projectedFluxWm2) + " W/m²";
    grid.textContent = power(frame.result.deliveredMW);
    accrued.textContent = figures.format(frame.cumulativeMWh) + " MWh";
    setPlaybackState();
    draw();
    onFrame(frame);
  }

  function suspendClock() {
    cancelAnimationFrame(animation);
    animation = 0;
    last = null;
  }

  function schedule() {
    if (run && playing && !document.hidden && !animation)
      animation = requestAnimationFrame(advance);
  }

  function advance(now) {
    animation = 0;
    if (!playing || !run || document.hidden) return;
    if (last === null) last = now;
    if (now - last >= 120) {
      const ms =
        frame.timestamp + ((now - last) / 1000) * Number(speed.value) * DAY;
      last = now;
      if (ms >= run.end) playing = false;
      showAt(ms);
    }
    schedule();
  }

  function start() {
    if (run) return;
    run = onStart();
    if (!run) return;
    const summary = run.summary;
    el("from").textContent = utcDate.format(run.start);
    el("to").textContent = utcDate.format(run.end);
    timeline.max = String((run.end - run.start) / DAY);
    el("total").textContent = figures.format(summary.totalMWh) + " MWh";
    el("average").textContent = power(summary.averageGridMW);
    el("assumed").textContent =
      "The demo limits sunlight on the panels to " +
      figures.format(summary.projectedFluxLimitWm2) +
      " W/m². Actual safe operating temperatures for Helios are unknown.";
    el("policy").textContent = summary.policy;
    el("method").textContent = summary.method;
    el("limits").textContent = Array.isArray(summary.limitations)
      ? summary.limitations.join(" ")
      : summary.limitations;
    const link = el("source");
    link.textContent = summary.source.title;
    link.href = summary.source.url;
    body.hidden = false;
    startButton.hidden = true;
    startButton.setAttribute("aria-expanded", "true");
    playing = true;
    showAt(run.start);
    const labels = orbitRouteLabels(
      frame.result.route,
      frame.result.collector.collectorCount,
    );
    el("route").textContent = labels.route;
    scene.setAttribute("aria-label", labels.description);
    toggle.focus({ preventScroll: true });
    schedule();
  }

  function exit() {
    if (!run) return;
    suspendClock();
    playing = false;
    frame = null;
    run = null;
    const focusedInside = root.contains(document.activeElement);
    body.hidden = true;
    startButton.hidden = false;
    startButton.setAttribute("aria-expanded", "false");
    onExit();
    if (focusedInside) startButton.focus({ preventScroll: true });
  }

  toggle.addEventListener("click", () => {
    if (!run) return;
    suspendClock();
    playing = !playing;
    if (playing && frame.timestamp >= run.end) showAt(run.start);
    else setPlaybackState();
    schedule();
  });
  timeline.addEventListener("input", () => {
    if (!run) return;
    suspendClock();
    playing = false;
    showAt(run.start + Number(timeline.value) * DAY);
  });
  speed.addEventListener("change", () => {
    last = null;
  });
  startButton.addEventListener("click", start);
  exitButton.addEventListener("click", exit);
  document.addEventListener("visibilitychange", () => {
    suspendClock();
    schedule();
  });
  new ResizeObserver(draw).observe(scene);
  return {
    start,
    exit,
    isActive: () => Boolean(run),
    report() {
      return run && frame
        ? {
            ...run.summary,
            selectedUTC: new Date(frame.timestamp).toISOString(),
            playbackStatus: playbackStatus(),
            cumulativeMWh: frame.cumulativeMWh,
          }
        : null;
    },
  };
}
