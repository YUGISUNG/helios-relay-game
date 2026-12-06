import { readFile, writeFile } from "node:fs/promises";
import { simulate, reportMarkdown } from "../src/model.js";
const rows = [];
for (const name of ["baseline", "failure", "improved"]) {
  const s = JSON.parse(
    await readFile(`simulations/${name}-scenario.json`, "utf8"),
  );
  const r = simulate(s);
  rows.push({
    scenario: r.scenarioName,
    deliveredMW: r.deliveredMW,
    efficiencyPercent: r.efficiencyPercent,
  });
  if (name === "baseline") {
    await writeFile("reports/sample-output-report.md", reportMarkdown(r));
    await writeFile(
      "reports/sample-output-report.json",
      JSON.stringify(r, null, 2) + "\n",
    );
  }
}
console.table(rows);
