import { test, expect } from "@playwright/test";

const settings = [
  ["scenario-select", "scenario", /assumptions|baseline|efficienc/i],
  ["route-select", "architecture", /Venus/i],
  ["array-angle", "incidence", /sun|sunlight/i],
  ["radiator-extension", "radiator", /heat|thermal/i],
  ["relay-alignment", "alignment", /receiv|capture/i],
  ["downlink-mode", "conversion", /microwave/i],
];

async function openSimulator(page) {
  await page.goto("/");
  await page.waitForFunction(() => Boolean(window.helios?.snapshot()));
}

async function missionState(page) {
  return page.evaluate(() => ({
    mission: window.helios.mission(),
    result: window.helios.snapshot(),
  }));
}

test("All six settings describe their meaning without changing mission inputs", async ({
  page,
}) => {
  await openSimulator(page);
  const before = await missionState(page);
  const tooltip = page.locator("#helios-tooltip");

  for (const [id, key, concept] of settings) {
    const control = page.locator(`#${id}`);
    const help = page.locator(`.help-trigger[data-help="${key}"]`);
    await expect(control).toHaveAccessibleDescription(concept);
    await expect(help).toHaveAccessibleName(/\S/);
    await help.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveAttribute("role", "tooltip");
    await expect(tooltip).toContainText(concept);
    await page.keyboard.press("Escape");
    await expect(tooltip).toBeHidden();
  }
  expect(await missionState(page)).toEqual(before);

  // The explanation must not intercept arrow keys intended for the slider.
  const slider = page.locator("#array-angle");
  const angle = Number(await slider.inputValue());
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await expect(slider).toHaveValue(String(angle + 1));
});

test("Orbit help explains the preview on hover and keyboard focus before opening it", async ({
  page,
}) => {
  await openSimulator(page);
  const launcher = page.locator("#orbit-open");
  const tip = page.getByRole("tooltip");
  const panel = page.locator("#orbit-panel");
  await expect(launcher).toHaveAccessibleDescription(/power/i);
  await launcher.hover();
  await expect(tip).toContainText(/settings|controls|sliders/i);
  await expect(tip).toContainText(/date|time|year/i);
  await expect(panel).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();

  await launcher.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(launcher).toBeFocused();
  await expect(tip).toBeVisible();
  await expect(launcher).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Enter");
  await expect(panel).toBeVisible();
  await expect(launcher).toHaveAttribute("aria-expanded", "true");
});

test("Keyboard users can read map objects and route-specific help", async ({
  page,
}) => {
  await openSimulator(page);
  const tooltip = page.locator("#helios-tooltip");
  const relay = page.locator(".map-hotspot[data-help=relay]");
  await expect(relay).toBeHidden();
  await page.locator("#route-select").selectOption("venus");
  await expect(relay).toBeVisible();
  const before = await missionState(page);
  // Tab back onto the actual map button so this goes through browser focus navigation.
  await relay.focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await expect(relay).toBeFocused();
  await expect(tooltip).toBeVisible();
  await expect(tooltip).toContainText(/relay|retransmit|Venus/i);
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await expect(relay).toBeFocused();
  expect(await missionState(page)).toEqual(before);

  await page.locator("#route-select").selectOption("direct");
  await expect(relay).toBeHidden();
  await expect(page.locator(".map-hotspot[data-help=earth]")).toBeVisible();
  const stageHelp = page.locator("#stage-ledger [data-help=venusRetransmit]");
  await expect(stageHelp).toHaveCount(0);
  await page.locator("#route-select").selectOption("venus");
  await stageHelp.focus();
  await expect(tooltip).toContainText(/Venus|relay/i);
  await page.keyboard.press("Escape");
  await expect(tooltip).toBeHidden();
  await page.locator("#route-select").selectOption("direct");
  await expect(stageHelp).toHaveCount(0);
});

test.describe("Touch help", () => {
  test.use({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  });

  test("A phone user can read orbit help separately and open the window with one tap", async ({
    page,
  }) => {
    await openSimulator(page);
    const help = page.locator("#orbit-help");
    const launcher = page.locator("#orbit-open");
    const panel = page.locator("#orbit-panel");
    const tip = page.getByRole("tooltip");
    const before = await missionState(page);
    await help.tap();
    await expect(tip).toContainText(/power/i);
    await expect(tip).toContainText(/settings|controls|sliders/i);
    await expect(panel).toBeHidden();
    expect(await missionState(page)).toEqual(before);
    await help.tap();
    await expect(tip).toBeHidden();
    await launcher.tap();
    await expect(panel).toBeVisible();
    await expect(tip).toBeHidden();

    const fold = page.locator("#orbit-fold");
    await fold.tap();
    await expect(fold).toHaveAccessibleName(/expand/i);
    await page.locator("#orbit-fold-help").tap();
    await expect(tip).toContainText(/power/i);
    await expect(page.locator("#orbit-body")).toBeHidden();
    await expect(fold).toHaveAttribute("aria-expanded", "false");
    await fold.tap();
    await expect(page.locator("#orbit-body")).toBeVisible();
    await expect(tip).toBeHidden();
  });

  test("A phone user can tap help, read it within the viewport and dismiss it", async ({
    page,
  }) => {
    await openSimulator(page);
    const before = await missionState(page);
    const tooltip = page.locator("#helios-tooltip");
    const help = page.locator(".help-trigger[data-help=alignment]");
    await help.tap();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText(/receiv|capture/i);
    const positioning = await tooltip.evaluate((element) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return {
        left,
        right,
        top,
        bottom,
        width: window.innerWidth,
        height: window.innerHeight,
        pageWidth: document.documentElement.scrollWidth,
      };
    });
    expect(positioning.left).toBeGreaterThanOrEqual(0);
    expect(positioning.top).toBeGreaterThanOrEqual(0);
    expect(positioning.right).toBeLessThanOrEqual(positioning.width + 1);
    expect(positioning.bottom).toBeLessThanOrEqual(positioning.height + 1);
    expect(positioning.pageWidth).toBeLessThanOrEqual(positioning.width + 1);

    await help.tap();
    await expect(tooltip).toBeHidden();
    await help.tap();
    await expect(tooltip).toBeVisible();
    await page.locator("#directive-title").tap();
    await expect(tooltip).toBeHidden();
    expect(await missionState(page)).toEqual(before);
  });
});
