import { drawBody, whenBodiesReady } from "./network-bodies.js";
import { drawHardware } from "./network-hardware.js";

const WIDTH = 1280,
  HEIGHT = 590;
const stations = {
  collector: { x: 304, y: 272, width: 231, gate: "deploy", metric: "captured" },
  relay: { x: 575, y: 171, width: 145, gate: "laser", metric: "relayOut" },
  receiver: { x: 857, y: 178, width: 171, gate: "align", metric: "received" },
  ground: { x: 1121, y: 402, width: 245, gate: "deliver", metric: "delivered" },
};

const bodies = [
  {
    id: "sun",
    name: "Sun",
    x: -12,
    y: 307,
    radius: 165,
    labelX: 46,
    labelY: 501,
  },
  {
    id: "mercury",
    name: "Mercury",
    x: 336,
    y: 415,
    radius: 52,
    labelX: 336,
    labelY: 497,
  },
  {
    id: "venus",
    name: "Venus",
    x: 578,
    y: 336,
    radius: 53,
    labelX: 578,
    labelY: 420,
  },
  {
    id: "earth",
    name: "Earth",
    x: 847,
    y: 367,
    radius: 99,
    labelX: 847,
    labelY: 502,
  },
];

// Quadratic curves anchor each schematic link to the illustrated hardware.
const links = {
  sunlight: {
    points: [151, 299, 205, 280, 277, 273],
    metric: "captured",
    tint: "#ffd087",
  },
  direct: {
    points: [331, 267, 570, 142, 831, 177],
    metric: "laserOut",
    tint: "#8de0dc",
  },
  outbound: {
    points: [331, 267, 448, 182, 558, 175],
    metric: "laserOut",
    tint: "#8de0dc",
  },
  inbound: {
    points: [600, 171, 735, 150, 831, 177],
    metric: "relayOut",
    tint: "#8de0dc",
  },
  downlink: {
    points: [888, 184, 1058, 197, 1124, 384],
    metric: "microwave",
    tint: "#8de0dc",
  },
};

function routeLinks(viaVenus) {
  return viaVenus
    ? [links.sunlight, links.outbound, links.inbound, links.downlink]
    : [links.sunlight, links.direct, links.downlink];
}

function glow(ctx, x, y, radius, core, edge) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, core);
  g.addColorStop(1, edge);
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function makeSky() {
  const sky = document.createElement("canvas");
  sky.width = WIDTH;
  sky.height = HEIGHT;
  const ctx = sky.getContext("2d");
  let seed = 37824;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  // Overlapping scales of smooth noise give the dust lane broad clouds and dark rifts.
  const grid = Float32Array.from({ length: 65536 }, random);
  const sample = (x, y) => grid[((y & 255) << 8) + (x & 255)];
  function noise(x, y) {
    const ix = Math.floor(x),
      iy = Math.floor(y);
    const fx = x - ix,
      fy = y - iy;
    const u = fx * fx * (3 - 2 * fx),
      v = fy * fy * (3 - 2 * fy);
    const a = sample(ix, iy) * (1 - u) + sample(ix + 1, iy) * u;
    const b = sample(ix, iy + 1) * (1 - u) + sample(ix + 1, iy + 1) * u;
    return a * (1 - v) + b * v;
  }
  const image = ctx.createImageData(WIDTH, HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const sx = x * 0.013,
        sy = y * 0.016;
      const drift = noise(sx * 0.18 + 7, sy * 0.18 + 13);
      const clouds =
        noise(sx * 0.45, sy * 0.45) * 0.45 +
        noise(sx, sy) * 0.31 +
        noise(2 * sx, 2 * sy) * 0.16 +
        noise(5 * sx, 5 * sy) * 0.08;
      const separation = (y - 460 + 0.34 * x + 100 * (drift - 0.5)) / 103;
      const band = Math.exp(-separation * separation * 0.65);
      const rift = 1 - 0.77 * Math.exp(-Math.pow((separation + 0.09) * 6, 2));
      const dust = Math.pow(Math.max(0, clouds - 0.22), 1.8) * band * rift;
      const warmth = Math.max(0, 1 - x / 430);
      const i = 4 * (y * WIDTH + x);
      image.data[i] = 5 + 93 * dust + 12 * warmth;
      image.data[i + 1] = 10 + 100 * dust + 2 * warmth;
      image.data[i + 2] = 19 + 136 * dust - 3 * warmth;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  const stars = ["#bfcee2", "#cadcf5", "#f5d7a9", "#c7c6e0"];
  for (let i = 0; i < 2550; i++) {
    const x = random() * WIDTH;
    const y =
      i < 1620
        ? random() * HEIGHT
        : 457 - 0.34 * x + (random() + random() + random() - 1.5) * 135;
    const luminosity = random() ** 3;
    const radius = 0.22 + luminosity * 0.81;
    ctx.globalAlpha = 0.19 + luminosity * 0.58;
    ctx.fillStyle = stars[Math.floor(random() * stars.length)];
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    if (luminosity > 0.988) {
      ctx.globalAlpha = 0.25;
      glow(ctx, x, y, 4.5, "#a9d2f9", "transparent");
    }
  }
  ctx.globalAlpha = 1;
  return sky;
}

function orbitalArc(ctx, x, y, rx, ry, angle, color) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.stroke();
}

function label(
  ctx,
  text,
  x,
  y,
  { color = "#f2f2ed", size = 18, mono = false, align = "left" } = {},
) {
  ctx.save();
  ctx.textAlign = align;
  ctx.font = mono
    ? `500 ${size}px ui-monospace, Consolas, monospace`
    : `600 ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.shadowColor = "#030710";
  ctx.shadowBlur = 5;
  ctx.strokeStyle = "rgba(3,7,14,.83)";
  ctx.lineWidth = 3;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function leader(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2)
    ctx.lineTo(points[i], points[i + 1]);
  ctx.lineWidth = 0.85;
  ctx.strokeStyle = "rgba(191,215,223,.66)";
  ctx.stroke();
}

function drawLink(ctx, link, active) {
  const [x, y, cx, cy, ex, ey] = link.points;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(cx, cy, ex, ey);
  ctx.lineWidth = active ? 1.9 : 1.5;
  ctx.strokeStyle = active ? link.tint : "#97acb7";
  ctx.globalAlpha = active ? 0.94 : 0.78;
  if (active) {
    ctx.shadowColor = link.tint;
    ctx.shadowBlur = 5;
  } else ctx.setLineDash([5, 6]);
  ctx.stroke();
  ctx.restore();
}

function pointOnLink(link, t) {
  const [x, y, cx, cy, ex, ey] = link.points;
  const s = 1 - t;
  return [
    s * s * x + 2 * s * t * cx + t * t * ex,
    s * s * y + 2 * s * t * cy + t * t * ey,
  ];
}

function drawPulse(ctx, link, phase) {
  const t = phase % 1;
  const [dx, dy] = pointOnLink(link, t);
  const [tx, ty] = pointOnLink(link, Math.max(0, t - 0.036));
  ctx.save();
  ctx.strokeStyle = link.tint;
  ctx.lineWidth = 2.5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(tx, ty);
  ctx.lineTo(dx, dy);
  ctx.stroke();
  ctx.shadowColor = link.tint;
  ctx.shadowBlur = 7;
  ctx.fillStyle = "#f6fff6";
  ctx.beginPath();
  ctx.arc(dx, dy, 2.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A few distinct silhouettes represent the configured fleet at every zoom level.
const collectorSample = [
  [0, 0, 98],
  [-69, -22, 71],
  [67, -29, 70],
  [-51, 31, 69],
  [67, 26, 61],
];

function paintScene(ctx, sky, state, collectorCount) {
  const via = state.route === "venus";
  ctx.drawImage(sky, 0, 0);
  glow(ctx, -6, 319, 339, "rgba(251,120,32,.36)", "rgba(109,52,18,0)");
  orbitalArc(ctx, -52, 307, 408, 164, -0.1, "rgba(233,183,115,.30)");
  if (via) orbitalArc(ctx, -45, 319, 640, 221, -0.12, "rgba(232,193,151,.24)");
  orbitalArc(ctx, -66, 368, 925, 266, -0.13, "rgba(154,183,213,.28)");

  // Local orbital tracks distinguish spacecraft from their host planets.
  orbitalArc(ctx, 314, 370, 89, 48, -0.84, "rgba(177,195,205,.20)");
  if (via) orbitalArc(ctx, 573, 307, 80, 47, -1.02, "rgba(200,179,150,.21)");
  orbitalArc(ctx, 845, 327, 144, 80, -1.21, "rgba(137,191,224,.22)");

  const visibleBodies = bodies.filter((body) => body.id !== "venus" || via);
  for (const { id, x, y, radius } of visibleBodies)
    drawBody(ctx, id, x, y, radius);

  for (const link of routeLinks(via))
    drawLink(ctx, link, state.metrics[link.metric] > 0);
  // The ground terminal is a separate detail view at the end of the downlink.
  glow(ctx, 1122, 400, 138, "rgba(40,91,102,.20)", "rgba(16,41,52,0)");
  orbitalArc(ctx, 1122, 403, 130, 72, -0.04, "rgba(118,186,195,.32)");
  for (const [name, station] of Object.entries(stations)) {
    if (name === "relay" && !via) continue;
    const appearance = {
      active: state.metrics[station.metric] > 0,
      angle: state.controls.angle,
    };
    if (name === "collector" && collectorCount > 1) {
      for (const [dx, dy, size] of collectorSample.slice(0, collectorCount))
        drawHardware(
          ctx,
          name,
          station.x + dx,
          station.y + dy,
          size,
          appearance,
        );
    } else {
      drawHardware(ctx, name, station.x, station.y, station.width, appearance);
    }
  }
  leader(ctx, [277, 235, 253, 201, 215, 201]);
  const swarm = collectorCount > 1;
  label(ctx, swarm ? "Helios swarm" : "Helios collector", 216, 182, {
    size: 20,
  });
  label(
    ctx,
    swarm
      ? collectorCount.toLocaleString("en-US") + " COLLECTORS"
      : "SOLAR COLLECTION",
    216,
    197,
    {
      size: 10,
      mono: true,
      color: "#f1c797",
    },
  );
  if (via) {
    leader(ctx, [571, 140, 554, 108, 522, 108]);
    label(ctx, "Venus relay", 522, 91, { size: 20 });
    label(ctx, "RETRANSMISSION", 522, 105, {
      size: 10,
      mono: true,
      color: "#cbd8dd",
    });
  }
  leader(ctx, [850, 131, 830, 99, 792, 99]);
  label(ctx, "Gaia receiver", 792, 80, { size: 20 });
  label(ctx, "EARTH ORBIT", 792, 95, {
    size: 10,
    mono: true,
    color: "#a8d9e7",
  });
  leader(ctx, [1165, 445, 1186, 477, 1215, 477]);
  label(ctx, "Rectenna field", 1122, 503, { size: 20, align: "center" });
  label(ctx, "GROUND / GRID TIE", 1122, 522, {
    size: 11,
    mono: true,
    align: "center",
    color: "#afd7cb",
  });
  for (const body of visibleBodies)
    label(ctx, body.name, body.labelX, body.labelY, {
      size: body.id === "sun" || body.id === "earth" ? 22 : 20,
      align: body.id === "sun" ? "left" : "center",
    });
  label(ctx, "MICROWAVE DOWNLINK", 1092, 248, {
    size: 11,
    mono: true,
    color: "#afc9d0",
    align: "center",
  });
  if (!via)
    label(ctx, "DIRECT OPTICAL LINK", 578, 162, {
      size: 12,
      mono: true,
      color: "#adc8d0",
      align: "center",
    });

  // The corner ticks bound the schematic on large displays and in exported views.
  ctx.strokeStyle = "rgba(169,185,201,.4)";
  ctx.lineWidth = 0.8;
  for (const [x, y, dx, dy] of [
    [21, 22, 1, 1],
    [1259, 22, -1, 1],
    [21, 568, 1, -1],
    [1259, 568, -1, -1],
  ]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * 11, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * 11);
    ctx.stroke();
  }
}

// Position focusable DOM targets in the same coordinate system as the artwork.
// Percentages follow both canvas dimensions when the user zooms or resizes.
function addMapHelp(surface) {
  const routeTargets = [];
  function target(key, name, x, y, width, height, route) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "map-hotspot";
    button.dataset.help = key;
    button.setAttribute("aria-label", "About " + name);
    button.style.left = (100 * x) / WIDTH + "%";
    button.style.top = (100 * y) / HEIGHT + "%";
    button.style.width = (100 * width) / WIDTH + "%";
    button.style.height = (100 * height) / HEIGHT + "%";
    surface.append(button);
    if (route) routeTargets.push({ button, route });
  }
  for (const body of bodies) {
    const left = Math.max(0, body.x - body.radius);
    const top = body.y - body.radius;
    target(
      body.id,
      body.id === "sun" ? "the Sun" : body.name,
      left,
      top,
      body.x + body.radius - left,
      body.labelY + 5 - top,
      body.id === "venus" ? "venus" : null,
    );
  }
  // Use the exposed section between icons for each transfer. The downlink
  // and direct link also have printed captions next to their curves.
  const transferTargets = [
    [links.sunlight, "sunlight", "incoming sunlight", 0.15, 43, 38, null],
    [
      links.direct,
      "optical",
      "the direct optical link",
      0.5,
      160,
      66,
      "direct",
    ],
    [
      links.outbound,
      "optical",
      "the Mercury to Venus optical link",
      0.58,
      86,
      40,
      "venus",
    ],
    [
      links.inbound,
      "optical",
      "the Venus to Earth optical link",
      0.52,
      96,
      40,
      "venus",
    ],
    [links.downlink, "downlink", "the microwave downlink", 0.54, 167, 52, null],
  ];
  for (const [link, key, name, t, width, height, route] of transferTargets) {
    const [x, y] = pointOnLink(link, t);
    const left = link === links.downlink ? x - 30 : x - width / 2;
    target(key, name, left, y - height / 2, width, height, route);
  }
  // Include the station name above or below each vehicle in its hit area.
  for (const [id, name, top, bottom] of [
    ["collector", "the Helios collector", 161, 322],
    ["relay", "the Venus relay", 70, 232],
    ["receiver", "the Gaia receiver", 58, 255],
    ["ground", "the ground rectenna field", 335, 530],
  ]) {
    const station = stations[id];
    target(
      id,
      name,
      station.x - station.width / 2,
      top,
      station.width,
      bottom - top,
      id === "relay" ? "venus" : null,
    );
  }
  return routeTargets;
}

export function createNetworkMap(canvas) {
  const ctx = canvas.getContext("2d");
  const plate = document.createElement("canvas");
  const surface = canvas.parentElement;
  const routeHelpTargets = addMapHelp(surface);
  const collectorButton = surface.querySelector(
    '.map-hotspot[data-help="collector"]',
  );
  const venusGuideStep = document.getElementById("guide-venus");
  const viewport = document.querySelector("#network-viewport");
  const zoomOut = document.querySelector("#map-out"),
    zoomIn = document.querySelector("#map-in");
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const flow = document.querySelector("#map-flow");
  const flowSteps = [
    ["deploy", "captured", "Collection", "captured"],
    ["thermal", "thermaled", "Thermal retention", "thermalRetention"],
    ["laser", "diverged", "Space link", "spaceCapture"],
    ["align", "received", "Earth receiver", "received"],
    ["convert", "microwave", "Downlink", "microwave"],
    ["rectenna", "rectenna", "Rectenna", "rectenna"],
    ["deliver", "delivered", "Grid delivery", "delivered"],
  ].map(([gate, metric, name, help]) => {
    const item = document.createElement("li"),
      value = document.createElement("strong"),
      meter = document.createElement("meter");
    const label = document.createElement("span");
    label.textContent = name;
    label.dataset.help = help;
    label.tabIndex = 0;
    meter.setAttribute("aria-label", name + " share of incident power");
    item.append(label, meter, value);
    flow.append(item);
    return { gate, metric, value, meter };
  });
  const cards = [...document.querySelectorAll("[data-station]")];
  let sky,
    state,
    dirty = true,
    visible = true,
    onScreen = true;
  let collectorCount = 1;
  let zoom = 1,
    frame = 0,
    previous = 0,
    activeLinks = [];

  function draw(now) {
    if (!state || !visible || !canvas.clientWidth) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(canvas.clientWidth * dpr),
      h = Math.round(canvas.clientHeight * dpr);
    if (
      canvas.width !== w ||
      canvas.height !== h ||
      plate.width !== w ||
      plate.height !== h
    ) {
      canvas.width = plate.width = w;
      canvas.height = plate.height = h;
      dirty = true;
    }
    if (dirty) {
      if (!sky) sky = makeSky();
      const brush = plate.getContext("2d");
      brush.setTransform(w / WIDTH, 0, 0, h / HEIGHT, 0, 0);
      paintScene(brush, sky, state, collectorCount);
      dirty = false;
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(plate, 0, 0);
    ctx.setTransform(w / WIDTH, 0, 0, h / HEIGHT, 0, 0);
    if (!media.matches)
      activeLinks.forEach((link, index) =>
        drawPulse(ctx, link, now / 3600 + index * 0.21),
      );
  }
  function animate(now) {
    frame = 0;
    if (!visible || document.hidden || !onScreen) return;
    if (dirty || now - previous >= 40) {
      draw(now);
      previous = now;
    }
    if (activeLinks.length && !media.matches)
      frame = requestAnimationFrame(animate);
  }
  function refresh() {
    dirty = true;
    if (!frame && visible && !document.hidden && onScreen)
      frame = requestAnimationFrame(animate);
  }
  function layout() {
    const base = Math.max(850, viewport.clientWidth);
    surface.style.setProperty("--map-width", Math.round(base * zoom) + "px");
    viewport.style.maxHeight = Math.ceil((base * HEIGHT) / WIDTH) + "px";
    document.querySelector("#map-scale").textContent =
      Math.round(zoom * 100) + "%";
    zoomOut.disabled = zoom <= 1;
    zoomIn.disabled = zoom >= 2;
    refresh();
  }
  function scrollToPoint(x, y, behavior) {
    viewport.scrollTo({
      left: (surface.clientWidth * x) / WIDTH - viewport.clientWidth / 2,
      top: (surface.clientHeight * y) / HEIGHT - viewport.clientHeight / 2,
      behavior,
    });
  }
  function changeZoom(level, x, y, behavior = "instant") {
    zoom = Math.max(1, Math.min(2, level));
    layout();
    scrollToPoint(x, y, behavior);
  }
  function nudge(amount) {
    const x =
      ((viewport.scrollLeft + viewport.clientWidth / 2) * WIDTH) /
      surface.clientWidth;
    const y =
      ((viewport.scrollTop + viewport.clientHeight / 2) * HEIGHT) /
      surface.clientHeight;
    changeZoom(zoom + amount, x, y);
  }
  zoomOut.addEventListener("click", () => nudge(-0.25));
  zoomIn.addEventListener("click", () => nudge(0.25));
  for (const card of cards)
    card.addEventListener("click", () => {
      const station = stations[card.dataset.station];
      changeZoom(
        Math.max(zoom, 1.5),
        station.x,
        station.y,
        media.matches ? "instant" : "smooth",
      );
    });
  new ResizeObserver(layout).observe(viewport, { box: "border-box" });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (onScreen) refresh();
  }).observe(viewport);
  media.addEventListener("change", refresh);
  document.addEventListener("visibilitychange", refresh);
  whenBodiesReady().then(refresh);
  layout();

  return {
    update(next, result, formatPower) {
      state = next;
      collectorCount = result.collector.collectorCount ?? 1;
      const formattedCount = collectorCount.toLocaleString("en-US");
      const swarm = collectorCount > 1;
      collectorButton.setAttribute(
        "aria-label",
        swarm
          ? "About the Helios swarm of " +
              formattedCount +
              " collector satellites"
          : "About the Helios collector",
      );
      const via = state.route === "venus";
      venusGuideStep.hidden = !via;
      for (const { button, route } of routeHelpTargets)
        button.hidden = route !== state.route;
      activeLinks = routeLinks(via).filter(
        (link) => state.metrics[link.metric] > 0,
      );
      document.querySelector("#map-architecture").textContent = via
        ? "Transfer via Venus"
        : "Direct transfer";
      const description = [
        via
          ? "Mercury collector to Venus relay to Earth receiver and ground."
          : "Mercury collector directly to Earth receiver and ground.",
      ];
      if (swarm)
        description.push(
          "Representative icons show " +
            formattedCount +
            " Mercury collectors. The readings combine their power.",
        );
      for (const card of cards) {
        const id = card.dataset.station,
          station = stations[id];
        card.hidden = id === "relay" && !via;
        if (card.hidden) continue;
        const live = state.completed.has(station.gate);
        const power = state.metrics[station.metric];
        const reading = live ? formatPower(power ?? 0) : "Standby";
        card.dataset.live = String(power > 0);
        card.querySelector("strong").textContent = reading;
        const stationLabel = card.querySelector("span");
        if (id === "collector") {
          stationLabel.textContent = swarm
            ? "Helios swarm · " + formattedCount
            : "Helios collector";
          card.dataset.helpTitle = stationLabel.textContent;
        }
        const name = stationLabel.textContent;
        card.setAttribute("aria-label", `Inspect ${name}, ${reading}`);
        description.push(`${name}: ${reading}.`);
      }
      for (const { gate, metric, value, meter } of flowSteps) {
        const power = state.metrics[metric];
        value.textContent = state.completed.has(gate)
          ? formatPower(power)
          : "Standby";
        meter.value =
          result.incidentSolarMW > 0
            ? Math.min(1, power / result.incidentSolarMW)
            : 0;
      }
      document.querySelector("#map-description").textContent =
        description.join(" ");
      refresh();
    },
    setVisible(value) {
      visible = value;
      if (value) layout();
    },
    reset() {
      changeZoom(1, 0, 0);
    },
  };
}
