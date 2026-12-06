import { incidenceFraction, MERCURY_FLUX_W_M2, simulate } from "./model.js";
import { solarLinkState } from "./orbit-scene.js";
import { forecastRoute, sunlightScale } from "./route-availability.js";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const FLUX_LIMIT = 3000;

// These exposure and radiator settings are assumptions for this demonstration.
// A real protection rule would require measured temperatures and qualified hardware.
function settingsAt(timestamp) {
  const solarFactor = sunlightScale(timestamp);
  const flux = MERCURY_FLUX_W_M2 * solarFactor;
  const angle = Math.ceil(
    (Math.acos(Math.min(1, FLUX_LIMIT / flux)) * 180) / Math.PI,
  );
  const radiator = Math.ceil(
    60 + 40 * Math.max(0, Math.min(1, (flux - 6000) / 8000)),
  );
  return {
    angle,
    radiator,
    solarFactor,
    projectedFluxWm2: flux * incidenceFraction(angle),
  };
}

function yearEnd(start) {
  if (!Number.isFinite(start))
    throw new RangeError("Invalid automatic playback start.");
  const end = new Date(start);
  const month = end.getUTCMonth();
  end.setUTCFullYear(end.getUTCFullYear() + 1);
  if (end.getUTCMonth() !== month) end.setUTCDate(0);
  if (
    start < Date.UTC(1800, 0, 1) ||
    end.getTime() > Date.UTC(2051, 0, 1) ||
    !Number.isFinite(end.getTime())
  )
    throw new RangeError(
      "Choose a year within the orbital model’s 1800–2050 range.",
    );
  return end.getTime();
}

// Build the energy integral once. Within each open segment the integration
// estimate is its midpoint output times elapsed hours; blockage contributes zero.
function energyTimeline(start, end, outages, openPowerAt) {
  const boundaries = new Set([start, end]);
  for (let t = start + HOUR; t < end; t += HOUR) boundaries.add(t);
  const gaps = outages.map(([from, to]) => {
    const first = start + from * DAY;
    const last = start + to * DAY;
    boundaries.add(first);
    boundaries.add(last);
    return [first, last];
  });
  const times = [...boundaries].sort((a, b) => a - b);
  const energy = [0];
  let gap = 0;
  for (let i = 1; i < times.length; ++i) {
    const midpoint = (times[i - 1] + times[i]) / 2;
    while (gap < gaps.length && gaps[gap][1] <= midpoint) ++gap;
    const blocked = gap < gaps.length && gaps[gap][0] <= midpoint;
    const power = blocked ? 0 : openPowerAt(midpoint);
    energy.push(energy[i - 1] + (power * (times[i] - times[i - 1])) / HOUR);
  }
  return function cumulativeMWh(t) {
    let lo = 0,
      hi = times.length - 1;
    if (t === end) return energy[hi];
    while (hi - lo > 1) {
      const mid = Math.floor((hi + lo) / 2);
      if (times[mid] <= t) lo = mid;
      else hi = mid;
    }
    return (
      energy[lo] +
      ((energy[hi] - energy[lo]) * (t - times[lo])) / (times[hi] - times[lo])
    );
  };
}

function instantaneousResult(
  reference,
  solarFactor,
  firstBlocked,
  secondBlocked,
) {
  const incidentSolarMW = reference.incidentSolarMW * solarFactor;
  let power = incidentSolarMW;
  const stages = reference.stages.map((stage) => {
    const inputMW = power;
    const inhibited =
      (stage.id === "mercuryLaser" && firstBlocked) ||
      (stage.id === "venusRetransmit" && secondBlocked);
    const retained = inhibited ? 0 : stage.retained;
    power *= retained;
    return {
      ...stage,
      inputMW,
      outputMW: power,
      lossMW: inputMW - power,
      retained,
      basis: inhibited
        ? "Automatic hold during solar obstruction"
        : stage.basis,
    };
  });
  const outputs = Object.fromEntries(
    stages.map((stage) => [stage.id, stage.outputMW]),
  );
  return {
    ...reference,
    incidentSolarMW,
    stages,
    controls: { ...reference.controls },
    capturedMW: outputs.collectionGap,
    deliveredMW: outputs.gridHandoff,
    receivedMW: outputs.receiverPointing,
    totalLossMW: incidentSolarMW - power,
    efficiencyPercent: incidentSolarMW ? (100 * power) / incidentSolarMW : 0,
    collector: {
      ...reference.collector,
      mercuryElectricMW: outputs.solarToElectric,
      solarFluxMercuryWm2: MERCURY_FLUX_W_M2 * solarFactor,
    },
    limitations: [
      "This automatic sample uses sunlight and visibility at the selected date. During a blocked hop, unused input is counted as curtailed power.",
      ...reference.limitations.slice(1),
    ],
  };
}

export function createAutomaticYear(scenario, controls, route, start) {
  const end = yearEnd(start);
  const days = (end - start) / DAY;
  const settings = { ...controls, route };
  const config = structuredClone(scenario);
  // Both automatic commands use whole steps. Reuse the reference ledger for
  // each command pair, then apply the current sunlight and link visibility.
  const ledgers = new Map();
  function referenceFor(angle, radiator) {
    const key = angle + "/" + radiator;
    if (!ledgers.has(key))
      ledgers.set(key, simulate(config, { ...settings, angle, radiator }));
    return ledgers.get(key);
  }
  const { outages } = forecastRoute(start, days, route);
  const cumulativeMWh = energyTimeline(start, end, outages, (timestamp) => {
    const { angle, radiator, solarFactor } = settingsAt(timestamp);
    return referenceFor(angle, radiator).deliveredMW * solarFactor;
  });
  const durationHours = days * 24;
  const totalMWh = cumulativeMWh(end);
  const summary = {
    startUTC: new Date(start).toISOString(),
    endUTC: new Date(end).toISOString(),
    durationHours,
    route,
    totalMWh,
    averageGridMW: totalMWh / durationHours,
    blockedHours:
      24 * outages.reduce((days, [begin, finish]) => days + finish - begin, 0),
    outageCount: outages.length,
    projectedFluxLimitWm2: FLUX_LIMIT,
    method:
      "Grid energy uses hourly midpoint integration split at modeled solar obstruction boundaries. Times use UTC.",
    policy:
      "The collector chooses the smallest whole-degree tilt that keeps projected sunlight at or below 3,000 W/m². The radiator setting rises from 60% to 100% as face-on sunlight increases from 6,000 to 14,000 W/m². A blocked hop holds its transmission until the path clears.",
    limitations:
      "The exposure cap and cooling schedule are illustrative. Panel temperature, actuator delays, storage and equipment faults are outside this model. All collectors share one set of conditions. The model omits individual spacecraft failures and shadowing, and holds conversion and reception assumptions fixed.",
    source: {
      title:
        "Johns Hopkins APL · MESSENGER Mission Overview (solar-array tilt and fault management)",
      url: "https://www.jhuapl.edu/sites/default/files/2024-09/34-01-Bedini.pdf#page=8",
    },
  };
  function at(t) {
    if (!Number.isFinite(t)) throw new RangeError("Invalid playback time.");
    const timestamp = Math.max(start, Math.min(end, t));
    const command = settingsAt(timestamp);
    const { firstBlocked, secondBlocked } = solarLinkState(timestamp, route);
    const blocked = firstBlocked || secondBlocked;
    let reason =
      "Panels tilt to limit sunlight exposure. Cooling follows the sunlight level at Mercury.";
    if (firstBlocked)
      reason =
        "The Sun blocks the first hop. Helios keeps collecting sunlight and holds transmission.";
    else if (secondBlocked)
      reason =
        "The Sun blocks the relay’s path to Gaia. The Venus relay holds its transmission.";
    return {
      timestamp,
      ...command,
      firstBlocked,
      secondBlocked,
      blocked,
      reason,
      cumulativeMWh: cumulativeMWh(timestamp),
      result: instantaneousResult(
        referenceFor(command.angle, command.radiator),
        command.solarFactor,
        firstBlocked,
        secondBlocked,
      ),
    };
  }
  return { start, end, summary, at };
}
