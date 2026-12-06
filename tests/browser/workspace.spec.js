import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
async function ready(page) {
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
  await page.locator("#view-spacecraft").click();
  await page.waitForFunction(
    () => window.helios?.diagnostics()?.textureStatus === "ready",
  );
}
async function slider(page, id, value) {
  await page.locator(id).fill(String(value));
}
test("Loads local assets, preserves mission sequence and reports without runtime errors", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`);
  });
  await ready(page);
  await expect(page.locator("#export-md")).toHaveText("↓ Report .md");
  await expect(page.locator("#reset-view")).toHaveText("Reset view ↺");
  await expect(page.locator("#primary-action")).toBeEnabled();
  for (let i = 0; i < 9; i++) await page.locator("#primary-action").click();
  await expect(page.locator("#review-panel")).toBeVisible();
  const state = await page.evaluate(() => ({
    r: helios.snapshot(),
    m: helios.mission(),
  }));
  expect(state.m.completed).toHaveLength(9);
  expect(state.m.metrics.delivered).toBe(state.r.deliveredMW);
  for (const kind of ["json", "md"]) {
    const promise = page.waitForEvent("download");
    await page.locator(`#export-${kind}`).click();
    const d = await promise;
    const content = await readFile(await d.path(), "utf8");
    if (kind === "json")
      expect(JSON.parse(content).deliveredMW).toBe(state.r.deliveredMW);
    else expect(content).toContain(state.r.deliveredMW.toFixed(6));
  }
  await page.locator("#back-action").click();
  expect((await page.evaluate(() => helios.mission())).step).toBe(7);
  await page.locator("#reset-action").click();
  expect((await page.evaluate(() => helios.mission())).completed).toHaveLength(
    0,
  );
  expect(errors).toEqual([]);
});
test("Angle endpoints update model, hinge and tutorial gate", async ({
  page,
}) => {
  await ready(page);
  await page.locator("#primary-action").click();
  await slider(page, "#array-angle", 90);
  await expect(page.locator("#primary-action")).toBeDisabled();
  await page.waitForFunction(
    () => Math.abs(helios.diagnostics().panelAngle - 90) < 0.01,
  );
  expect(await page.evaluate(() => helios.snapshot().deliveredMW)).toBe(0);
  expect(
    await page.evaluate(() => helios.diagnostics().panelSunCosine),
  ).toBeCloseTo(0, 6);
  await slider(page, "#array-angle", 0);
  await page.waitForFunction(() => helios.diagnostics().panelAngle === 0);
  await expect(page.locator("#primary-action")).toBeEnabled();
  expect(await page.evaluate(() => helios.snapshot().capturedMW)).toBe(1800);
  expect(
    await page.evaluate(() => helios.diagnostics().panelSunCosine),
  ).toBeCloseTo(1, 6);
  await page.locator("#array-angle").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#array-angle")).toBeFocused();
  expect(await page.locator("#array-angle").inputValue()).toBe("1");
});
test("Scenarios, Venus route and network mode stay in sync", async ({
  page,
}) => {
  await ready(page);
  const base = await page.evaluate(() => helios.snapshot().deliveredMW);
  await page.locator("#scenario-select").selectOption("failure");
  expect(await page.evaluate(() => helios.snapshot().deliveredMW)).toBeLessThan(
    base,
  );
  await page.locator("#scenario-select").selectOption("improved");
  expect(
    await page.evaluate(() => helios.snapshot().deliveredMW),
  ).toBeGreaterThan(base);
  await page.locator("#route-select").selectOption("venus");
  expect(
    (await page.evaluate(() => helios.snapshot().stages)).some(
      (s) => s.id === "venusReceiver",
    ),
  ).toBe(true);
  await expect(page.locator("[data-zone=venus]")).toBeVisible();
  await page.locator("#view-network").click();
  await expect(page.locator("#sim-canvas")).toBeVisible();
  for (let i = 0; i < 9; i++) await page.locator("#primary-action").click();
  await page.screenshot({ path: "test-results/network.png", fullPage: true });
  await page.locator("#view-spacecraft").click();
  await expect(page.locator("#spacecraft-view")).toBeVisible();
});
test("Orbit, zoom limits and reset work", async ({ page }) => {
  await ready(page);
  const before = await page.evaluate(() => helios.diagnostics().camera);
  const area = await page.locator("#spacecraft-view").boundingBox();
  await page.mouse.move(area.x + area.width * 0.5, area.y + area.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width * 0.7, area.y + area.height * 0.6, {
    steps: 15,
  });
  await page.mouse.up();
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => helios.diagnostics().camera)).not.toEqual(
    before,
  );
  await page.mouse.wheel(0, -10000);
  await page.waitForTimeout(400);
  const close = await page.evaluate(() => helios.diagnostics().camera);
  expect(Math.hypot(...close)).toBeGreaterThanOrEqual(11.9);
  await page.locator("#reset-view").click();
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => helios.diagnostics().camera);
  after.forEach((n, i) => expect(n).toBeCloseTo(before[i], 1));
});
test("Responsive layout at desktop, tablet and phone widths", async ({
  page,
}) => {
  await ready(page);
  for (const width of [1440, 900, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.waitForTimeout(250);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await expect(page.locator("#spacecraft-view canvas")).toBeVisible();
    await page.screenshot({
      path: `test-results/helios-${width}.png`,
      fullPage: true,
    });
  }
});
test("WebGL failure leaves working 2D simulation", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl2" ? null : original.call(this, type, ...args);
    };
  });
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
  if (await page.locator("#view-spacecraft").isEnabled()) {
    await page.locator("#view-spacecraft").click();
  }
  await expect(page.locator("#sim-canvas")).toBeVisible();
  await expect(page.locator("#scene-status")).toContainText(/unavailable/i);
  await page.locator("#primary-action").click();
  expect(await page.evaluate(() => helios.mission().step)).toBe(1);
});
test("Blocked Earth texture reports degradation", async ({ page }) => {
  await page.route("**/assets/textures/earth-day.jpg", (r) => r.abort());
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
  await page.locator("#view-spacecraft").click();
  await page.waitForFunction(
    () => helios?.diagnostics()?.textureStatus === "unavailable",
  );
  await expect(page.locator("#scene-status")).toContainText(
    "texture unavailable",
  );
});
