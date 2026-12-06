import { MAX_COLLECTOR_AREA_M2, MAX_COLLECTOR_COUNT } from "./model.js";

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const wholeArea = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const percent = new Intl.NumberFormat("en-US", {
  style: "percent",
  maximumFractionDigits: 3,
});
const nasaSolar =
  "https://earth.gsfc.nasa.gov/climate/projects/solar-irradiance/science";

function power(mw) {
  if (mw === 0) return "0 MW";
  if (mw < 1e-6) return (mw * 1e6).toPrecision(3) + " W";
  if (mw < 0.001) return number.format(mw * 1e6) + " W";
  if (mw < 1) return number.format(mw * 1000) + " kW";
  return number.format(mw) + " MW";
}

export function createMissionReview(
  root,
  { onArea, onCapture, onCollectorCount, onTechnology, onOrbits },
) {
  root.setAttribute("aria-labelledby", "review-overview-title");
  root.innerHTML = `
    <div class="review-overview">
      <div class="review-intro">
        <h2 id="review-overview-title">From sunlight to the grid</h2>
        <p>Calculated with assumed efficiencies at Mercury’s reference distance and a clear path to Earth.</p>
      </div>
      <dl class="review-flow" aria-label="Full-route calculated power">
        <div><dt>Sunlight caught</dt><dd id="review-sunlight"></dd></div>
        <div><dt>Electricity on Helios</dt><dd id="review-electric"></dd></div>
        <div><dt>Electricity at the grid</dt><dd id="review-grid"></dd></div>
      </dl>
    </div>
    <section class="review-swarm" aria-labelledby="review-swarm-title">
      <div class="review-swarm-field">
        <h3 id="review-swarm-title">Mercury collector swarm</h3>
        <label for="review-collector-count">Number of satellites</label>
        <input class="review-number" type="number" id="review-collector-count" min="1" max="${MAX_COLLECTOR_COUNT}" step="1" required aria-describedby="review-swarm-help review-count-error">
        <p class="review-error" id="review-count-error" hidden></p>
      </div>
      <div class="review-swarm-result">
        <p id="review-per-satellite" aria-live="polite" aria-atomic="true"></p>
        <p id="review-swarm-help">Each satellite gets an equal share of the total collecting area. With the same sunlight and losses, changing the count alone leaves grid power unchanged.</p>
      </div>
    </section>
    <details id="review-collector" class="review-disclosure">
      <summary><span>Total collecting area and assumptions</span><small id="review-size"></small></summary>
      <div class="review-body">
        <div class="review-inputs">
          <section>
            <h3>How much area collects sunlight?</h3>
            <label for="review-area">Total light-collecting area (m²)</label>
            <input class="review-number" type="number" id="review-area" min="0" max="${MAX_COLLECTOR_AREA_M2}" step="any" required aria-describedby="review-area-help review-area-error">
            <p id="review-area-help">Combined collecting area on all Mercury satellites, before tilt is applied. The simulator assumes all satellites are operating.</p>
            <p class="review-error" id="review-area-error" hidden></p>
            <p id="review-scale"></p>
          </section>
          <section>
            <h3>What if the receiver catches less?</h3>
            <label for="review-capture">Final space-link capture (%)</label>
            <input class="review-number" type="number" id="review-capture" min="0" max="100" step="any" required aria-describedby="review-capture-help review-capture-error">
            <p id="review-capture-help">Assumed share of the final laser transmission that reaches Gaia near Earth, before alignment losses.</p>
            <p class="review-error" id="review-capture-error" hidden></p>
            <p id="review-sensitivity"></p>
          </section>
        </div>
        <section class="review-comparison">
          <div><h3>Where would the same collecting area generate more?</h3>
            <p><span id="review-location-ratio"></span> The map follows the mission from Mercury.</p>
          </div>
          <div class="review-location">
            <label for="review-location">Comparison location</label>
            <select id="review-location"><option value="mercury">Near Mercury</option><option value="earth">Near Earth</option></select>
          </div>
          <dl class="review-compare-results">
            <div><dt>Sunlight per square metre</dt><dd id="review-location-flux"></dd></div>
            <div><dt>Sunlight on face-on panels</dt><dd id="review-location-sun"></dd></div>
            <div><dt>Electricity from all panels</dt><dd id="review-location-electric"></dd></div>
          </dl>
        </section>
        <details class="review-notes"><summary>Show the calculation and evidence</summary>
          <div><dl class="review-evidence">
            <div><dt>Measured</dt><dd id="review-measured"></dd></div>
            <div><dt>Calculated</dt><dd id="review-math"></dd></div>
            <div><dt>Assumed</dt><dd id="review-assumptions"></dd></div>
            <div><dt>Unknown</dt><dd>Array temperature, deployed mass, actual link capture, delivered electricity and lifecycle cost for the swarm.</dd></div>
          </dl><p><a href="${nasaSolar}" target="_blank" rel="noopener noreferrer">NASA solar irradiance measurements</a> · <a href="docs/mathematical-model.md" target="_blank" rel="noopener noreferrer">Helios model equations</a></p></div>
        </details>
        <details class="review-notes"><summary>What would the next investment test?</summary>
          <div class="review-milestones">
            <section><h4>Proposed engineering study</h4><p>A spacecraft power engineer and a thermal engineer would compare collector output at two distances. Success would mean an independent reviewer can reproduce the power budget and identify the temperatures and losses that still need measurements.</p></section>
            <section><h4>Proposed software pilot</h4><p>Ask a mission-design team to compare two scenarios and name the assumption that changes its decision. A second team member should be able to reproduce the comparison from the exported inputs.</p></section>
            <section><h4>What would grid electricity cost?</h4><p>A cost estimate needs the hardware mass, number and cost of launches, assembly and maintenance costs, and total electricity delivered over the system’s lifetime in MWh.</p></section>
          </div>
        </details>
        <div class="review-actions"><button type="button" id="review-technology">See present-day technology</button><button type="button" id="review-orbits">Compare route availability</button></div>
      </div>
    </details>`;

  const byId = (name) => root.querySelector("#review-" + name);
  const write = (id, value) => {
    byId(id).textContent = value;
  };
  const area = byId("area");
  const count = byId("collector-count");
  const capture = byId("capture");
  const location = byId("location");
  let result;

  function edit(field, error, commit, restore) {
    field.addEventListener("input", () => {
      const valid =
        field.validity.valid && Number.isFinite(field.valueAsNumber);
      error.hidden = valid;
      field.setAttribute("aria-invalid", String(!valid));
      if (valid) commit(field.valueAsNumber);
      else {
        const kind = field.step === "1" ? "a whole number" : "a value";
        error.textContent = `Enter ${kind} from ${field.min} to ${number.format(Number(field.max))}. The figures use your last valid entry.`;
      }
    });
    field.addEventListener("blur", () => {
      field.value = restore();
      field.removeAttribute("aria-invalid");
      error.hidden = true;
    });
  }

  const displayArea = () =>
    String(Number(result.collector.areaM2.toPrecision(15)));
  edit(area, byId("area-error"), onArea, displayArea);
  edit(count, byId("count-error"), onCollectorCount, () =>
    String(result.collector.collectorCount),
  );
  edit(
    capture,
    byId("capture-error"),
    (value) => onCapture(value / 100),
    () => String(Number((result.collector.spaceCapture * 100).toPrecision(15))),
  );
  byId("technology").addEventListener("click", onTechnology);
  byId("orbits").addEventListener("click", onOrbits);

  function updateLocation() {
    const collector = result.collector;
    const earth = location.value === "earth";
    write(
      "location-flux",
      number.format(
        earth ? collector.solarFluxEarthWm2 : collector.solarFluxMercuryWm2,
      ) + " W/m²",
    );
    write(
      "location-sun",
      power(earth ? collector.faceOnEarthMW : result.incidentSolarMW),
    );
    write(
      "location-electric",
      power(earth ? collector.earthElectricMW : collector.mercuryElectricMW),
    );
  }
  location.addEventListener("change", updateLocation);

  return {
    update(next) {
      result = next;
      const c = result.collector;
      const tilt = result.controls.angle;
      const thermal = result.stages.find(
        (stage) => stage.id === "thermalRejection",
      ).retained;
      const solar = result.scenarioInputs.efficiencies.solarToElectric;
      if (document.activeElement !== area) area.value = displayArea();
      if (document.activeElement !== count) count.value = c.collectorCount;
      const side = number.format(Math.sqrt(c.areaPerSatelliteM2));
      const perSatellite = `${number.format(c.areaPerSatelliteM2)} m² per satellite · equivalent to a square ${side} m on each side.`;
      if (byId("per-satellite").textContent !== perSatellite)
        write("per-satellite", perSatellite);
      if (document.activeElement !== capture)
        capture.value = Number((c.spaceCapture * 100).toPrecision(15));
      write(
        "size",
        c.areaM2 >= 1000 && !Number.isInteger(c.areaM2)
          ? "About " + wholeArea.format(c.areaM2) + " m²"
          : number.format(c.areaM2) + " m²",
      );
      write(
        "location-ratio",
        `Mercury’s reference orbit receives ${number.format(c.solarFluxMercuryWm2 / c.solarFluxEarthWm2)} times as much sunlight per square metre as Earth’s. The comparison holds area, tilt, heat allowance and cell efficiency fixed to isolate the effect on electrical output.`,
      );
      write("sunlight", power(result.capturedMW));
      write("electric", power(c.mercuryElectricMW));
      write("grid", power(result.deliveredMW));
      write(
        "scale",
        `The combined area is equivalent to a square ${number.format(Math.sqrt(c.areaM2))} m on each side. This scenario starts at about ${wholeArea.format(c.referenceAreaM2)} m².`,
      );
      write(
        "sensitivity",
        `At ${percent.format(c.spaceCapture)} capture, the model delivers ${power(result.deliveredMW)} to the grid. At one-tenth that capture, the same settings would deliver ${power(result.deliveredMW / 10)}.`,
      );
      write(
        "measured",
        `Sunlight near Earth supplies about ${number.format(c.solarFluxEarthWm2)} W/m² to a surface facing the Sun, outside the atmosphere.`,
      );
      write(
        "math",
        `Sunlight per m² varies with the inverse square of distance from the Sun. At Mercury’s reference distance, ${number.format(c.areaM2)} m² × ${number.format(c.solarFluxMercuryWm2)} W/m² × cos(${number.format(tilt)}°) gives ${power(result.capturedMW)} of sunlight. Divide watts by 1,000,000 to get megawatts.`,
      );
      write(
        "assumptions",
        `The model retains ${percent.format(thermal)} of the collected power after its heat allowance and converts ${percent.format(solar)} of the remainder to electricity. The collector comparison uses those fractions at both distances. A real panel’s performance changes with temperature.`,
      );
      updateLocation();
    },
  };
}
