// Grade systems shared by the explorer and Insights: US (V-scale / YDS) or French (Fontainebleau / French sport).
// Internal units never change: boulders in V grades (VB = -1), sport in YDS letters (5.10a = 0, 5.11a = 4, 5.9 = -1).
// French names are placed on those units by the common conversion tables, and a value shows as the nearest one.
// Softness and other differences stay in V grades / letters: a Font step isn't a fixed fraction of a V grade
// (6A -> 6A+ is half a V, 7A -> 7A+ a whole one), so differences can't be restated in Font steps.
(function () {
  const KEY = "sandbagged.grades";
  // [name, position in V grades]
  const FONT = [["3", -1], ["4", 0], ["5", 1], ["5+", 2], ["6A", 3], ["6A+", 3.5], ["6B", 4], ["6B+", 4.5], ["6C", 5],
    ["6C+", 5.5], ["7A", 6], ["7A+", 7], ["7B", 8], ["7B+", 8.5], ["7C", 9], ["7C+", 10], ["8A", 11], ["8A+", 12],
    ["8B", 13], ["8B+", 14], ["8C", 15], ["8C+", 16], ["9A", 17]];
  // [name, position in YDS letters]; 7a spans 5.11c-d in the usual tables, so it sits between them
  const FRENCH = [["4c", -4], ["5a", -3], ["5b", -2], ["5c", -1], ["6a", 0], ["6a+", 1], ["6b", 2], ["6b+", 3], ["6c", 4],
    ["6c+", 5], ["7a", 6.5], ["7a+", 8], ["7b", 9], ["7b+", 10], ["7c", 11], ["7c+", 12], ["8a", 13], ["8a+", 14],
    ["8b", 15], ["8b+", 16], ["8c", 17], ["8c+", 18], ["9a", 19], ["9a+", 20], ["9b", 21], ["9b+", 22], ["9c", 23]];

  function nearest(g, table) {
    let best = table[0];
    for (const t of table) if (Math.abs(t[1] - g) < Math.abs(best[1] - g)) best = t;
    return best;
  }
  const yds = (g) => { const r = Math.round(g); return r < 0 ? `5.${10 + r}` : `5.${10 + Math.floor(r / 4)}${"abcd"[r % 4]}`; };
  const vee = (g) => (Math.round(g) <= -1 ? "VB" : `V${Math.round(g)}`);

  // Default: saved choice, else US for US / Canadian browsers (and plain "en"), French elsewhere.
  function initial() {
    try { const s = localStorage.getItem(KEY); if (s === "us" || s === "fr") return s; } catch (e) { /* private mode */ }
    const region = ((navigator.language || "en-US").split("-")[1] || "US").toUpperCase();
    return region === "US" || region === "CA" ? "us" : "fr";
  }

  const G = {
    system: initial(),
    get fr() { return G.system === "fr"; },
    set(sys) {
      G.system = sys;
      try { localStorage.setItem(KEY, sys); } catch (e) { /* private mode */ }
      document.querySelectorAll("[data-grade-sys]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.gradeSys === sys));
      G.renderText();
      (G.onchange || (() => {}))();
    },
    // example grades written into page text: <span data-gr="7">V7</span> (boulder) or <span data-grs="5">5.11b</span>
    // (sport, YDS letters). US mode restores the original wording ("V-easy" stays "V-easy"); FR shows the French
    // name. Elements with data-fr-note show only in FR mode (via the grades-fr class on <html>).
    renderText(root = document) {
      document.documentElement.classList.toggle("grades-fr", G.fr);
      root.querySelectorAll("[data-gr], [data-grs]").forEach((el) => {
        if (el.dataset.us == null) el.dataset.us = el.textContent;
        const sport = el.hasAttribute("data-grs");
        el.textContent = G.fr ? G.name(+(sport ? el.dataset.grs : el.dataset.gr), sport) : el.dataset.us;
      });
    },
    // a whole grade (axis ticks, filters, steps): V7 / 7A+, 5.11b / 6c+
    name(g, sport) { return G.fr ? nearest(g, sport ? FRENCH : FONT)[0] : sport ? yds(g) : vee(g); },
    // nearest named grade and how far the value sits from it (in V grades / letters), for "climbs like"
    nearest(g, sport) {
      if (!G.fr) { const n = Math.round(g); return [sport ? yds(n) : vee(n), g - n]; }
      const t = nearest(g, sport ? FRENCH : FONT); return [t[0], g - t[1]];
    },
    // a whole-number sport grade step (5.11 = 1, 5.9 and below = -1): "5.11" or its French span "6c–7a+"
    sportStep(n) {
      if (!G.fr) return `5.${10 + n}`;
      if (n < 0) return nearest(-1, FRENCH)[0];
      const a = nearest(4 * n, FRENCH)[0], b = nearest(4 * n + 3, FRENCH)[0];
      return a === b ? a : `${a}–${b}`;
    },
    unitLabel(sport) { return G.fr ? (sport ? "French" : "Font") : sport ? "YDS" : "V"; },
    // the segmented toggle in the top bar: <span data-grade-toggle></span>
    mountToggle(sport) {
      document.querySelectorAll("[data-grade-toggle]").forEach((host) => {
        host.className = "gradesys"; host.setAttribute("role", "group"); host.setAttribute("aria-label", "Grade system");
        host.replaceChildren();
        // sport: true / false for one discipline's page; null for pages with both (Insights)
        const t = sport == null ? ["V-scale and YDS", "Font and French sport"] : sport ? ["YDS (5.11b)", "French (6c+)"] : ["V-scale (V5)", "Font (6C)"];
        // flag emoji; Windows shows them as the letters "US" / "FR", which still reads fine
        for (const [sys, flag, name, title] of [["us", "🇺🇸", "US grades", t[0]], ["fr", "🇫🇷", "French grades", t[1]]]) {
          const b = document.createElement("button");
          b.type = "button"; b.dataset.gradeSys = sys; b.textContent = flag; b.title = title;
          b.setAttribute("aria-label", `${name}: ${title}`);
          b.setAttribute("aria-pressed", G.system === sys);
          b.addEventListener("click", () => G.set(sys));
          host.append(b);
        }
      });
    },
  };
  window.Grades = G;
  // apply the saved choice to page text as soon as the page is parsed
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => G.renderText());
  else G.renderText();
})();
