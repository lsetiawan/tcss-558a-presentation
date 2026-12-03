/* Drive Don's lecture lab scenes from Reveal fragments.
 *
 * A topic slide names a scene and the slice of its steps it shows:
 *   <section class="topic" data-lab="s004-bully" data-lab-from="0" data-lab-to="3">
 * and carries (to − from) empty <span class="fragment lab-step"></span>
 * before its .beat.ours fragment. Each visible lab-step is one scene step.
 * The scene host is <div class="card lab-host" data-scene="s004-bully"> in the
 * slide's .scene-layer.
 *
 * A slide can show several scenes in turn: data-lab="s004-bully s005-raft"
 * with matching space-separated data-lab-from / data-lab-to. Lab-step
 * fragments fill the first scene's slice, then the next; the host of the
 * scene being stepped gets .is-active (topic.css shows only that one).
 *
 * The bridge is state-based: on every Reveal event it computes the step the
 * scene should be on and moves it there. One step forward animates; anything
 * else (back, deep link, slide change) jumps without animation. ?export
 * (decktape) shows the slice's last step. */
(function () {
  "use strict";

  const labTarget = (from, to, visible) => Math.min(from + visible, to);

  // Per-scene targets and the scene being stepped, for `visible` lab steps
  // spread over consecutive slices [starts[i], tos[i]].
  function labPlan(starts, tos, visible) {
    let offset = 0;
    let active = 0;
    const targets = starts.map((from, i) => {
      const mine = Math.max(0, visible - offset);
      if (i > 0 && visible > offset) active = i;
      offset += tos[i] - from;
      return labTarget(from, tos[i], mine);
    });
    return { targets, active };
  }

  // What to do with a scene now on step idx that should be on target.
  function labAction({ idx, target, animate, exporting, to }) {
    if (exporting) return idx === to ? { op: "none" } : { op: "goto", k: to };
    if (idx === target) return { op: "none" };
    if (animate && target === idx + 1) return { op: "next" };
    return { op: "goto", k: target };
  }

  const exporting = () =>
    typeof location !== "undefined" &&
    new URLSearchParams(location.search).has("export");

  // viewBox that frames the drawn content (an SVG getBBox) with padding.
  function fitViewBox(bb, pad) {
    if (!bb || !bb.width || !bb.height) return null;
    return [bb.x - pad, bb.y - pad, bb.width + 2 * pad, bb.height + 2 * pad]
      .map((n) => Math.round(n))
      .join(" ");
  }

  // The lecture scenes draw on a fixed 800-unit canvas with room for page
  // controls; in the 760 px stage their labels came out ~10 px. Zoom each
  // scene to what it draws by the end of its slice, once, the first time its
  // slide is shown (getBBox needs a rendered slide).
  const fitted = new Set();
  // Smallest font size, in viewBox units, that still renders at minPx once
  // the viewBox is fitted (preserveAspectRatio meet) to a stageW × stageH box.
  function textFloor(viewBox, stageW, stageH, minPx) {
    if (!viewBox) return null;
    const [, , w, h] = String(viewBox).trim().split(/\s+/).map(Number);
    if (!(w > 0 && h > 0)) return null;
    return minPx / Math.min(stageW / w, stageH / h);
  }

  // The font-size to set on a text whose current size is `size`, or null to
  // leave it: only text below the floor is raised, so scene hierarchy stays.
  function floorSize(size, floor) {
    if (floor == null) return null;
    const v = size == null ? 0 : Number(size);
    return v < floor ? String(Math.round(floor * 100) / 100) : null;
  }

  // Lecture scenes were drawn for a full browser page; on the 760 px stage
  // their 12–14 unit labels render below the deck's 17 px floor. Raise those
  // (now and whenever a step draws more text) to read at 17 px.
  const STAGE_W = 760;
  const STAGE_H = 520;
  const MIN_PX = 17;
  function applyFloor(svg) {
    const floor = textFloor(
      svg.getAttribute("viewBox"),
      STAGE_W,
      STAGE_H,
      MIN_PX,
    );
    svg.querySelectorAll("text").forEach((t) => {
      const v = floorSize(t.getAttribute("font-size"), floor);
      if (v !== null) t.setAttribute("font-size", v);
    });
  }
  function keepFloor(svg) {
    applyFloor(svg);
    if (svg.__floorObserver) return;
    const mo = new MutationObserver(() => {
      mo.disconnect();
      applyFloor(svg);
      mo.observe(svg, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["font-size"],
      });
    });
    mo.observe(svg, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["font-size"],
    });
    svg.__floorObserver = mo;
  }

  async function fitScene(id, to) {
    const api = window.Lab && window.Lab.get(id);
    const host = document.querySelector(`[data-scene="${id}"]`);
    const svg = host && host.querySelector("svg");
    if (!api || !svg) return;
    host.style.visibility = "hidden";
    await api.goto(to);
    const vb = fitViewBox(svg.getBBox(), 24);
    if (vb) {
      svg.setAttribute("viewBox", vb);
      keepFloor(svg);
      fitted.add(id);
    }
    await api.goto(0);
    host.style.visibility = "";
  }

  const list = (slide, name) =>
    (slide.getAttribute(name) || "").trim().split(/\s+/).filter(Boolean);

  function syncLab(slide, animate) {
    const ids = slide ? list(slide, "data-lab") : [];
    if (!ids.length) return;
    const starts = list(slide, "data-lab-from").map(Number);
    const tos = list(slide, "data-lab-to").map(Number);
    const visible = slide.querySelectorAll(".fragment.lab-step.visible").length;
    const todo = ids.filter((id) => !fitted.has(id));
    if (todo.length && slide === Reveal.getCurrentSlide()) {
      Promise.all(todo.map((id) => fitScene(id, tos[ids.indexOf(id)]))).then(
        () => syncLab(slide, false),
      );
      return;
    }
    const exp = exporting();
    const plan = labPlan(starts, tos, visible);
    const active = exp ? ids.length - 1 : plan.active;
    ids.forEach((id, i) => {
      const host = slide.querySelector(`[data-scene="${id}"]`);
      if (host) host.classList.toggle("is-active", i === active);
      const api = window.Lab && window.Lab.get(id);
      if (!api) return;
      const act = labAction({
        idx: api.idx,
        target: plan.targets[i],
        animate: animate && i === active,
        exporting: exp,
        to: tos[i],
      });
      if (act.op === "next") api.next();
      else if (act.op === "goto") api.goto(act.k);
    });
  }

  function initLabBridge() {
    window.Lab.noAsk = true;
    // The engine makes each host focusable with its own arrow-key handler;
    // in the deck, Reveal owns the keys.
    document.querySelectorAll(".lab-host").forEach((h) => {
      h.removeAttribute("tabindex");
    });
    const current = () => Reveal.getCurrentSlide();
    Reveal.on("slidechanged", () => syncLab(current(), false));
    Reveal.on("fragmentshown", () => syncLab(current(), true));
    Reveal.on("fragmenthidden", () => syncLab(current(), false));
    syncLab(current(), false);
    if (exporting()) {
      // decktape visits every slide; put every scene on its last step.
      document
        .querySelectorAll("section[data-lab]")
        .forEach((s) => syncLab(s, false));
    }
  }

  if (typeof window !== "undefined") {
    (window.DeckBoot = window.DeckBoot || []).push(initLabBridge);
  }
  if (typeof module !== "undefined")
    module.exports = {
      labTarget,
      labPlan,
      labAction,
      fitViewBox,
      textFloor,
      floorSize,
    };
})();
