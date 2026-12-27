// The chart viewer, for the song page and the pattern examples (see song_template.html).

// Rows come in 48ths of a beat (see simfile.viewer_data), and a beat is the spacing chosen
// times an arrow's width tall. Arrows are coloured by where they fall in the beat (COLOURINGS).
// It draws the chart as columns of MEASURES measures, or as one large map on half the width
// with the patterns labelled on the other half.
const UNITS = 48, MEASURE = 4 * UNITS, MEASURES = 4;
// Arrow colours: [whether an arrow at a place (in 48ths) is this kind, colour, name], the first
// that fits. NOTE is DDR's since WORLD: 4ths red, 8ths blue, 16ths yellow, everything else
// green. RAINBOW is DDR's from DDR (2014) to A3, by how far past the beat an arrow comes (RemyWiki,
// DDR AC General Info): to a quarter of a beat pink, to half blue, to three quarters purple, and
// orange from there to the beat itself; there each colour is a cycling gradient, here it's flat.
// DETAILED tells every note value apart, in StepMania's colours.
const every = unit => at => at % unit === 0;
const past = (from, to) => at => (at % UNITS || UNITS) > from && (at % UNITS || UNITS) <= to;
const COLOURINGS = {
  NOTE: [[every(48), "#e8413c", "4th"], [every(24), "#3a7ee8", "8th"], [every(12), "#e8c21f", "16th"],
    [every(1), "#45b649", "other"]],
  RAINBOW: [[past(36, 48), "#f08a24", "the beat (from ¾ before)"], [past(0, 12), "#f06bb5", "to ¼ past"],
    [past(12, 24), "#3a7ee8", "¼ to ½ past"], [past(24, 36), "#9b59d9", "½ to ¾ past"]],
  DETAILED: [[every(48), "#e8413c", "4th"], [every(24), "#3a7ee8", "8th"], [every(16), "#9b59d9", "12th"],
    [every(12), "#e8c21f", "16th"], [every(8), "#e86bb5", "24th"], [every(6), "#f08a24", "32nd"],
    [every(4), "#2fbfcf", "48th"], [every(3), "#45b649", "64th"], [every(1), "#999", "finer"]],
};
const noteKind = (at, colours) => colours.findIndex(([fits]) => fits(at));
const COMBO = "#8e44ad";  // the colour of the combo marks
const SPACINGS = { Compact: 1.25, Normal: 2, Wide: 3.5 };
const LAYOUTS = { columns: "Columns", left: "Large, left", right: "Large, right" };
// Each pattern's colour where the viewer shows it, in patterns.PATTERNS' order: those in the
// chart, then those in the footing (patterns.FOOTING).
const PATTERN_COLOURS = { jack: "#8c564b", drill: "#e377c2", candle: "#17becf", gallop: "#bcbd22",
  staircase: "#2ca02c", triples: "#637939", "freeze steps": "#1f77b4", stream: "#6baed6", "16th run": "#ff9896",
  crossover: "#ff7f0e", "half-spin": "#d62728", spin: "#8c1d40", scooby: "#393b79", footswitch: "#9467bd",
  bracket: "#7f7f7f" };
const FOOTING_PATTERNS = new Set(["crossover", "half-spin", "spin", "scooby", "footswitch", "bracket"]);
// Pattern names as [[group, what it is, names], ...]: those in the chart, then those in the
// footing, leaving out a group with none (patterns.grouped).
const PATTERN_GROUPS = [["Chart-based", "in the arrows and their timing"],
  ["Footing-based", "in how the feet worked out for each arrow take them"]];
const patternGroups = names => PATTERN_GROUPS.map(([group, about], n) =>
  [group, about, names.filter(name => FOOTING_PATTERNS.has(name) === (n === 1))]).filter(([, , some]) => some.length);
const TURN = [-90, 180, 0, 90];  // left, down, up, right: how far the up arrow turns
const ARROW = "M0,-.44L.44,0L.17,0L.17,.44L-.17,.44L-.17,0L-.44,0Z";
// A position as measure:beat, a part of a beat as a decimal ("12:3.5") or else a fraction ("12:3+1/3").
const where = at => {
  const text = `${Math.floor(at / MEASURE) + 1}:${Math.floor(at % MEASURE / UNITS) + 1}`, part = at % UNITS;
  if (!part) return text;
  if (Number.isInteger(part / UNITS * 1000)) return text + String(part / UNITS).slice(1);
  let d = UNITS;
  for (let a = part; a;) [d, a] = [a, d % a];
  return `${text}+${part / d}/${UNITS / d}`;
};

function stepRows(text, panels) {
  let at = 0;
  return text ? text.split(",").map(item => {
    at += parseInt(item.slice(0, item.length - panels), 36) || 0;
    return [at, item.slice(-panels)];
  }) : [];
}

// A chart's steps ready to draw: its rows [at, notes], the feet on each row's arrows,
// its freezes [panel, from, to, roll], the measure its steps start in and where they end,
// and the combo: total, and [at, combo] each 100. The combo counts each step (a jump once),
// each freeze arrow as it ends (its O.K.; two that start and end together count once, as in
// DDR since SuperNOVA2) and each row of shock arrows.
function chartSteps(chart) {
  const panels = chart.style === "Double" ? 8 : 4;
  const rows = stepRows(chart.rows, panels);
  // The feet on each row's arrows, in order, for rows with a step (see patterns.viewer_marks).
  const feet = (chart.feet || "").split(",");
  let stepNumber = 0;
  const rowFeet = rows.map(([, notes]) => /[124]/.test(notes) ? feet[stepNumber++] || "" : "");
  const freezes = [];
  rows.forEach(([at, notes], n) => [...notes].forEach((note, panel) => {
    if (note !== "2" && note !== "4") return;
    const tail = rows.slice(n + 1).find(([, later]) => later[panel] === "3");
    freezes.push([panel, at, tail ? tail[0] : at, note === "4"]);
  }));
  const last = Math.max(0, ...rows.map(([at]) => at), ...freezes.map(f => f[2]));
  // Drawing starts at the first step's measure, not with the empty ones before it.
  const first = rows.length ? Math.floor(rows[0][0] / MEASURE) * MEASURE : 0;
  const okays = new Map(freezes.map(([, from, to]) => [`${from} ${to}`, to]));
  const counted = [...rows.filter(([, notes]) => /[124]/.test(notes) || /^M+$/.test(notes)).map(([at]) => at),
                   ...okays.values()].sort((a, b) => a - b);
  const combos = counted.map((at, n) => [at, n + 1]).filter(([, combo]) => combo % 100 === 0);
  return { chart, panels, rows, rowFeet, freezes, first, last, combos, total: counted.length };
}

// SVG for what lies from start to end (in 48ths) of the steps: the lanes and beat lines,
// measure numbers, the bands of the patterns shown, freezes, arrows (with feet if shown),
// BPM changes and stops, and each 100 combo. In the geometry g the lanes start at x0 and are
// lane wide, an arrow is size across, y(at) places a row, numbers and tempo give where measure
// numbers and BPM labels go as [x, text-anchor, font size], tempoLine where a BPM change's line
// runs as [from x, to x], and combo how a combo mark reads. show says what to show: feet,
// patterns (a Set), combo, and colours (one of COLOURINGS).
function stepParts(steps, start, end, g, show) {
  const { chart, panels, rows, rowFeet, freezes, first } = steps, { x0, lane, size, y } = g;
  const right = x0 + panels * lane, x = panel => x0 + (panel + .5) * lane, colours = show.colours || COLOURINGS.NOTE;
  const label = ([at, text, colour], [tx, anchor, font], bold = "", middle = y(at)) =>
    `<text x="${tx}" y="${middle + font * .33}" font-size="${font}" text-anchor="${anchor}" fill="${colour}"${bold}>${text}</text>`;
  const parts = [`<rect x="${x0}" y="${y(start)}" width="${right - x0}" height="${y(end) - y(start)}" fill="#8881"/>`];
  if (panels === 8) parts.push(`<line x1="${x0 + 4 * lane}" x2="${x0 + 4 * lane}" y1="${y(start)}" y2="${y(end)}" stroke="currentColor" stroke-opacity=".3"/>`);
  for (let at = start; at <= end; at += UNITS) {
    const measure = at % MEASURE === 0;
    parts.push(`<line x1="${x0}" x2="${right}" y1="${y(at)}" y2="${y(at)}" stroke="currentColor" stroke-opacity="${measure ? .5 : .15}"/>`);
    if (measure && at < end) parts.push(label([at, at / MEASURE + 1, "currentColor"], g.numbers, ' opacity=".6"'));
  }
  (chart.marks || []).forEach(([name, from, to], i) => {
    if (!show.patterns?.has(name) || to < start || from >= end) return;
    const top = y(Math.max(from, start)) - size * .5, bottom = y(Math.min(to, end)) + size * .5;
    parts.push(`<rect class="band" data-mark="${i}" x="${x0 - 3}" y="${top}" width="${right - x0 + 6}" height="${bottom - top}" rx="${size * .2}" fill="${PATTERN_COLOURS[name] || "#888"}" fill-opacity=".28"><title>${name}</title></rect>`);
  });
  for (const [panel, from, to, roll] of freezes) {
    if (to < start || from >= end) continue;
    const top = y(Math.max(from, start)), bottom = y(Math.min(to, end));
    parts.push(`<rect x="${x(panel) - size * .28}" y="${top}" width="${size * .56}" height="${Math.max(0, bottom - top)}" rx="${size * .1}" fill="${roll ? "#d98b3a" : "#4cbb5a"}" fill-opacity=".55"/>`);
  }
  rows.forEach(([at, notes], n) => {
    if (at < start || at >= end) return;
    if (notes.split("").every(note => note === "M")) {  // a row of shock arrows
      parts.push(`<rect x="${x0 + size * .05}" y="${y(at) - size * .17}" width="${right - x0 - size * .1}" height="${size * .34}" rx="${size * .17}" fill="#8fdcff" stroke="#1d8fc4"/>`);
      return;
    }
    let pressed = 0;
    [...notes].forEach((note, panel) => {
      if (note === "M") parts.push(`<circle cx="${x(panel)}" cy="${y(at)}" r="${size * .18}" fill="#888"/>`);
      if (!"124".includes(note)) return;
      parts.push(`<path d="${ARROW}" transform="translate(${x(panel)} ${y(at)}) rotate(${TURN[panel % 4]}) scale(${size * .92})" fill="${colours[noteKind(at, colours)][1]}" stroke="#000a" stroke-width="${1 / size}"/>`);
      const foot = rowFeet[n][pressed++];
      if (show.feet && foot) {
        parts.push(`<text x="${x(panel) + size * .36}" y="${y(at) + size * .46}" font-size="${size * .42}" font-weight="bold" fill="${foot === "L" ? "#1565c0" : "#c62828"}" stroke="Canvas" stroke-width="${size * .08}" paint-order="stroke">${foot}</text>`);
      }
    });
  });
  // BPM changes (green) and stops (red). The BPM in effect when the steps begin is named at the start.
  const bpms = chart.bpms.map(([at, bpm]) => [Math.max(at, first), bpm])
    .filter(([at], n, all) => !(n + 1 < all.length && all[n + 1][0] <= first));
  const marks = [...bpms.map(([at, bpm]) => [at, `${Number(bpm.toFixed(1))}`, "#2e9b46"]),
                 ...chart.stops.map(([at, seconds]) => [at, (g.stop || (s => `stop ${s}s`))(Number(seconds.toFixed(3))), "#d2382f"])];
  const labels = [];
  for (const [at, text, colour] of marks) {
    if (at < start || at >= end) continue;
    parts.push(`<line x1="${g.tempoLine[0]}" x2="${g.tempoLine[1]}" y1="${y(at)}" y2="${y(at)}" stroke="${colour}" stroke-width="1.5" stroke-dasharray="4 3"/>`);
    labels.push({ mark: [at, text, colour], style: ' font-weight="bold"', middle: y(at) });
  }
  for (const [at, combo] of show.combo ? steps.combos : []) {
    if (at < start || at >= end) continue;
    parts.push(`<line x1="${x0}" x2="${right + 3}" y1="${y(at)}" y2="${y(at)}" stroke="${COMBO}" stroke-opacity=".6"/>`);
    labels.push({ mark: [at, g.combo(combo), COMBO], style: ' font-style="italic"', middle: y(at) });
  }
  // Labels that would overlap (a BPM change and a stop on one row) are stacked, a line apart,
  // centred on their rows, merging stacks until none overlap; on one row, BPM above stop above combo.
  const line = g.tempo[2] * 1.15, stacks = [];
  const place = stack => Object.assign(stack, { top: stack.sum / stack.labels.length - (stack.labels.length - 1) * line / 2 });
  for (const item of labels.sort((a, b) => a.middle - b.middle)) {
    let stack = place({ labels: [item], sum: item.middle });
    while (stacks.length && stacks.at(-1).top + stacks.at(-1).labels.length * line > stack.top) {
      const before = stacks.pop();
      stack = place({ labels: [...before.labels, ...stack.labels], sum: before.sum + stack.sum });
    }
    stacks.push(stack);
  }
  for (const stack of stacks) stack.labels.forEach((item, n) => parts.push(label(item.mark, g.tempo, item.style, stack.top + n * line)));
  return parts;
}

// The chart as SVG columns (strings) of MEASURES measures, size pixels an arrow, spacing
// arrows a beat; with show.feet, each arrow's foot, and the patterns in show.patterns marked.
function stepColumns(steps, size, spacing, show = {}) {
  const columns = [];
  for (let start = steps.first; start <= steps.last; start += MEASURES * MEASURE) {
    columns.push(stepColumn(steps, start, start + MEASURES * MEASURE, size, spacing, show));
  }
  return columns;
}

// One column (an SVG string): the steps from start to end (in 48ths), as stepColumns draws them.
function stepColumn(steps, start, end, size, spacing, show = {}) {
  const unit = size * spacing / UNITS, left = size * 1.1, pad = size * .6, lanes = steps.panels * size;
  const width = left + lanes + size * 1.9, height = (end - start) * unit + 2 * pad;
  const g = { x0: left, lane: size, size, y: at => pad + (at - start) * unit,
              numbers: [left - 4, "end", size * .5], tempo: [left + lanes + 5, "start", size * .46], tempoLine: [left, left + lanes + 3],
              combo: combo => `${combo}`, stop: seconds => `${seconds}s` };  // a stop's length alone, to fit beside the lanes
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${start % MEASURE || end % MEASURE ? `${where(start)} to ${where(end)}` : `Measures ${start / MEASURE + 1} to ${end / MEASURE}`}">${stepParts(steps, start, end, g, show).join("")}</svg>`;
}

// The chart as one tall map (an SVG string) width pixels wide, for text font pixels high.
// A SINGLE chart's map takes the side half (left or right), its lanes stretched across it
// and an arrow at most 3 em, and with show.labels each pattern shown is labelled on the
// other half, joined by a line to a bracket beside its band. A DOUBLE chart's takes it all,
// measure numbers on the left and BPM changes on the right, its lanes between.
function stepMap(steps, width, font, spacing, show = {}) {
  const { chart, panels } = steps;
  const labelled = chart.feet !== undefined;
  const tempoW = 5 * font, numbersW = 2.2 * font, outer = tempoW + numbersW;
  const mapW = labelled ? Math.min(width, Math.max(width / 2, outer + panels * 2.2 * font)) : width;
  const lane = (mapW - outer) / panels, size = Math.min(lane, 3 * font), lanes = panels * lane;
  const unit = size * spacing / UNITS, pad = Math.max(size * .6, font);
  const onLeft = !labelled || show.side !== "right";
  // Measure numbers, then BPM changes, on the outer side; a whole-width map has one each side.
  const x0 = !labelled ? numbersW : onLeft ? outer : width - mapW;
  const end = (Math.floor(steps.last / MEASURE) + 1) * MEASURE, y = at => pad + (at - steps.first) * unit;
  const g = { x0, lane, size, y, tempoLine: [x0 - 2, x0 + lanes + 2], combo: combo => `${combo} combo`,
              numbers: onLeft ? [x0 - .35 * font, "end", .9 * font] : [x0 + lanes + .35 * font, "start", .9 * font],
              tempo: !labelled ? [x0 + lanes + .2 * font, "start", .8 * font]
                : onLeft ? [tempoW - .2 * font, "end", .8 * font] : [x0 + lanes + numbersW + .2 * font, "start", .8 * font] };
  const parts = stepParts(steps, steps.first, end, g, show);
  let height = y(end) + pad;
  if (labelled && show.labels) {
    // Each mark shown: its band's middle, and a bracket stepped out from the lanes where bands overlap.
    const marks = (chart.marks || []).map(([name, from, to], i) => ({ name, from, to, i, top: y(from) - size * .5, bottom: y(to) + size * .5 }))
      .filter(mark => show.patterns?.has(mark.name)).sort((a, b) => a.top - b.top);
    const depths = [];
    for (const mark of marks) {
      mark.depth = depths.findIndex(bottom => bottom < mark.top);
      if (mark.depth < 0) mark.depth = depths.length;
      depths[mark.depth] = mark.bottom;
      mark.middle = (mark.top + mark.bottom) / 2;
    }
    // Labels sit level with their band where there's room; labels that would overlap are
    // stacked in a group centred on their bands, merging groups until none overlap.
    const text = font, line = 1.35 * text, groups = [];
    const place = group => {
      group.top = Math.max(pad, group.sum / group.marks.length - group.marks.length * line / 2);
      group.bottom = group.top + group.marks.length * line;
      return group;
    };
    for (const mark of [...marks].sort((a, b) => a.middle - b.middle)) {
      let group = place({ marks: [mark], sum: mark.middle });
      while (groups.length && groups.at(-1).bottom > group.top) {
        const before = groups.pop();
        group = place({ marks: [...before.marks, ...group.marks], sum: before.sum + group.sum });
      }
      groups.push(group);
    }
    for (const group of groups) group.marks.forEach((mark, n) => { mark.labelY = group.top + (n + .5) * line; });
    // Toward the labels from the lanes' inner edge: brackets, then the lines' run, then the labels.
    const dir = onLeft ? 1 : -1, inner = onLeft ? x0 + lanes : x0;
    const brackets = .35 * font + depths.length * .45 * font, out = d => inner + dir * d;
    const textX = out(brackets + 2.4 * font), room = onLeft ? width - textX : textX;
    for (const mark of marks) {
      const colour = PATTERN_COLOURS[mark.name] || "#888", near = .35 * font + mark.depth * .45 * font;
      const words = room > 11 * font ? `${mark.name} <tspan opacity=".6">${where(mark.from)}</tspan>` : mark.name;
      const wide = (mark.name.length + (room > 11 * font ? 6 : 0)) * .58 * text;
      parts.push(`<g class="callout" data-mark="${mark.i}">`,
        `<rect x="${Math.min(out(near), out(near + .25 * font))}" y="${mark.top + 1}" width="${.25 * font}" height="${Math.max(2, mark.bottom - mark.top - 2)}" fill="${colour}"/>`,
        `<polyline points="${out(near + .25 * font)},${mark.middle} ${out(brackets + .3 * font)},${mark.middle} ${out(brackets + 1.7 * font)},${mark.labelY} ${out(brackets + 2.05 * font)},${mark.labelY}" fill="none" stroke="${colour}" stroke-width="1.5"/>`,
        `<circle cx="${out(brackets + 2.05 * font)}" cy="${mark.labelY}" r="${.18 * font}" fill="${colour}"/>`,
        `<rect x="${onLeft ? textX - .2 * font : textX - wide - .2 * font}" y="${mark.labelY - line / 2}" width="${wide + .4 * font}" height="${line}" fill="none" pointer-events="all"/>`,
        `<text x="${textX}" y="${mark.labelY + text * .35}" font-size="${text}" text-anchor="${onLeft ? "start" : "end"}" fill="currentColor">${words}<title>${mark.name}, ${where(mark.from)} to ${where(mark.to)}</title></text>`,
        `</g>`);
      height = Math.max(height, mark.labelY + line);
    }
  }
  return `<svg class="map" viewBox="0 0 ${width} ${height}" role="img" aria-label="Measures ${steps.first / MEASURE + 1} to ${end / MEASURE}">${parts.join("")}</svg>`;
}
