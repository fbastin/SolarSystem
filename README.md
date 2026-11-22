# Solar System

An interactive solar system simulation in a single, dependency-free HTML file.

[![Screenshot of the simulation](screenshot.png)](https://fbastin.github.io/SolarSystem/)

**[Live demo](https://fbastin.github.io/SolarSystem/)** — or open `index.html` in a browser.

- The eight planets and the five dwarf planets recognised by the IAU (Ceres, Pluto, Haumea, Makemake and Eris) follow their real Keplerian orbits, positioned for the actual date
- Their buttons are coloured by family: terrestrial, giant, dwarf
- Drag to rotate, scroll or pinch to zoom, click a body to follow it
- Time controls: play/pause (Space), reverse (R), speed from hours to years per second
- Toggles for orbits, labels, moons, and real vs. compressed distances
- A seven-step lesson on what an orbit is and the plane of an orbit: revolution and rotation, ellipses, the ecliptic, inclination and nodes, how Earth's axial tilt differs from the tilt of an orbit, and the solstices and equinoxes. Open it with the Lesson button, or with `#orbit` at the end of the address
- In English and in French: `?lang=en` or `?lang=fr` in the URL, otherwise the FR/EN button's last choice, otherwise the browser's language

Body sizes and moon orbit radii are exaggerated for visibility.

## Data sources

- Orbits of the eight planets and Pluto: E. M. Standish, [*Keplerian Elements for Approximate Positions of the Major Planets*](https://ssd.jpl.nasa.gov/planets/approx_pos.html), JPL — the table for 1800–2050, rounded.
- Orbits of Ceres, Haumea, Makemake and Eris: [JPL Small-Body Database](https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html), osculating elements retrieved on 22 November 2026 and brought back to J2000; also the diameter of Ceres and the day length of Haumea and Makemake.
- Diameters and day lengths of the planets and Pluto, and the Sun's data: NASA's [Planetary Fact Sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) and [Sun Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/sunfact.html).
- Known moons: NASA's [Planetary Fact Sheets](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) (Jupiter 95, Saturn 274, Uranus 28, Neptune 16). These numbers grow with each discovery.
- Dwarf planets: the [IAU definition](https://www.iau.org/IAU/Iau/News/PR2006/iau-2006-general-assembly-resolution-votes.aspx) (Resolution B5, 2006); Haumea's size, shape and ring, J. L. Ortiz *et al.*, [*Nature* 550, 219 (2017)](https://doi.org/10.1038/nature24051); Makemake's size, M. E. Brown, [*ApJ Letters* 767, L7 (2013)](https://doi.org/10.1088/2041-8205/767/1/L7); Eris' size, B. Sicardy *et al.*, [*Nature* 478, 493 (2011)](https://doi.org/10.1038/nature10550), and its 15.8-day rotation, R. Szakáts *et al.*, *Astronomy & Astrophysics* 669, L3 (2023).

## Serving it on another site

Copy `index.html` as is. To add something that follows the language, such as a link back to your site in the top-left panel (`#header`), add a script after the page's own: `Site.lang` is the current language (`'en'` or `'fr'`) and `Site.onLang(fn)` calls `fn` with the new one on every switch.

## License

[MIT](LICENSE)
