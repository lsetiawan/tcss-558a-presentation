/* Drive Don's lecture lab scenes from Reveal fragments.
 *
 * A topic slide names a scene and the slice of its steps it shows:
 *   <section class="topic" data-lab="s004-bully" data-lab-from="0" data-lab-to="3">
 * and carries (to − from) empty <span class="fragment lab-step"></span>
 * before its .beat.ours fragment. Each visible lab-step is one scene step.
 * The scene host is <div class="card lab-host" data-scene="s004-bully"> in the
 * slide's .scene-layer.
 *
 * The bridge is state-based: on every Reveal event it computes the step the
 * scene should be on and moves it there. One step forward animates; anything
 * else (back, deep link, slide change) jumps without animation. ?export
 * (decktape) shows the slice's last step. */
(function () {
  "use strict";

  const labTarget = (from, to, visible) => Math.min(from + visible, to);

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

  function syncLab(slide, animate) {
    const id = slide && slide.getAttribute("data-lab");
    if (!id) return;
    const api = window.Lab && window.Lab.get(id);
    if (!api) return;
    const from = Number(slide.getAttribute("data-lab-from") || 0);
    const to = Number(slide.getAttribute("data-lab-to") || 0);
    const visible = slide.querySelectorAll(".fragment.lab-step.visible").length;
    const act = labAction({
      idx: api.idx,
      target: labTarget(from, to, visible),
      animate,
      exporting: exporting(),
      to,
    });
    if (act.op === "next") api.next();
    else if (act.op === "goto") api.goto(act.k);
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
  if (typeof module !== "undefined") module.exports = { labTarget, labAction };
})();
