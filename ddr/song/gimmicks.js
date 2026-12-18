// A chart's gimmicks, marked as DDR WORLD marks them beside a level on its song select: a
// lightning bolt for shock arrows, a zig-zag arrow for speed changes, "!!" for stops. The song
// page and the pattern search load it; counts are [rows of shock arrows, speed changes, stops].
const GIMMICKS = [
  { name: "Shock arrows", key: "shock", count: n => `${n.toLocaleString("en-US")} row${n === 1 ? "" : "s"} of shock arrows`,
    shape: '<path d="M9 1h3.2L9.4 6.4h3.8L5.4 15l1.9-6H3.6z"/>' },
  { name: "Speed changes", key: "speed", count: n => `${n.toLocaleString("en-US")} speed change${n === 1 ? "" : "s"}`,
    shape: '<path d="M2 13.6 5.6 8.8l3 2.8 3.7-5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>'
           + '<path d="M14.4 3.2 14 7.2 10.8 4.9z"/>' },
  { name: "Stops", key: "stop", count: n => `${n.toLocaleString("en-US")} stop${n === 1 ? "" : "s"}`,
    shape: '<path d="M3.9 2h2.7l-.4 8H4.3zM9.4 2h2.7l-.4 8H9.8z"/><circle cx="5.25" cy="13.2" r="1.45"/><circle cx="10.75" cy="13.2" r="1.45"/>' },
];

// One icon, gimmick n; its tooltip says how many the chart has (or just its name, with no count).
function gimmickIcon(n, count) {
  const icon = document.createElement("span");
  icon.className = "gimmick";
  icon.title = count == null ? GIMMICKS[n].name : GIMMICKS[n].count(count);
  icon.setAttribute("role", "img");
  icon.setAttribute("aria-label", icon.title);
  icon.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${GIMMICKS[n].shape}</svg>`;
  return icon;
}

// The icons for what a chart has, in order; none for a chart without counts.
const gimmickIcons = counts => GIMMICKS.flatMap((_, n) => (counts?.[n] ? [gimmickIcon(n, counts[n])] : []));

document.head.append(Object.assign(document.createElement("style"), { textContent: `
  .gimmick { display: inline-flex; align-items: center; justify-content: center; width: 1.2em; height: 1.2em;
    border-radius: .25em; background: CanvasText; color: Canvas; vertical-align: -.22em; margin-left: .25em; }
  .gimmick svg { width: .9em; height: .9em; }` }));
