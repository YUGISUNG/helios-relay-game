import {
  drawOrbitScene,
  mercurySunDistanceAU,
  MERCURY_REFERENCE_AU,
} from "./orbit-scene.js";

const DAY = 86_400_000;
const CHART_WIDTH = 300;
const CHART_HEIGHT = 32;
const dayLabel = new Intl.DateTimeFormat("en", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});
const mwLabel = new Intl.NumberFormat("en", {
  maximumFractionDigits: 3,
});

const panelMarkup = `
  <header class="orbit-header">
    <div><h2 id="orbit-title">Orbit &amp; power</h2>
      <p id="orbit-route"></p>
    </div>
    <div class="orbit-header-buttons">
      <button type="button" id="orbit-dock" aria-label="Move window to the right" title="Move window to the right">⇄</button>
      <button type="button" id="orbit-fold" aria-label="Minimize orbit window" aria-expanded="true" aria-controls="orbit-body" title="Minimize orbit window">−</button>
      <button type="button" id="orbit-close" aria-label="Close orbit window" title="Close orbit window">×</button>
    </div>
  </header>
  <div id="orbit-body">
    <canvas id="orbit-scene" role="img" width="360" height="198" aria-label="Spacecraft orbits and planetary rotation" aria-describedby="orbit-map-key"></canvas>
    <p id="orbit-map-key"><span class="orbit-map-line" aria-hidden="true"></span>Laser link between spacecraft. Local orbits are enlarged.</p>
    <div class="orbit-content">
      <div class="orbit-toolbar">
        <button type="button" id="orbit-play">Play</button>
        <label>Span <select id="orbit-years">
          <option value="1">1 year</option><option value="2">2 years</option>
          <option value="3">3 years</option><option value="4">4 years</option>
          <option value="5">5 years</option>
        </select></label>
        <label>Speed <select id="orbit-rate" aria-label="Simulation playback speed">
          <option value="hour">1 hour/s</option><option selected value="1">1 day/s</option><option value="10">10 days/s</option>
          <option value="30">30 days/s</option>
        </select></label>
      </div>
      <div class="orbit-read-date"><label for="orbit-time">Simulation date</label>
        <time id="orbit-date"></time>
      </div>
      <input id="orbit-time" type="range" min="0" step="0.25" value="0" aria-label="Simulation timeline">
      <div class="orbit-trace">
        <div><span>Current grid range</span><strong id="orbit-limits"></strong></div>
        <svg viewBox="0 0 300 32" preserveAspectRatio="none" aria-hidden="true">
          <path class="orbit-area"></path>
          <path class="orbit-line" vector-effect="non-scaling-stroke"></path>
          <path class="orbit-default" vector-effect="non-scaling-stroke"></path>
          <line class="orbit-cursor" y1="0" y2="32"></line>
        </svg>
        <div class="orbit-legend"><span>Current settings</span><span>Scenario defaults</span></div>
      </div>
      <table class="orbit-power">
        <caption>Power at each stop <span>MW</span></caption>
        <thead><tr><th scope="col">Station</th><th scope="col">Received</th><th scope="col">Sent on</th></tr></thead>
        <tbody></tbody>
      </table>
      <details class="orbit-key">
        <summary>What do the MW readings mean?</summary>
        <p>Helios takes in sunlight and sends laser light. The Venus relay receives and sends laser light. Gaia receives laser light and sends microwaves. The ground station receives microwaves and supplies electricity to the grid.</p>
      </details>
      <p class="orbit-assumptions">Power varies with sunlight at Mercury. The estimate assumes a clear path between spacecraft, even when the Sun appears to cross the line on this map.</p>
    </div>
  </div>`;

function sunlightScale(timestamp) {
  return (MERCURY_REFERENCE_AU / mercurySunDistanceAU(timestamp)) ** 2;
}

function row(label, incoming, outgoing) {
  return `<tr><th scope="row">${label}</th><td data-orbit-stage="${incoming}"></td><td data-orbit-stage="${outgoing}"></td></tr>`;
}

export function createOrbitPlayer(onPreviewScale = () => {}) {
  const open = document.getElementById("orbit-open");
  const panel = document.getElementById("orbit-panel");
  panel.innerHTML = panelMarkup;
  panel.setAttribute("aria-labelledby", "orbit-title");
  open.setAttribute("aria-expanded", "false");
  open.setAttribute("aria-controls", panel.id);

  const find = (id) => panel.querySelector("#orbit-" + id);
  const time = find("time"),
    years = find("years"),
    rate = find("rate");
  const play = find("play"),
    scene = find("scene"),
    date = find("date");
  const body = find("body"),
    fold = find("fold"),
    dock = find("dock"),
    close = find("close");
  const routeName = find("route"),
    limits = find("limits");
  const table = panel.querySelector("tbody");
  const line = panel.querySelector(".orbit-line"),
    referenceLine = panel.querySelector(".orbit-default"),
    area = panel.querySelector(".orbit-area");
  const cursor = panel.querySelector(".orbit-cursor");
  const midnight = new Date();
  midnight.setUTCHours(0, 0, 0, 0);
  const start = midnight.getTime();
  let days = 0,
    endDay = 0,
    transfer = null,
    readings = [];
  let playing = false,
    frame = 0,
    lastTick = null;
  let minimum = 0,
    maximum = 0;

  let defaultGridMW = 0,
    chartShape = "";

  function setSpan() {
    const end = new Date(start);
    end.setUTCFullYear(end.getUTCFullYear() + Number(years.value));
    // A span starting on leap day ends on the last February day in a non-leap year.
    if (end.getUTCMonth() !== midnight.getUTCMonth()) end.setUTCDate(0);
    endDay = (end.getTime() - start) / DAY;
    time.max = String(endDay);
    days = Math.min(days, endDay);
    const samples = Array.from({ length: endDay + 1 }, (_, i) =>
      sunlightScale(start + i * DAY),
    );
    minimum = Math.min(...samples);
    maximum = Math.max(...samples);
    // Every slider changes the amplitude, but the season's shape depends only
    // on the dates. Keep those points when the user drags a control.
    chartShape =
      "M" +
      samples
        .map((value, i) => {
          const x = (CHART_WIDTH * i) / endDay;
          const y = CHART_HEIGHT - 1 - ((CHART_HEIGHT - 3) * value) / maximum;
          return x.toFixed(2) + "," + y.toFixed(2);
        })
        .join(" L");
    delete line.dataset.flat;
    delete referenceLine.dataset.flat;
    area.setAttribute("d", chartShape + " V31 H0 Z");
  }

  function drawTrace() {
    if (!transfer) return;
    const grid = transfer.deliveredMW;
    const ceiling = Math.max(grid, defaultGridMW);
    // Scale each cached seasonal curve about the same zero-MW baseline.
    const transform = (power) => {
      const scale = ceiling ? power / ceiling : 0;
      return `translate(0 ${(CHART_HEIGHT - 1) * (1 - scale)}) scale(1 ${scale})`;
    };
    for (const [path, power] of [
      [line, grid],
      [referenceLine, defaultGridMW],
    ]) {
      const flat = power === 0;
      if (path.dataset.flat !== String(flat)) {
        path.setAttribute("d", flat ? "M0,31 H300" : chartShape);
        path.dataset.flat = String(flat);
      }
      path.setAttribute("transform", flat ? "scale(1 1)" : transform(power));
    }
    area.setAttribute("transform", transform(grid));
    limits.textContent =
      mwLabel.format(minimum * grid) +
      "–" +
      mwLabel.format(maximum * grid) +
      " MW";
  }

  function setTable(result, routeChanged) {
    const via = result.route === "venus";
    if (routeChanged) {
      routeName.textContent = via
        ? "Helios → Venus relay → Gaia"
        : "Helios → Gaia";
      scene.setAttribute(
        "aria-label",
        via
          ? "Helios orbits Mercury and sends laser light to the relay orbiting Venus. The relay sends it to Gaia orbiting Earth. The dials show each planet’s spin."
          : "Helios orbits Mercury and sends laser light directly to Gaia orbiting Earth. The dials show each planet’s spin.",
      );
      table.innerHTML =
        row("Helios", "collectionGap", "mercuryLaser") +
        (via ? row("Venus relay", "venusCapture", "venusRetransmit") : "") +
        row("Gaia", "receiverPointing", "microwaveConversion") +
        row("Ground → grid", "downlinkCapture", "gridHandoff");
    }
    const values = new Map(
      result.stages.map((stage) => [stage.id, stage.outputMW]),
    );
    readings = Array.from(
      table.querySelectorAll("[data-orbit-stage]"),
      (element) => ({
        element,
        power: values.get(element.dataset.orbitStage),
      }),
    );
  }

  function paint() {
    if (panel.hidden || !transfer) return;
    const timestamp = start + days * DAY;
    const factor = sunlightScale(timestamp);
    const instant = new Date(timestamp);
    date.dateTime = instant.toISOString();
    const dateText =
      dayLabel.format(instant) +
      " · " +
      instant.toISOString().slice(11, 16) +
      " UTC";
    date.textContent = dateText;
    time.value = String(days);
    time.setAttribute("aria-valuetext", dateText);
    play.textContent = playing ? "Pause" : days >= endDay ? "Replay" : "Play";
    const x = String((CHART_WIDTH * days) / endDay);
    cursor.setAttribute("x1", x);
    cursor.setAttribute("x2", x);
    for (const { element, power } of readings) {
      const mw = power * factor;
      element.dataset.mw = String(mw);
      element.textContent = mwLabel.format(mw);
    }
    if (!body.hidden) drawOrbitScene(scene, timestamp, transfer.route);
    onPreviewScale(factor);
  }

  function stop() {
    playing = false;
    lastTick = null;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function advance(now) {
    if (!playing || document.hidden || panel.hidden) return;
    if (lastTick === null || now - lastTick >= 64) {
      if (lastTick !== null) {
        const daysPerSecond =
          rate.value === "hour" ? 1 / 24 : Number(rate.value);
        days = Math.min(
          endDay,
          days + ((now - lastTick) * daysPerSecond) / 1000,
        );
      }
      lastTick = now;
      if (days >= endDay) stop();
      paint();
    }
    if (playing) frame = requestAnimationFrame(advance);
  }

  function hidePanel() {
    stop();
    panel.hidden = true;
    open.setAttribute("aria-expanded", "false");
    onPreviewScale(null);
    open.focus({ preventScroll: true });
  }

  function setFold(collapsed) {
    body.hidden = collapsed;
    panel.classList.toggle("orbit-folded", collapsed);
    fold.textContent = collapsed ? "+" : "−";
    const action = (collapsed ? "Expand" : "Minimize") + " orbit window";
    fold.setAttribute("aria-label", action);
    fold.title = action;
    fold.setAttribute("aria-expanded", String(!collapsed));
  }

  open.addEventListener("click", () => {
    if (!panel.hidden) {
      hidePanel();
      return;
    }
    panel.hidden = false;
    setFold(false);
    open.setAttribute("aria-expanded", "true");
    close.focus({ preventScroll: true });
    drawTrace();
    paint();
  });
  close.addEventListener("click", hidePanel);
  fold.addEventListener("click", () => {
    setFold(!body.hidden);
    paint();
  });
  dock.addEventListener("click", () => {
    const right = panel.classList.toggle("orbit-right");
    const side = right ? "left" : "right";
    dock.setAttribute("aria-label", "Move window to the " + side);
    dock.title = "Move window to the " + side;
  });
  panel.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      hidePanel();
    }
  });
  play.addEventListener("click", () => {
    if (playing) stop();
    else {
      if (days >= endDay) days = 0;
      playing = true;
      lastTick = null;
      frame = requestAnimationFrame(advance);
    }
    paint();
  });
  years.addEventListener("change", () => {
    setSpan();
    if (days >= endDay) stop();
    drawTrace();
    paint();
  });
  time.addEventListener("input", () => {
    stop();
    days = Number(time.value);
    paint();
  });
  rate.addEventListener("change", () => {
    lastTick = null;
  });
  document.addEventListener("visibilitychange", () => {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTick = null;
    if (playing && !document.hidden && !panel.hidden)
      frame = requestAnimationFrame(advance);
  });
  new ResizeObserver(() => {
    if (!body.hidden && !panel.hidden) paint();
  }).observe(scene);
  setSpan();
  return {
    update(result, scenarioDefaultMW = result.deliveredMW) {
      defaultGridMW = scenarioDefaultMW;
      const routeChanged = transfer?.route !== result.route;
      transfer = result;
      setTable(result, routeChanged);
      if (!panel.hidden) {
        drawTrace();
        paint();
      }
    },
  };
}
