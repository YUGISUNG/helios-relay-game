const sources = {
  rocketLabCatalog: {
    title: "Rocket Lab · Space solar cell catalogue",
    url: "https://rocketlabcorp.com/space-systems/solar/space-solar-cellscics/index.php",
  },
  ztj: {
    title: "Rocket Lab · ZTJ solar cell datasheet, p. 2",
    url: "https://rocketlabcorp.com/assets/Uploads/RL-SolAero-Data-Sheet-ZTJ.pdf#page=2",
  },
  messenger: {
    title: "Johns Hopkins APL · MESSENGER mission overview, p. 11 (2017)",
    url: "https://www.jhuapl.edu/sites/default/files/2024-09/34-01-Bedini.pdf#page=8",
  },
  iss: {
    title: "NASA · Space station solar array upgrade (Nov 2026)",
    url: "https://www.nasa.gov/blogs/spacestation/2026/11/05/spacewalkers-install-final-roll-out-solar-array/",
  },
  prad: {
    title: "DARPA · Ground power transfer test (May 2025)",
    url: "https://www.darpa.mil/news/2025/darpa-program-distance-record-power-beaming",
  },
  dsoc: {
    title: "NASA/JPL · Deep Space Optical Communications results (Sep 2025)",
    url: "https://www.nasa.gov/directorates/stmd/tech-demo-missions-program/deep-space-optical-communications-dsoc/nasas-deep-space-communications-demo-exceeds-project-expectations/",
  },
  maple: {
    title: "Caltech · MAPLE flight demonstration (Jun 2023)",
    url: "https://www.caltech.edu/about/news/in-a-first-caltechs-space-solar-power-demonstrator-wirelessly-transmits-power-in-space",
  },
  maplePaper: {
    title: "Ayling et al. · MAPLE flight measurements, section 3.1 (2024)",
    url: "https://chic.caltech.edu/wp-content/uploads/2024/11/MAPLE.pdf",
  },
};

export const SOLAR_CELL_REFERENCE = Object.freeze({
  irradianceWPerM2: 1353,
  efficiency: 0.295,
});

export function solarCellOutputW(areaM2) {
  if (!Number.isFinite(areaM2) || areaM2 < 0)
    throw new RangeError("Active cell area must be finite and nonnegative.");
  const wattsPerM2 =
    SOLAR_CELL_REFERENCE.irradianceWPerM2 * SOLAR_CELL_REFERENCE.efficiency;
  const outputW = areaM2 * wattsPerM2;
  if (!Number.isFinite(outputW))
    throw new RangeError("Active cell area is too large to calculate output.");
  return outputW;
}

const rating = {
  label: "Sunlight converted to electricity",
  value: "29.5%",
  detail:
    "Rocket Lab’s minimum average rating for a new ZTJ solar cell, measured at its maximum power point.",
};

export const TECHNOLOGY_PRESETS = [
  {
    id: "today",
    label: "Helios from Mercury to the grid",
    summary:
      "Spacecraft already generate electricity from sunlight. How much of it could reach Earth from a collector at Mercury is still an open question.",
    context: "Commercial hardware and flight experiments",
    parameters: [
      {
        label: "Sunlight intercepted at Mercury",
        value: "Unknown",
        detail:
          "The modeled mission starts with about 198,180 m² facing the Sun at Mercury’s reference distance. Actual collection depends on the deployed area, angle and distance. The cell-area calculator here uses laboratory light conditions.",
      },
      rating,
      {
        label: "Panel angle and cooling at Mercury",
        value: "Helios settings unknown",
        detail:
          "Late in its mission, MESSENGER routinely tilted its panels more than 70° away from facing the Sun to manage heat. Helios would need its own temperature and power measurements.",
      },
      {
        label: "Laser power received near Earth",
        value: "Unknown",
        detail:
          "DARPA measured power transfer over 8.6 km on Earth. NASA exchanged data over interplanetary distances. The fraction of power Gaia could collect is unknown for both a direct beam and a relay via Venus.",
      },
      {
        label: "Electricity converted to microwaves at Gaia",
        value: "Unknown",
        detail:
          "The baseline simulator uses 72% for its Reference setting. Measuring the electrical input and microwave output of a Gaia transmitter would establish its actual efficiency.",
      },
      {
        label: "Electricity delivered on Earth",
        value: "Unknown",
        detail:
          "Caltech detected an orbital microwave signal on the ground. A Helios grid estimate needs the power received at the ground station and the electricity it can supply after conversion.",
      },
    ],
    sources: [
      sources.ztj,
      sources.messenger,
      sources.prad,
      sources.dsoc,
      sources.maple,
    ],
  },
  {
    id: "solar-cell",
    label: "Solar cell · Rocket Lab ZTJ",
    summary:
      "Rocket Lab lists the ZTJ in its space solar cell catalogue. Its datasheet gives enough information to calculate electrical output under the published test conditions.",
    context: "Commercial component rating",
    parameters: [
      rating,
      {
        label: "Light falling on the cell",
        value: "1,353 W/m²",
        detail:
          "The datasheet specifies 135.3 milliwatts per square centimetre under AM0 light, which represents sunlight outside Earth’s atmosphere.",
      },
      {
        label: "Output near Mercury",
        value: "Unknown",
        detail:
          "A flight estimate needs the panel temperature, orientation, cell area and losses as the cells age.",
      },
    ],
    sources: [sources.ztj, sources.rocketLabCatalog],
  },
  {
    id: "iss-solar",
    label: "Solar array · International Space Station",
    summary:
      "The space station uses its solar arrays to power equipment on board. NASA reported the station’s generating capacity after the last roll-out array was installed.",
    context: "Installed hardware in Earth orbit · November 2026",
    parameters: [
      {
        label: "Station generating capacity",
        value: "About 215 kW",
        detail:
          "About 0.215 MW for the whole station after the upgrade. Capacity describes how much power the system can produce under suitable conditions.",
      },
      {
        label: "Roll-out arrays installed",
        value: "8 arrays",
        detail:
          "The eighth array was deployed on November 5, 2026. The station already had solar panels before the upgrade.",
      },
      {
        label: "Power use",
        value: "On board",
        detail:
          "This capacity belongs to a spacecraft operating near Earth. Applying it to a collector at Mercury would require a separate power and heat budget.",
      },
    ],
    sources: [sources.iss],
  },
  {
    id: "ground-optical",
    label: "Laser power · Ground demonstration",
    summary:
      "A receiver in New Mexico collected power sent by laser across a ground test range. DARPA reported the distance, duration and power delivered during that test.",
    context: "Ground prototype · Reported May 2025",
    parameters: [
      {
        label: "Power delivered",
        value: "More than 800 W",
        detail: "DARPA reported a lower bound for the received power.",
      },
      {
        label: "Distance",
        value: "8.6 km",
        detail: "Both the transmitter and the receiver were on Earth.",
      },
      {
        label: "Transmission duration",
        value: "30 s",
        detail: "The result describes a single transmission at that distance.",
      },
    ],
    sources: [sources.prad],
  },
  {
    id: "deep-space-data",
    label: "Laser communications · NASA Psyche",
    summary:
      "NASA decoded data sent by laser from the Psyche spacecraft. This flight result shows the distance at which a receiver could read a signal.",
    context: "Deep-space communications experiment · December 2024",
    parameters: [
      {
        label: "Distance to Earth",
        value: "307 million miles",
        detail:
          "Psyche sent spacecraft data from this distance on December 3, 2024.",
      },
      {
        label: "What reached the receiver",
        value: "Encoded data",
        detail:
          "The ground telescope collected light and a detector read the information carried by those photons.",
      },
      {
        label: "Usable electrical power",
        value: "Outside the test scope",
        detail:
          "This communications result supplies no measurement of electricity available to run a load on Earth.",
      },
    ],
    sources: [sources.dsoc],
  },
  {
    id: "orbital-microwave",
    label: "Microwave power · Caltech MAPLE",
    summary:
      "MAPLE used microwaves to light an LED on a spacecraft. In a separate test, Caltech detected a signal from the same spacecraft on a rooftop in Pasadena.",
    context: "Low Earth orbit demonstration · 2023",
    parameters: [
      {
        label: "Transfer distance on board",
        value: "About 30 cm",
        detail:
          "Two receivers sat about a foot from the transmitter on the spacecraft.",
      },
      {
        label: "Peak electrical power on board",
        value: "231 mW and 251 mW",
        detail:
          "These were the individual peaks at the two receivers, measured in separate runs. Each receiver converted microwaves into direct current.",
      },
      {
        label: "Ground receiver",
        value: "Signal detected",
        detail:
          "The rooftop receiver detected the signal from orbit on May 22, 2023. The onboard power readings apply only to the short path inside the spacecraft.",
      },
    ],
    sources: [sources.maplePaper, sources.maple],
  },
];

export function evidenceReport(id = "today", areaM2 = 1) {
  const preset = TECHNOLOGY_PRESETS.find((item) => item.id === id);
  if (!preset) throw new RangeError("Unknown technology preset.");
  const report = {
    mode: "technology-evidence",
    reviewedDate: "2026-12-06",
    presetId: preset.id,
    presetLabel: preset.label,
    summary: preset.summary,
    context: preset.context,
    parameters: preset.parameters.map((item) => ({ ...item })),
    sources: preset.sources.map((item) => ({ ...item })),
    gridPowerMW: null,
    gridStatus:
      "The published measurements cover individual stages. Power delivered by the full Helios route remains unknown.",
  };
  if (id === "today" || id === "solar-cell") {
    const outputW = solarCellOutputW(areaM2);
    report.solarCell = { areaM2, ...SOLAR_CELL_REFERENCE, outputW };
  }
  return report;
}

export function evidenceMarkdown(report) {
  const lines = [
    `# Helios Relay Simulator — ${report.presetLabel}`,
    "",
    report.context,
    "",
    `Sources reviewed on ${report.reviewedDate}.`,
    "",
    report.summary,
    "",
    "## Published values",
    "",
    ...report.parameters.map(
      ({ label, value, detail }) => `- **${label}** — ${value}. ${detail}`,
    ),
  ];
  if (report.solarCell) {
    const { areaM2, irradianceWPerM2, efficiency, outputW } = report.solarCell;
    lines.push(
      "",
      "## Solar cell calculation",
      "",
      `${areaM2} m² active cell area × ${irradianceWPerM2} W/m² test light × ${efficiency * 100}% rated cell efficiency ≈ ${Number(outputW.toPrecision(3))} W.`,
      "",
      "This estimates new cell output under the datasheet conditions. An installed array also has gaps, wiring losses and changes in temperature.",
    );
  }
  lines.push(
    "",
    "## Electricity delivered to Earth’s grid",
    "",
    `Unknown. ${report.gridStatus}`,
    "",
    "## Sources",
    "",
    ...report.sources.map(({ title, url }) => `- [${title}](${url})`),
    "",
  );
  return lines.join("\n");
}
