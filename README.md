# Prem Kumar

A portfolio you travel through. The first screen is a cartoon portrait split in two: one half drawn, the other half made of code. Drag the line to change sides. Below it, a car, train, plane, boat and rocket carry you between sections, and the same vehicles can be driven around a 3D world where every project is an island.

Live at https://prem20065.github.io/portfolio/

## Change what it says

Everything about projects, places, skills and hackathons is in `js/data.js`; the page and the 3D world both read it. To show a prize, add `result: 'First place'` to a hackathon.

## Files

- `index.html`, `css/style.css`: the page. The portrait is `assets/prem.webp`, a cut-out with a clear background.
- `js/face.js`: the draggable split and the half made of code, sampled live from the portrait.
- `js/rides.js`: the vehicles, the landscapes between sections and the scroll journey.
- `js/main.js`: page content, the enquiry form and the game panels.
- `js/world.js`: the 3D world. It loads only when someone starts driving.
- `js/visits.js`: the visitor counter. It runs only on the live site and uses no cookies.
- `tools/shots.cjs`: re-photographs the islands into `assets/islands` after a change.
- `tools/stamp.cjs`: run `node tools/stamp.cjs` before every push, so returning visitors get matching files instead of old saved ones.

The enquiry form has no server. It writes an email and opens it in the visitor's own mail app.

## Run it

`python3 -m http.server 8080`, then open http://localhost:8080. There is no build step. three.js is in `vendor/` (MIT licence).
