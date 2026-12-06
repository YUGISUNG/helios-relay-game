import { test, expect } from "@playwright/test";

const stage = (page, id) =>
  page.locator(`#orbit-panel [data-orbit-stage="${id}"]`);

test.beforeEach(async ({ page }) => {
  // Slider and playback comparisons use a clear link at day 0 and day 45.
  await page.clock.setFixedTime(new Date("2027-01-01T00:00:00Z"));
});

async function openSimulator(page) {
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
}

async function openPlayer(page) {
  await openSimulator(page);
  await page.locator("#orbit-open").click();
  await expect(page.locator("#orbit-panel")).toBeVisible();
}

function firstMW(text) {
  const match = text.match(/([\d,.]+)\s*MW\b/i);
  expect(match, `Expected a displayed power in MW: ${text}`).not.toBeNull();
  return Number(match[1].replaceAll(",", ""));
}

async function currentLineOffset(page) {
  // Compare the drawn heights at the same date in viewport pixels, including
  // each curve's transform. A weaker current setting is lower on the chart.
  return page.locator(".orbit-trace").evaluate((chart) => {
    function firstHeight(selector) {
      const path = chart.querySelector(selector);
      return path.getPointAtLength(0).matrixTransform(path.getScreenCTM()).y;
    }
    return firstHeight(".orbit-line") - firstHeight(".orbit-default");
  });
}

test("Controls show stage and grid effects before the tutorial activates the network", async ({
  page,
}) => {
  await openSimulator(page);
  const effects = async (id) => page.locator("#effect-" + id).innerText();
  const current = () => page.evaluate(() => helios.snapshot());

  await page.locator("#array-angle").fill("60");
  expect(firstMW(await effects("angle"))).toBe(900);
  expect(await effects("angle")).toMatch(/50(?:\.0+)?\s*%/);

  for (const [control, value, effect] of [
    ["radiator-extension", "0", "radiator"],
    ["downlink-mode", "optimistic", "conversion"],
    ["relay-alignment", "6", "alignment"],
  ]) {
    const before = await effects(effect);
    if (control === "downlink-mode")
      await page.locator("#" + control).selectOption(value);
    else await page.locator("#" + control).fill(value);
    const after = await effects(effect);
    expect(after).not.toBe(before);
    expect(after).toContain("%");
    expect(after).toContain("MW");
    expect(
      Math.abs(firstMW(await effects("grid")) - (await current()).deliveredMW),
    ).toBeLessThan(0.11);
  }
  await page.locator("#array-angle").fill("90");
  expect(firstMW(await effects("grid"))).toBe(0);
  expect(await effects("grid")).toMatch(/[−-]\s*12\.7/);
  expect((await page.evaluate(() => helios.mission())).completed).toHaveLength(
    0,
  );
  expect(await page.locator("#hud-delivered").innerText()).toMatch(/^0 W$/);

  const reason = page.locator("#effect-zero");
  await expect(reason).toBeVisible();
  await expect(reason).toHaveText(/edge-on/i);
  await page.locator("#array-angle").fill("0");
  await expect(reason).toBeHidden();
  await page.locator("#relay-alignment").fill("-12");
  await expect(reason).toHaveText(/alignment toward zero/i);
  expect(firstMW(await effects("grid"))).toBe(0);

  await page.locator("#reset-action").click();
  await expect(reason).toBeHidden();
  expect(firstMW(await effects("angle"))).toBeGreaterThan(1700);
  expect(
    Math.abs(firstMW(await effects("grid")) - (await current()).deliveredMW),
  ).toBeLessThan(0.11);
});

test("Paused orbital estimates follow all controls at the scrubbed date and switch routes", async ({
  page,
}) => {
  await openPlayer(page);
  const time = page.locator("#orbit-time"),
    grid = stage(page, "gridHandoff");
  const venus = stage(page, "venusRetransmit");
  const mw = async (reading) => Number(await reading.getAttribute("data-mw"));
  const groundAtStart = await mw(grid);
  await expect(page.locator("#orbit-play")).toHaveAccessibleName(/play/i);
  await expect(venus).toBeHidden();
  await page.locator("#orbit-years").selectOption("5");
  expect(Number(await time.getAttribute("max"))).toBeGreaterThanOrEqual(1825);
  await time.fill("45");
  await expect(time).toHaveValue("45");
  expect(await mw(grid)).not.toBe(groundAtStart);
  const phase = await page.locator("#orbit-date").getAttribute("datetime");
  const baseline = await page.evaluate(() => helios.snapshot().deliveredMW);
  const sunlightScale = (await mw(grid)) / baseline;

  async function matchesSelectedInputs() {
    const expected = await page.evaluate(() =>
      helios.snapshot().stages.map((s) => [s.id, s.outputMW]),
    );
    for (const [key, output] of expected) {
      const reading = stage(page, key);
      if (await reading.isVisible()) {
        expect(await mw(reading)).toBeCloseTo(output * sunlightScale, 3);
      }
    }
    for (const [effect, stageId] of [
      ["angle", "collectionGap"],
      ["radiator", "thermalRejection"],
      ["alignment", "receiverPointing"],
      ["conversion", "microwaveConversion"],
      ["grid", "gridHandoff"],
    ]) {
      const output = expected.find(([key]) => key === stageId)[1];
      const text = await page.locator("#effect-" + effect).innerText();
      expect(Math.abs(firstMW(text) - output * sunlightScale)).toBeLessThan(
        0.51,
      );
    }
    const formattedGrid = (await grid.innerText()) + " MW";
    await expect(page.locator("#effect-grid-value")).toHaveText(formattedGrid);
    expect(await time.inputValue()).toBe("45");
    await expect(page.locator("#orbit-date")).toHaveAttribute(
      "datetime",
      phase,
    );
  }

  for (const [id, value] of [
    ["array-angle", "60"],
    ["radiator-extension", "0"],
    ["relay-alignment", "6"],
  ]) {
    const before = await mw(grid);
    await page.locator("#" + id).fill(value);
    expect(await mw(grid)).toBeLessThan(before);
    await matchesSelectedInputs();
  }
  const before = await mw(grid);
  await page.locator("#downlink-mode").selectOption("optimistic");
  expect(await mw(grid)).toBeGreaterThan(before);
  await matchesSelectedInputs();
  await page.locator("#route-select").selectOption("venus");
  await expect(venus).toBeVisible();
  await matchesSelectedInputs();
  await page.locator("#scenario-select").selectOption("failure");
  await matchesSelectedInputs();
  await page.locator("#array-angle").fill("90");
  expect(await mw(grid)).toBe(0);
  await matchesSelectedInputs();
});

test("Playback responds to live edits, suspends in a background tab, and replays from the end", async ({
  page,
}) => {
  await openPlayer(page);
  const play = page.locator("#orbit-play"),
    time = page.locator("#orbit-time");
  const grid = stage(page, "gridHandoff");
  const angle = page.locator("#array-angle");
  const defaultAngle = await angle.inputValue();
  expect(await currentLineOffset(page)).toBeCloseTo(0, 2);
  await expect(page.locator(".orbit-default")).not.toHaveCSS(
    "stroke-dasharray",
    "none",
  );
  await expect(page.locator(".orbit-line")).toHaveCSS(
    "stroke-dasharray",
    "none",
  );
  await play.click();
  await expect(play).toHaveAccessibleName(/pause/i);
  await expect
    .poll(async () => Number(await time.inputValue()))
    .toBeGreaterThan(0);
  await angle.fill("60");
  expect(await currentLineOffset(page)).toBeGreaterThan(1);
  await angle.fill(defaultAngle);
  expect(await currentLineOffset(page)).toBeCloseTo(0, 2);
  await angle.fill("90");
  expect(await currentLineOffset(page)).toBeGreaterThan(1);
  expect(Number(await grid.getAttribute("data-mw"))).toBe(0);
  await expect(play).toHaveAccessibleName(/pause/i);

  // Chromium headless keeps all tabs visible. Deliver the browser visibility
  // transition explicitly while normal timers and animation frames continue.
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const hiddenDay = await time.inputValue();
  await page.waitForTimeout(400);
  expect(await time.inputValue()).toBe(hiddenDay);
  await page.evaluate(() => {
    delete document.hidden;
    delete document.visibilityState;
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await page.locator("#array-angle").fill("15");
  expect(Number(await grid.getAttribute("data-mw"))).toBeGreaterThan(0);
  const end = await time.getAttribute("max");
  await time.fill(end);
  await expect(play).toHaveAccessibleName(/replay/i);
  await play.click();
  await expect
    .poll(async () => Number(await time.inputValue()))
    .toBeLessThan(Number(end));
  await play.click();
  await expect(play).toHaveAccessibleName(/play/i);
  await page.locator("#orbit-close").click();
  await expect(page.locator("#orbit-panel")).toBeHidden();
});

test.describe("Phone controls", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  test("A phone user can minimize the orbit view, adjust a control and return to its updated estimate", async ({
    page,
  }) => {
    await page.goto("/?route=venus&orbits=1");
    await expect(page.locator("#route-select")).toHaveValue("venus");
    await expect(stage(page, "venusRetransmit")).toBeVisible();
    const panel = page.locator("#orbit-panel"),
      grid = stage(page, "gridHandoff");
    const initial = Number(await grid.getAttribute("data-mw"));
    await page.locator("#orbit-fold").tap();
    await expect(page.locator("#orbit-time")).toBeHidden();
    const control = page.locator("#array-angle");
    await control.scrollIntoViewIfNeeded();
    await control.fill("60");
    await page.locator("#orbit-fold").tap();
    await expect(page.locator("#orbit-time")).toBeVisible();
    expect(Number(await grid.getAttribute("data-mw"))).toBeLessThan(initial);
    const rect = await panel.boundingBox();
    expect(rect.x).toBeGreaterThanOrEqual(-1);
    expect(rect.x + rect.width).toBeLessThanOrEqual(391);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await page.locator("#orbit-close").tap();
    await expect(panel).toBeHidden();
  });
});
