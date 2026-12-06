import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("A reviewer can follow an area change through both routes and export it", async ({
  page,
}) => {
  await page.goto("/?at=2033-05-01T00:00Z");
  const snapshot = () => page.evaluate(() => window.helios.snapshot());
  const details = page.locator("#review-collector");
  await details.locator("summary").first().click();
  const initial = await snapshot();
  const area = page.locator("#review-area");
  const capture = page.locator("#review-capture");
  await area.fill("1000");
  await area.press("Tab");
  const sized = await snapshot();
  expect(sized.collector.areaM2).toBe(1000);
  expect(sized.incidentSolarMW).toBeCloseTo(9.08267, 4);
  const localOutput = page.locator("#review-location-electric");
  const mercuryOutput = await localOutput.innerText();
  await page.locator("#review-location").selectOption("earth");
  await expect(localOutput).not.toHaveText(mercuryOutput);
  expect(await snapshot()).toEqual(sized);
  await capture.fill("3.5");
  await capture.press("Tab");
  const lower = await snapshot();
  expect(lower.deliveredMW).toBeCloseTo(sized.deliveredMW / 10, 9);
  await page.locator("#route-select").selectOption("venus");
  const via = await snapshot();
  expect(via.collector.areaM2).toBe(1000);
  expect(via.collector.spaceCapture).toBeCloseTo(0.035);
  expect(via.deliveredMW).toBeLessThan(lower.deliveredMW);
  const download = page.waitForEvent("download");
  await page.locator("#export-json").click();
  const saved = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(saved.routeAvailability.routes.direct.referenceGridMW).toBeCloseTo(
    lower.deliveredMW,
    8,
  );
  expect(saved.routeAvailability.routes.venus.referenceGridMW).toBeCloseTo(
    via.deliveredMW,
    8,
  );
  expect(saved.controls.areaM2).toBe(1000);
  await page.locator("#scenario-select").selectOption("technology");
  await expect(details).toBeHidden();
  await page.locator("#scenario-select").selectOption("baseline");
  expect(await snapshot()).toEqual(via);
  await page.locator("#reset-action").click();
  expect((await snapshot()).collector.areaM2).toBe(initial.collector.areaM2);
});

test("The swarm divides the selected area without multiplying grid output", async ({
  page,
}) => {
  await page.goto("/?at=2033-05-01T00:00Z");
  const count = page.getByRole("spinbutton", { name: "Number of satellites" });
  const each = page.locator("#review-per-satellite");
  const snapshot = () => page.evaluate(() => window.helios.snapshot());
  await expect(count).toHaveValue("2000");
  await expect(each).toContainText("99.09 m² per satellite");
  const initial = await snapshot();

  await count.fill("1");
  await expect(each).toContainText("445.17 m on each side");
  expect((await snapshot()).deliveredMW).toBe(initial.deliveredMW);
  await count.fill("0.5");
  await expect(count).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#review-count-error")).toContainText("whole number");
  await count.press("Tab");
  await expect(count).toHaveValue("1");

  await count.fill("100");
  await page.locator("#review-collector summary").first().click();
  await page.locator("#review-area").fill("10000");
  await expect(each).toContainText("100 m² per satellite");
  await expect(each).toContainText("10 m on each side");
  await page.locator("#route-select").selectOption("venus");
  await expect(count).toHaveValue("100");
  expect((await snapshot()).collector.areaPerSatelliteM2).toBe(100);
  await page.locator("#auto-start").click();
  await expect(page.locator("#review-collector-count")).toBeDisabled();
  expect((await snapshot()).collector.collectorCount).toBe(100);
  await page.locator("#auto-exit").click();
  await expect(count).toBeEnabled();
  await expect(count).toHaveValue("100");
});

test("A phone user can inspect collector scale directly from the map", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.locator('.map-hotspot[data-help="collector"]').click();
  await expect(page.locator("#helios-tooltip")).toContainText(
    /collecting area.*m²/i,
  );
  await page.keyboard.press("Escape");
  await page.locator("#review-collector summary").first().click();
  await expect(page.locator("#review-area")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
