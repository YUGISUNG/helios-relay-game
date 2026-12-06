# Visual assets and maintenance

## Network map

The Sun uses a Solar Dynamics Observatory image. Mercury, Venus and Earth use locally prepared texture maps. Source images, licenses and the rebuild command are listed in the [network imagery credits](../assets/network/CREDITS.md). The hardware illustrations and star field are generated in the browser.

## Earth in the spacecraft view

`assets/textures/earth-day.jpg` is the January Blue Marble: Next Generation global base map (5,400 × 2,700), downloaded from [NASA's asset server](https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/january/world.200401.3x5400x2700.jpg). Source collection: [NASA Earth Observatory](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/).

Credit: **NASA Earth Observatory**. Blue Marble: Next Generation was produced by Reto Stöckli, NASA Goddard Space Flight Center. Observe [NASA media-use guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/); this project does not use the NASA logo or imply endorsement. The original JPEG is stored locally, unmodified. Its map colors are rendered with directional light, so the displayed night side is a lighting effect, not night-light imagery.

## Spacecraft inspection view

The spacecraft geometry, cell pattern, structural members, insulation panels, antenna, radiator and sparse deterministic stars are generated in `src/spacecraft.js`. They are original project assets under the repository MIT license. This is an illustrative spacecraft, not a validated hardware design or a specific flown vehicle. The sun direction is shared by Earth and the spacecraft; low ambient fill supports readability.

The atmosphere is a restrained shader effect. There is no downloaded spacecraft, cloud map, bloom layer or lens-flare asset. Existing screenshot files and recovered Python presentation figures remain historical examples.

## Dependencies

Three.js and OrbitControls: [threejs.org](https://threejs.org/), MIT license. Exact version is in `package-lock.json`; copied license is `vendor/three/LICENSE`. Run `npm ci` and `npm run build` to reproduce the vendor files. Browser tests use Playwright as a development dependency.

## Future Blender workflow

The procedural model is the maintained asset for this milestone; Blender installation or manual work is not required. A future replacement should use glTF/GLB, keep solar wings as separate named nodes with origins at their hinges, and document its axis convention. Match the current local +Z panel normal and X hinge axis before substituting a model. Verify 0°, 60° and 90° against the simulation, retain the same sunlight transform, and record author/license/source. Reduce texture sizes and draw calls before adopting a more detailed asset.
