// NASA/JPL Solar System Dynamics, approximate orbits (Table 1) and sidereal
// rotation periods. Values, units and display assumptions: docs/orbit-playback.md.
const DAY = 86400000;
const EPOCH = Date.UTC(2000, 0, 1, 12);
const RAD = Math.PI / 180;
const TAU = Math.PI * 2;
// IAU 2015 Resolution B3, nominal solar radius; IAU 2012 B2, exact AU.
// https://www.iau.org/static/resolutions/IAU2015_English.pdf#page=7
const SUN_RADIUS_AU = 695_700 / 149_597_870.7;
const SUN_DISK_PX = 4.3;
const SUN_HALO_CLEARANCE_PX = 9;
const ROUTE_WIDTH_PX = 1.4;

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
  const ci = Math.cos(inclination * RAD),
    si = Math.sin(inclination * RAD);
  const pX = Math.cos(w) * Math.cos(o) - Math.sin(w) * Math.sin(o) * ci;
  const pY = Math.cos(w) * Math.sin(o) + Math.sin(w) * Math.cos(o) * ci;
  const qX = -Math.sin(w) * Math.cos(o) - Math.cos(w) * Math.sin(o) * ci;
  const qY = -Math.sin(w) * Math.sin(o) + Math.cos(w) * Math.cos(o) * ci;
  const pZ = Math.sin(w) * si,
    qZ = Math.cos(w) * si;
  const b = a * Math.sqrt(1 - e * e);
  const xOrbital = a * (Math.cos(eccentricAnomaly) - e);
  const yOrbital = b * Math.sin(eccentricAnomaly);
  return {
    centerX: -a * e * pX,
    centerY: -a * e * pY,
    cosX: a * pX,
    cosY: a * pY,
    sinX: b * qX,
    sinY: b * qY,
    // Heliocentric ecliptic position (AU), including inclination out of the map plane.
    x: pX * xOrbital + qX * yOrbital,
    y: pY * xOrbital + qY * yOrbital,
    z: pZ * xOrbital + qZ * yOrbital,
    distance: a * (1 - e * Math.cos(eccentricAnomaly)),
  };
}

export function mercurySunDistanceAU(timestampMs) {
  return orbitAt(planets[0], (timestampMs - EPOCH) / DAY).distance;
}

function squaredSolarClearance(a, b) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z;
  const lengthSquared = dx * dx + dy * dy + dz * dz;
  // Restrict the nearest point to the segment between the host planets.
  const t = Math.max(
    0,
    Math.min(1, -(a.x * dx + a.y * dy + a.z * dz) / lengthSquared),
  );
  const x = a.x + t * dx,
    y = a.y + t * dy,
    z = a.z + t * dz;
  return x * x + y * y + z * z - SUN_RADIUS_AU * SUN_RADIUS_AU;
}

// A signed margin lets the forecast find grazing events between samples using
// exactly the same segment-to-Sun test as the live spacecraft view.
export function solarLinkMargins(timestampMs, route) {
  const days = (timestampMs - EPOCH) / DAY;
  const mercury = orbitAt(planets[0], days),
    earth = orbitAt(planets[2], days);
  if (route !== "venus") return [squaredSolarClearance(mercury, earth)];
  const venus = orbitAt(planets[1], days);
  return [
    squaredSolarClearance(mercury, venus),
    squaredSolarClearance(venus, earth),
  ];
}

export function solarLinkState(timestampMs, route) {
  const [first, second = Infinity] = solarLinkMargins(timestampMs, route);
  return { firstBlocked: first <= 0, secondBlocked: second <= 0 };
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

// Local tracks and their relative phases are illustrative. Radii are screen
// pixels so a spacecraft remains visible even on the smallest map.
const missions = [
  {
    id: "helios",
    label: "Helios",
    color: "#ffcb77",
    period: 2.4,
    phase: 25,
    tilt: -32,
    radius: 18,
  },
  {
    id: "venus",
    label: "Venus relay",
    color: "#dab5f4",
    period: 1.5,
    phase: 150,
    tilt: 28,
    radius: 19,
  },
  {
    id: "gaia",
    label: "Gaia",
    color: "#82dece",
    period: 0.8,
    phase: 260,
    tilt: -18,
    radius: 21,
  },
];

function pointOnTrack(track, phase) {
  const u = track.rx * Math.cos(phase),
    v = track.ry * Math.sin(phase);
  return {
    x: track.cx + u * Math.cos(track.tilt) - v * Math.sin(track.tilt),
    y: track.cy + u * Math.sin(track.tilt) + v * Math.cos(track.tilt),
  };
}

export function orbitSceneGeometry(width, height, timestampMs, route) {
  const detailsWidth = Math.min(145, Math.max(115, width * 0.355));
  const divider = width - detailsWidth;
  const cx = divider / 2,
    cy = height / 2;
  // The outer ellipse reaches 1.02 AU. Reserve the full local track, outboard
  // solar panels and their outline on every side of the heliocentric view.
  const scale = Math.max(1, (Math.min(cx, cy) - 31) / 1.02);
  const days = (timestampMs - EPOCH) / DAY;
  const bodies = planets.map((planet) => {
    const orbit = orbitAt(planet, days);
    return {
      name: planet.name,
      orbit,
      x: cx + scale * orbit.x,
      y: cy - scale * orbit.y,
    };
  });

  const spacecraft = [];
  for (const [index, body] of bodies.entries()) {
    const craft = missions[index];
    if (craft.id === "venus" && route !== "venus") continue;
    const rx = craft.radius,
      ry = rx * 0.73,
      tilt = RAD * craft.tilt;
    // Use the fractional day, independently of the host planet's rotation.
    const phase =
      RAD * craft.phase - TAU * ((days % craft.period) / craft.period);
    const track = { cx: body.x, cy: body.y, rx, ry, tilt };
    spacecraft.push({
      ...craft,
      host: body.name,
      orbitalPhase: phase,
      track,
      ...pointOnTrack(track, phase),
    });
  }
  return { divider, cx, cy, scale, days, bodies, spacecraft };
}

function renderSpacecraft(ctx, craft, x, y, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  // A fixed silhouette makes a craft recognizable regardless of orbital phase.
  ctx.rotate(
    craft.id === "helios" ? -0.28 : craft.id === "venus" ? 0.36 : -0.12,
  );
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#09121b";
  ctx.lineWidth = 1.8;
  const longWing = craft.id === "helios";
  const span = longWing ? 8.2 : 7;
  const tip = longWing ? 0 : 1.7;
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(side * 1.9, -1.4);
    ctx.lineTo(side * span, -2.4 + tip);
    ctx.lineTo(side * span, 2.4 + tip);
    ctx.lineTo(side * 1.9, 1.6);
    ctx.closePath();
  }
  ctx.stroke();
  ctx.fillStyle = craft.color;
  ctx.fill();
  if (longWing) {
    ctx.fillStyle = "#6a472f";
    ctx.fillRect(-5.4, -1.9, 0.9, 3.8);
    ctx.fillRect(4.5, -1.9, 0.9, 3.8);
  }
  ctx.beginPath();
  if (craft.id === "venus") {
    ctx.moveTo(0, -4.1);
    ctx.lineTo(3.1, 0);
    ctx.lineTo(0, 3.9);
    ctx.lineTo(-3.1, 0);
    ctx.closePath();
  } else if (craft.id === "gaia") {
    ctx.moveTo(-3.5, -3.4);
    ctx.lineTo(3.5, -3.4);
    ctx.quadraticCurveTo(3.1, 0, 1, 0.7);
    ctx.lineTo(1.5, 3.3);
    ctx.lineTo(-1.5, 3.3);
    ctx.lineTo(-1, 0.7);
    ctx.quadraticCurveTo(-3.1, 0, -3.5, -3.4);
    ctx.closePath();
  } else {
    ctx.rect(-1.8, -3.1, 3.6, 6.2);
  }
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = "#f4f2e5";
  ctx.fill();
  ctx.restore();
}

// The 2-D projection and enlarged local orbits can make a clear link appear
// to cross the Sun. Leave a visual gap across the illustrated solar disk.
function appendVisibleSegment(ctx, a, b, cx, cy) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const x = a.x - cx,
    y = a.y - cy;
  const lengthSquared = dx * dx + dy * dy;
  const radius = SUN_HALO_CLEARANCE_PX + ROUTE_WIDTH_PX / 2;
  if (!lengthSquared) return x * x + y * y < radius * radius;
  const midpoint = -(x * dx + y * dy) / lengthSquared;
  const nearestX = x + midpoint * dx,
    nearestY = y + midpoint * dy;
  const chordSquared =
    radius * radius - nearestX * nearestX - nearestY * nearestY;
  if (chordSquared > 0) {
    const offset = Math.sqrt(chordSquared / lengthSquared);
    const enter = Math.max(0, midpoint - offset),
      leave = Math.min(1, midpoint + offset);
    if (enter < leave) {
      if (enter > 0) ctx.lineTo(a.x + enter * dx, a.y + enter * dy);
      ctx.moveTo(a.x + leave * dx, a.y + leave * dy);
      if (leave < 1) ctx.lineTo(b.x, b.y);
      return true;
    }
  }
  ctx.lineTo(b.x, b.y);
  return false;
}

export function orbitRouteLabels(route, collectorCount = 1) {
  const swarm = collectorCount > 1;
  const name = swarm
    ? "Helios swarm (" + collectorCount.toLocaleString("en-US") + ")"
    : "Helios";
  const destination = route === "venus" ? "Venus relay → Gaia" : "Gaia";
  const description = swarm
    ? "Representative icons show " +
      collectorCount.toLocaleString("en-US") +
      " collectors orbiting Mercury. The line represents their combined power."
    : "Helios orbits Mercury.";
  return {
    route: name + " → " + destination,
    description:
      description +
      (route === "venus"
        ? " Power travels via the relay orbiting Venus to Gaia orbiting Earth."
        : " Power travels directly to Gaia orbiting Earth.") +
      " The dials show each planet’s spin.",
  };
}

export function drawOrbitScene(
  canvas,
  timestampMs,
  route,
  linkState = solarLinkState(timestampMs, route),
  collectorCount = 1,
) {
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  if (!width || !height) return { projectedOverlap: false };
  const ctx = canvas.getContext("2d");
  if (!ctx) return { projectedOverlap: false };
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(width * dpr),
    pixelHeight = Math.round(height * dpr);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
  ctx.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
  ctx.fillStyle = "#09121b";
  ctx.fillRect(0, 0, width, height);
  const { divider, cx, cy, scale, days, bodies, spacecraft } =
    orbitSceneGeometry(width, height, timestampMs, route);
  const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, scale * 1.25);
  glow.addColorStop(0, "#75492c60");
  glow.addColorStop(0.36, "#28415b48");
  glow.addColorStop(1, "#09121b00");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, divider, height);

  for (const [index, { orbit }] of bodies.entries()) {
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
    ctx.strokeStyle = planets[index].color + "5e";
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  for (const craft of spacecraft) {
    const { cx, cy, rx, ry, tilt } = craft.track;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, tilt, 0, TAU);
    ctx.strokeStyle = craft.color + "bd";
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  let projectedOverlap = false;
  if (!linkState.firstBlocked) {
    const activeCount = linkState.secondBlocked ? 2 : spacecraft.length;
    ctx.beginPath();
    ctx.moveTo(spacecraft[0].x, spacecraft[0].y);
    for (let i = 1; i < activeCount; i++) {
      if (appendVisibleSegment(ctx, spacecraft[i - 1], spacecraft[i], cx, cy))
        projectedOverlap = true;
    }
    ctx.strokeStyle = "#a9ddd1";
    ctx.lineWidth = ROUTE_WIDTH_PX;
    ctx.setLineDash([3, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const solarGlow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 13);
  solarGlow.addColorStop(0, "#ffd789cc");
  solarGlow.addColorStop(1, "#ec914900");
  circle(ctx, cx, cy, 13, solarGlow);
  circle(ctx, cx, cy, SUN_DISK_PX, "#ffdd9a");
  for (const [index, point] of bodies.entries()) {
    circle(ctx, point.x, point.y, 5.1, "#0b1721");
    circle(ctx, point.x, point.y, 3.9, planets[index].color);
  }
  for (const craft of spacecraft) {
    const swarm = craft.id === "helios" && collectorCount > 1;
    const shown = swarm ? Math.min(3, collectorCount) : 1;
    // Only the existing aggregate route is simulated. The extra icons illustrate
    // a few collectors on an enlarged track; no per-satellite position is forecast.
    for (let i = 1; i < shown; i++) {
      const point = pointOnTrack(
        craft.track,
        craft.orbitalPhase + (TAU * i) / shown,
      );
      renderSpacecraft(ctx, craft, point.x, point.y, 0.72);
    }
    renderSpacecraft(ctx, craft, craft.x, craft.y, swarm ? 0.85 : 1);
  }

  ctx.fillStyle = "#25343e";
  ctx.fillRect(divider, 8, 1, height - 16);
  ctx.fillStyle = "#b2c7d1";
  ctx.font = "600 11px 'Segoe UI', sans-serif";
  ctx.fillText("Planet spin", divider + 9, 17);
  const row = (height - 29) / 3;
  const labelX = divider + 33,
    symbolX = divider + 17;
  for (const [index, planet] of planets.entries()) {
    const y = 23 + row * (index + 0.5);
    renderSpin(ctx, planet, days, symbolX, y - 5, 8.7);
    ctx.fillStyle = "#e1edf2";
    ctx.font = "600 12px 'Segoe UI', sans-serif";
    ctx.fillText(planet.name, labelX, y - 7);
    ctx.fillStyle = "#b3c1c9";
    ctx.font = "10px 'Segoe UI', sans-serif";
    ctx.fillText(planet.periodText, labelX, y + 5);
    const craft = spacecraft.find((item) => item.host === planet.name);
    if (craft) {
      renderSpacecraft(ctx, craft, symbolX, y + 15);
      ctx.fillStyle = craft.color;
      const name =
        craft.id === "helios" && collectorCount > 1
          ? "Helios ×" + collectorCount.toLocaleString("en-US")
          : craft.label;
      ctx.fillText(name, labelX, y + 18);
    }
  }
  return { projectedOverlap };
}
