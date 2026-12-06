import {
  drawOrbitScene,
  orbitRouteLabels,
  solarLinkState,
} from "./orbit-scene.js";

import {
  forecastRoute,
  periodReport,
  sunlightScale,
} from "./route-availability.js";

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
      <button type="button" id="orbit-fold-help" class="help-trigger" data-help="orbitPlayback" data-help-title="Orbit &amp; power" aria-label="About orbit playback" hidden>?</button>
      <button type="button" data-help="orbitFold" data-help-title="Orbit window size" id="orbit-fold" aria-label="Minimize orbit window" aria-expanded="true" aria-controls="orbit-body">−</button>
      <button type="button" id="orbit-close" aria-label="Close orbit window" title="Close orbit window">×</button>
    </div>
  </header>
  <div id="orbit-body">
    <canvas id="orbit-scene" role="img" width="360" height="198" aria-label="Spacecraft orbits and planetary rotation" aria-describedby="orbit-map-key"></canvas>
    <p id="orbit-map-key"><span class="orbit-map-line" aria-hidden="true"></span><span id="orbit-key-text"></span></p>
    <p id="orbit-link-status" role="status" aria-live="polite" aria-atomic="true"></p>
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
          <circle id="orbit-grid-marker" r="2.1"></circle>
        </svg>
        <div class="orbit-legend"><span>Current settings</span><span>Scenario defaults</span></div>
      </div>
      <table class="orbit-power">
        <caption>Power at each stop <span>MW</span></caption>
        <thead><tr><th scope="col">Station</th><th scope="col">Received</th><th scope="col">Sent on</th></tr></thead>
        <tbody></tbody>
      </table>
      <details id="orbit-availability" class="orbit-key">
        <summary>Compare grid delivery over the selected years</summary>
        <p id="orbit-availability-period"></p>
        <table class="orbit-power" id="orbit-availability-table">
          <caption>Estimated grid delivery</caption>
          <thead><tr><th scope="col">Route</th><th scope="col">Average MW</th><th scope="col">Total MWh</th><th scope="col">Longest block</th></tr></thead>
          <tbody></tbody>
        </table>
        <p id="orbit-availability-times"></p>
        <p>Average MW includes the time the Sun blocks a link. Total MWh adds up the electricity delivered throughout the span.</p>
        <p id="orbit-availability-method"></p>
      </details>
      <details class="orbit-key">
        <summary>What do the MW readings mean?</summary>
        <p>Helios takes in sunlight and sends laser light. The Venus relay receives and sends laser light. Gaia receives laser light and sends microwaves. The ground station receives microwaves and supplies electricity to the grid.</p>
        <p>The graph samples sunlight daily and checks each hour for solar blockages. It refines the start and end of any blockage it finds. The dot and station readings use the selected time.</p>
      </details>
      <p class="orbit-assumptions">Power varies with sunlight at Mercury. A transmitter pauses when the Sun blocks its link. The preview uses the planets’ positions to check each path.</p>
    </div>
  </div>`;

function playbackStart() {
  const at = new URLSearchParams(window.location.search).get("at") ?? "";
  // Match and round-trip the UTC components. Date.parse alone accepts February 30.
  const iso = /^(\d{4}-\d\d-\d\dT\d\d:\d\d)(?::(\d\d)(?:\.(\d{1,3}))?)?Z$/.exec(
    at,
  );
  if (iso) {
    const expected =
      iso[1] +
      ":" +
      (iso[2] ?? "00") +
      "." +
      (iso[3] ?? "").padEnd(3, "0") +
      "Z";
    const instant = new Date(expected);
    if (
      instant.getTime() >= Date.UTC(1800, 0, 1) &&
      instant.getTime() <= Date.UTC(2045, 0, 1) &&
      instant.toISOString() === expected
    )
      return instant;
  }
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return today;
}

function routeIsBlocked(state) {
  return state.firstBlocked || state.secondBlocked;
}

function obstructionMessage(route, state) {
  if (!routeIsBlocked(state)) return "";
  let hop = "Helios → Gaia";
  if (route === "venus") {
    if (state.firstBlocked && state.secondBlocked)
      hop = "both Helios → Venus relay and Venus relay → Gaia";
    else
      hop = state.firstBlocked ? "Helios → Venus relay" : "Venus relay → Gaia";
  }
  return "The Sun blocks " + hop + ". Grid delivery pauses.";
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
    limits = find("limits"),
    linkStatus = find("link-status"),
    gridMarker = find("grid-marker");
  const table = panel.querySelector("tbody");
  const line = panel.querySelector(".orbit-line"),
    referenceLine = panel.querySelector(".orbit-default"),
    area = panel.querySelector(".orbit-area");
  const cursor = panel.querySelector(".orbit-cursor");
  const initialDate = playbackStart();
  const start = initialDate.getTime();
  const forecastCache = new Map();
  let forecast, routePowers;
  const availabilityPanel = find("availability");
  const availabilityRows = find("availability-table").tBodies[0];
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
    if (end.getUTCMonth() !== initialDate.getUTCMonth()) end.setUTCDate(0);
    endDay = (end.getTime() - start) / DAY;
    time.max = String(endDay);
    days = Math.min(days, endDay);
  }

  function forecastFor(route) {
    const key = route + "/" + endDay;
    if (!forecastCache.has(key))
      forecastCache.set(key, forecastRoute(start, endDay, route));
    return forecastCache.get(key);
  }

  function prepareForecast() {
    const selected = forecastFor(transfer.route);
    if (forecast === selected) return;
    forecast = selected;
    buildChartShape();
  }

  function availability() {
    if (!routePowers) return null;
    const forecasts = {
      direct: forecastFor("direct"),
      venus: forecastFor("venus"),
    };
    return periodReport(start, endDay, forecasts, routePowers);
  }

  function renderAvailability() {
    if (!availabilityPanel.open || panel.hidden) return;
    const report = availability();
    if (!report) return;
    const utc = (value) => value.slice(0, 16).replace("T", " ");
    find("availability-period").textContent =
      utc(report.startUTC) + " to " + utc(report.endUTC) + " UTC";
    const events = [];
    availabilityRows.replaceChildren();
    for (const [route, values] of Object.entries(report.routes)) {
      const label = route === "direct" ? "Direct" : "Via Venus";
      const gap = values.longestSolarBlockage;
      const tr = availabilityRows.insertRow();
      tr.dataset.route = route;
      const th = document.createElement("th");
      th.scope = "row";
      th.textContent = label;
      tr.append(th);
      tr.insertCell().textContent = mwLabel.format(values.averageGridMW);
      tr.insertCell().textContent = mwLabel.format(values.totalMWh);
      tr.insertCell().textContent = gap.startUTC
        ? mwLabel.format(gap.durationHours) + " h"
        : "None";
      if (gap.startUTC)
        events.push(
          label +
            " longest blockage within this span ran from " +
            utc(gap.startUTC) +
            " to " +
            utc(gap.endUTC) +
            " UTC.",
        );
    }
    find("availability-times").textContent = events.join(" ");
    find("availability-method").textContent =
      report.method + " " + report.assumptions;
  }

  function buildChartShape() {
    const { sunlight, outages } = forecast;
    const samples = sunlight.map((factor, day) => [
      day,
      outages.some(([begin, end]) => day >= begin && day <= end) ? 0 : factor,
    ]);
    for (const [begin, end] of outages) {
      if (begin > 0)
        samples.push([begin, sunlightScale(start + begin * DAY)], [begin, 0]);
      if (end < endDay)
        samples.push([end, 0], [end, sunlightScale(start + end * DAY)]);
    }
    samples.sort(([a], [b]) => a - b);
    const factors = samples.map(([, factor]) => factor);
    minimum = Math.min(...factors);
    maximum = Math.max(...factors);
    chartShape =
      "M" +
      samples
        .map(([day, factor]) => {
          const x = (CHART_WIDTH * day) / endDay;
          const y =
            CHART_HEIGHT - 1 - ((CHART_HEIGHT - 3) * factor) / (maximum || 1);
          return x.toFixed(4) + "," + y.toFixed(2);
        })
        .join(" L");
    delete line.dataset.flat;
    delete referenceLine.dataset.flat;
    area.setAttribute("d", chartShape + " V31 H0 Z");
  }

  function drawTrace() {
    if (!transfer) return;
    prepareForecast();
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

  function setTable(result, layoutChanged) {
    const via = result.route === "venus";
    if (layoutChanged) {
      const count = result.collector.collectorCount ?? 1;
      const labels = orbitRouteLabels(result.route, count);
      routeName.textContent = labels.route;
      scene.setAttribute("aria-label", labels.description);
      find("key-text").textContent =
        count > 1
          ? "Sample collectors on an enlarged orbit. The link carries their combined modeled power."
          : "Laser link between spacecraft. Local orbits are enlarged.";
      table.innerHTML =
        row(
          count > 1 ? "Helios swarm" : "Helios",
          "collectionGap",
          "mercuryLaser",
        ) +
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
        // The Sun powers Helios even when its transmitter has to pause.
        hop:
          element.dataset.orbitStage === "collectionGap"
            ? 0
            : ["mercuryLaser", "venusCapture"].includes(
                  element.dataset.orbitStage,
                )
              ? 1
              : 2,
      }),
    );
  }

  function paint() {
    if (panel.hidden || !transfer) return;
    const timestamp = start + days * DAY;
    const factor = sunlightScale(timestamp);
    const state = solarLinkState(timestamp, transfer.route);
    const blocked = routeIsBlocked(state);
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
    const ceiling = Math.max(defaultGridMW, transfer.deliveredMW) * maximum;
    const gridFraction =
      !blocked && ceiling ? (factor * transfer.deliveredMW) / ceiling : 0;
    gridMarker.setAttribute("cx", x);
    gridMarker.setAttribute(
      "cy",
      String(CHART_HEIGHT - 1 - (CHART_HEIGHT - 3) * gridFraction),
    );
    for (const { element, power, hop } of readings) {
      const paused =
        (hop >= 1 && state.firstBlocked) || (hop >= 2 && state.secondBlocked);
      const mw = paused ? 0 : power * factor;
      element.dataset.mw = String(mw);
      element.textContent = mwLabel.format(mw);
    }
    const overlap =
      !body.hidden &&
      drawOrbitScene(
        scene,
        timestamp,
        transfer.route,
        state,
        transfer.collector.collectorCount,
      ).projectedOverlap;
    const blockedMessage = obstructionMessage(transfer.route, state);
    const status = blocked ? "blocked" : overlap ? "projection" : "clear";
    const message =
      blockedMessage ||
      (overlap
        ? "The link looks close to the Sun in this flat view. The light passes clear of the Sun in space."
        : "The route is clear of the Sun.");
    if (linkStatus.textContent !== message) {
      linkStatus.dataset.state = status;
      linkStatus.textContent = message;
    }
    onPreviewScale(factor, blockedMessage);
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
    onPreviewScale(null, "");
    open.focus({ preventScroll: true });
  }

  function setFold(collapsed) {
    body.hidden = collapsed;
    panel.classList.toggle("orbit-folded", collapsed);
    fold.textContent = collapsed ? "+" : "−";
    const action = (collapsed ? "Expand" : "Minimize") + " orbit window";
    fold.setAttribute("aria-label", action);
    find("fold-help").hidden = !collapsed;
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
    renderAvailability();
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
  availabilityPanel.addEventListener("toggle", renderAvailability);
  years.addEventListener("change", () => {
    setSpan();
    if (days >= endDay) stop();
    drawTrace();
    renderAvailability();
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
    currentTimestamp: () => start + days * DAY,
    availability,
    update(result, scenarioDefaultMW = result.deliveredMW, comparisonPowers) {
      routePowers = comparisonPowers;
      defaultGridMW = scenarioDefaultMW;
      const layoutChanged =
        transfer?.route !== result.route ||
        transfer?.collector.collectorCount !== result.collector.collectorCount;
      transfer = result;
      setTable(result, layoutChanged);
      if (!panel.hidden) {
        drawTrace();
        renderAvailability();
        paint();
      }
    },
  };
}
