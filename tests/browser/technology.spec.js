import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

async function openSimulator(page) {
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
}

async function downloadReport(page, format) {
  const downloading = page.waitForEvent("download");
  await page.locator(`#export-${format}`).click();
  const download = await downloading;
  return readFile(await download.path(), "utf8");
}

test("The optional technology view preserves a customized mission", async ({
  page,
}) => {
  await openSimulator(page);
  const scenario = page.locator("#scenario-select");
  const panel = page.locator("#technology-view");
  await expect(scenario).toHaveValue("baseline");
  await expect(panel).toBeHidden();

  await scenario.selectOption("improved");
  await page.locator("#route-select").selectOption("venus");
  await page.locator("#primary-action").click();
  await page.locator("#array-angle").fill("23");
  const before = await page.evaluate(() => helios.snapshot());

  await scenario.selectOption("technology");
  await expect(panel).toBeVisible();
  await expect(page.locator("#technology-preset-select")).toHaveValue("today");
  await expect(page.locator("#hud-delivered")).toBeHidden();
  await expect(page.locator("#array-angle")).toBeHidden();

  await scenario.selectOption("improved");
  await expect(panel).toBeHidden();
  await expect(page.locator("#route-select")).toHaveValue("venus");
  await expect(page.locator("#array-angle")).toHaveValue("23");
  expect(await page.evaluate(() => helios.mission().step)).toBe(1);
  expect(await page.evaluate(() => helios.snapshot())).toEqual(before);
});

test("Each benchmark exports the evidence on screen and leaves grid delivery unknown", async ({
  page,
}) => {
  await openSimulator(page);
  await page.locator("#scenario-select").selectOption("technology");
  const selector = page.locator("#technology-preset-select");
  const panel = page.locator("#technology-view");
  const ids = await selector
    .locator("option")
    .evaluateAll((options) => options.map((option) => option.value));
  expect(ids).toContain("today");
  expect(ids.length).toBeGreaterThan(1);

  const summaries = new Set();
  for (const id of ids) {
    await selector.selectOption(id);
    const report = JSON.parse(await downloadReport(page, "json"));
    expect(report.mode).toBe("technology-evidence");
    expect(report.presetId).toBe(id);
    expect(report.gridPowerMW).toBeNull();
    expect(report).not.toHaveProperty("deliveredMW");
    expect(report.parameters.length).toBeGreaterThan(0);
    expect(report.sources.length).toBeGreaterThan(0);
    await expect(panel).toContainText(report.summary);
    await expect(panel).toContainText(
      /unknown|unverified|undemonstrated|not established|not demonstrated/i,
    );
    for (const row of report.parameters) {
      await expect(panel).toContainText(row.label);
      await expect(panel).toContainText(row.value);
    }
    const links = await panel
      .getByRole("link")
      .evaluateAll((anchors) => anchors.map((a) => a.href));
    for (const source of report.sources) {
      expect(source.url).toMatch(/^https:\/\//);
      expect(links).toContain(source.url);
    }
    summaries.add(report.summary);
    if (id === ids.at(-1)) {
      const markdown = await downloadReport(page, "md");
      expect(markdown).toContain(report.presetLabel);
      expect(markdown).toContain(report.sources[0].url);
    }
  }
  expect(summaries.size).toBe(ids.length);

  await selector.selectOption("ground-optical");
  await expect(panel).toContainText("More than 800 W");
  await expect(panel).toContainText("8.6 km");
  await selector.selectOption("deep-space-data");
  await expect(panel).toContainText("307 million miles");
  await expect(panel).not.toContainText("More than 800 W");
});

test("A phone-width benchmark can be changed with the keyboard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openSimulator(page);
  await page.locator("#scenario-select").selectOption("technology");
  const selector = page.locator("#technology-preset-select");
  await expect(selector).toHaveAccessibleName(/\S/);
  await selector.focus();
  await selector.press("ArrowDown");
  await expect(selector).not.toHaveValue("today");
  await expect(selector).toBeFocused();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("The solar component calculator converts the entered cell area into DC power", async ({
  page,
}) => {
  await openSimulator(page);
  await page.locator("#scenario-select").selectOption("technology");
  const selector = page.locator("#technology-preset-select");
  const area = page.locator("#technology-area");
  const panel = page.locator("#technology-view");
  await expect(selector).toHaveValue("today");
  await expect(area).toHaveValue("1");

  await selector.selectOption("solar-cell");
  await expect(area).toHaveValue("1");
  await area.fill("2");
  await area.press("Tab");
  await expect(panel).toContainText(/798(?:[.]3|[.]27)?\s*W(?:\b|e)/i);
  const report = JSON.parse(await downloadReport(page, "json"));
  expect(report.presetId).toBe("solar-cell");
  expect(report.solarCell.areaM2).toBe(2);
  expect(report.solarCell.outputW).toBeCloseTo(798.27, 2);
  expect(report.gridPowerMW).toBeNull();
});
