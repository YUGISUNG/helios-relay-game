import { test, expect } from "@playwright/test";

async function observeDrawing(canvas) {
  // Forward every call to the real canvas. Capture the geometry that actually
  // gets stroked, so a correct ephemeris alone cannot make the test pass.
  await canvas.evaluate((element) => {
    const ctx = element.getContext("2d");
    let points = [],
      ellipse = null;
    const drawing = { route: [], tracks: [] };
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
        }
        if (method === "beginPath") {
          points = [];
          ellipse = null;
        }
        if (method === "moveTo" || method === "lineTo") points.push(args);
        if (method === "ellipse") ellipse = args;
        if (method === "stroke") {
          if (ctx.getLineDash().length && points.length >= 2)
            drawing.route = points;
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
  expect(scene.route).toHaveLength(expected.length);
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
    expect(scene.route[i]).toEqual([craft.x, craft.y]);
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
