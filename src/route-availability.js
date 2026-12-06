import {
  mercurySunDistanceAU,
  MERCURY_REFERENCE_AU,
  solarLinkMargins,
} from "./orbit-scene.js";

const DAY = 86_400_000;
const HOUR = DAY / 24;
const ROUTES = ["direct", "venus"];
const METHOD =
  "Sunlight is sampled daily and integrated between samples. Each hop is checked hourly for solar obstruction. Close passes between samples and outage boundaries are refined to one second.";
const ASSUMPTIONS =
  "Each route runs independently with the selected controls held fixed. Solar obstructions use the host planets’ positions. Spacecraft eclipses, weather, storage, repairs and ground-station visibility are outside this estimate.";

export function sunlightScale(timestamp) {
  return (MERCURY_REFERENCE_AU / mercurySunDistanceAU(timestamp)) ** 2;
}

function boundary(margin, left, right, leftBlocked) {
  while (right - left > 1000) {
    const mid = (left + right) / 2;
    if (margin(mid) <= 0 === leftBlocked) left = mid;
    else right = mid;
  }
  return (left + right) / 2;
}

// The hour samples bracket an individual conjunction's closest approach.
// Its minimum can cross the solar limb even when the bracketing hours are clear.
function closestApproach(margin, left, right) {
  while (right - left > 1000) {
    const third = (right - left) / 3;
    if (margin(left + third) <= margin(right - third)) right -= third;
    else left += third;
  }
  return (left + right) / 2;
}

export function findSolarOutages(start, end, margins) {
  const intervals = [];
  let previous = margins(start);
  const starts = previous.map((value) => (value <= 0 ? start : null));
  const beforeStart = margins(start - HOUR);
  let older = beforeStart,
    left = start;
  // Include the hours just outside the requested interval so an event
  // grazing the first or last hour is also examined. Clip it to the span.
  while (left < end + HOUR) {
    const right = Math.min(left + HOUR, left < end ? end : end + HOUR);
    const current = margins(right);
    for (let hop = 0; hop < current.length; hop++) {
      const margin = (ms) => margins(ms)[hop];
      const wasBlocked = previous[hop] <= 0;
      if (wasBlocked !== current[hop] <= 0) {
        const edge = boundary(margin, left, right, wasBlocked);
        if (wasBlocked) {
          intervals.push([starts[hop], edge]);
          starts[hop] = null;
        } else starts[hop] = edge;
      } else if (
        !wasBlocked &&
        older[hop] > previous[hop] &&
        current[hop] >= previous[hop] &&
        older[hop] > 0
      ) {
        const earliest = left - HOUR;
        const minimum = closestApproach(margin, earliest, right);
        if (margin(minimum) <= 0) {
          intervals.push([
            boundary(margin, earliest, minimum, false),
            boundary(margin, minimum, right, true),
          ]);
        }
      }
    }
    older = previous;
    previous = current;
    left = right;
  }
  for (const begin of starts) if (begin !== null) intervals.push([begin, end]);
  const union = [];
  intervals.sort((a, b) => a[0] - b[0]);
  for (const [from, to] of intervals) {
    const begin = Math.max(start, from),
      finish = Math.min(end, to);
    if (begin >= finish) continue;
    const last = union.at(-1);
    if (last && begin <= last[1]) last[1] = Math.max(last[1], finish);
    else union.push([begin, finish]);
  }
  return union.map(([begin, finish]) => [
    (begin - start) / DAY,
    (finish - start) / DAY,
  ]);
}

// Integrate the linearly interpolated daily sunlight curve across clear
// intervals only. A five-minute obstruction removes five minutes of energy.
export function weightedSunHours(sunlight, outages) {
  let total = 0,
    outage = 0;
  for (let day = 0; day + 1 < sunlight.length; day++) {
    const scale = sunlight[day],
      slope = sunlight[day + 1] - scale;
    total += scale + slope / 2;
    while (outage < outages.length && outages[outage][1] <= day) outage++;
    for (let i = outage; i < outages.length && outages[i][0] < day + 1; i++) {
      const from = Math.max(0, outages[i][0] - day);
      const to = Math.min(1, outages[i][1] - day);
      total -= (to - from) * (scale + (slope * (to + from)) / 2);
    }
  }
  return Math.max(0, total) * 24;
}

export function forecastRoute(start, endDay, route) {
  const sunlight = Array.from({ length: endDay + 1 }, (_, day) =>
    sunlightScale(start + day * DAY),
  );
  const outages = findSolarOutages(start, start + endDay * DAY, (ms) =>
    solarLinkMargins(ms, route),
  );
  return {
    sunlight,
    outages,
    weightedHours: weightedSunHours(sunlight, outages),
  };
}

export function periodReport(start, endDay, forecasts, powers) {
  const iso = (day) => new Date(start + day * DAY).toISOString();
  const durationHours = 24 * endDay;
  const routes = {};
  for (const route of ROUTES) {
    const { outages, weightedHours } = forecasts[route];
    const longest = outages.reduce(
      (best, next) =>
        !best || next[1] - next[0] > best[1] - best[0] ? next : best,
      null,
    );
    const referenceGridMW = powers[route];
    const totalMWh = referenceGridMW * weightedHours;
    routes[route] = {
      referenceGridMW,
      averageGridMW: totalMWh / durationHours,
      totalMWh,
      longestSolarBlockage: {
        durationHours: longest ? (longest[1] - longest[0]) * 24 : 0,
        startUTC: longest ? iso(longest[0]) : null,
        endUTC: longest ? iso(longest[1]) : null,
      },
    };
  }
  return {
    basis: "Modeled grid delivery at the selected settings",
    method: METHOD,
    assumptions: ASSUMPTIONS,
    startUTC: iso(0),
    endUTC: iso(endDay),
    durationHours,
    routes,
  };
}

export function availabilityMarkdown(report) {
  const lines = [
    "## Grid delivery over the selected period",
    "",
    `${report.startUTC} through ${report.endUTC} (${report.durationHours} hours). ${report.basis}.`,
    "",
    "| Route | Average grid power (MW) | Total grid energy (MWh) | Longest solar blockage within span |",
    "|---|---:|---:|---|",
  ];
  for (const route of ROUTES) {
    const row = report.routes[route],
      gap = row.longestSolarBlockage;
    const event = gap.startUTC
      ? `${gap.durationHours.toFixed(3)} h (${gap.startUTC} to ${gap.endUTC})`
      : "None";
    lines.push(
      `| ${route === "direct" ? "Direct" : "Via Venus"} | ${row.averageGridMW.toFixed(3)} | ${row.totalMWh.toFixed(3)} | ${event} |`,
    );
  }
  return [...lines, "", report.method, "", report.assumptions, ""].join("\n");
}
