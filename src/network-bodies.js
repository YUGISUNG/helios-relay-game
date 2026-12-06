// Each pre-lit plate includes its limb. Drawing from a decoded local image keeps
// the globe detail independent of the map's refresh rate and device pixel ratio.
const bodies = new Map(
  Object.entries({
    sun: { padding: 1.48, fill: "#f2ac54" },
    mercury: { padding: 1.12, fill: "#a29686" },
    venus: { padding: 1.12, fill: "#eac48b" },
    earth: { padding: 1.12, fill: "#5f9bbd" },
  }),
);

function loadPlate(name, body) {
  if (!body.ready) {
    const image = new Image();
    body.ready = new Promise((resolve) => {
      image.onload = () => {
        body.plate = image;
        resolve(true);
      };
      image.onerror = () => resolve(false);
    });
    image.src = new URL(`../assets/network/${name}.webp`, import.meta.url).href;
  }
  return body.ready;
}

// Resolves even when an individual image fails. Its simple shaded fallback
// keeps the route visible if a user serves an incomplete asset directory.
export function whenBodiesReady() {
  return Promise.all(
    Array.from(bodies, ([name, body]) => loadPlate(name, body)),
  );
}

function drawFallback(ctx, body, x, y, radius) {
  const light = ctx.createRadialGradient(
    x - radius * 0.39,
    y - radius * 0.33,
    0,
    x,
    y,
    radius,
  );
  light.addColorStop(0, body.fill);
  light.addColorStop(0.53, body.fill);
  light.addColorStop(1, "#102132");
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

// The optional time argument matches the live map drawing API. These are
// photographic plates; they intentionally have no time-dependent solar activity.
export function drawBody(ctx, type, x, y, radius) {
  const body = bodies.get(type);
  if (!body || !(radius > 0)) return;

  loadPlate(type, body);
  ctx.save();
  if (body.plate) {
    const extent = radius * body.padding;
    if (type === "sun") {
      // Hide stars and route lines behind the opaque disk. Only the faint
      // off-limb plasma should be additive against the scene.
      ctx.fillStyle = "#040604";
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.97, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = "screen";
    }
    ctx.drawImage(body.plate, x - extent, y - extent, 2 * extent, 2 * extent);
  } else {
    drawFallback(ctx, body, x, y, radius);
  }
  ctx.restore();
}
