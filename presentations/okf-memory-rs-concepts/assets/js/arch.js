/* Architecture diagram highlight.
 *
 * One diagram (assets/diagram/architecture.svg, parts wrapped in
 * <g data-part="…">) is loaded once into #arch-dock. On every slide change or
 * build step the dock moves into the current slide's .stage and lights the
 * parts named in the slide's data-lit:
 *   - no data-lit        → dock hidden
 *   - data-lit="all"     → every part dark
 *   - data-lit="hub …"   → those parts dark, the rest faded (CSS)
 * On a topic slide the parts stay faded until its "what we use" beat
 * (.beat.ours) is visible; the slide then gets .is-ours, which also
 * cross-fades the lab scene away (topic.css).
 *
 * Pure helpers are exported for node --test; the DOM part registers itself
 * on window.DeckBoot (deck.js). */
(function () {
  "use strict";

  function parseLit(attr) {
    if (attr == null) return null;
    const t = attr.trim();
    if (t === "all") return "all";
    return new Set(t.split(/\s+/).filter(Boolean));
  }

  // What the diagram shows for a slide right now.
  function litState(attr, isTopic, oursVisible) {
    const lit = parseLit(attr);
    if (lit === null) return null;
    if (isTopic && !oursVisible) return new Set();
    return lit;
  }

  function applyLit(svgRoot, lit) {
    svgRoot.querySelectorAll("[data-part]").forEach((g) => {
      const on =
        lit === "all" || (lit instanceof Set && lit.has(g.dataset.part));
      g.toggleAttribute("data-on", on);
    });
  }

  function initArch() {
    const dock = document.createElement("div");
    dock.id = "arch-dock";
    dock.setAttribute("role", "img");
    dock.hidden = true;
    const ready = fetch("assets/diagram/architecture.svg")
      .then((r) => r.text())
      .then((svg) => {
        dock.innerHTML = svg;
        const root = dock.querySelector("svg");
        root.removeAttribute("width");
        root.removeAttribute("height");
        root.setAttribute("aria-hidden", "true");
      });

    const sync = () => {
      const slide = Reveal.getCurrentSlide();
      if (!slide) return;
      const isTopic = slide.classList.contains("topic");
      const ours = slide.querySelector(".beat.ours");
      const oursVisible = !ours || ours.classList.contains("visible");
      slide.classList.toggle("is-ours", isTopic && !!ours && oursVisible);
      const state = litState(
        slide.getAttribute("data-lit"),
        isTopic,
        oursVisible,
      );
      const stage = slide.querySelector(".stage");
      if (state === null || !stage) {
        dock.hidden = true;
        return;
      }
      if (dock.parentElement !== stage) stage.appendChild(dock);
      dock.hidden = false;
      dock.setAttribute(
        "aria-label",
        state === "all"
          ? "Architecture diagram, all parts"
          : `Architecture diagram, highlighting: ${
              [...state].join(", ") || "nothing yet"
            }`,
      );
      ready.then(() => applyLit(dock, state));
    };

    ready.then(sync);
    ["ready", "slidechanged", "fragmentshown", "fragmenthidden"].forEach((ev) =>
      Reveal.on(ev, sync),
    );
    sync();
  }

  if (typeof window !== "undefined") {
    window.DeckArch = { parseLit, litState, applyLit };
    (window.DeckBoot = window.DeckBoot || []).push(initArch);
  }
  if (typeof module !== "undefined") module.exports = { parseLit, litState };
})();
