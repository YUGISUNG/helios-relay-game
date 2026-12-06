// Isometric artwork for the live network map. All coordinates are illustration units.
// Surfaces are depth-tested and lit from map-left. The resulting sprites are cached
// so the mission animation does not redraw hundreds of facets on every frame.
const TAU = Math.PI * 2;
const LIGHT = [-0.71, 0.64, 0.29];
const palette = {
  foil: [190, 130, 57],
  brass: [176, 132, 67],
  frame: [123, 139, 149],
  white: [198, 207, 206],
  shadow: [45, 58, 68],
  dark: [29, 39, 49],
  cell: [34, 82, 126],
  ice: [125, 199, 220],
  earth: [91, 95, 83],
};
const sprites = new Map();
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (v, k) => v.map((n) => n * k);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const between = (a, b, k) => add(a, mul(sub(b, a), k));
const tone = (rgb, k, glint = 0) =>
  rgb.map((v, i) =>
    Math.round(Math.min(255, Math.max(0, v * k + glint * [1, 0.98, 0.91][i]))),
  );
const seeded = (n) => {
  const x = Math.sin(n * 173.53 + 19.42) * 18317.71;
  return x - Math.floor(x);
};

function makeScene(yaw, elevation) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw),
    ce = Math.cos(elevation),
    se = Math.sin(elevation);
  const eye = [-sy * ce, se, cy * ce],
    half = unit(add(LIGHT, eye)),
    shapes = [];
  function project([x, y, z]) {
    const f = z * cy - x * sy;
    return [x * cy + z * sy, f * se - y * ce, f * ce + y * se];
  }
  function face(world, material, shine = 0.05, bias = 0, variation = 1) {
    let n = unit(cross(sub(world[1], world[0]), sub(world[2], world[0])));
    if (dot(n, eye) < 0) n = mul(n, -1);
    const lambert = Math.max(0, dot(n, LIGHT)),
      spec = Math.pow(Math.max(0, dot(n, half)), 24);
    const points = world.map(project);
    shapes.push({
      points,
      bias,
      fill: tone(
        material,
        (0.35 + 0.97 * lambert) * variation,
        spec * shine * 145,
      ),
    });
  }
  function line(a, b, color, width = 0.35, bias = 0) {
    const points = [project(a), project(b)];
    shapes.push({ points, bias, stroke: color, width });
  }
  function box(center, w, h, d, mat) {
    const [x, y, z] = center,
      p = [];
    for (const j of [-1, 1])
      for (const k of [-1, 1])
        for (const i of [-1, 1])
          p.push([x + (i * w) / 2, y + (j * h) / 2, z + (k * d) / 2]);
    for (const ids of [
      [0, 1, 3, 2],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [0, 2, 6, 4],
      [1, 3, 7, 5],
    ])
      face(
        ids.map((i) => p[i]),
        mat,
        0.4,
      );
  }
  function tube(a, b, r, mat, n = 10, endRadius = r) {
    const axis = unit(sub(b, a));
    const u = unit(
        cross(axis, Math.abs(axis[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0]),
      ),
      v = cross(axis, u);
    const ring = (p, radius) =>
      Array.from({ length: n }, (_, i) =>
        add(
          p,
          add(
            mul(u, radius * Math.cos((TAU * i) / n)),
            mul(v, radius * Math.sin((TAU * i) / n)),
          ),
        ),
      );
    const p = ring(a, r),
      q = ring(b, endRadius);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      face([p[i], p[j], q[j], q[i]], mat, 0.42);
    }
    face(p, mat, 0.3);
    face(q, mat, 0.3);
  }
  // Rasterize these small, cached orthographic meshes with a depth buffer.
  // Sorting whole faces by midpoint would bury cells inside an oblique panel.
  function paint(ctx) {
    const { a: scale, e: ox, f: oy } = ctx.getTransform(),
      w = ctx.canvas.width,
      h = ctx.canvas.height;
    const pixels = ctx.createImageData(w, h),
      data = pixels.data;
    const depth = new Float32Array(w * h).fill(-Infinity);
    function sample(x, y, z, rgb, alpha = 1) {
      const address = y * w + x;
      if (depth[address] > z + 0.002) return;
      depth[address] = z;
      const k = address * 4,
        previousAlpha = data[k + 3] / 255,
        next = alpha + previousAlpha * (1 - alpha);
      for (let i = 0; i < 3; i++)
        data[k + i] =
          (rgb[i] * alpha + data[k + i] * previousAlpha * (1 - alpha)) / next;
      data[k + 3] = next * 255;
    }
    function tri(a, b, c, color) {
      const ux = b[0] - a[0],
        uy = b[1] - a[1],
        vx = c[0] - a[0],
        vy = c[1] - a[1];
      const determinant = ux * vy - uy * vx;
      if (Math.abs(determinant) < 0.001) return;
      const l = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))),
        r = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
      const t = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))),
        bottom = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = t; y <= bottom; y++)
        for (let x = l; x <= r; x++) {
          const dx = x + 0.5 - a[0],
            dy = y + 0.5 - a[1],
            u = (dx * vy - dy * vx) / determinant,
            v = (dy * ux - dx * uy) / determinant;
          if (u >= -0.001 && v >= -0.001 && u + v <= 1.001)
            sample(x, y, a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]), color);
        }
    }
    function stroke(a, b, radius, color) {
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        dz = b[2] - a[2],
        length = dx * dx + dy * dy;
      const l = Math.max(0, Math.floor(Math.min(a[0], b[0]) - radius)),
        r = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0]) + radius));
      const top = Math.max(0, Math.floor(Math.min(a[1], b[1]) - radius)),
        bottom = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1]) + radius));
      const rgba = color.startsWith("#")
        ? [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
        : (color.match(/[0-9.]+/g) || []).map(Number);
      for (let y = top; y <= bottom; y++)
        for (let x = l; x <= r; x++) {
          const px = x + 0.5 - a[0],
            py = y + 0.5 - a[1],
            t = length
              ? Math.max(0, Math.min(1, (px * dx + py * dy) / length))
              : 0;
          const coverage = Math.min(
            1,
            radius + 0.5 - Math.hypot(px - dx * t, py - dy * t),
          );
          if (coverage > 0)
            sample(x, y, a[2] + dz * t, rgba, coverage * (rgba[3] ?? 1));
        }
    }
    // Drawing faces before fine wirework preserves antialiasing over background materials.
    for (const s of shapes.filter((s) => s.fill)) {
      const p = s.points.map(([x, y, z]) => [
        x * scale + ox,
        y * scale + oy,
        z + s.bias,
      ]);
      for (let i = 1; i < p.length - 1; i++) tri(p[0], p[i], p[i + 1], s.fill);
    }
    for (const s of shapes.filter((s) => s.stroke)) {
      const p = s.points.map(([x, y, z]) => [
        x * scale + ox,
        y * scale + oy,
        z + s.bias,
      ]);
      stroke(p[0], p[1], (s.width * scale) / 2, s.stroke);
    }
    ctx.putImageData(pixels, 0, 0);
  }
  return { face, line, tube, box, paint, eye };
}

// Multi-layer insulation uses differently angled facets to break up the gold bus.
function foilBus(sc, radius, bottom, top) {
  const rows = [bottom, bottom + 0.8, (top + bottom) / 2, top - 0.7, top],
    count = 12;
  const rings = rows.map((y, j) =>
    Array.from({ length: count }, (_, i) => {
      const t = (i * TAU) / count,
        rad = radius * (j === 2 ? 0.92 + seeded(i) * 0.13 : 1);
      return [
        Math.cos(t) * rad,
        y + (j === 2 ? (seeded(i + 81) - 0.5) * 1.8 : 0),
        Math.sin(t) * rad,
      ];
    }),
  );
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < count; i++) {
      const k = (i + 1) % count,
        a = rings[j][i],
        b = rings[j][k],
        c = rings[j + 1][k],
        d = rings[j + 1][i];
      sc.face(
        [a, b, d],
        palette.foil,
        0.9,
        0,
        0.84 + 0.34 * seeded(i * 13 + j),
      );
      sc.face(
        [b, c, d],
        palette.foil,
        0.95,
        0,
        0.76 + 0.38 * seeded(i + j * 44),
      );
    }
  sc.tube(
    [0, bottom - 0.7, 0],
    [0, bottom + 0.1, 0],
    radius * 1.04,
    palette.shadow,
    12,
  );
  sc.tube([0, top, 0], [0, top + 0.75, 0], radius * 1.04, palette.white, 12);
  for (let i = 0; i < 12; i += 3) {
    const t = (TAU * i) / 12;
    sc.line(
      [radius * Math.cos(t), bottom, radius * Math.sin(t)],
      [radius * Math.cos(t), top, radius * Math.sin(t)],
      "#cfbb89",
      0.22,
      0.08,
    );
  }
  const z = radius * 0.978;
  sc.box(
    [0, (top + bottom) * 0.5, z],
    radius * 0.96,
    (top - bottom) * 0.62,
    0.5,
    palette.shadow,
  );
  sc.box(
    [0, (top + bottom) * 0.5, z + 0.37],
    radius * 0.83,
    (top - bottom) * 0.49,
    0.3,
    palette.white,
  );
  for (let j = -1; j < 2; j++)
    sc.box(
      [0, (top + bottom) * 0.5 + j * 0.66, z + 0.57],
      radius * 0.57,
      0.22,
      0.11,
      palette.frame,
    );
}

function solarWing(sc, sign, root, length, width, angle, panels = 3) {
  // X is the hinge axis. Projection changes continuously as the input rotates.
  const a = (angle * Math.PI) / 180,
    cv = Math.cos(a),
    sv = Math.sin(a);
  const p = (x, v, h = 0) => [
    sign * (root + x),
    1.2 + cv * v - sv * h,
    sv * v + cv * h,
  ];
  sc.tube([sign * (root - 4.6), 1.2, 0], p(0.7, 0), 0.7, palette.brass, 10);
  sc.tube(p(-1.6, 0), p(-0.7, 0), 1.13, palette.white, 12);
  const step = length / panels;
  for (let j = 0; j < panels; j++) {
    const x0 = j * step + 0.2,
      x1 = (j + 1) * step - 0.25,
      y0 = -width / 2,
      y1 = width / 2;
    sc.face(
      [p(x0, y0, -0.12), p(x1, y0, -0.12), p(x1, y1, -0.12), p(x0, y1, -0.12)],
      [42, 55, 65],
      0.6,
    );
    const x = x0 + 0.48,
      y = y0 + 0.52,
      w = x1 - x0 - 0.96,
      h = width - 1.04;
    // Tile each structural section as navy cells with individual glass reflections.
    const cols = 4,
      rows = 8,
      dx = w / cols,
      dy = h / rows;
    for (let col = 0; col < cols; col++)
      for (let row = 0; row < rows; row++) {
        const left = x + dx * col + 0.045,
          right = x + dx * (col + 1) - 0.045,
          lo = y + dy * row + 0.065,
          hi = y + dy * (row + 1) - 0.065;
        const tint = seeded(j * 197 + row * 13 + col),
          glint =
            1 +
            0.55 *
              Math.exp(
                -Math.pow((col * 0.35 + row * 0.15 - j * 0.4 - 0.7) * 2, 2),
              );
        sc.face(
          [
            p(left, lo, 0.08),
            p(right, lo, 0.08),
            p(right, hi, 0.08),
            p(left, hi, 0.08),
          ],
          [30 + tint * 12, 72 + tint * 13, 121 + tint * 18],
          0.55,
          0.035,
          glint,
        );
      }
    const front = dot(sc.eye, [0, -sv, cv]) >= 0;
    const surface = front ? 0.15 : -0.15;
    for (let k = 1; k < cols; k++)
      sc.line(
        p(x + dx * k, y, surface),
        p(x + dx * k, y + h, surface),
        "rgba(150,182,193,.75)",
        0.07,
        0.12,
      );
    for (let k = 1; k < rows; k++)
      sc.line(
        p(x, y + dy * k, surface),
        p(x + w, y + dy * k, surface),
        "rgba(140,163,171,.75)",
        0.07,
        0.12,
      );
    for (const [v, color] of [
      [y0, "#657c8a"],
      [y1, "#afc2c8"],
    ])
      sc.line(p(x0, v, 0.15), p(x1, v, 0.15), color, 0.25, 0.1);
    sc.line(p(x1, y0, 0.2), p(x1, y1, 0.2), "#abb7b9", 0.35, 0.18);
    // Rear truss stays visible as the array swings edge-on.
    sc.line(p(x0, y0, -0.25), p((x0 + x1) / 2, 0, -0.9), "#82929b", 0.24, -0.1);
    sc.line(p((x0 + x1) / 2, 0, -0.9), p(x1, y1, -0.25), "#82929b", 0.24, -0.1);
  }
}

function reflector(sc, center, normal, radius, finish = [160, 171, 181]) {
  const n = unit(normal),
    u = unit(cross(n, [0, 1, 0])),
    v = cross(n, u);
  const p = (r, t, h = 0) =>
    add(
      center,
      add(
        mul(n, (r / radius) ** 2 * radius * 0.2 + h),
        add(mul(u, r * Math.cos(t)), mul(v, r * Math.sin(t))),
      ),
    );
  const sectors = 36,
    rings = 6;
  sc.tube(
    add(center, mul(n, -radius * 0.35)),
    center,
    radius * 0.24,
    palette.shadow,
    12,
    radius * 0.34,
  );
  const backHub = add(center, mul(n, -radius * 0.21));
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < sectors; i++) {
      const r0 = (radius * j) / rings,
        r1 = (radius * (j + 1)) / rings;
      const t0 = (i * TAU) / sectors,
        t1 = ((i + 1) * TAU) / sectors;
      const tm = (t0 + t1) * 0.5,
        rm = (j + 0.5) / rings;
      const quad =
        j === 0
          ? [center, p(r1, t0), p(r1, t1)]
          : [p(r0, t0), p(r1, t0), p(r1, t1), p(r0, t1)];
      // A broad reflected band reveals the curvature, even at thumbnail size.
      const band = Math.exp(-((Math.cos(tm - 0.57) * rm - 0.38) ** 2) / 0.042);
      const cool = (0.5 + 0.5 * Math.cos(tm + 1.1)) * rm;
      const metal = finish.map(
        (channel, c) =>
          channel * (0.43 + 0.29 * rm + 0.46 * band) + cool * [0, 9, 23][c],
      );
      sc.face(quad, metal, 0.86, 0.02, 0.94 + 0.09 * seeded(i * 7 + j));
      if (i % 3 === 0) {
        sc.line(
          p(r0, t0, 0.06),
          p(r1, t0, 0.06),
          "rgba(44,63,74,.80)",
          0.1,
          0.13,
        );
        if (i % 6 === 0)
          sc.line(
            p(r0, t0 + 0.011, 0.07),
            p(r1, t0 + 0.011, 0.07),
            "rgba(211,224,222,.68)",
            0.085,
            0.15,
          );
      }
      if (j % 2 || j === 0)
        sc.line(
          p(r1, t0, 0.04),
          p(r1, t1, 0.04),
          "rgba(87,105,116,.58)",
          0.085,
          0.1,
        );
      if (j === rings - 1) {
        sc.face(
          [
            p(radius, t0),
            p(radius, t1),
            p(radius, t1, -radius * 0.047),
            p(radius, t0, -radius * 0.047),
          ],
          palette.shadow,
          0.52,
        );
        sc.line(
          p(radius, t0, 0.04),
          p(radius, t1, 0.04),
          i < sectors / 2 ? "#d3d7d1" : "#8295a3",
          0.22,
          0.2,
        );
        if (i % 3 === 0)
          sc.line(backHub, p(radius, t0, -radius * 0.04), "#758188", 0.21);
      }
    }
  }
  const focus = add(center, mul(n, radius * 0.7));
  for (const arc of [0.35, 2.45, 4.55]) {
    const mount = p(radius * 0.86, arc, 0.12);
    sc.line(mount, focus, "#38434c", 0.47, 0.12);
    sc.line(
      add(mount, mul(u, 0.09)),
      add(focus, mul(u, 0.09)),
      "#bcc6c4",
      0.17,
      0.2,
    );
    sc.line(
      p(radius * 0.85, arc + 0.085, 0.13),
      between(mount, focus, 0.59),
      "#828888",
      0.15,
      0.15,
    );
  }
  sc.tube(
    add(focus, mul(n, -0.38)),
    add(focus, mul(n, 0.5)),
    radius * 0.1,
    palette.brass,
    10,
  );
}
function light(sc, p, on) {
  const tint = on ? "#a4f0dd" : "#779092";
  sc.line(p, add(p, [1.25, 0, 0]), tint, 0.48, 1);
}

function collector(sc, { angle, active }) {
  foilBus(sc, 5.2, -4, 4);
  for (const sign of [-1, 1]) solarWing(sc, sign, 8.7, 22.5, 13.2, angle, 3);
  sc.box([0, -4.9, 0], 8, 0.8, 6.6, palette.white);
  sc.box([0, 3.9, 3], 4, 1.45, 2.6, palette.dark);
  sc.tube([0, 4, 0], [0, 6.25, 0], 0.75, palette.frame, 8);
  reflector(sc, [0, 6.4, 0], [-0.43, 0.42, 0.8], 3.75);
  sc.tube([1, -4, 2], [2.1, -6.7, 3], 1.05, palette.shadow, 10, 0.65);
  sc.tube([-2, -4, 1], [-2.8, -6.6, 1.3], 0.93, palette.shadow, 10, 0.57);
  sc.line([-3, 3, -2], [-4.5, 8.9, -2.3], "#cfb37a", 0.23);
  sc.line([3, -2, -2], [5, -7, -3], "#a6b0ad", 0.23);
  light(sc, [-1, 2, 5], active);
}

function relay(sc, { active }) {
  foilBus(sc, 4.6, -6, 4.8);
  for (const sign of [-1, 1]) solarWing(sc, sign, 7.25, 12.6, 7.8, 20, 2);
  sc.box([0, -3, 2.8], 5, 4.5, 2, palette.white);
  sc.tube([0, 5, 0], [0, 8, 0], 0.9, palette.frame, 10);
  reflector(sc, [0, 7.8, 0], [-0.65, 0.48, 0.58], 7.8);
  sc.tube([0, -6, 0], [0, -8, 0], 1.7, palette.shadow, 12, 1.1);
  reflector(sc, [0, -8.2, 0], [0.74, -0.26, 0.61], 4.6, palette.frame);
  sc.line([3, 4, -1], [6.6, 13, -1.2], "#c6c4aa", 0.28);
  light(sc, [-1, -2, 4], active);
}

function receiver(sc, { active }) {
  foilBus(sc, 5.1, -5.8, 0.6);
  sc.tube([0, 0.8, 0], [0, 2.65, 0], 2.0, palette.shadow, 16, 1.7);
  reflector(sc, [0, 3.2, 0], [-0.53, 0.46, 0.72], 11.3);
  for (const sign of [-1, 1]) {
    sc.tube(
      [sign * 4.4, -2.4, 0],
      [sign * 10.4, -2.4, 0],
      0.65,
      palette.frame,
      8,
    );
    sc.box([sign * 12.7, -2.4, 0], 5.6, 0.65, 9.1, palette.white);
    for (let k = 0; k < 7; k++)
      sc.box(
        [sign * 12.7, -2.0, -3.7 + k * 1.22],
        5.25,
        0.14,
        0.28,
        palette.shadow,
      );
  }
  sc.box([0, -6, 1.1], 7.4, 1.2, 8, palette.dark);
  light(sc, [-2, -4, 4.6], active);
}

function ground(sc, { active }) {
  // A cutaway landscape gives the terminal a readable footprint, including its
  // power station, antenna field, berms, service road, and connection to the grid.
  // A graded central site and irregular, eroded margins share a terrain mesh.
  // Flatten the equipment footprint so the gantries and buildings seat properly.
  const corners = [
    [-26, -11],
    [-21, -17],
    [13, -18],
    [25, -12],
    [28, 8],
    [21, 15],
    [-9, 18],
    [-25, 11],
  ];
  const perimeter = [];
  for (let i = 0; i < corners.length; i++) {
    const a = corners[i],
      b = corners[(i + 1) % corners.length];
    for (let j = 0; j < 6; j++) {
      const t = j / 6,
        id = i * 6 + j;
      perimeter.push([
        a[0] + (b[0] - a[0]) * t + (seeded(id + 41) - 0.5) * 1.5,
        a[1] + (b[1] - a[1]) * t + (seeded(id + 129) - 0.5) * 1.2,
      ]);
    }
  }
  function relief(x, z) {
    const margin = Math.max(
      0,
      Math.min(
        1,
        Math.max(
          (-z - 10.5) / 5,
          (z - 12.4) / 3.7,
          (-x - 21) / 4,
          (x - 22) / 4,
        ),
      ),
    );
    const crest =
      0.75 +
      0.72 * Math.sin(x * 0.33 + z * 0.25) +
      0.38 * Math.cos(z * 0.79 - x * 0.23);
    return margin * (0.35 + 1.8 * Math.max(0, crest)) * (z < -10 ? 1.28 : 0.65);
  }
  const colors = [
    [83, 84, 65],
    [97, 92, 71],
    [97, 99, 77],
    [88, 88, 70],
    [105, 97, 75],
  ];
  let inner = perimeter.map(() => [0, 0, 0]);
  for (let j = 0; j < 10; j++) {
    const outer = perimeter.map(([x, z], i) => {
      const r =
        (j + 1) / 10 + (j === 9 ? 0 : 0.045 * (seeded(j * 131 + i) - 0.5));
      return [x * r, relief(x * r, z * r), z * r];
    });
    for (let i = 0; i < outer.length; i++) {
      const k = (i + 1) % outer.length,
        id = i * 173 + j * 79;
      const groundColor = colors[Math.floor(seeded(id + 153) * colors.length)];
      sc.face(
        [inner[i], outer[i], outer[k]],
        groundColor,
        0,
        0,
        0.91 + 0.13 * seeded(id),
      );
      if (j)
        sc.face(
          [inner[i], outer[k], inner[k]],
          groundColor,
          0,
          0,
          0.88 + 0.16 * seeded(id + 1),
        );
    }
    inner = outer;
  }
  for (let i = 0; i < inner.length; i++) {
    const k = (i + 1) % inner.length,
      a = inner[i],
      b = inner[k];
    const subsoil = ([x, y, z]) => [0.985 * x, -0.48 + y * 0.28, 0.985 * z];
    const rock = (p, id) => [
      p[0] * (0.947 + 0.017 * seeded(id)),
      -1.8 - 1.2 * seeded(id + 7),
      p[2] * 0.954,
    ];
    const c = subsoil(a),
      d = subsoil(b),
      e = rock(a, i),
      f = rock(b, k);
    sc.face([a, b, d, c], [78, 71, 55], 0, 0, 0.8 + 0.37 * seeded(i + 17));
    sc.face([c, d, f, e], [65, 62, 57], 0, 0, 0.71 + 0.46 * seeded(i + 21));
    sc.line(c, d, "rgba(155,138,108,.45)", 0.16, 0.09);
  }
  for (let i = 0; i < 620; i++) {
    const edge = perimeter[i % perimeter.length],
      r = Math.sqrt(seeded(i + 875)) * 0.985;
    const x = edge[0] * r,
      z = edge[1] * r,
      y = relief(x, z) + 0.06;
    const k = (0.09 + 0.57 * seeded(i + 23)) * (y > 0.4 ? 1.5 : 1);
    sc.face(
      [
        [x, y, z],
        [x + k, y + 0.04, z],
        [x + 0.52 * k, y + 0.19 * k, z + 0.72 * k],
      ],
      i % 3 ? [105, 101, 80] : [69, 74, 61],
      0,
      0.05,
    );
  }
  // Shrubs and scree collect in pockets around the access road and the berm.
  for (let i = 0; i < 175; i++) {
    const side = perimeter[(i * 13) % perimeter.length],
      r = 0.79 + 0.19 * seeded(i + 490);
    const x = side[0] * r,
      z = side[1] * r,
      y = relief(x, z);
    if (z > -11 && z < 12.1 && x > -21.4 && x < 22.5) continue;
    const mass = 0.24 + 0.91 * seeded(i + 78),
      grey = seeded(i + 885) < 0.31;
    const color = grey
      ? [123, 119, 101]
      : [
          69 + 17 * seeded(i + 39),
          81 + 20 * seeded(i + 19),
          53 + 10 * seeded(i + 140),
        ];
    const n = 5,
      peak = [x - mass * 0.26, y + mass * (grey ? 0.5 : 1.3), z + mass * 0.16];
    for (let j = 0; j < n; j++) {
      const t = ((j + seeded(i)) * TAU) / n,
        u = t + TAU / n;
      sc.face(
        [
          [x + Math.cos(t) * mass, y - 0.07, z + Math.sin(t) * mass * 0.68],
          [x + Math.cos(u) * mass, y - 0.07, z + Math.sin(u) * mass * 0.68],
          peak,
        ],
        color,
        0.04,
        0.03,
        0.85 + 0.21 * seeded(i * 9 + j),
      );
    }
  }
  const tile = (x, z, w, d, mat, height = 0.12) =>
    sc.face(
      [
        [x, height, z],
        [x + w, height, z],
        [x + w, height, z + d],
        [x, height, z + d],
      ],
      mat,
      0,
    );
  // Fine gravel, worn tire tracks and a central joint keep the access lane legible.
  tile(10.5, -11, 2.6, 24, [126, 121, 104], 0.15);
  tile(-22, 10.2, 45, 1.65, [125, 122, 105], 0.16);
  for (const offset of [0.26, 0.96]) {
    tile(-21.9, 10.2 + offset, 44.6, 0.23, [105, 104, 91], 0.18);
    tile(10.8 + 1.3 * offset, -11, 0.3, 24, [105, 102, 89], 0.18);
  }
  for (let i = 0; i < 118; i++) {
    const x = -21.8 + 44.4 * seeded(i + 891),
      z = 10.24 + 1.57 * seeded(i + 85);
    tile(x, z, 0.08 + 0.2 * seeded(i + 812), 0.14, [153, 146, 124], 0.2);
  }
  // Cast equipment shadows down-sun with a softer outer apron.
  const shade = (corners, level = 0.2) => {
    const projected = corners.map(([x, h, z]) => [
      x + h * 0.94,
      level,
      z - h * 0.39,
    ]);
    sc.face(projected, [60, 62, 52], 0, 0.09);
  };
  shade([
    [13, 4, -8.2],
    [20.8, 4, -8.2],
    [20.8, 4, 0.25],
    [13, 4, 0.25],
  ]);
  shade([
    [13.4, 2.8, 2],
    [18.6, 2.8, 2],
    [18.6, 2.8, 6],
    [13.4, 2.8, 6],
  ]);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 6; i++) {
      const x = -20 + i * 5.35,
        z = -10 + j * 4.15;
      const a = [x, 0.9, z + 1.9],
        b = [x + 3.9, 0.9, z + 1.9],
        c = [x + 3.9, 2.2, z],
        d = [x, 2.2, z];
      shade([a, b, c, d], 0.21);
      sc.line([x + 1.9, 0, z + 1], [x + 1.9, 1.5, z + 1], "#a8a69a", 0.38);
      sc.face(
        [a, b, c, d],
        [43, 70, 77],
        0.34,
        0.12,
        0.92 + 0.17 * seeded(i * 17 + j),
      );
      sc.line(d, c, "#b6b8aa", 0.15, 0.35);
      sc.line(a, d, "#a7aca4", 0.12, 0.35);
      for (const fraction of [0.25, 0.5, 0.75]) {
        sc.line(
          between(a, b, fraction),
          between(d, c, fraction),
          "#899a92",
          0.085,
          0.26,
        );
        sc.line(
          between(a, d, fraction),
          between(b, c, fraction),
          "#83958e",
          0.075,
          0.26,
        );
      }
    }
  sc.box([17, 2, -4], 7, 4, 8, palette.frame);
  sc.box([17, 4.3, -4], 7.5, 0.65, 8.5, palette.white);
  sc.box([17.4, 5, -4.9], 2.5, 1.1, 3, palette.shadow);
  // A parapet, standing roof seams, and shaded glazing give the site a human scale.
  for (const z of [-7.9, -0.14])
    sc.box([17, 4.75, z], 7.45, 0.3, 0.16, palette.frame);
  for (let x = 13.9; x < 20.6; x += 0.91) {
    sc.line([x, 4.66, -7.8], [x, 4.66, -0.18], "#8a9694", 0.1, 0.07);
    sc.box([x, 2.15, 0.025], 0.72, 0.88, 0.1, palette.shadow);
  }
  sc.box([14.8, 4.85, -5.35], 0.85, 0.55, 1.5, palette.shadow);
  sc.box([16, 1.4, 4], 5.2, 2.8, 4, palette.brass);
  for (let x = 14.2; x <= 19.8; x += 1.55) {
    sc.tube([x, 0.3, 7.4], [x, 2.7, 7.4], 0.55, palette.shadow, 8);
    sc.line([x, 2.7, 7.4], [x, 3.7, 7.4], "#d8d6be", 0.2);
  }
  for (const [tx, tz] of [
    [-12, 13.7],
    [19, 11.7],
  ]) {
    const apex = [tx, 7.7, tz],
      footA = [tx - 1.7, 0, tz],
      footB = [tx + 1.7, 0, tz];
    sc.line(footA, apex, "#a5ad9c", 0.32);
    sc.line(footB, apex, "#a5ad9c", 0.32);
    sc.line([tx - 2.1, 6, tz], [tx + 2.1, 6, tz], "#c5c8b9", 0.28);
    sc.line(
      between(footA, apex, 0.25),
      between(footB, apex, 0.55),
      "#b8bcaa",
      0.18,
    );
    sc.line(
      between(footB, apex, 0.25),
      between(footA, apex, 0.55),
      "#b8bcaa",
      0.18,
    );
  }
  for (const offset of [-1.6, 1.6]) {
    sc.line([-12 + offset, 6, 13.7], [3 + offset, 4.3, 12.7], "#676d69", 0.14);
    sc.line([3 + offset, 4.3, 12.7], [19 + offset, 6, 11.7], "#676d69", 0.14);
  }
  light(sc, [15, 2.3, 0.05], active);
}

const artwork = {
  collector: { yaw: 0.4, elevation: 0.33, draw: collector },
  relay: { yaw: -0.39, elevation: 0.28, draw: relay },
  receiver: { yaw: 0.48, elevation: 0.38, draw: receiver },
  ground: { yaw: -0.52, elevation: 0.63, draw: ground },
};

function makeSprite(type, angle, active) {
  const asset = artwork[type],
    scene = makeScene(asset.yaw, asset.elevation);
  const sprite = document.createElement("canvas");
  const px = 8;
  // Full normalized sprite rectangle. Draw into a fixed frame to keep anchors
  // stable when the panels rotate. Transparent padding is intentionally small.
  const bounds = {
    collector: [62, 34, 0, 0],
    relay: [42, 33, 0, -0.5],
    receiver: [34, 29, 0, -1.2],
    ground: [60, 36, 0, 0],
  }[type];
  const [w, h, ox, oy] = bounds;
  sprite.width = w * px;
  sprite.height = h * px;
  const ctx = sprite.getContext("2d");
  ctx.setTransform(px, 0, 0, px, (w / 2 - ox) * px, (h / 2 - oy) * px);
  asset.draw(scene, { angle, active });
  scene.paint(ctx);
  return sprite;
}

/**
 * Draw the centered collector, relay, receiver, or ground terminal in map
 * coordinates. 'size' is its nominal full width. 'angle' is the real panel
 * incidence control (degrees) and 'active' highlights the hardware status LED.
 */
export function drawHardware(
  ctx,
  type,
  x,
  y,
  size,
  { angle = 15, active = false } = {},
) {
  if (!Object.hasOwn(artwork, type) || !Number.isFinite(size) || size <= 0)
    return;
  const tilt =
    type === "collector" ? Math.round(Math.max(0, Math.min(90, angle))) : 0;
  const key = type + "|" + tilt + "|" + Boolean(active);
  let sprite = sprites.get(key);
  if (!sprite) {
    // Limit backing-store memory even when dragging through every incidence angle.
    if (sprites.size >= 16) sprites.delete(sprites.keys().next().value);
    sprite = makeSprite(type, tilt, active);
    sprites.set(key, sprite);
  }
  const height = (size * sprite.height) / sprite.width;
  ctx.drawImage(sprite, x - size / 2, y - height / 2, size, height);
}
