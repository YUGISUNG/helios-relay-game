import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("The route comparison, annual energy and report use the same span and current settings", async ({
  page,
}) => {
  await page.goto("/?at=2033-05-07T12:00Z&orbits=1");
  await page.locator("#orbit-availability summary").click();
  const table = page.locator("#orbit-availability-table");
  const direct = table.locator('[data-route="direct"] td');
  const venus = table.locator('[data-route="venus"] td');
  await expect(direct.nth(0)).toHaveText(/[1-9]/);
  await expect(venus.nth(0)).toHaveText(/[1-9]/);
  await page.locator("#orbit-years").selectOption("5");
  await expect(page.locator("#orbit-availability-period")).toContainText(
    "2038-05-07 12:00 UTC",
  );
  const gap = await direct.nth(2).innerText();
  await expect(direct.nth(2)).toHaveText(/h$/);

  const download = page.waitForEvent("download");
  await page.locator("#export-json").click();
  const report = JSON.parse(
    await readFile(await (await download).path(), "utf8"),
  );
  const period = report.routeAvailability;
  expect(period.durationHours).toBe(1826 * 24);
  for (const [route, cells] of [
    ["direct", direct],
    ["venus", venus],
  ]) {
    const data = period.routes[route];
    expect(
      Number((await cells.nth(0).innerText()).replaceAll(",", "")),
    ).toBeCloseTo(data.averageGridMW, 3);
    expect(
      Number((await cells.nth(1).innerText()).replaceAll(",", "")),
    ).toBeCloseTo(data.totalMWh, 3);
    expect(data.totalMWh / period.durationHours).toBe(data.averageGridMW);
  }
  await page.locator("#array-angle").fill("90");
  await expect(direct.nth(0)).toHaveText("0");
  await expect(venus.nth(1)).toHaveText("0");
  await expect(direct.nth(2)).toHaveText(gap);
});
