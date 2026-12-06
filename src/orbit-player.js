import {
  drawOrbitScene,
  mercurySunDistanceAU,
  MERCURY_REFERENCE_AU,
} from "./orbit-scene.js";
import { selectOrbitRoute } from "./orbit-routing.js";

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
    <p id="orbit-link-status" role="status" aria-live="polite" aria-atomic="true"></p>
    <div class="orbit-content">
      <label class="orbit-routing-label" for="orbit-routing">Routing
        <select id="orbit-routing"><option value="manual">Manual · selected architecture</option><option value="auto">Automatic · direct, then Venus</option></select>
      </label>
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
      <details class="orbit-key">
        <summary>What do the MW readings mean?</summary>
        <p>Helios takes in sunlight and sends laser light. The Venus relay receives and sends laser light. Gaia receives laser light and sends microwaves. The ground station receives microwaves and supplies electricity to the grid.</p>
        <p>Automatic routing uses the direct path whenever it is clear. If the Sun blocks that path, both links through Venus must be clear to keep delivering power.</p>
        <p>The graph samples sunlight daily and checks each hour for path changes. It refines the time of each change it finds. The dot and station readings use the selected time.</p>
      </details>
      <p class="orbit-assumptions">Power varies with sunlight at Mercury. A transmitter pauses when the Sun blocks its link. The preview uses the planets’ positions to check each path.</p>
    </div>
  </div>`;

function sunlightScale(timestamp) {
  return (MERCURY_REFERENCE_AU / mercurySunDistanceAU(timestamp)) ** 2;
}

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

function obstructionMessage(choice, automatic) {
  if (choice.availability !== "outage") return "";
  const hops = [];
  if (choice.route === "direct") hops.push("Helios → Gaia");
  const relay =
    choice.route === "venus" || automatic ? choice.relayState : null;
  if (relay?.firstBlocked) hops.push("Helios → Venus relay");
  if (relay?.secondBlocked) hops.push("Venus relay → Gaia");
  return "The Sun blocks " + hops.join(" and ") + ". Grid delivery pauses.";
}

function availabilityAt(start, day, preference) {
  return selectOrbitRoute(start + day * DAY, preference).availability;
}

// Find the first instant where delivery differs from the state at the left
// endpoint, including a switch between two operating routes.
function transitionDay(start, preference, left, right, leftState) {
  while ((right - left) * DAY > 1) {
    const midpoint = (left + right) / 2;
    if (availabilityAt(start, midpoint, preference) === leftState)
      left = midpoint;
    else right = midpoint;
  }
  return right;
}

function forecastTransitions(start, endDay, preference) {
  let previous = availabilityAt(start, 0, preference);
  const transitions = [{ day: 0, availability: previous }];
  for (let hour = 1; hour <= 24 * endDay; hour++) {
    const day = hour / 24;
    const observed = availabilityAt(start, day, preference);
    let left = (hour - 1) / 24;
    while (observed !== previous) {
      left = transitionDay(start, preference, left, day, previous);
      previous = availabilityAt(start, left, preference);
      transitions.push({ day: left, availability: previous });
    }
  }
  return transitions;
}

function segmentAt(transitions, day) {
  // Each segment starts an event. A five-year period has few events.
  return transitions.findLastIndex((segment) => segment.day <= day);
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
    routing = find("routing"),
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
  if (new URLSearchParams(window.location.search).get("routing") === "auto")
    routing.value = "auto";
  const table = panel.querySelector("tbody");
  const line = panel.querySelector(".orbit-line"),
    referenceLine = panel.querySelector(".orbit-default"),
    area = panel.querySelector(".orbit-area");
  const cursor = panel.querySelector(".orbit-cursor");
  const initialDate = playbackStart();
  const start = initialDate.getTime();
  const forecastCache = new Map();
  let forecast;
  let days = 0,
    endDay = 0,
    transfer = null,
    readings = [];
  let playing = false,
    frame = 0,
    lastTick = null;
  let routes = {},
    tableResult,
    chartCeiling = 0,
    previousChart;

  function preferredRoute() {
    return routing.value === "auto" && routes.direct && routes.venus
      ? "auto"
      : transfer.route;
  }

  function setSpan() {
    const end = new Date(start);
    end.setUTCFullYear(end.getUTCFullYear() + Number(years.value));
    // A span starting on leap day ends on the last February day in a non-leap year.
    if (end.getUTCMonth() !== initialDate.getUTCMonth()) end.setUTCDate(0);
    endDay = (end.getTime() - start) / DAY;
    time.max = String(endDay);
    days = Math.min(days, endDay);
  }

  function prepareForecast() {
    const preference = preferredRoute();
    const key = preference + "/" + endDay;
    if (forecast?.key === key) return;
    forecast = forecastCache.get(key);
    if (!forecast) {
      const sunlight = Array.from({ length: endDay + 1 }, (_, i) =>
        sunlightScale(start + i * DAY),
      );
      forecast = {
        key,
        preference,
        sunlight,
        transitions: forecastTransitions(start, endDay, preference),
      };
      forecastCache.set(key, forecast);
      buildChartSamples();
    }
  }

  function buildChartSamples() {
    const { sunlight, transitions } = forecast;
    const samples = sunlight.map((factor, day) => [
      day,
      factor,
      transitions[segmentAt(transitions, day)].availability,
    ]);
    for (let i = 1; i < transitions.length; i++) {
      const { day, availability } = transitions[i];
      const factor = sunlightScale(start + day * DAY);
      samples.push(
        [day, factor, transitions[i - 1].availability],
        [day, factor, availability],
      );
    }
    samples.sort(([a], [b]) => a - b);
    // These expensive date/geometry samples survive both slider drags and
    // route changes. Only their MW values depend on the current settings.
    forecast.samples = samples.map(([day, factor, availability]) => ({
      x: ((CHART_WIDTH * day) / endDay).toFixed(4),
      factor,
      availability,
    }));
    previousChart = null;
  }

  function includeObservedTransition(availability) {
    const transitions = forecast.transitions;
    const i = segmentAt(transitions, days);
    const before = transitions[i];
    if (before.availability === availability) return;
    // A grazing event may fall entirely between consecutive hourly samples.
    // If the current instant reveals one, bracket it with nearby known states.
    const left = Math.max(before.day, Math.floor(days * 24) / 24);
    const right = Math.min(
      transitions[i + 1]?.day ?? endDay,
      Math.ceil(days * 24) / 24,
    );
    const added = [];
    const begin = transitionDay(
      start,
      forecast.preference,
      left,
      days,
      before.availability,
    );
    added.push({ day: begin, availability });
    const after = availabilityAt(start, right, forecast.preference);
    if (after !== availability) {
      const end = transitionDay(
        start,
        forecast.preference,
        days,
        right,
        availability,
      );
      added.push({ day: end, availability: after });
    }
    transitions.splice(i + 1, 0, ...added);
    buildChartSamples();
    drawTrace();
  }

  function drawTrace() {
    if (!transfer) return;
    prepareForecast();
    const current = {
      direct: routes.direct?.result.deliveredMW ?? 0,
      venus: routes.venus?.result.deliveredMW ?? 0,
      outage: 0,
    };
    const defaults = {
      direct: routes.direct?.defaultMW ?? 0,
      venus: routes.venus?.defaultMW ?? 0,
      outage: 0,
    };
    const signature = [
      forecast.key,
      current.direct,
      current.venus,
      defaults.direct,
      defaults.venus,
    ].join("/");
    if (signature === previousChart) return;
    previousChart = signature;
    const currentMW = forecast.samples.map(
      ({ factor, availability }) => factor * current[availability],
    );
    const defaultMW = forecast.samples.map(
      ({ factor, availability }) => factor * defaults[availability],
    );
    const gridMin = Math.min(...currentMW),
      gridMax = Math.max(...currentMW);
    chartCeiling = Math.max(gridMax, ...defaultMW);
    function pathFor(values) {
      return (
        "M" +
        forecast.samples
          .map(({ x }, i) => {
            const fraction = chartCeiling ? values[i] / chartCeiling : 0;
            return (
              x +
              "," +
              (CHART_HEIGHT - 1 - (CHART_HEIGHT - 3) * fraction).toFixed(2)
            );
          })
          .join(" L")
      );
    }
    const currentLine = pathFor(currentMW);
    line.setAttribute("d", currentLine);
    referenceLine.setAttribute("d", pathFor(defaultMW));
    area.setAttribute("d", currentLine + " V31 H0 Z");
    limits.textContent =
      mwLabel.format(gridMin) + "–" + mwLabel.format(gridMax) + " MW";
  }

  function setTable(result, routeChanged) {
    const via = result.route === "venus";
    if (routeChanged) {
      routeName.dataset.route = result.route;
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
    const preference = preferredRoute();
    const choice = selectOrbitRoute(timestamp, preference);
    const { state, route, availability, fallback } = choice;
    const blocked = availability === "outage";
    const activeResult = routes[route].result;
    if (activeResult !== tableResult) {
      setTable(activeResult, routeName.dataset.route !== route);
      tableResult = activeResult;
    }
    includeObservedTransition(availability);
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
    const gridFraction =
      !blocked && chartCeiling
        ? (factor * activeResult.deliveredMW) / chartCeiling
        : 0;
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
      drawOrbitScene(scene, timestamp, route, state).projectedOverlap;
    const blockedMessage = obstructionMessage(choice, preference === "auto");
    const status = blocked
      ? "blocked"
      : fallback
        ? "fallback"
        : overlap
          ? "projection"
          : "clear";
    let message = blockedMessage;
    if (fallback)
      message =
        "The Sun blocks the direct link. Power goes through Venus instead.";
    if (!message && !overlap)
      message =
        preference === "auto"
          ? "The direct link is clear. Power goes straight to Gaia."
          : "The route is clear of the Sun.";
    if (!blocked && overlap) {
      if (message) message += " ";
      message +=
        "The link looks close to the Sun in this flat view. The light passes clear of the Sun in space.";
    }
    linkStatus.dataset.availability = availability;
    linkStatus.dataset.state = status;
    if (linkStatus.textContent !== message) linkStatus.textContent = message;
    onPreviewScale(factor, blockedMessage, route);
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
    onPreviewScale(null, "", null);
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
  routing.addEventListener("change", () => {
    drawTrace();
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
    update(result, scenarioDefaultMW = result.deliveredMW, routeBudgets) {
      transfer = result;
      routes = routeBudgets ?? {
        [result.route]: { result, defaultMW: scenarioDefaultMW },
      };
      tableResult = null;
      if (!panel.hidden) {
        drawTrace();
        paint();
      }
    },
  };
}
