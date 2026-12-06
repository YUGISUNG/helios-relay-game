// NASA/JPL Solar System Dynamics, approximate orbits (Table 1) and sidereal
// rotation periods. Values, units and display assumptions: docs/orbit-playback.md.
const DAY = 86400000;
const EPOCH = Date.UTC(2000, 0, 1, 12);
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;

export const MERCURY_REFERENCE_AU = 0.38709927;

// Element order: a (AU), eccentricity, inclination, mean longitude,
// longitude of perihelion, longitude of ascending node. Angles in degrees.
const planets = [
  {
    name: "Mercury",
    color: "#ccd2da",
    spinDays: 58.6462,
    periodText: "58.6 days",
    elements: [
      MERCURY_REFERENCE_AU,
      0.20563593,
      7.00497902,
      252.2503235,
      77.45779628,
      48.33076593,
    ],
    rates: [
      0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689,
      -0.12534081,
    ],
  },
  {
    name: "Venus",
    color: "#e4b774",
    spinDays: -243.018,
    periodText: "243 days · reverse",
    elements: [
      0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718,
      76.67984255,
    ],
    rates: [
      0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329,
      -0.27769418,
    ],
  },
  {
    name: "Earth",
    color: "#7dcde9",
    spinDays: 0.99726968,
    periodText: "23 h 56 min",
    elements: [
      1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0,
    ],
    rates: [
      0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0,
    ],
  },
];

function orbitAt(planet, days) {
  const centuries = days / 36525;
  const [a, e, inclination, longitude, perihelion, node] = planet.elements.map(
    (initial, index) => initial + planet.rates[index] * centuries,
  );
  const meanAnomaly = ((longitude - perihelion) % 360) * RAD;
  let eccentricAnomaly = meanAnomaly;
  for (let i = 0; i < 5; i++) {
    eccentricAnomaly -=
      (eccentricAnomaly - e * Math.sin(eccentricAnomaly) - meanAnomaly) /
      (1 - e * Math.cos(eccentricAnomaly));
  }
  // Express the projected ellipse as center + cosineAxis*cos(E) + sineAxis*sin(E).
  const w = (perihelion - node) * RAD,
    o = node * RAD;
  const ci = Math.cos(inclination * RAD);
  const pX = Math.cos(w) * Math.cos(o) - Math.sin(w) * Math.sin(o) * ci;
  const pY = Math.cos(w) * Math.sin(o) + Math.sin(w) * Math.cos(o) * ci;
  const qX = -Math.sin(w) * Math.cos(o) - Math.cos(w) * Math.sin(o) * ci;
  const qY = -Math.sin(w) * Math.sin(o) + Math.cos(w) * Math.cos(o) * ci;
  const b = a * Math.sqrt(1 - e * e);
  return {
    centerX: -a * e * pX,
    centerY: -a * e * pY,
    cosX: a * pX,
    cosY: a * pY,
    sinX: b * qX,
    sinY: b * qY,
    angle: eccentricAnomaly,
    distance: a * (1 - e * Math.cos(eccentricAnomaly)),
  };
}

export function mercurySunDistanceAU(timestampMs) {
  return orbitAt(planets[0], (timestampMs - EPOCH) / DAY).distance;
}

function circle(ctx, x, y, radius, fill) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = fill;
  ctx.fill();
}

function renderSpin(ctx, planet, days, x, y, radius) {
  // An enlarged polar dial tracks a relative surface meridian. A marker
  // on the rim makes slow, fast and retrograde rotation distinguishable.
  const angle =
    (-(days % planet.spinDays) / planet.spinDays) * TAU - Math.PI / 2;
  const dotX = x + Math.cos(angle) * radius * 0.76,
    dotY = y + Math.sin(angle) * radius * 0.76;
  const shade = ctx.createLinearGradient(
    x - radius,
    y - radius,
    x + radius,
    y + radius,
  );
  shade.addColorStop(0, planet.color);
  shade.addColorStop(1, "#192635");
  circle(ctx, x, y, radius, shade);
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.81, 0, TAU);
  ctx.strokeStyle = "#a5b6bc6e";
  ctx.lineWidth = 0.7;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(dotX, dotY);
  ctx.strokeStyle = "#e4eded";
  ctx.lineWidth = 1.1;
  ctx.stroke();
  circle(ctx, dotX, dotY, 1.7, "#fffff0");
}

export function drawOrbitScene(canvas, timestampMs, route) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * dpr),
    pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  ctx.fillStyle = "#09121b";
  ctx.fillRect(0, 0, width, height);
  const detailsWidth = Math.min(144, Math.max(112, width * 0.36));
  const divider = width - detailsWidth;
  const cx = divider * 0.5,
    cy = height * 0.52;
  const scale = Math.max(1, Math.min(divider * 0.44, height * 0.43));
  const days = (timestampMs - EPOCH) / DAY;
  const positions = [];
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.15);
  glow.addColorStop(0, "#75492c60");
  glow.addColorStop(0.36, "#28415b48");
  glow.addColorStop(1, "#09121b00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, divider, height);

  for (const planet of planets) {
    const orbit = orbitAt(planet, days);
    // A transformed unit circle gives the exact projected elliptical track.
    // Draw in screen space afterward to retain a consistent stroke width.
    ctx.save();
    ctx.translate(cx + scale * orbit.centerX, cy - scale * orbit.centerY);
    ctx.transform(
      scale * orbit.cosX,
      -scale * orbit.cosY,
      scale * orbit.sinX,
      -scale * orbit.sinY,
      0,
      0,
    );
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, TAU);
    ctx.restore();
    ctx.strokeStyle = planet.color + "72";
    ctx.lineWidth = 1;
    ctx.stroke();
    const c = Math.cos(orbit.angle),
      s = Math.sin(orbit.angle);
    positions.push({
      x: cx + scale * (orbit.centerX + orbit.cosX * c + orbit.sinX * s),
      y: cy - scale * (orbit.centerY + orbit.cosY * c + orbit.sinY * s),
    });
  }
  ctx.beginPath();
  ctx.moveTo(positions[0].x, positions[0].y);
  if (route === "venus") ctx.lineTo(positions[1].x, positions[1].y);
  ctx.lineTo(positions[2].x, positions[2].y);
  ctx.strokeStyle = "#a9ddd1";
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 4]);
  ctx.stroke();
  ctx.setLineDash([]);

  const solarGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 14);
  solarGlow.addColorStop(0, "#ffd789cc");
  solarGlow.addColorStop(1, "#ec914900");
  circle(ctx, cx, cy, 14, solarGlow);
  circle(ctx, cx, cy, 4.6, "#ffdd9a");
  for (const [index, point] of positions.entries()) {
    circle(ctx, point.x, point.y, 4.9, "#0b1721");
    circle(ctx, point.x, point.y, 3.6, planets[index].color);
  }
  ctx.fillStyle = "#25343e";
  ctx.fillRect(divider, 8, 1, height - 16);
  const start = height * 0.1;
  ctx.fillStyle = "#aac0cb";
  ctx.font = "11px 'Segoe UI', sans-serif";
  ctx.fillText("One full rotation", divider + 9, start + 4);
  const row = Math.min(53, (height - start - 9) / 3);
  const yStart = start + (height - start - row * 3) / 2;
  for (const [index, planet] of planets.entries()) {
    const y = yStart + (index + 0.5) * row;
    renderSpin(ctx, planet, days, divider + 21, y, 10);
    ctx.fillStyle = "#e1edf2";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.fillText(planet.name, divider + 38, y - 1);
    ctx.fillStyle = "#b3c1c9";
    ctx.font = "10px 'Segoe UI', sans-serif";
    ctx.fillText(planet.periodText, divider + 38, y + 13);
  }
}
