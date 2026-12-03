/* Demo hand-off slide: shows the presentation code only at runtime.
 *
 * The code guards the live AKS hub and the repo is public, so it is never
 * written into the deck (HTML, QR, notes or PDF). The presenter opens the
 * deck as index.html?code=XXXX; this script copies that value into the
 * slide's .demo-code. Without it the slide says the code is given in the
 * room. In ?export (PDF) mode the code is never shown. */
(function () {
  "use strict";

  function codeFromUrl(search) {
    const params = new URLSearchParams(search || "");
    if (params.has("export")) return null;
    const v = (params.get("code") || "").trim();
    return v || null;
  }

  function renderCode(slide, code) {
    const el = slide && slide.querySelector(".demo-code");
    if (!el) return;
    el.textContent = code || "given in the room";
    el.classList.toggle("is-placeholder", !code);
  }

  function initDemo() {
    const code = codeFromUrl(location.search);
    document
      .querySelectorAll("section.demo")
      .forEach((s) => renderCode(s, code));
  }

  if (typeof window !== "undefined") {
    window.DeckDemo = { codeFromUrl, renderCode };
    (window.DeckBoot = window.DeckBoot || []).push(initDemo);
  }
  if (typeof module !== "undefined")
    module.exports = { codeFromUrl, renderCode };
})();
