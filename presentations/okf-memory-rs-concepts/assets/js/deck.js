/* okf-memory-rs concept-map deck: Reveal setup, talk timer, focus handling.
 * Feature modules (arch.js, lab-bridge.js, ours.js, demo.js) register an
 * init function on window.DeckBoot; boot() runs them once Reveal is ready. */
(function () {
  "use strict";

  /* Running timer: starts the first time the deck leaves slide 1.
     T pauses/resumes, R resets. Gold from WARN_MIN, pink from OVER_MIN.
     The slot is 30 minutes with questions during the talk; ~25 minutes of
     material, so warn at 22 and go pink at 27 to leave room to finish. */
  const WARN_MIN = 22,
    OVER_MIN = 27;
  function initTimer() {
    // `?export` (set by scripts/presentation.sh pdf): no timer in the PDF.
    if (new URLSearchParams(location.search).has("export")) return;
    const hud = document.createElement("div");
    hud.className = "deck-hud";
    // role="timer" is implicitly aria-live="off": no announcement every tick.
    hud.innerHTML =
      '<span class="deck-timer" role="timer" aria-label="Elapsed time" title="T: pause/resume · R: reset">00:00</span>';
    document.body.appendChild(hud);
    const el = hud.firstElementChild;
    let start = null,
      pausedAt = null;
    const elapsed = () =>
      start === null ? 0 : (pausedAt ?? Date.now()) - start;
    const render = () => {
      const s = Math.floor(elapsed() / 1000);
      el.textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(
        s % 60,
      ).padStart(2, "0")}`;
      el.classList.toggle("is-warn", s >= WARN_MIN * 60 && s < OVER_MIN * 60);
      el.classList.toggle("is-over", s >= OVER_MIN * 60);
      el.classList.toggle("is-paused", pausedAt !== null);
    };
    const begin = () => {
      if (start === null) {
        start = Date.now();
        pausedAt = null;
      }
    };
    const toggle = () => {
      if (start === null) return begin();
      if (pausedAt === null) pausedAt = Date.now();
      else {
        start += Date.now() - pausedAt;
        pausedAt = null;
      }
    };
    const reset = () => {
      start = null;
      pausedAt = null;
    };
    Reveal.on("slidechanged", (e) => {
      if (e.indexh > 0) begin();
    });
    if (Reveal.getIndices().h > 0) begin(); // opened mid-deck via #/slide
    Reveal.addKeyBinding(
      { keyCode: 84, key: "T", description: "Pause / resume timer" },
      () => {
        toggle();
        render();
      },
    );
    Reveal.addKeyBinding(
      { keyCode: 82, key: "R", description: "Reset timer" },
      () => {
        reset();
        render();
      },
    );
    setInterval(render, 500);
    render();
  }

  /* Only the current slide is focusable or exposed to assistive tech. */
  function initInert() {
    const sync = () => {
      const cur = Reveal.getCurrentSlide();
      const strayFocus = !cur.contains(document.activeElement);
      Reveal.getSlides().forEach((sl) => {
        sl.inert = sl !== cur;
      });
      if (strayFocus && Reveal.isReady()) {
        cur.setAttribute("tabindex", "-1");
        cur.focus({ preventScroll: true });
      }
    };
    Reveal.on("slidechanged", sync);
    sync();
  }

  window.DeckBoot = window.DeckBoot || [];

  function boot() {
    initInert();
    initTimer();
    for (const fn of window.DeckBoot) {
      try {
        fn();
      } catch (e) {
        console.error("[deck]", e);
      }
    }
  }

  Reveal.initialize({
    width: 1280,
    height: 720,
    margin: 0.02,
    minScale: 0.2,
    maxScale: 2.5,
    center: false,
    hash: true,
    slideNumber: "c/t",
    controls: true,
    progress: true,
    transition: "fade",
    backgroundTransition: "fade",
    transitionSpeed: "default",
    plugins: [RevealNotes],
  }).then(() => {
    boot();
    // Keep Space/Enter on a focused control from also advancing the slide.
    document.addEventListener(
      "keydown",
      (e) => {
        const t = e.target;
        if ((e.key === " " || e.key === "Enter") && t && t.tagName === "BUTTON")
          e.stopPropagation();
      },
      true,
    );
  });
})();
