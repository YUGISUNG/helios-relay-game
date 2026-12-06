import { test, expect } from "@playwright/test";

async function openNetwork(page) {
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
  await expect(page.locator("#view-network")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#sim-canvas")).toBeVisible();
}

test("Swarm illustrations and totals follow the satellite count in all map views", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/?orbits=1&at=2033-05-01T00:00Z");
  const count = page.locator("#review-collector-count");
  const card = page.locator("[data-station=collector]");
  const inset = page.locator("#orbit-scene");
  await expect(card).toContainText("Helios swarm · 2,000");
  await expect(inset).toHaveAccessibleName(/2,000 collectors/);
  // Compare only the spacecraft, excluding the station label above them.
  async function hardwareImage() {
    const map = page.locator("#sim-canvas");
    await map.scrollIntoViewIfNeeded();
    return map.evaluate(async (canvas) => {
      await new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      );
      const crop = document.createElement("canvas");
      crop.width = 120;
      crop.height = 65;
      crop
        .getContext("2d")
        .drawImage(
          canvas,
          (186 * canvas.width) / 1280,
          (213 * canvas.height) / 590,
          (237 * canvas.width) / 1280,
          (125 * canvas.height) / 590,
          0,
          0,
          120,
          65,
        );
      return crop.toDataURL();
    });
  }
  const swarmImage = await hardwareImage();
  await count.fill("1");
  await expect(card).toContainText("Helios collector");
  await expect(inset).toHaveAccessibleName(/Helios orbits Mercury/);
  const singleImage = await hardwareImage();
  expect(singleImage).not.toBe(swarmImage);
  await count.fill("2");
  await expect(card).toContainText("Helios swarm · 2");
  expect(await hardwareImage()).not.toBe(singleImage);
  await count.fill("10000");
  await expect(inset).toHaveAccessibleName(/10,000 collectors/);
  await expect(page.locator("#orbit-route")).toContainText("10,000");
  expect(await hardwareImage()).toBe(swarmImage);
  await page.locator("#orbit-close").click();
  await page.locator("#route-select").selectOption("venus");
  await page.locator("#auto-start").click();
  await expect(page.locator("#auto-route")).toHaveText(
    "Helios swarm (10,000) → Venus relay → Gaia",
  );
  await expect(page.locator("#auto-scene")).toHaveAccessibleName(
    /10,000 collectors/,
  );
});

test("The default network map renders across its canvas and follows the selected route", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("response", (response) => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await openNetwork(page);
  await expect(page.locator("#spacecraft-view")).toBeHidden();
  await expect(page.locator("[data-zone=venus]")).toBeHidden();

  // A visible canvas can still be blank if an illustration or drawing pass fails.
  // Sample each quarter of a downscaled copy, independent of device pixel ratio.
  await expect
    .poll(() =>
      page.locator("#sim-canvas").evaluate((map) => {
        const sample = document.createElement("canvas");
        sample.width = 160;
        sample.height = 80;
        const ctx = sample.getContext("2d");
        ctx.drawImage(map, 0, 0, 160, 80);
        const data = ctx.getImageData(0, 0, 160, 80).data;
        const detail = [new Set(), new Set(), new Set(), new Set()];
        for (let pixel = 0; pixel < data.length; pixel += 4) {
          const x = (pixel / 4) % 160;
          const quarter = Math.floor(x / 40);
          const [r, g, b] = data.subarray(pixel, pixel + 3);
          detail[quarter].add(((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4));
        }
        return Math.min(...detail.map((colors) => colors.size));
      }),
    )
    .toBeGreaterThan(8);

  const direct = await page.evaluate(() => helios.snapshot());
  await page.locator("#route-select").selectOption("venus");
  await expect(page.locator("[data-zone=venus]")).toBeVisible();
  const relay = await page.evaluate(() => helios.snapshot());
  expect(relay.stages.some((stage) => stage.id === "venusReceiver")).toBe(true);
  expect(relay.deliveredMW).toBeLessThan(direct.deliveredMW);
  await page.locator("#route-select").selectOption("direct");
  await expect(page.locator("[data-zone=venus]")).toBeHidden();
  expect(await page.evaluate(() => helios.snapshot())).toEqual(direct);
  expect(errors).toEqual([]);
});

test("Inspecting the spacecraft preserves the selected network, controls and mission progress", async ({
  page,
}) => {
  await openNetwork(page);
  await page.locator("#route-select").selectOption("venus");
  await page.locator("#primary-action").click();
  await page.locator("#array-angle").fill("20");
  const before = await page.evaluate(() => ({
    result: helios.snapshot(),
    mission: helios.mission(),
  }));
  await page.locator("#view-spacecraft").click();
  await expect(page.locator("#spacecraft-view canvas")).toBeVisible();
  await page.locator("#reset-view").click();
  await page.locator("#view-network").click();
  await expect(page.locator("#sim-canvas")).toBeVisible();
  expect(
    await page.evaluate(() => ({
      result: helios.snapshot(),
      mission: helios.mission(),
    })),
  ).toEqual(before);
  await page.locator("#primary-action").click();
  expect(await page.evaluate(() => helios.mission().completed)).toContain(
    "angle",
  );
});

test("Phone-width network viewport scrolls to the ground end without moving the whole page sideways", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openNetwork(page);
  const viewport = page.locator("#network-viewport");
  await viewport.scrollIntoViewIfNeeded();
  const maxScroll = await viewport.evaluate(
    (el) => el.scrollWidth - el.clientWidth,
  );
  expect(maxScroll).toBeGreaterThan(0);
  await viewport.hover();
  await page.mouse.wheel(2 * maxScroll, 0);
  await expect
    .poll(() => viewport.evaluate((el) => el.scrollLeft))
    .toBeGreaterThanOrEqual(maxScroll - 2);
  const alignment = await viewport.evaluate((el) => ({
    canvasRight: el.querySelector("canvas").getBoundingClientRect().right,
    viewportRight: el.getBoundingClientRect().right,
    pageWidth: document.documentElement.scrollWidth,
    windowWidth: window.innerWidth,
    pageOffset: window.scrollX,
  }));
  expect(alignment.canvasRight).toBeLessThanOrEqual(
    alignment.viewportRight + 2,
  );
  expect(alignment.pageWidth).toBeLessThanOrEqual(alignment.windowWidth + 1);
  expect(alignment.pageOffset).toBe(0);
  const heading = await page.locator(".map-heading h2").boundingBox();
  const bounds = await viewport.boundingBox();
  expect(heading.x + heading.width).toBeLessThanOrEqual(bounds.x);

  await page.locator("[data-station=ground]").click();
  await expect(page.locator("#map-scale")).toHaveText("150%");
  await expect
    .poll(() => viewport.evaluate((el) => el.scrollLeft))
    .toBeGreaterThan(maxScroll);
  await page.locator("#map-in").click();
  await expect(page.locator("#map-scale")).toHaveText("175%");
  await page.locator("#reset-view").click();
  await expect(page.locator("#map-scale")).toHaveText("100%");
  await expect(page.locator("#map-out")).toBeDisabled();
  await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBe(0);
});

test("Mission stages and illustrated links follow actual power from collection to delivery", async ({
  page,
}) => {
  // Freeze pulse motion so the same portion of the relay path can be compared
  // before transmission, during delivery and after collection drops to zero.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openNetwork(page);
  const relay = page.locator("[data-station=relay]");
  const collector = page.locator("[data-station=collector] strong");
  const ground = page.locator("[data-station=ground] strong");
  await page.getByText("Power through the network", { exact: true }).click();
  await expect(page.locator("#map-flow")).toBeVisible();
  const flow = page.locator("#map-flow li");
  const stage = (name) =>
    flow.filter({ has: page.getByText(name, { exact: true }) });
  const reading = (name) => stage(name).locator("strong");
  const meter = (name) => stage(name).locator("meter");
  const advance = () => page.locator("#primary-action").click();
  const map = page.locator("#sim-canvas");
  async function relayLinkPixels() {
    await map.scrollIntoViewIfNeeded();
    return map.evaluate((canvas) => {
      // A small empty section between the Venus relay and Earth receiver.
      const sample = document.createElement("canvas");
      sample.width = 20;
      sample.height = 12;
      sample
        .getContext("2d")
        .drawImage(
          canvas,
          (canvas.width * 715) / 1280,
          (canvas.height * 156) / 590,
          (canvas.width * 20) / 1280,
          (canvas.height * 12) / 590,
          0,
          0,
          20,
          12,
        );
      return sample.toDataURL();
    });
  }

  await expect(relay).toBeHidden();
  await page.locator("#route-select").selectOption("venus");
  await expect(relay).toBeVisible();
  await expect(page.locator("#map-architecture")).toHaveText(
    "Transfer via Venus",
  );
  await expect(flow.locator("strong")).toHaveText(Array(7).fill("Standby"));
  await advance();
  await expect(collector).toHaveText(
    await page.locator("#metric-captured").innerText(),
  );
  await expect(reading("Collection")).toHaveText(await collector.innerText());
  await expect
    .poll(() => meter("Collection").evaluate((el) => el.value))
    .toBeGreaterThan(0);
  await expect(reading("Thermal retention")).toHaveText("Standby");
  await expect(relay.locator("strong")).toHaveText("Standby");
  const idlePixels = await relayLinkPixels();

  await advance(); // Lock the array angle.
  await advance(); // Complete thermal management.
  await expect(reading("Thermal retention")).toContainText("MW");
  await expect(reading("Space link")).toHaveText("Standby");
  await advance(); // Transmit to Venus.
  await expect(relay.locator("strong")).toContainText("MW");
  await expect(reading("Earth receiver")).toHaveText("Standby");
  await expect.poll(relayLinkPixels).not.toBe(idlePixels);
  for (let i = 0; i < 4; i++) await advance();
  await expect(
    flow.locator("strong").filter({ hasText: "Standby" }),
  ).toHaveCount(0);
  await expect(relay).toHaveAttribute("data-live", "true");
  const delivered = await page.locator("#hud-delivered").innerText();
  await expect(ground).toHaveText(delivered);
  await expect(reading("Grid delivery")).toHaveText(delivered);
  expect(
    await meter("Grid delivery").evaluate((el) => el.value),
  ).toBeGreaterThan(0);

  await page.locator("#array-angle").fill("90");
  await expect(flow.locator("strong")).toHaveText(Array(7).fill("0 W"));
  await expect(collector).toHaveText("0 W");
  await expect(ground).toHaveText("0 W");
  await expect(relay).toHaveAttribute("data-live", "false");
  expect(
    await flow
      .locator("meter")
      .evaluateAll((meters) => meters.map((el) => el.value)),
  ).toEqual(Array(7).fill(0));
  await expect.poll(relayLinkPixels).toBe(idlePixels);
});
