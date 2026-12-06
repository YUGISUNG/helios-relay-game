import { helpContent } from "./help-content.js";

const selector = "[data-help]";
const settingNames = {
  scenario: "Scenario",
  architecture: "Architecture",
  incidence: "Panel incidence",
  radiator: "Radiator setting",
  alignment: "Alignment offset proxy",
  conversion: "Conversion assumption",
  slowOrbit: "Slow orbit",
  quality: "Rendering quality",
};

// Keep native labels and controls intact. A separate button lets touch users
// read the explanation before opening a selector or moving a slider.
function addSettingButtons() {
  for (const control of document.querySelectorAll("[data-setting-help]")) {
    const key = control.dataset.settingHelp;
    const label = control.labels[0];
    const row = document.createElement("div");
    row.className = "setting-label";
    label.before(row);
    const output = label.querySelector("output");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "help-trigger";
    button.setAttribute("aria-label", "About " + settingNames[key]);
    button.textContent = "?";
    for (const target of [label, control, button]) target.dataset.help = key;
    row.append(label, button);
    if (output) row.append(output);
  }
}

export function initHelp(getScenario, getCollector) {
  addSettingButtons();
  // Stable description IDs work before a screen reader focuses any control,
  // including ledger rows regenerated when simulation inputs change.
  const definitions = document.createElement("div");
  definitions.hidden = true;
  for (const [key, text] of Object.entries(helpContent)) {
    const entry = document.createElement("span");
    entry.id = "help-" + key;
    entry.textContent = text;
    definitions.append(entry);
  }
  document.body.append(definitions);
  for (const target of document.querySelectorAll(selector)) {
    const ids = new Set(
      (target.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .filter(Boolean),
    );
    ids.add("help-" + target.dataset.help);
    target.setAttribute("aria-describedby", [...ids].join(" "));
  }

  const tip = document.createElement("div");
  tip.id = "helios-tooltip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  const heading = document.createElement("strong");
  const copy = document.createElement("p");
  const detail = document.createElement("small");
  tip.append(heading, copy, detail);
  document.body.append(tip);

  let anchor = null,
    pinned = false,
    hideTimer,
    hoverTimer;
  let previousDescription;
  let keyboard = true;
  function clearTimers() {
    clearTimeout(hideTimer);
    clearTimeout(hoverTimer);
  }
  function restoreDescription() {
    if (!anchor) return;
    if (previousDescription)
      anchor.setAttribute("aria-describedby", previousDescription);
    else anchor.removeAttribute("aria-describedby");
  }
  function close() {
    clearTimers();
    restoreDescription();
    tip.hidden = true;
    anchor = null;
    pinned = false;
  }

  function place() {
    if (!anchor) return;
    const bounds = anchor.getBoundingClientRect();
    const screen = window.visualViewport;
    const left = screen?.offsetLeft ?? 0,
      top = screen?.offsetTop ?? 0;
    const width = screen?.width ?? document.documentElement.clientWidth;
    const height = screen?.height ?? window.innerHeight;
    const bottom = top + height,
      right = left + width;
    if (
      !bounds.width ||
      !anchor.isConnected ||
      bounds.bottom <= top ||
      bounds.top >= bottom ||
      bounds.right <= left ||
      bounds.left >= right
    ) {
      close();
      return;
    }
    // On a zoomed map, anchor to the visible portion of an object.
    const clip = anchor.closest("#network-viewport")?.getBoundingClientRect();
    const x1 = Math.max(left, bounds.left, clip?.left ?? left);
    const x2 = Math.min(right, bounds.right, clip?.right ?? right);
    const y1 = Math.max(top, bounds.top, clip?.top ?? top);
    const y2 = Math.min(bottom, bounds.bottom, clip?.bottom ?? bottom);
    if (x2 <= x1 || y2 <= y1) {
      close();
      return;
    }
    const pad = 9;
    tip.style.maxWidth = Math.max(1, width - 2 * pad) + "px";
    const box = tip.getBoundingClientRect();
    const x = Math.max(
      left + pad,
      Math.min((x1 + x2 - box.width) / 2, right - pad - box.width),
    );
    const below = y2 + pad;
    const above = y1 - pad - box.height;
    // Prefer the space above a setting so its menu or slider remains usable.
    const preferAbove =
      Boolean(anchor.closest(".setting-label")) ||
      anchor.hasAttribute("data-setting-help");
    let y = below;
    if (
      (preferAbove && above >= top + pad) ||
      below + box.height > bottom - pad
    ) {
      y = Math.max(top + pad, Math.min(above, bottom - box.height - pad));
    }
    tip.style.left = x + "px";
    tip.style.top = y + "px";
  }

  function show(target, pin = false) {
    const key = target.dataset.help;
    if (!Object.hasOwn(helpContent, key)) return;
    clearTimers();
    const title =
      settingNames[key] ||
      target.dataset.helpTitle ||
      target.getAttribute("aria-label")?.replace(/^About (the )?/i, "") ||
      target.textContent.trim();
    heading.textContent = title.charAt(0).toUpperCase() + title.slice(1);
    copy.textContent = helpContent[key];
    const mode = document.getElementById("downlink-mode");
    detail.textContent =
      key === "conversion"
        ? mode.selectedOptions[0].text +
          " converts " +
          Math.round(getScenario().downlinkModes[mode.value] * 100) +
          "% of Gaia’s electrical input into microwaves."
        : "";
    if (key === "collector") {
      const collector = getCollector?.();
      if (collector) {
        const area = collector.areaM2.toLocaleString("en-US", {
          maximumSignificantDigits: 4,
        });
        const count = collector.collectorCount.toLocaleString("en-US");
        detail.textContent = `Total collecting area: about ${area} m² across ${count} ${collector.collectorCount === 1 ? "satellite" : "satellites"}. Change the collector count or total area above the map.`;
      }
    }
    detail.hidden = !detail.textContent;
    if (target !== anchor) {
      restoreDescription();
      previousDescription = target.getAttribute("aria-describedby");
      const otherIds = (previousDescription || "")
        .split(/\s+/)
        .filter((id) => id && id !== "help-" + key);
      target.setAttribute("aria-describedby", [...otherIds, tip.id].join(" "));
      anchor = target;
    }
    pinned = pin;
    tip.hidden = false;
    place();
  }
  function laterClose() {
    clearTimers();
    hideTimer = setTimeout(close, 160);
  }
  const targetOf = (node) => node?.closest?.(selector);
  document.addEventListener("pointerover", (event) => {
    if (event.pointerType === "touch" || pinned) return;
    if (tip.contains(event.target)) {
      clearTimers();
      return;
    }
    const target = targetOf(event.target);
    if (!target || target.contains(event.relatedTarget)) return;
    clearTimers();
    hoverTimer = setTimeout(() => show(target), 180);
  });
  document.addEventListener("pointerout", (event) => {
    if (event.pointerType === "touch" || pinned) return;
    const target = targetOf(event.target);
    if (!target && !tip.contains(event.target)) return;
    if (
      target?.contains(event.relatedTarget) ||
      tip.contains(event.relatedTarget)
    )
      return;
    if (keyboard && target === document.activeElement && target === anchor)
      return;
    laterClose();
  });
  document.addEventListener("focusin", (event) => {
    const target = targetOf(event.target);
    if (target && keyboard) show(target);
  });
  document.addEventListener("focusout", (event) => {
    if (event.target === anchor) close();
  });
  document.addEventListener("pointerdown", (event) => {
    keyboard = false;
    if (!tip.contains(event.target) && targetOf(event.target) !== anchor)
      close();
  });
  document.addEventListener("keydown", (event) => {
    keyboard = true;
    if (event.key === "Escape") close();
  });
  document.addEventListener("click", (event) => {
    const target = targetOf(event.target);
    if (!target || tip.contains(event.target)) return;
    const isHelpOnly = target.matches(
      ".help-trigger, .map-hotspot, .term-help, [tabindex='0']:not(input, select, button, summary)",
    );
    if (isHelpOnly) {
      if (anchor === target && pinned) close();
      else show(target, true);
    } else close(); // Let action buttons, form labels and menus act on the first tap.
  });
  document.addEventListener("input", close);
  document.addEventListener("change", close);
  document.addEventListener("scroll", place, { capture: true, passive: true });
  window.addEventListener("resize", place);
  window.visualViewport?.addEventListener("resize", place);
  window.visualViewport?.addEventListener("scroll", place);
  window.addEventListener("blur", close);
}
