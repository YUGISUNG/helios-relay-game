function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function presetPicker(presets, selectedId, onSelect) {
  const field = element("div", "tech-picker");
  const label = element("label", "", "Technology preset");
  const select = element("select");
  label.htmlFor = select.id = "technology-preset-select";
  for (const preset of presets) {
    select.add(new Option(preset.label, preset.id));
  }
  select.value = selectedId;
  select.addEventListener("change", () => onSelect(select.value));
  field.append(label, select);
  return field;
}

function parameterList(parameters) {
  const section = element("section", "tech-parameters");
  const list = element("dl");
  for (const parameter of parameters) {
    const row = element("div", "tech-parameter");
    const description = element("dd");
    description.append(element("strong", "", parameter.value));
    if (parameter.detail) {
      description.append(element("p", "", parameter.detail));
    }
    row.append(element("dt", "", parameter.label), description);
    list.append(row);
  }
  section.append(element("h3", "", "Preset settings"), list);
  return section;
}

function sourcesList(sources) {
  const section = element("section", "tech-sources");
  const list = element("ul");
  for (const source of sources) {
    const item = element("li");
    const link = element("a", "", source.title);
    link.href = source.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    item.append(link);
    list.append(item);
  }
  section.append(element("h3", "", "Sources"), list);
  return section;
}

const formatNumber = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 8,
});

function displayWatts(watts) {
  const value =
    watts >= 1e9 || (watts > 0 && watts < 0.001)
      ? watts.toExponential(2)
      : watts.toLocaleString("en-US", { maximumSignificantDigits: 3 });
  return value + " W";
}

function solarEstimate(solarCell, onAreaChange) {
  const section = element("section", "tech-solar");
  const heading = element("h3", "", "Solar cell output under test conditions");
  const conditions = element(
    "p",
    "tech-solar-conditions",
    "Each square metre of active cell receives " +
      formatNumber.format(solarCell.irradianceWPerM2) +
      " W of test light. The published rating converts " +
      formatNumber.format(solarCell.efficiency * 100) +
      "% to electricity.",
  );
  const controls = element("div", "tech-solar-controls");
  const field = element("div");
  const label = element("label", "", "Active cell area (m²)");
  const input = element("input");
  label.htmlFor = input.id = "technology-area";
  input.type = "number";
  input.min = "0";
  input.step = "any";
  input.required = true;
  input.value = solarCell.areaM2;
  input.dataset.committed = input.value;
  field.append(label, input);

  const result = element("div");
  const resultLabel = element("span", "", "Estimated DC electricity");
  resultLabel.id = "technology-solar-output-label";
  const output = element("output", "", displayWatts(solarCell.outputW));
  output.id = "technology-solar-output";
  output.htmlFor.add(input.id);
  output.setAttribute("aria-labelledby", resultLabel.id);
  result.append(resultLabel, output);
  controls.append(field, result);
  const error = element("p", "tech-input-error");
  error.id = "technology-area-error";
  error.hidden = true;
  input.setAttribute("aria-describedby", error.id);
  input.addEventListener("input", () => {
    const area = input.valueAsNumber;
    const wattsPerM2 = solarCell.irradianceWPerM2 * solarCell.efficiency;
    const fits = Number.isFinite(area * wattsPerM2);
    const valid = input.validity.valid && fits;
    input.setAttribute("aria-invalid", String(!valid));
    error.hidden = valid;
    if (valid) {
      input.dataset.committed = input.value;
      onAreaChange(area);
    } else {
      error.textContent =
        Number.isFinite(area) && area >= 0 && !fits
          ? "Enter a smaller cell area."
          : "Enter zero or a positive area in square metres.";
      output.textContent = "—";
    }
  });
  input.addEventListener("blur", () => {
    if (input.getAttribute("aria-invalid") !== "true") return;
    input.value = input.dataset.committed;
    input.removeAttribute("aria-invalid");
    error.hidden = true;
    onAreaChange(input.valueAsNumber);
  });
  section.append(heading, controls, error, conditions);
  return section;
}

export function renderTechnologyView(
  root,
  report,
  presets,
  onSelect,
  onAreaChange,
) {
  // Keep the native number field in place during typing, including a trailing decimal.
  const areaField = root.querySelector("#technology-area");
  if (
    areaField &&
    report.solarCell &&
    root.dataset.presetId === report.presetId &&
    areaField.valueAsNumber === report.solarCell.areaM2
  ) {
    root.querySelector("#technology-solar-output").value = displayWatts(
      report.solarCell.outputW,
    );
    return;
  }
  root.dataset.presetId = report.presetId;
  const restoreFocus = root.querySelector("select") === document.activeElement;
  const header = element("header", "tech-header");
  const intro = element("div", "tech-intro");
  const title = element("h2", "", report.presetLabel);
  title.id = "technology-view-title";
  intro.append(title, element("p", "", report.summary));
  const picker = presetPicker(presets, report.presetId, onSelect);
  header.append(intro, picker);

  const content = element("div", "tech-content");
  const grid = element("section", "tech-grid-result");
  grid.append(
    element("h3", "", "Earth grid power"),
    element("strong", "", "Unknown"),
    element("p", "", report.gridStatus),
  );
  const context = element("section", "tech-context");
  context.append(
    element("h3", "", "What this preset covers"),
    element("p", "", report.context),
  );
  const rail = element("div", "tech-rail");
  const sources = sourcesList(report.sources);
  if (report.reviewedDate) {
    const stamp = element("p", "tech-reviewed", "Sources checked ");
    const date = element("time", "", report.reviewedDate);
    date.dateTime = report.reviewedDate;
    stamp.append(date);
    sources.append(stamp);
  }
  rail.append(grid, context, sources);
  const settings = element("div", "tech-settings");
  if (report.solarCell)
    settings.append(solarEstimate(report.solarCell, onAreaChange));
  settings.append(parameterList(report.parameters));
  content.append(settings, rail);

  root.setAttribute("aria-labelledby", title.id);
  root.replaceChildren(header, content);
  if (restoreFocus)
    picker.querySelector("select").focus({ preventScroll: true });
}
