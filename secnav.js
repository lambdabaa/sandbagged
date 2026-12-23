// Sticky in-page section links with scroll-spy, shared by the explorer and Insights.
//   const nav = SectionNav(navEl, [[id, label], ...], { useHash });
//   nav.refresh()   // call after panels show/hide (links to hidden panels are hidden too)
// useHash: Insights writes #id so a section can be linked to; the explorer keeps its own state in the hash
// (#area=...), so there links only scroll.
window.SectionNav = function (nav, sections, { useHash = false } = {}) {
  const links = sections.map(([id, label]) => {
    const a = document.createElement("a");
    a.textContent = label;
    a.href = `#${id}`;
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.getElementById(id);
      if (!target) return;
      target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      if (useHash) history.replaceState(history.state, "", `#${id}`);
      setActive(id);
    });
    nav.append(a);
    return { id, a };
  });
  const visible = (el) => el && !el.hidden && el.offsetParent !== null;
  let current = null;
  function setActive(id) {
    if (id === current) return;
    current = id;
    for (const { id: k, a } of links) a.setAttribute("aria-current", k === id ? "true" : "false");
    const a = links.find((l) => l.id === id)?.a;
    // keep the active link in view on narrow screens, where the bar scrolls sideways
    if (a && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: "smooth" });
  }
  // active = the last visible section whose top has passed just below the sticky bar
  function spy() {
    const line = nav.getBoundingClientRect().bottom + 24;
    let best = null;
    for (const { id } of links) {
      const el = document.getElementById(id);
      if (visible(el) && el.getBoundingClientRect().top <= line) best = id;
    }
    // at the very bottom of the page, the last section wins even if its top never reaches the line
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) {
      const last = [...links].reverse().find(({ id }) => visible(document.getElementById(id)));
      if (last) best = last.id;
    }
    setActive(best || links.find(({ id }) => visible(document.getElementById(id)))?.id);
  }
  let queued = false;
  addEventListener("scroll", () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; spy(); }); } }, { passive: true });
  addEventListener("resize", spy);
  function refresh() {
    for (const { id, a } of links) a.hidden = !visible(document.getElementById(id));
    spy();
  }
  refresh();
  return { refresh };
};
