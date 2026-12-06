import { mkdir, copyFile, cp } from "node:fs/promises";
await mkdir("vendor/three", { recursive: true });
for (const f of ["three.module.js", "three.core.js"])
  await copyFile(`node_modules/three/build/${f}`, `vendor/three/${f}`);
await copyFile(
  "node_modules/three/examples/jsm/controls/OrbitControls.js",
  "vendor/three/OrbitControls.js",
);
await copyFile("node_modules/three/LICENSE", "vendor/three/LICENSE");
await mkdir("dist", { recursive: true });
for (const f of [
  "index.html",
  "styles.css",
  "game.js",
  "src",
  "vendor",
  "assets",
  "simulations",
  "docs",
  "reports",
  "LICENSE",
])
  await cp(f, `dist/${f}`, { recursive: true });
console.log(
  "Static site built in dist; vendored renderer refreshed. No runtime CDN dependency.",
);
