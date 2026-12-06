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

function drawPulse(ctx, link, phase) {
  const [x, y, cx, cy, ex, ey] = link.points;
  function location(t) {
    const s = 1 - t;
    return [
      s * s * x + 2 * s * t * cx + t * t * ex,
      s * s * y + 2 * s * t * cy + t * t * ey,
    ];
  }
  const t = phase % 1;
  const [dx, dy] = location(t);
  const [tx, ty] = location(Math.max(0, t - 0.036));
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

function paintScene(ctx, sky, state) {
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

  drawBody(ctx, "sun", -12, 307, 165);
  drawBody(ctx, "mercury", 336, 415, 52);
  if (via) drawBody(ctx, "venus", 578, 336, 53);
  drawBody(ctx, "earth", 847, 367, 99);

  for (const link of routeLinks(via))
    drawLink(ctx, link, state.metrics[link.metric] > 0);
  // The ground terminal is a separate detail view at the end of the downlink.
  glow(ctx, 1122, 400, 138, "rgba(40,91,102,.20)", "rgba(16,41,52,0)");
  orbitalArc(ctx, 1122, 403, 130, 72, -0.04, "rgba(118,186,195,.32)");
  for (const [name, station] of Object.entries(stations)) {
    if (name === "relay" && !via) continue;
    drawHardware(ctx, name, station.x, station.y, station.width, {
      active: state.metrics[station.metric] > 0,
      angle: state.controls.angle,
    });
  }
  leader(ctx, [277, 235, 253, 201, 215, 201]);
  label(ctx, "Helios collector", 216, 182, { size: 20 });
  label(ctx, "SOLAR COLLECTION", 216, 197, {
    size: 10,
    mono: true,
    color: "#f1c797",
  });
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
  label(ctx, "Sun", 46, 501, { size: 22 });
  label(ctx, "Mercury", 336, 497, { size: 20, align: "center" });
  if (via) label(ctx, "Venus", 578, 420, { size: 20, align: "center" });
  label(ctx, "Earth", 847, 502, { size: 22, align: "center" });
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

export function createNetworkMap(canvas) {
  const ctx = canvas.getContext("2d");
  const plate = document.createElement("canvas");
  const surface = canvas.parentElement;
  const viewport = document.querySelector("#network-viewport");
  const zoomOut = document.querySelector("#map-out"),
    zoomIn = document.querySelector("#map-in");
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const flow = document.querySelector("#map-flow");
  const flowSteps = [
    ["deploy", "captured", "Collection"],
    ["thermal", "thermaled", "Thermal retention"],
    ["laser", "diverged", "Space link"],
    ["align", "received", "Earth receiver"],
    ["convert", "microwave", "Downlink"],
    ["rectenna", "rectenna", "Rectenna"],
    ["deliver", "delivered", "Grid delivery"],
  ].map(([gate, metric, name]) => {
    const item = document.createElement("li"),
      value = document.createElement("strong"),
      meter = document.createElement("meter");
    const label = document.createElement("span");
    label.textContent = name;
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
      paintScene(brush, sky, state);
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
      const via = state.route === "venus";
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
        const name = card.querySelector("span").textContent;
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
