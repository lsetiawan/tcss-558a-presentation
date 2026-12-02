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

  // The window onto the diagram that frames the lit parts: their box plus
  // padding, grown to the diagram's aspect, never zoomed past maxScale, and
  // kept inside the diagram. Lit parts spread wide get the whole diagram.
  function zoomViewBox(lit, full, maxScale, pad) {
    const a = full.w / full.h;
    const L = {
      x: lit.x - pad,
      y: lit.y - pad,
      w: lit.w + 2 * pad,
      h: lit.h + 2 * pad,
    };
    const w = Math.max(L.w, L.h * a, full.w / maxScale);
    if (w >= full.w) return { ...full };
    const h = w / a;
    const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
    return {
      x: Math.round(clamp(L.x + L.w / 2 - w / 2, full.x, full.x + full.w - w)),
      y: Math.round(clamp(L.y + L.h / 2 - h / 2, full.y, full.y + full.h - h)),
      w: Math.round(w),
      h: Math.round(h),
    };
  }

  function applyLit(svgRoot, lit) {
    svgRoot.querySelectorAll("[data-part]").forEach((g) => {
      const on =
        lit === "all" || (lit instanceof Set && lit.has(g.dataset.part));
      g.toggleAttribute("data-on", on);
    });
  }

  const reduced = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = (v) => `${v.x} ${v.y} ${v.w} ${v.h}`;

  // Move the diagram's window to `to` (a viewBox), eased over ~450 ms.
  let anim = 0;
  function moveView(svg, from, to, instant) {
    cancelAnimationFrame(anim);
    if (instant) {
      svg.setAttribute("viewBox", box(to));
      return to;
    }
    const t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 450);
      const k = ease(t);
      const cur = {};
      for (const f of ["x", "y", "w", "h"])
        cur[f] = from[f] + (to[f] - from[f]) * k;
      svg.setAttribute("viewBox", box(cur));
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
    return to;
  }

  // Union of the lit parts' boxes, in diagram units.
  function litBox(svg) {
    const bs = [...svg.querySelectorAll("[data-part][data-on]")].map((g) =>
      g.getBBox(),
    );
    if (!bs.length) return null;
    const x = Math.min(...bs.map((b) => b.x));
    const y = Math.min(...bs.map((b) => b.y));
    return {
      x,
      y,
      w: Math.max(...bs.map((b) => b.x + b.width)) - x,
      h: Math.max(...bs.map((b) => b.y + b.height)) - y,
    };
  }

  // ?export=scene (visual review): topic slides show their lab scene in its
  // finished state instead of the "what we use" diagram.
  const sceneExport = () =>
    new URLSearchParams(location.search).get("export") === "scene";

  function initArch() {
    if (sceneExport()) document.documentElement.classList.add("export-scene");
    let full = null;
    let view = null;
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
        const [x, y, w, h] = root
          .getAttribute("viewBox")
          .split(/\s+/)
          .map(Number);
        full = { x, y, w, h };
        view = full;
      });

    const sync = () => {
      const slide = Reveal.getCurrentSlide();
      if (!slide) return;
      const isTopic = slide.classList.contains("topic");
      const ours = slide.querySelector(".beat.ours");
      const oursVisible =
        !ours || (ours.classList.contains("visible") && !sceneExport());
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
      ready.then(() => {
        applyLit(dock, state);
        // Zoom toward the lit parts once the diagram is showing them; the
        // faded rest stays in view as context.
        const svg = dock.querySelector("svg");
        const lit = state instanceof Set && state.size ? litBox(svg) : null;
        const target = lit ? zoomViewBox(lit, full, 1.6, 40) : full;
        const instant =
          reduced() || new URLSearchParams(location.search).has("export");
        view = moveView(svg, view, target, instant);
      });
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
  if (typeof module !== "undefined")
    module.exports = { parseLit, litState, zoomViewBox };
})();
