// The charts you want to play next. The list is kept in the photo inbox repository, where a
// device with the Upload page's token (the same site, so the same saved token) reads it and
// changes it straight away; everyone else sees the copy published with the site on the PC's
// last inbox run (../play-next.js, which calls showPlayNext). See shared/playnext.py.
const PlayNext = (() => {
  const KEY = "rhythm-inbox-token";  // where the Upload page keeps its token
  const REPO = "Aurynium/rhythm-gaming-inbox";
  const PATH = "play-next/ddr.json";
  const token = () => localStorage.getItem(KEY);
  const encode = text => {
    let binary = "";
    for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
    return btoa(binary);
  };
  const decode = base64 => new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, "")), c => c.charCodeAt(0)));

  async function call(method, body) {
    return fetch(`https://api.github.com/repos/${REPO}/contents/${PATH}`, {
      method, cache: "no-store", body: body && JSON.stringify(body),
      headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token()}`,
                 "X-GitHub-Api-Version": "2022-11-28" },
    });
  }
  function problem(response) {
    if (response.status === 401) return "the token was refused: paste a new one on the Upload page";
    if (response.status === 403) return `the token can't write to ${REPO}`;
    return `GitHub answered ${response.status}`;
  }
  // The list as the inbox repository has it, and the id GitHub needs to replace it.
  async function load() {
    const response = await call("GET");
    if (response.status === 404) return { list: [], sha: null };
    if (!response.ok) throw new Error(problem(response));
    const file = await response.json();
    return { list: JSON.parse(decode(file.content)), sha: file.sha };
  }
  // Change the list (change gets it and returns the new one) and save it; if it changed on
  // another device meanwhile, start again from that.
  async function save(change, message) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const { list, sha } = await load();
      const changed = change(list);
      const response = await call("PUT", { message, content: encode(JSON.stringify(changed, null, 1) + "\n"),
                                           ...(sha ? { sha } : {}) });
      if (response.ok) return changed;
      if (response.status !== 409 && response.status !== 422) throw new Error(problem(response));
    }
    throw new Error("the list kept changing on another device; try again");
  }
  const same = (a, b) => a.id === b.id && a.style === b.style && a.difficulty === b.difficulty;
  // When a chart was added: the day, to show, and the time, written as the Upload page names
  // photos, so the PC can take the chart off once a photo picked later shows it played.
  const pad = n => String(n).padStart(2, "0");
  const added = (now = new Date()) => ({
    added: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`,
    at: `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`,
  });
  return {
    canEdit: () => !!token(),
    load: async () => (await load()).list,
    has: (list, chart) => list.some(entry => same(entry, chart)),
    add: chart => save(list => list.some(entry => same(entry, chart)) ? list : [...list, { ...chart, ...added() }],
                       `Play next: ${chart.title} ${chart.style} ${chart.difficulty}`),
    remove: chart => save(list => list.filter(entry => !same(entry, chart)),
                          `Removed from Play Next: ${chart.title} ${chart.style} ${chart.difficulty}`),
    // Put a chart just before another, or at the end (before is null, or no longer on the list).
    place: (chart, before) => save(list => {
      const moving = list.find(entry => same(entry, chart));
      if (!moving || (before && same(before, chart))) return list;
      const moved = list.filter(entry => entry !== moving);
      const at = before ? moved.findIndex(entry => same(entry, before)) : -1;
      moved.splice(at < 0 ? moved.length : at, 0, moving);
      return moved;
    }, `Play Next: moved ${chart.title} ${chart.style} ${chart.difficulty}`),
  };
})();
window.PlayNext = PlayNext;  // for the song table (see listed in shared/songtable.py)
