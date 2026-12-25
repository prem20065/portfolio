# Prem Kumar, portfolio

A 3D sea at dusk that you sail through, with a normal readable page underneath. Plain HTML, CSS and JavaScript, with no build step.

Live address once GitHub Pages is on: https://prem20065.github.io/portfolio/

## Run it

```bash
python3 -m http.server 8080
```

Open http://localhost:8080. Opening `index.html` directly won't work, because browsers block modules from `file://`.

## Change it

- `js/data.js`: all projects, skills, experience and contact links. `email` and `linkedin` are set here; empty either one to hide its button.
- `index.html`: the intro and about text, and the logbook entries.
- `js/world.js`: the sea, islands, boat and bust. `js/main.js`: the page, score and cards.
- `tools/shots.cjs`: retakes the island pictures after you change a model.

## Credits

- The bust and engraving come from one photo, with depth measured by Meta's [MapAnything](https://github.com/facebookresearch/map-anything) (`map-anything-apache` weights, Apache 2.0). The suit, shades and haircut are painted on in code.
- [three.js](https://threejs.org) 0.188.0 is bundled in `vendor/` (MIT).
