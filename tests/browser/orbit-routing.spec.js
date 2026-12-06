import { test, expect } from "@playwright/test";

const start = "2033-05-07T12:00Z";
const output = (page, id) =>
  page.locator(`#orbit-panel [data-orbit-stage="${id}"]`);

async function state(page) {
  return page.locator("#orbit-panel").evaluate((panel) => ({
    date: panel.querySelector("#orbit-date").dateTime,
    stations: Object.fromEntries(
      Array.from(panel.querySelectorAll("[data-orbit-stage]"), (cell) => [
        cell.dataset.orbitStage,
        Number(cell.dataset.mw),
      ]),
    ),
    grid: document.querySelector("#effect-grid-value").textContent,
    change: document.querySelector("#effect-grid-change").textContent,
    alignment: document.querySelector("#effect-alignment").textContent,
    conversion: document.querySelector("#effect-conversion").textContent,
  }));
}

async function chart(page) {
  return page.locator(".orbit-trace").evaluate((container) => {
    const trace = container.querySelector(".orbit-line");
    // Test the rendered chart in SVG coordinates; implementations can apply a
    // separate common scale to the current and reference curves.
    const yAtStart = (path) => {
      const point = path.getPointAtLength(0);
      return point.matrixTransform(path.getCTM()).y;
    };
    const marker = container.querySelector("#orbit-grid-marker");
    const markerPosition = new DOMPoint(
      marker.cx.baseVal.value,
      marker.cy.baseVal.value,
    ).matrixTransform(marker.getCTM());
    const zero = new DOMPoint(0, 31).matrixTransform(marker.getCTM()).y;
    return {
      current: yAtStart(trace),
      reference: yAtStart(container.querySelector(".orbit-default")),
      marker: markerPosition.y,
      zero,
    };
  });
}

test("Automatic fallback uses the relay's power and returns to the direct path when it clears", async ({
  page,
}) => {
  await page.goto("/?route=direct&orbits=1&routing=auto&at=" + start);
  const policy = page.locator("#orbit-routing"),
    route = page.locator("#orbit-route"),
    status = page.locator("#orbit-link-status"),
    architecture = page.locator("#route-select");
  await expect(policy).toHaveValue("auto");
  await expect(route).toHaveAttribute("data-route", "venus");
  await expect(status).toHaveAttribute("data-state", "fallback");
  await expect(status).toHaveAttribute("data-availability", "venus");
  await expect(architecture).toHaveValue("direct");
  expect(await page.evaluate(() => helios.snapshot().route)).toBe("direct");
  const originalGrid = await output(page, "gridHandoff").getAttribute(
    "data-mw",
  );
  await page.locator("#array-angle").fill("60");
  const autoRelay = await state(page);
  expect(autoRelay.stations.gridHandoff).toBeGreaterThan(0);
  expect(autoRelay.stations.gridHandoff).toBeLessThan(Number(originalGrid));
  expect(autoRelay.stations.venusRetransmit).toBeGreaterThan(0);
  expect(autoRelay.grid).toBe(
    (await output(page, "gridHandoff").innerText()) + " MW",
  );
  expect(autoRelay.change).toMatch(/[−-][\d.]+ MW/);
  const fallbackForecast = await chart(page);
  expect(fallbackForecast.current).toBeLessThan(fallbackForecast.zero);
  expect(fallbackForecast.current).toBeGreaterThan(fallbackForecast.reference);
  expect(fallbackForecast.marker).toBeCloseTo(fallbackForecast.current, 1);

  await policy.selectOption("manual");
  await expect(route).toHaveAttribute("data-route", "direct");
  await expect(status).toHaveAttribute("data-state", "blocked");
  expect((await state(page)).stations.gridHandoff).toBe(0);
  const manualForecast = await chart(page);
  expect(manualForecast.current).toBeCloseTo(manualForecast.zero, 1);
  expect(manualForecast.reference).toBeCloseTo(manualForecast.zero, 1);
  await architecture.selectOption("venus");
  await page.locator("#array-angle").fill("60");
  expect(await state(page)).toEqual(autoRelay);

  // With both paths clear on day 1, auto selects direct even while the user's
  // desired mission architecture is Venus. Capture a manual direct comparison.
  await page.locator("#orbit-time").fill("1");
  const manualVenus = await state(page);
  await policy.selectOption("auto");
  await expect(route).toHaveAttribute("data-route", "direct");
  await expect(status).toHaveAttribute("data-availability", "direct");
  await expect(architecture).toHaveValue("venus");
  expect(await page.evaluate(() => helios.snapshot().route)).toBe("venus");
  const automaticDirect = await state(page);
  expect(automaticDirect.stations.gridHandoff).toBeGreaterThan(
    manualVenus.stations.gridHandoff,
  );
  await expect(output(page, "venusCapture")).toBeHidden();
  await policy.selectOption("manual");
  expect(await state(page)).toEqual(manualVenus);
  await architecture.selectOption("direct");
  await page.locator("#array-angle").fill("60");
  expect(await state(page)).toEqual(automaticDirect);

  // Scrub backward and forward without changing policy to verify both switches.
  await policy.selectOption("auto");
  await page.locator("#orbit-time").fill("0");
  expect(await state(page)).toEqual(autoRelay);
  await page.locator("#orbit-time").fill("1");
  expect(await state(page)).toEqual(automaticDirect);
});

test("Automatic routing requires both Venus legs when the direct path is blocked", async ({
  page,
}) => {
  await page.goto("/");
  const choices = await page.evaluate(async () => {
    const { chooseOrbitRoute } = await import("/src/orbit-routing.js");
    const cases = [];
    for (const directBlocked of [false, true]) {
      for (const firstBlocked of [false, true]) {
        for (const secondBlocked of [false, true]) {
          const direct = { firstBlocked: directBlocked, secondBlocked: false };
          const relay = { firstBlocked, secondBlocked };
          const result = chooseOrbitRoute("auto", direct, relay);
          cases.push({
            directBlocked,
            firstBlocked,
            secondBlocked,
            availability: result.availability,
            fallback: result.fallback,
          });
        }
      }
    }
    return cases;
  });
  for (const item of choices) {
    const preferred = item.directBlocked
      ? item.firstBlocked || item.secondBlocked
        ? "outage"
        : "venus"
      : "direct";
    expect(item.availability, JSON.stringify(item)).toBe(preferred);
    expect(item.fallback).toBe(preferred === "venus");
  }
});

test("During a simultaneous outage the automatic preview reports zero and recovers", async ({
  page,
}) => {
  // Use synthetic link states for this six-hour window. No simultaneous
  // interruption was found in an hourly sweep of the ephemeris fitting range.
  await page.route("**/src/orbit-scene.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: `export * from "./orbit-scene.js?real";
import {solarLinkState as actual} from "./orbit-scene.js?real";
export function solarLinkState(time, route) {
  if (time >= Date.UTC(2033,4,7,12) && time < Date.UTC(2033,4,7,18))
    return route === "direct" ? {firstBlocked:true,secondBlocked:false} : {firstBlocked:false,secondBlocked:true};
  return actual(time,route);
}`,
    }),
  );
  await page.goto("/?route=venus&orbits=1&routing=auto&at=" + start);
  const status = page.locator("#orbit-link-status");
  await expect(status).toHaveAttribute("data-availability", "outage");
  await expect(status).toHaveAttribute("data-state", "blocked");
  await expect(status).toContainText(/Helios.*Gaia/);
  await expect(status).toContainText(/Venus.*Gaia/);
  expect((await state(page)).stations.gridHandoff).toBe(0);
  await expect(page.locator("#effect-grid-value")).toHaveText("0 MW");
  const forecast = await chart(page);
  expect(forecast.current).toBeCloseTo(forecast.zero, 1);
  expect(forecast.reference).toBeCloseTo(forecast.zero, 1);
  expect(forecast.marker).toBeCloseTo(forecast.zero, 1);
  await page.locator("#orbit-time").fill("1");
  await expect(status).toHaveAttribute("data-availability", "direct");
  expect((await state(page)).stations.gridHandoff).toBeGreaterThan(0);
});
