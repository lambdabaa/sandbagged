// Season-high chart, shared by the explorer's area view and the Insights page.
// Data: insights_data.js -> INSIGHTS.season = [{name, kind: "all" | "state" | "dest", level, n,
//   m: 12 x ([index relative to the place's level, 90% half-width, season-high sends] | null)}]
(function () {
  const NS = "http://www.w3.org/2000/svg";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September",
    "October", "November", "December"];
  const mk = (svg, tag, attrs, text) => {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (text != null) e.textContent = text;
    svg.append(e); return e;
  };
  const range = (c) => `${(c[0] - c[1]).toFixed(2)}–${(c[0] + c[1]).toFixed(2)}×`;

  // Draw cur (bars + 90% whiskers) against nat (gray context line) into svg.
  // o.css(name) -> colour; o.bind(el, rows) attaches a tooltip showing rows = [[label, value, strong?], ...].
  function draw(svg, cur, nat, o) {
    svg.replaceChildren();
    const w = svg.getBoundingClientRect().width || 800, h = svg.getBoundingClientRect().height || 300;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const narrow = w < 520, m = { l: 44, r: 12, t: 14, b: 30 };
    const showNat = nat && nat !== cur;
    const vals = (showNat ? [cur, nat] : [cur]).flatMap((a) => a.m.filter(Boolean).flatMap((c) => [c[0] - c[1], c[0] + c[1]]));
    const y0 = Math.min(0.8, Math.floor(Math.min(...vals) * 10) / 10), y1 = Math.max(1.2, Math.ceil(Math.max(...vals) * 10) / 10);
    const bw = (w - m.l - m.r) / 12, X = (i) => m.l + bw * (i + 0.5), Y = (v) => m.t + (y1 - v) / (y1 - y0) * (h - m.t - m.b);
    const tc = o.css("--text-secondary"), c1 = o.css("--series-1"), step = y1 - y0 > 0.8 ? 0.2 : 0.1;
    for (let v = Math.ceil(y0 / step - 1e-9) * step; v <= y1 + 1e-9; v += step) {
      const base = Math.abs(v - 1) < 1e-9;
      mk(svg, "line", { x1: m.l, x2: w - m.r, y1: Y(v), y2: Y(v), stroke: o.css(base ? "--axis" : "--grid"), "stroke-width": base ? 1.5 : 1 });
      mk(svg, "text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end", fill: tc, "font-size": 12 }, `${v.toFixed(1)}×`);
    }
    MONTHS.forEach((mo, i) => mk(svg, "text", { x: X(i), y: h - m.b + 18, "text-anchor": "middle", fill: tc, "font-size": 12 }, narrow ? mo[0] : mo));
    const barW = Math.min(28, bw * 0.55);
    cur.m.forEach((c, i) => {
      if (!c) return;
      const top = Y(Math.max(1, c[0])), bot = Y(Math.min(1, c[0]));
      mk(svg, "rect", { x: X(i) - barW / 2, y: top, width: barW, height: Math.max(1, bot - top), fill: c1, rx: 2 });
      mk(svg, "line", { x1: X(i), x2: X(i), y1: Y(c[0] - c[1]), y2: Y(c[0] + c[1]), stroke: o.css("--text-primary"), "stroke-width": 1.5, "stroke-opacity": 0.55 });
    });
    if (showNat) {
      let run = [];
      const flush = () => { if (run.length > 1) mk(svg, "polyline", { points: run.join(" "), fill: "none", stroke: o.css("--context"), "stroke-width": 2 }); run = []; };
      nat.m.forEach((c, i) => { if (c) run.push(`${X(i)},${Y(c[0])}`); else flush(); }); flush();
      nat.m.forEach((c, i) => { if (c) mk(svg, "circle", { cx: X(i), cy: Y(c[0]), r: 3.5, fill: o.css("--context"), stroke: o.css("--surface-1"), "stroke-width": 1.5 }); });
    }
    cur.m.forEach((c, i) => {
      const hit = mk(svg, "rect", { x: X(i) - bw / 2, y: m.t, width: bw, height: h - m.t - m.b, fill: "transparent" });
      const nc = showNat ? nat.m[i] : null;
      o.bind(hit, [[`${MONTHS_LONG[i]} · ${cur.name}`, "", true],
        ...(c ? [["Season highs vs expected", `${c[0].toFixed(2)}×`], ["90% interval", range(c)], ["Season-high sends", c[2].toLocaleString()]]
              : [["Too few sends to say", ""]]),
        ...(nc ? [[nat.name, `${nc[0].toFixed(2)}×`]] : [])]);
    });
  }

  // One-sentence summary: peak and low months, and (for a place) its overall level vs the national one.
  function summary(cur, nat) {
    const ok = cur.m.map((c, i) => [c, i]).filter(([c]) => c);
    if (!ok.length) return "";
    const best = ok.reduce((a, b) => (b[0][0] > a[0][0] ? b : a)), worst = ok.reduce((a, b) => (b[0][0] < a[0][0] ? b : a));
    let s = ok.length < 2 ? "" : `${cur.name}: season highs peak in ${MONTHS_LONG[best[1]]} (${best[0][0].toFixed(2)}×) and bottom out in ${MONTHS_LONG[worst[1]]} (${worst[0][0].toFixed(2)}×).`;
    if (ok.length < 12) s += ` ${12 - ok.length} month${12 - ok.length === 1 ? " has" : "s have"} too few logged sends to say.`;
    if (nat && nat !== cur) s += ` Over the whole year, climbers here hit season highs ${cur.level.toFixed(2)}× as often as their activity predicts (${nat.name}: ${nat.level.toFixed(2)}×): above 1, people come to project; below, for mileage.`;
    return s.trim();
  }

  const tableRows = (cur) => cur.m.map((c, i) => [MONTHS_LONG[i], c ? `${c[0].toFixed(2)}×` : "too few sends", c ? range(c) : "–", c ? c[2].toLocaleString() : "–"]);
  const TABLE_HEAD = [["Month"], ["Season highs vs expected", "num"], ["90% interval", "num"], ["Season-high sends", "num"]];

  window.SeasonChart = { draw, summary, tableRows, TABLE_HEAD, MONTHS, MONTHS_LONG };
})();
