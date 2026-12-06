import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

const snapshot = (page) => page.evaluate(() => window.helios.snapshot());
const mission = (page) => page.evaluate(() => window.helios.mission());

test("An optional annual run controls the live mission, respects the selected route, and restores manual work", async ({
  page,
}) => {
  await page.goto("/?at=2033-05-01T00:00Z");
  const start = page.locator("#auto-start");
  const play = page.locator("#auto-play");
  const timeline = page.locator("#auto-time");
  const date = page.locator("#auto-date");
  await expect(start).toBeVisible();
  await expect(page.locator("#auto-body")).toBeHidden();
  await page.locator("#primary-action").click();
  await page.locator("#array-angle").fill("24");
  await page.locator("#radiator-extension").fill("72");
  await page.locator("#review-collector-count").fill("400");
  const before = await snapshot(page);
  const manual = await mission(page);

  await start.click();
  await expect(play).toHaveAccessibleName(/pause/i);
  await expect(page.locator("#route-select")).toBeDisabled();
  await expect(page.locator("#array-angle")).toBeDisabled();
  await expect
    .poll(async () => Number(await timeline.inputValue()))
    .toBeGreaterThan(0);
  await play.click();
  await timeline.fill("6.5");
  await expect(date).toHaveAttribute("datetime", "2033-05-07T12:00:00.000Z");
  const blocked = await snapshot(page);
  expect(blocked.mode).toBe("automatic-year");
  expect(blocked.route).toBe("direct");
  expect(blocked.deliveredMW).toBe(0);
  await expect(page.locator("#auto-reason")).toContainText(/Sun|block/i);
  await expect(page.locator("#array-angle")).toHaveValue(
    String(blocked.controls.angle),
  );
  await expect(page.locator("#radiator-extension")).toHaveValue(
    String(blocked.controls.radiator),
  );

  await timeline.fill("45");
  const clear = await snapshot(page);
  expect(clear.deliveredMW).toBeGreaterThan(0);
  expect([clear.controls.angle, clear.controls.radiator]).not.toEqual([
    blocked.controls.angle,
    blocked.controls.radiator,
  ]);
  expect(clear.controls.angle).not.toEqual(before.controls.angle);
  const download = page.waitForEvent("download");
  await page.locator("#export-json").click();
  const saved = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  expect(saved.mode).toBe("automatic-year");
  expect(saved.collector.collectorCount).toBe(400);
  expect(saved.collector.areaPerSatelliteM2).toBeCloseTo(saved.collector.areaM2 / 400, 8);
  expect(saved.selectedUTC).toBe(await date.getAttribute("datetime"));
  expect(saved.deliveredMW).toBe(clear.deliveredMW);
  expect(saved.cumulativeMWh).toBeGreaterThan(0);
  await expect(play).toHaveAccessibleName(/resume|play/i);

  await page.locator("#auto-exit").click();
  await expect(start).toBeVisible();
  await expect(page.locator("#array-angle")).toBeEnabled();
  expect(await snapshot(page)).toEqual(before);
  expect(await mission(page)).toEqual(manual);
});

test("The one-year demo stops at the calendar endpoint and can replay on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?autoplay=1&at=2028-02-29T00:00Z&route=venus");
  const play = page.locator("#auto-play");
  const time = page.locator("#auto-time");
  await expect(play).toHaveAccessibleName(/pause/i);
  await play.click();
  expect(Number(await time.getAttribute("max"))).toBe(365);
  await time.fill("364.9");
  await play.click();
  await expect(play).toHaveAccessibleName(/replay/i);
  await expect(page.locator("#auto-date")).toHaveAttribute(
    "datetime",
    "2029-02-28T00:00:00.000Z",
  );
  const complete = await snapshot(page);
  expect(complete.playbackStatus).toBe("complete");
  expect(complete.route).toBe("venus");
  expect(complete.cumulativeMWh).toBeGreaterThan(0);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await play.click();
  await expect(play).toHaveAccessibleName(/pause/i);
  await expect
    .poll(async () => Number(await time.inputValue()))
    .toBeLessThan(30);
  await page.locator("#auto-exit").click();
  await expect(page.locator("#route-select")).toHaveValue("venus");
});
