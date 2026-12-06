# Network map imagery

The map uses four local WebP illustrations. Planet sizes, lighting and framing are chosen for legibility. The route diagram does not show an ephemeris or a single observation date.

| Body | Data and modifications |
| --- | --- |
| Sun | NASA/Goddard Space Flight Center, Solar Dynamics Observatory/AIA. The pictured active region AR1520 was observed in July 2012 at 171 Å in extreme ultraviolet. The map uses the source's full solar disk and visible coronal loops, resampled with a warmer false-colour scale and a soft outer glow. [NASA Scientific Visualization Studio](https://svs.gsfc.nasa.gov/11044/) |
| Mercury | The Solar System Scope Mercury map is projected onto a sphere. Local contrast and a warm-grey grade bring out terrain under light from the upper left. [Solar System Scope texture collection](https://www.solarsystemscope.com/textures/) |
| Venus | The Solar System Scope atmosphere map depicts cloud tops. Its cloud bands are projected onto a lit sphere with enhanced contrast and a restrained atmospheric rim. [Solar System Scope texture collection](https://www.solarsystemscope.com/textures/) |
| Earth | The surface uses the project's January Blue Marble image, credited to NASA Earth Observatory. Solar System Scope cloud and night-light textures are composited with directional lighting and a blue atmospheric limb. [NASA Earth Observatory](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-map/) |

Solar System Scope textures are by **Solar System Scope / INOVE**, based on NASA imagery and elevation data. The four source textures used here and their adapted plates carry [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The Sun and NASA Blue Marble components are credited separately under [NASA's media guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Attribution identifies the image providers and implies no affiliation or endorsement.

## Rebuild the plates

Download these originals to a scratch folder under the listed filenames. The plates are generated during asset preparation. Opening the simulator makes no requests to these providers.

| Filename | Original |
| --- | --- |
| `sun-nasa.jpg` | [NASA SDO full disk](https://svs.gsfc.nasa.gov/vis/a010000/a011000/a011044/SDO_SDO_AR1520_171.01038.jpg) |
| `2k_mercury.jpg` | [Mercury surface](https://www.solarsystemscope.com/textures/download/2k_mercury.jpg) |
| `2k_venus_atmosphere.jpg` | [Venus clouds](https://www.solarsystemscope.com/textures/download/2k_venus_atmosphere.jpg) |
| `2k_earth_clouds.jpg` | [Earth clouds](https://www.solarsystemscope.com/textures/download/2k_earth_clouds.jpg) |
| `2k_earth_nightmap.jpg` | [Earth night lights](https://www.solarsystemscope.com/textures/download/2k_earth_nightmap.jpg) |

The script reads the existing `assets/textures/earth-day.jpg` from the repository. With NumPy and Pillow installed, run `python assets/network/render_assets.py <scratch-folder>` from the project root. The checked-in output serves directly in a browser.
