import { test, expect } from "@playwright/test";

async function observeDrawing(canvas) {
  // Forward every call to the real canvas. Capture the geometry that actually
  // gets stroked, so a correct ephemeris alone cannot make the test pass.
  await canvas.evaluate((element) => {
    const ctx = element.getContext("2d");
    let points = [],
      pen = [],
      ellipse = null;
    const drawing = { route: [], pen: [], tracks: [] };
    element.drawing = drawing;
    const original = {};
    for (const method of [
      "beginPath",
      "moveTo",
      "lineTo",
      "ellipse",
      "stroke",
      "fillRect",
    ]) {
      original[method] = ctx[method].bind(ctx);
      ctx[method] = (...args) => {
        if (
          method === "fillRect" &&
          args[0] === 0 &&
          args[1] === 0 &&
          args[2] === element.clientWidth
        ) {
          drawing.tracks = [];
          drawing.route = [];
          drawing.pen = [];
        }
        if (method === "beginPath") {
          points = [];
          pen = [];
          ellipse = null;
        }
        if (method === "moveTo" || method === "lineTo") {
          points.push(args);
          pen.push(method);
        }
        if (method === "ellipse") ellipse = args;
        if (method === "stroke") {
          if (ctx.getLineDash().length && points.length >= 2) {
            drawing.route = points;
            drawing.pen = pen;
          }
          if (ellipse) drawing.tracks.push(ellipse);
        }
        return original[method](...args);
      };
    }
  });
}

async function frame(canvas) {
  return canvas.evaluate(async (element) => {
    const { orbitSceneGeometry } = await import("/src/orbit-scene.js");
    const ms = Date.parse(document.querySelector("#orbit-date").dateTime);
    const route = document.querySelector("#route-select").value;
    const scene = orbitSceneGeometry(
      element.clientWidth,
      element.clientHeight,
      ms,
      route,
    );
    const ctx = element.getContext("2d");
    const ratio = element.width / element.clientWidth;
    function coloredWingPixels(craft) {
      const target = craft.color
        .slice(1)
        .match(/../g)
        .map((value) => parseInt(value, 16));
      const radius = Math.ceil(6 * ratio);
      const data = ctx.getImageData(
        Math.round(craft.x * ratio) - radius,
        Math.round(craft.y * ratio) - radius,
        radius * 2,
        radius * 2,
      ).data;
      let matches = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (target.every((channel, n) => Math.abs(channel - data[i + n]) < 24))
          matches++;
      }
      return matches;
    }
    return {
      ...element.drawing,
      sun: [scene.cx, scene.cy],
      bodies: scene.bodies.map(({ name, x, y }) => ({ name, x, y })),
      spacecraft: scene.spacecraft.map((craft) => ({
        id: craft.id,
        host: craft.host,
        x: craft.x,
        y: craft.y,
        wingPixels: coloredWingPixels(craft),
      })),
    };
  });
}

function checkStations(scene, viaVenus) {
  const expected = viaVenus
    ? [
        ["helios", "Mercury"],
        ["venus", "Venus"],
        ["gaia", "Earth"],
      ]
    : [
        ["helios", "Mercury"],
        ["gaia", "Earth"],
      ];
  expect(scene.spacecraft.map((craft) => [craft.id, craft.host])).toEqual(
    expected,
  );
  expect(scene.bodies.map((body) => body.name)).toEqual([
    "Mercury",
    "Venus",
    "Earth",
  ]);
  expect(scene.tracks).toHaveLength(expected.length);
  expect(scene.route[0]).toEqual([
    scene.spacecraft[0].x,
    scene.spacecraft[0].y,
  ]);
  expect(scene.route.at(-1)).toEqual([
    scene.spacecraft.at(-1).x,
    scene.spacecraft.at(-1).y,
  ]);
  return scene.spacecraft.map((craft, i) => {
    const host = scene.bodies.find((body) => body.name === craft.host);
    const [cx, cy, rx, ry, tilt] = scene.tracks[i];
    expect([cx, cy]).toEqual([host.x, host.y]);
    const dx = craft.x - cx,
      dy = craft.y - cy;
    const u = dx * Math.cos(tilt) + dy * Math.sin(tilt);
    const v = -dx * Math.sin(tilt) + dy * Math.cos(tilt);
    expect((u / rx) ** 2 + (v / ry) ** 2).toBeCloseTo(1, 7);
    expect(Math.hypot(dx, dy)).toBeGreaterThan(8);
    expect(
      craft.wingPixels,
      craft.id + " wings at laser endpoint",
    ).toBeGreaterThan(3);
    expect(scene.route).toContainEqual([craft.x, craft.y]);
    return [dx, dy];
  });
}

test("Laser endpoints follow visible spacecraft on their hosts' local orbital tracks", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-01-01T00:00:00Z"));
  await page.goto("/?route=direct&orbits=1");
  const canvas = page.locator("#orbit-scene"),
    time = page.locator("#orbit-time");
  await expect(canvas).toBeVisible();
  await observeDrawing(canvas);
  await time.fill("45");
  const direct = await frame(canvas);
  checkStations(direct, false);
  await page.locator("#route-select").selectOption("venus");
  const via = await frame(canvas);
  const initialOffsets = checkStations(via, true);
  expect(via.route[0]).toEqual(direct.route[0]);
  expect(via.route[2]).toEqual(direct.route[1]);

  await time.fill("45.25");
  const moved = checkStations(await frame(canvas), true);
  for (const [i, [dx, dy]] of moved.entries()) {
    expect(
      Math.hypot(dx - initialOffsets[i][0], dy - initialOffsets[i][1]),
    ).toBeGreaterThan(3);
  }
  await time.fill("45");
  const returned = await frame(canvas);
  expect(checkStations(returned, true)).toEqual(initialOffsets);
  expect(returned.route).toEqual(via.route);
  expect(returned.tracks).toEqual(via.tracks);
  await page.locator("#route-select").selectOption("direct");
  const restored = await frame(canvas);
  checkStations(restored, false);
  expect(restored.route).toEqual(direct.route);
  expect(restored.tracks).toEqual(direct.tracks);
});

const orbitStage = (page, id) => page.locator(`[data-orbit-stage="${id}"]`);

async function readGeometry(canvas) {
  return canvas.evaluate(async () => {
    const { solarLinkState } = await import("/src/orbit-scene.js");
    return solarLinkState(
      Date.parse(document.querySelector("#orbit-date").dateTime),
      document.querySelector("#route-select").value,
    );
  });
}

test("The April 29 screenshot shows a close pass with a working direct link", async ({
  page,
}) => {
  // 0.009660 AU closest approach from the three-dimensional planet positions.
  // The nominal solar radius is 0.004650 AU. The inset enlarges the Sun.
  const instant = "2027-04-29T07:26";
  await page.goto("/?route=direct&orbits=1&at=" + instant + "Z");
  const canvas = page.locator("#orbit-scene");
  await expect(page.locator("#orbit-date")).toHaveAttribute(
    "datetime",
    instant + ":00.000Z",
  );
  await observeDrawing(canvas);
  await page.locator("#orbit-time").fill("1");
  await page.locator("#orbit-time").fill("0");
  expect(await readGeometry(canvas)).toEqual({
    firstBlocked: false,
    secondBlocked: false,
  });
  await expect(page.locator("#orbit-link-status")).toHaveAttribute(
    "data-state",
    "projection",
  );
  const drawing = await frame(canvas);
  checkStations(drawing, false);
  expect(drawing.pen).toEqual(["moveTo", "lineTo", "moveTo", "lineTo"]);
  const gapEnds = drawing.route.slice(1, 3);
  for (const [x, y] of gapEnds)
    expect(Math.hypot(x - drawing.sun[0], y - drawing.sun[1])).toBeGreaterThan(
      8,
    );
  const [a, b] = gapEnds;
  expect(
    Math.hypot(
      (a[0] + b[0]) / 2 - drawing.sun[0],
      (a[1] + b[1]) / 2 - drawing.sun[1],
    ),
  ).toBeLessThan(8);
  expect(
    Number(await orbitStage(page, "gridHandoff").getAttribute("data-mw")),
  ).toBeGreaterThan(0);
});

test("A conjunction on the same side of the Sun keeps the direct link clear", async ({
  page,
}) => {
  // The infinite line approaches within 0.898 solar radii, but that point is
  // beyond Mercury. The closest point on the actual hop is 67.37 radii away.
  await page.goto("/?route=direct&orbits=1&at=2032-11-13T07:00Z");
  const canvas = page.locator("#orbit-scene");
  await expect(canvas).toBeVisible();
  expect(await readGeometry(canvas)).toEqual({
    firstBlocked: false,
    secondBlocked: false,
  });
  expect(
    Number(await orbitStage(page, "gridHandoff").getAttribute("data-mw")),
  ).toBeGreaterThan(0);
});

// Closest separations at these UTC instants are respectively 0.002850,
// 0.002806 and 0.002019 AU. Each link clears the Sun by the following day.
for (const eclipse of [
  {
    route: "direct",
    at: "2033-05-07T12:00Z",
    blocked: "first",
    hop: /Helios.*Gaia/i,
  },
  {
    route: "venus",
    at: "2027-05-29T12:00Z",
    blocked: "first",
    hop: /Helios.*Venus/i,
  },
  {
    route: "venus",
    at: "2032-06-02T12:00Z",
    blocked: "second",
    hop: /Venus.*Gaia/i,
  },
]) {
  test(`${eclipse.route} route pauses and recovers when the Sun blocks the ${eclipse.blocked} hop`, async ({
    page,
  }) => {
    await page.goto(`/?route=${eclipse.route}&orbits=1&at=${eclipse.at}`);
    const canvas = page.locator("#orbit-scene"),
      time = page.locator("#orbit-time"),
      status = page.locator("#orbit-link-status");
    await expect(canvas).toBeVisible();
    await observeDrawing(canvas);
    await time.fill("1");
    await time.fill("0");
    const first = eclipse.blocked === "first",
      via = eclipse.route === "venus";
    expect(await readGeometry(canvas)).toEqual({
      firstBlocked: first,
      secondBlocked: !first,
    });
    await expect(status).toHaveAttribute("data-state", "blocked");
    await expect(status).toContainText(eclipse.hop);
    // Resizing changes the enlarged map geometry, never the physical obstruction.
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(status).toHaveAttribute("data-state", "blocked");
    const scene = await frame(canvas);
    expect(scene.tracks).toHaveLength(via ? 3 : 2);
    expect(scene.route).toEqual(
      first ? [] : scene.spacecraft.slice(0, 2).map(({ x, y }) => [x, y]),
    );
    const value = async (id) =>
      Number(await orbitStage(page, id).getAttribute("data-mw"));
    expect(await value("collectionGap")).toBeGreaterThan(0);
    expect((await value("mercuryLaser")) > 0).toBe(!first);
    if (via) {
      // If only the second beam is blocked Venus can still receive, then
      // pauses its own transmitter until the route to Gaia clears.
      expect((await value("venusCapture")) > 0).toBe(!first);
      expect(await value("venusRetransmit")).toBe(0);
    }
    for (const key of [
      "receiverPointing",
      "microwaveConversion",
      "downlinkCapture",
      "gridHandoff",
    ])
      expect(await value(key)).toBe(0);
    for (const key of ["alignment", "conversion"])
      await expect(page.locator("#effect-" + key)).toHaveText(/· 0 MW$/);
    for (const key of ["angle", "radiator"])
      await expect(page.locator("#effect-" + key)).not.toHaveText(/· 0 MW$/);
    await expect(page.locator("#effect-grid-value")).toHaveText("0 MW");
    await expect(page.locator("#effect-zero")).toContainText(/sun/i);
    await expect(page.locator("#orbit-limits")).toHaveText(/^0\s*[–-]\s*[1-9]/);
    const marker = page.locator("#orbit-grid-marker");
    expect(Number(await marker.getAttribute("cy"))).toBe(31);
    const curveStart = () =>
      page
        .locator(".orbit-line,.orbit-default")
        .evaluateAll((paths) =>
          paths.map((path) => path.getPointAtLength(0).y),
        );
    expect(await curveStart()).toEqual([31, 31]);
    await time.fill("1");
    expect(await readGeometry(canvas)).toEqual({
      firstBlocked: false,
      secondBlocked: false,
    });
    await expect(status).not.toHaveAttribute("data-state", "blocked");
    checkStations(await frame(canvas), via);
    expect(await value("gridHandoff")).toBeGreaterThan(0);
    const delivered = await orbitStage(page, "gridHandoff").innerText();
    await expect(page.locator("#effect-grid-value")).toHaveText(
      delivered + " MW",
    );
    await expect(page.locator("#effect-zero")).toBeHidden();
    expect(Number(await marker.getAttribute("cy"))).toBeLessThan(31);
  });
}
