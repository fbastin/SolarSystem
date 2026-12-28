# Solar System

An interactive solar system simulation in a single, dependency-free HTML file.

[![Screenshot of the simulation](screenshot.png)](https://fbastin.github.io/SolarSystem/)

**[Live demo](https://fbastin.github.io/SolarSystem/)** — or open `index.html` in a browser.

- The eight planets and the five dwarf planets recognised by the IAU (Ceres, Pluto, Haumea, Makemake and Eris) follow their real Keplerian orbits, positioned for the actual date, with the asteroid belt, the Kuiper belt, J2000 moon ephemerides, and 3D tilted rings on Saturn and Uranus
- Their buttons are coloured by family: terrestrial, giant, dwarf
- Click a body to see live distance from the Sun, distance from Earth and light travel time, and orbital speed; then *Detailed sheet* for what a school unit on the solar system covers (composition, atmosphere, equatorial diameter, rotation, revolution, mean temperature, distance from the Sun, known moons), with NASA's figures, a few things worth knowing, its size next to its moons and Earth, and its moons going round it, distances to scale. From a planet's sheet, its important moons have their own (the Moon, Phobos and Deimos, Jupiter's four big moons, Enceladus and Titan, Titania, Triton, Charon, Dysnomia): a button under the animation, or a click on the moon itself
- Drag or use arrow keys to rotate, scroll / pinch / `+` / `-` to zoom, click a body to follow it
- Time controls: play/pause (`Space`), reverse (`R`), speed from hours to years per second, *Today*, or click the date in the header to jump to any date
- Toggles for orbits, labels, moons, **Comet Halley** (`e = 0.967`, 75-year retrograde orbit with an anti-solar tail near perihelion), and real vs. compressed distances (and a collapsible controls panel on small screens)
- Three step-by-step interactive lessons, opened with the *Lessons* button or directly by URL hash:
  - **Orbits (`#orbit`)**: revolution and rotation, ellipses, the plane of an orbit, the ecliptic, inclination and nodes, Earth's axial tilt, and solstices and equinoxes
  - **Distances (`#scale`)**: the astronomical unit, inner rocky planets vs. outer giants at real distances, the asteroid and Kuiper belts, and distances in light-time
  - **Speed (`#kepler`)**: orbital speed vs. distance, perihelion/aphelion acceleration on eccentric orbits (including Comet Halley), why outer years are so long, and Earth–Mars close approaches
- In English and in French: `?lang=en` or `?lang=fr` in the URL, otherwise the FR/EN button's last choice, otherwise the browser's language
- Direct URL parameters for sharing or linking from lessons: `?body=Saturn`, `?date=1969-07-20`, `?real=1`, `?comet=1`, `?zoom=1`, `?sheet=1`, `?orbits=0`, `?labels=0`, `?moons=0` (combinable with `?lang=` and `#orbit` / `#scale` / `#kepler`)
- Installable offline (PWA via `manifest.webmanifest` and `sw.js`) when served standalone over HTTPS, while `index.html` remains completely self-contained when opened directly or embedded elsewhere

Body sizes and moon orbit radii are exaggerated for visibility.

## Data sources

- Orbits of the eight planets and Pluto: E. M. Standish, [*Keplerian Elements for Approximate Positions of the Major Planets*](https://ssd.jpl.nasa.gov/planets/approx_pos.html), JPL — the table for 1800–2050, rounded.
- Orbits of Ceres, Haumea, Makemake and Eris: [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html), osculating elements retrieved on 22 November 2026 and brought back to J2000; also the diameter of Ceres and the day length of Haumea and Makemake.
- Diameters and day lengths of the planets and Pluto, and the Sun's data: NASA's [Planetary Fact Sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and [Sun Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html).
- Known moons: JPL's [discovery table](https://ssd.jpl.nasa.gov/sats/discovery.html), read on 24 December 2026 (Jupiter 115, Saturn 293, Uranus 29, Neptune 16). These numbers grow with each discovery.
- Moons: JPL's [physical parameters](https://ssd.jpl.nasa.gov/sats/phys_par/) and [mean orbital parameters](https://ssd.jpl.nasa.gov/sats/elem/) of the planetary satellites. Moons of the dwarf planets beyond Neptune: the orbits of Dysnomia (M. E. Brown and E. L. Schaller, *Science* 316, 1585, 2007), of Hiʻiaka and Namaka (D. Ragozzine and M. E. Brown, *AJ* 137, 4766, 2009) and of Makemake's moon (A. H. Parker *et al.*, *ApJ Letters* 825, L9, 2016); the size of Dysnomia (M. E. Brown and B. J. Butler, *AJ* 156, 164, 2018); the other sizes are estimates.
- Atmospheres, temperatures and the things worth knowing: the fact sheets above and NASA Science's pages on each body.
- Dwarf planets: the [IAU definition](https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx) (Resolution B5, 2006); Haumea's size, shape and ring, J. L. Ortiz *et al.*, [*Nature* 550, 219 (2017)](https://doi.org/10.1038/nature24051); Makemake's size, M. E. Brown, [*ApJ Letters* 767, L7 (2013)](https://doi.org/10.1088/2041-8205/767/1/L7); Eris' size, B. Sicardy *et al.*, [*Nature* 478, 493 (2011)](https://doi.org/10.1038/nature10550), and its 15.8-day rotation, R. Szakáts *et al.*, *Astronomy & Astrophysics* 669, L3 (2023).

## Serving it on another site

Copy `index.html` as is. To add something that follows the language, such as a link back to your site in the top-left panel (`#header`), add a script after the page's own: `Site.lang` is the current language (`'en'` or `'fr'`) and `Site.onLang(fn)` calls `fn` with the new one on every switch.

## License

[MIT](LICENSE)
