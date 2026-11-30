/* okf-memory-rs · TCSS 558 deck — interactions and hand-drawn diagrams.
 * Diagrams are drawn with rough.js (the renderer behind Excalidraw's sketch
 * style) into inline SVG, so every shape stays clickable and recolourable.
 */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";
  const C = {
    purple: "#4b2e83",
    purple9: "#32006e",
    purple95: "#1a0038",
    lav: "#c5b4e3",
    gold: "#b7a57a",
    gold7: "#85754d",
    gold2: "#e8e3d3",
    gold05: "#f9f7f2",
    teal: "#2ad2c9",
    teal3: "#8fe9e4",
    pink: "#e93cac",
    green: "#aadb1e",
    white: "#ffffff",
    grey: "#555a5e",
    badLight: "#a3166f",
    goodLight: "#2f6b0f",
  };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));

  /* ------------------------------------------------------------------ */
  /* Sketch helper                                                       */
  /* ------------------------------------------------------------------ */
  class Sketch {
    constructor(svg, dark) {
      this.svg = svg;
      this.rc = rough.svg(svg);
      this.dark = !!dark;
      this.ink = dark ? C.gold2 : C.purple;
      this.seed = 7;
    }
    opt(o = {}) {
      return Object.assign(
        {
          stroke: this.ink,
          strokeWidth: 2,
          roughness: 1.3,
          bowing: 1.2,
          seed: this.seed++,
        },
        o,
      );
    }
    put(node, attrs, parent) {
      if (attrs)
        for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      (parent || this.svg).appendChild(node);
      return node;
    }
    g(attrs, parent) {
      return this.put(document.createElementNS(NS, "g"), attrs, parent);
    }
    rect(x, y, w, h, o, attrs, parent) {
      return this.put(
        this.rc.rectangle(x, y, w, h, this.opt(o)),
        attrs,
        parent,
      );
    }
    circle(cx, cy, d, o, attrs, parent) {
      return this.put(this.rc.circle(cx, cy, d, this.opt(o)), attrs, parent);
    }
    ellipse(cx, cy, w, h, o, attrs, parent) {
      return this.put(
        this.rc.ellipse(cx, cy, w, h, this.opt(o)),
        attrs,
        parent,
      );
    }
    line(x1, y1, x2, y2, o, attrs, parent) {
      return this.put(this.rc.line(x1, y1, x2, y2, this.opt(o)), attrs, parent);
    }
    path(d, o, attrs, parent) {
      return this.put(this.rc.path(d, this.opt(o)), attrs, parent);
    }
    arrow(x1, y1, x2, y2, o = {}, attrs, parent) {
      const grp = this.g(attrs, parent);
      this.line(x1, y1, x2, y2, o, null, grp);
      const a = Math.atan2(y2 - y1, x2 - x1),
        L = 13,
        s = 0.45;
      const head = (sgn) =>
        this.line(
          x2,
          y2,
          x2 - L * Math.cos(a + sgn * s),
          y2 - L * Math.sin(a + sgn * s),
          o,
          null,
          grp,
        );
      head(1);
      head(-1);
      if (o.both) {
        const h2 = (sgn) =>
          this.line(
            x1,
            y1,
            x1 + L * Math.cos(a + sgn * s),
            y1 + L * Math.sin(a + sgn * s),
            o,
            null,
            grp,
          );
        h2(1);
        h2(-1);
      }
      return grp;
    }
    text(x, y, str, o = {}, parent) {
      const lines = String(str).split("\n");
      const t = document.createElementNS(NS, "text");
      t.setAttribute("x", x);
      t.setAttribute("y", y);
      t.setAttribute("text-anchor", o.anchor || "middle");
      const size = Math.max(o.size || 18, 16); // design-system floor for labels
      t.setAttribute("font-size", size);
      if (o.cls) t.setAttribute("class", o.cls);
      if (o.fill) t.style.fill = o.fill;
      if (o.weight) t.style.fontWeight = o.weight;
      const lh = size * (o.lh || 1.2);
      lines.forEach((ln, i) => {
        const sp = document.createElementNS(NS, "tspan");
        sp.setAttribute("x", x);
        sp.setAttribute("dy", i === 0 ? 0 : lh);
        sp.textContent = ln;
        t.appendChild(sp);
      });
      return this.put(t, null, parent);
    }
    clear(node) {
      while (node.firstChild) node.removeChild(node.firstChild);
    }
    /* a moving message dot */
    async dot(x1, y1, x2, y2, { lost = false, ms = 420, parent } = {}) {
      const c = this.put(
        document.createElementNS(NS, "circle"),
        { r: 7, cx: x1, cy: y1, class: "msg" },
        parent,
      );
      const stopAt = lost ? 0.55 : 1;
      const t0 = performance.now();
      await new Promise((res) => {
        if (reduced) return res();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / ms) * stopAt;
          c.setAttribute("cx", x1 + (x2 - x1) * p);
          c.setAttribute("cy", y1 + (y2 - y1) * p);
          if (p < stopAt) requestAnimationFrame(step);
          else res();
        };
        requestAnimationFrame(step);
      });
      if (lost) {
        const mx = x1 + (x2 - x1) * stopAt,
          my = y1 + (y2 - y1) * stopAt;
        c.remove();
        const x = this.g({ class: "bad" }, parent);
        this.line(
          mx - 10,
          my - 10,
          mx + 10,
          my + 10,
          { stroke: this.dark ? C.pink : C.badLight, strokeWidth: 3 },
          null,
          x,
        );
        this.line(
          mx - 10,
          my + 10,
          mx + 10,
          my - 10,
          { stroke: this.dark ? C.pink : C.badLight, strokeWidth: 3 },
          null,
          x,
        );
        return x;
      }
      c.remove();
    }
  }

  const sk = (name) => {
    const svg = $(`svg[data-sketch="${name}"]`);
    if (!svg) return null;
    const dark = !!svg.closest(".dark, .terminal");
    return new Sketch(svg, dark);
  };
  const press = (btns, on) =>
    btns.forEach((b) => b.setAttribute("aria-pressed", String(b === on)));

  /* ------------------------------------------------------------------ */
  /* 02 · lost write race                                                */
  /* ------------------------------------------------------------------ */
  function initRace() {
    const root = $("[data-race]");
    if (!root) return;
    const slide = root.closest("section");
    const modeBtns = $$("[data-mode]", slide);
    let mode = "upstream",
      step = 0;
    const body = $("[data-body]", slide),
      ver = $("[data-ver]", slide),
      note = $("[data-note]", slide);
    const said = (w) => $(`[data-said="${w}"]`, slide);
    const ack = (w) => $(`[data-ack="${w}"]`, slide);
    const lbl = $("[data-steplabel]", slide);
    const stamp = (cls, txt) => `<span class="stamp ${cls}">${txt}</span>`;

    function reset() {
      step = 0;
      body.innerHTML = "<li>role: research engineer</li><li>team: SSEC</li>";
      ver.textContent = "v3";
      note.innerHTML = "&nbsp;";
      said("A").textContent = "…";
      said("B").textContent = "…";
      ack("A").innerHTML = "";
      ack("B").innerHTML = "";
      lbl.textContent = "0 / 3";
    }
    function next() {
      if (step >= 3) return;
      step++;
      lbl.textContent = `${step} / 3`;
      if (step === 1) {
        said("A").textContent = "read → v3";
        said("B").textContent = "read → v3";
        note.textContent = "both read v3";
      } else if (step === 2) {
        said("A").textContent = "read → v3\nappend “owns: okf-core”";
        body.insertAdjacentHTML(
          "beforeend",
          '<li class="added-a" data-line="a">owns: okf-core</li>',
        );
        ver.textContent = "v4";
        ack("A").innerHTML = stamp("ok", "✓ saved v4");
        note.textContent = "A is told: saved";
      } else if (step === 3 && mode === "upstream") {
        said("B").textContent = "read → v3\nwrite whole file\n(built from v3)";
        $('[data-line="a"]', body).className = "gone";
        body.insertAdjacentHTML(
          "beforeend",
          '<li class="added-b">on-call: Nov</li>',
        );
        ver.textContent = "v5";
        ack("B").innerHTML = stamp("ok", "✓ saved v5");
        ack("A").innerHTML = stamp("lost", "✕ saved · lost");
        note.textContent = "A's acknowledged write is gone. Nobody is told.";
      } else if (step === 3) {
        said("B").textContent = "read → v3\nintent: append\nbase_version = 3";
        body.insertAdjacentHTML(
          "beforeend",
          '<li class="added-b">on-call: Nov</li>',
        );
        ver.textContent = "v5";
        ack("B").innerHTML = stamp("merge", "↻ merged · seq 5");
        note.textContent = "base 3 ≠ current 4 → three-way merge, both kept";
      }
    }
    modeBtns.forEach((b) =>
      b.addEventListener("click", () => {
        mode = b.dataset.mode;
        press(modeBtns, b);
        reset();
      }),
    );
    $("[data-step]", slide).addEventListener("click", next);
    $("[data-reset]", slide).addEventListener("click", reset);
    reset();
  }

  /* ------------------------------------------------------------------ */
  /* 03 · writers                                                        */
  /* ------------------------------------------------------------------ */
  function drawWriters() {
    const s = sk("writers");
    if (!s) return;
    // shared bundle
    s.rect(240, 140, 190, 130, {
      fill: C.white,
      fillStyle: "solid",
      strokeWidth: 2.6,
    });
    s.text(335, 172, "shared bundle", { size: 20 });
    [0, 1, 2].forEach((i) =>
      s.rect(262 + i * 52, 192, 42, 56, {
        fill: C.gold05,
        fillStyle: "solid",
        strokeWidth: 1.4,
      }),
    );
    s.text(256, 298, "index · log · concepts", {
      size: 15,
      cls: "mono",
      anchor: "start",
    });
    // laptop (offline)
    s.rect(14, 22, 170, 92, { fill: "#efe9f7", fillStyle: "solid" });
    s.line(4, 126, 194, 126, { strokeWidth: 3 });
    s.text(99, 62, "laptop agent", { size: 19 });
    s.text(99, 88, "offline for hours", {
      size: 15,
      cls: "body",
      fill: C.grey,
    });
    s.path("M 184 84 L 210 104 L 200 112 L 226 132 L 216 140 L 244 158", {
      stroke: C.badLight,
      strokeWidth: 2.6,
    });
    s.text(232, 98, "✕", { size: 26, fill: C.badLight });
    // workstation
    s.rect(14, 286, 170, 92, { fill: "#efe9f7", fillStyle: "solid" });
    s.text(99, 324, "agents 2…n", { size: 19 });
    s.text(99, 350, "same machine", { size: 15, cls: "body", fill: C.grey });
    [300, 330, 360].forEach((y, i) =>
      s.arrow(186, y, 238, 220 + i * 18, { strokeWidth: 1.8 }),
    );
    s.text(212, 400, "concurrent", { size: 15, cls: "body", fill: C.grey });
    // hosted
    s.ellipse(540, 82, 190, 104, { fill: "#efe9f7", fillStyle: "solid" });
    s.text(540, 80, "hosted agents", { size: 19 });
    s.text(540, 104, "no local state", { size: 15, cls: "body", fill: C.grey });
    s.arrow(500, 132, 420, 168, { strokeWidth: 2 });
    s.text(500, 170, "latency", {
      size: 15,
      cls: "body",
      fill: C.grey,
      anchor: "start",
    });
    // no global clock
    s.circle(560, 300, 92, { fill: C.gold05, fillStyle: "solid" });
    s.line(560, 300, 560, 268, { strokeWidth: 2.4 });
    s.line(560, 300, 584, 316, { strokeWidth: 2.4 });
    s.text(560, 376, "whose clock?", { size: 17 });
    s.text(620, 268, "?", { size: 34, fill: C.badLight });
  }

  /* ------------------------------------------------------------------ */
  /* 06 · architecture                                                   */
  /* ------------------------------------------------------------------ */
  const ARCH = {
    sync: [
      "okf-sync",
      "Offline replica",
      "Answers reads from a local SQLite copy and queues writes while offline. On reconnect it pushes the queue in order, then pulls only the log entries it missed.",
    ],
    agents: [
      "MCP over HTTP",
      "Many agents, one machine",
      "Call any server's <code>/mcp</code>. Followers forward to the leader; no client needs to know who leads.",
    ],
    remote: [
      "remote MCP",
      "Hosted agent",
      "No local state. The actor in each log entry comes from the bearer token, never the request body.",
    ],
    mcp: [
      "okf-hub",
      "/mcp + sync API",
      "Same MCP tools as upstream okf. A write arrives as an <em>intent</em> (create · update · relate · delete · resolve) with <code>base_version</code> and an idempotency key.",
    ],
    cell: [
      "okf-hub · leader",
      "The bundle's cell",
      "Checks each intent and proposes it to Raft. Answers a known idempotency key from the replicated table instead of proposing it again.",
    ],
    raft: [
      "okf-store",
      "Three-server Raft group",
      "raft-rs + SQLite. An entry counts once a majority has flushed it. Every server applies the log in order: same position, same state.",
    ],
    core: [
      "okf-core",
      "One merge function, everywhere",
      "Pure logic, no I/O: apply(intent, state) → (state′, outcome). Compiles native and to WebAssembly for the hub, the replica and a Durable Object.",
    ],
  };
  function drawArch() {
    const s = sk("arch");
    if (!s) return;
    const info = $("[data-arch-info]");
    const click = (key) =>
      s.g({
        "data-click": key,
        tabindex: 0,
        role: "button",
        "aria-label": ARCH[key][1],
      });
    // laptop
    s.rect(8, 16, 262, 150, { strokeLineDash: [8, 8], strokeWidth: 1.5 });
    s.text(16, 40, "laptop · may be offline", {
      size: 15,
      anchor: "start",
      fill: C.grey,
    });
    s.rect(22, 70, 84, 66, { fill: C.gold05, fillStyle: "solid" });
    s.text(64, 108, "agent", { size: 17 });
    s.arrow(108, 103, 138, 103);
    let g = click("sync");
    s.rect(140, 54, 118, 98, { fill: "#efe9f7", fillStyle: "solid" }, null, g);
    s.text(199, 84, "okf-sync", { size: 18, cls: "mono" }, g);
    s.text(
      199,
      110,
      "local store\n+ write queue",
      { size: 14, cls: "body", fill: C.grey },
      g,
    );
    // workstation
    s.rect(8, 318, 262, 120, { strokeLineDash: [8, 8], strokeWidth: 1.5 });
    s.text(16, 342, "workstation", { size: 15, anchor: "start", fill: C.grey });
    g = click("agents");
    s.rect(32, 358, 214, 62, { fill: C.gold05, fillStyle: "solid" }, null, g);
    s.text(139, 396, "agents 2…n", { size: 18 }, g);
    // hub
    s.rect(316, 96, 300, 360, { strokeLineDash: [8, 8], strokeWidth: 1.5 });
    s.text(324, 120, "hub · one Raft group per bundle", {
      size: 15,
      anchor: "start",
      fill: C.grey,
    });
    g = click("mcp");
    s.rect(
      336,
      134,
      260,
      56,
      { fill: C.white, fillStyle: "solid", strokeWidth: 2.4 },
      null,
      g,
    );
    s.text(466, 168, "/mcp  ·  sync API", { size: 18, cls: "mono" }, g);
    s.arrow(466, 192, 466, 222, { both: true });
    g = click("cell");
    s.rect(
      336,
      224,
      260,
      64,
      { fill: "#efe9f7", fillStyle: "solid", strokeWidth: 2.4 },
      null,
      g,
    );
    s.text(466, 252, "leader's cell", { size: 19 }, g);
    s.text(
      466,
      276,
      "check intent → propose",
      { size: 14, cls: "body", fill: C.grey },
      g,
    );
    s.arrow(466, 290, 466, 318);
    g = click("raft");
    [370, 466, 562].forEach((x, i) => {
      s.ellipse(
        x,
        360,
        76,
        22,
        { fill: C.gold05, fillStyle: "solid" },
        null,
        g,
      );
      s.line(x - 38, 360, x - 38, 410, {}, null, g);
      s.line(x + 38, 360, x + 38, 410, {}, null, g);
      s.ellipse(x, 410, 76, 22, {}, null, g);
      s.text(x, 392, `S${i + 1}`, { size: 17 }, g);
    });
    s.text(
      466,
      446,
      "majority stores before ack",
      { size: 14, cls: "body", fill: C.grey },
      g,
    );
    // remote
    g = click("remote");
    s.rect(632, 20, 120, 70, { fill: C.gold05, fillStyle: "solid" }, null, g);
    s.text(692, 52, "remote", { size: 17 }, g);
    s.text(692, 74, "agent", { size: 17 }, g);
    // core
    g = click("core");
    s.rect(
      622,
      300,
      138,
      92,
      { fill: C.white, fillStyle: "solid", stroke: C.purple, strokeWidth: 3 },
      null,
      g,
    );
    s.text(692, 334, "okf-core", { size: 17, cls: "mono" }, g);
    s.text(692, 358, "every merge", { size: 13, cls: "body", fill: C.grey }, g);
    s.text(
      692,
      376,
      "native + WASM",
      { size: 13, cls: "body", fill: C.grey },
      g,
    );
    // links
    s.arrow(260, 104, 334, 156, { both: true });
    s.text(292, 84, "push / pull", {
      size: 13,
      cls: "body",
      fill: C.grey,
      anchor: "start",
    });
    s.arrow(246, 380, 336, 182);
    s.arrow(632, 64, 598, 152);
    s.line(598, 256, 632, 330, { strokeLineDash: [6, 6], strokeWidth: 1.4 });

    const show = (key) => {
      const [eb, h, p] = ARCH[key];
      info.innerHTML = `<p class="eyebrow">${eb}</p><h2 class="card-h">${h}</h2><p>${p}</p>`;
      $$("[data-click]", s.svg).forEach((n) =>
        n.classList.toggle("hot", n.dataset.click === key),
      );
    };
    $$("[data-click]", s.svg).forEach((n) => {
      n.addEventListener("click", () => show(n.dataset.click));
      n.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          show(n.dataset.click);
        }
      });
    });
    show("raft");
  }

  /* ------------------------------------------------------------------ */
  /* 07 · ordering tabs                                                  */
  /* ------------------------------------------------------------------ */
  const ORDER = {
    wall: {
      s1: "10:00:03",
      s2: "10:00:02",
      bad: 2,
      res: "w₂ came later, but its clock is behind → w₂ dropped",
      h: "Last writer wins, by timestamp",
      v: "v-bad",
      vt: "silent loss",
      p: "Quartz drifts ~31 s a year. The newer write can carry the older stamp.",
      lec: "L3 · physical clocks",
    },
    lamport: {
      s1: "C = 4",
      s2: "C = 5",
      bad: 0,
      res: "4 < 5 … but did w₂ read w₁? The numbers can't say.",
      h: "Lamport clocks",
      v: "v-bad",
      vt: "can't see concurrency",
      p: "a → b implies C(a) < C(b). The reverse doesn't hold, so a race looks like an update.",
      lec: "L3 · logical clocks",
    },
    vector: {
      s1: "[2, 0]",
      s2: "[0, 2]",
      bad: 0,
      res: "[2,0] ‖ [0,2] → concurrent, detected ✓",
      h: "Vector clocks",
      v: "v-wait",
      vt: "works, but grows",
      p: "One entry per writer, on every write. Agents come and go; Dynamo truncates and loses precision.",
      lec: "L3 · vector clocks",
    },
    log: {
      s1: "seq 4",
      s2: "base 3 ≠ 4",
      bad: 0,
      res: "w₂ read v3, current is v4 → stale: merge, never overwrite",
      h: "One totally ordered log",
      v: "v-good",
      vt: "one number",
      p: "Raft gives every commit a gap-free sequence number. A version is one scalar; staleness is one comparison. Cost: a majority round trip.",
      lec: "L5 · replication",
    },
  };
  function initOrder() {
    const s = sk("order");
    if (!s) return;
    // static timelines
    s.text(20, 96, "A", { size: 22, anchor: "start" });
    s.text(20, 216, "B", { size: 22, anchor: "start" });
    s.arrow(50, 90, 620, 90, { strokeWidth: 1.8 });
    s.arrow(50, 210, 620, 210, { strokeWidth: 1.8 });
    s.circle(140, 90, 14, { fill: C.purple, fillStyle: "solid" });
    s.text(140, 120, "read v3", { size: 15, cls: "body" });
    s.circle(190, 210, 14, { fill: C.purple, fillStyle: "solid" });
    s.text(190, 240, "read v3", { size: 15, cls: "body" });
    s.rect(282, 72, 60, 36, { fill: C.white, fillStyle: "solid" });
    s.text(312, 97, "w₁", { size: 20 });
    s.text(650, 30, "real time →", { size: 14, anchor: "end", fill: C.grey });
    const dyn = s.g();
    const card = $("[data-tab-verdict]");
    const btns = $$("[data-tab]", $('[data-tabs="order"]'));
    const show = (key) => {
      const d = ORDER[key];
      s.clear(dyn);
      s.seed = 400;
      const w2 = s.g(d.bad === 2 ? { class: "bad" } : {}, dyn);
      s.rect(
        410,
        192,
        60,
        36,
        { fill: C.white, fillStyle: "solid", strokeWidth: d.bad === 2 ? 3 : 2 },
        null,
        w2,
      );
      s.text(440, 217, "w₂", { size: 20 }, dyn);
      s.text(312, 56, d.s1, { size: 18, cls: "mono", fill: C.purple9 }, dyn);
      s.text(
        440,
        176,
        d.s2,
        { size: 18, cls: "mono", fill: key === "log" ? C.badLight : C.purple9 },
        dyn,
      );
      s.text(
        330,
        292,
        d.res,
        {
          size: 17,
          cls: "body",
          fill:
            d.v === "v-bad"
              ? C.badLight
              : d.v === "v-good"
                ? C.goodLight
                : C.purple9, // gold-700 fails AA on warm below 24px
        },
        dyn,
      );
      card.innerHTML = `<h2 class="card-h">${d.h}</h2><span class="${d.v}">${d.vt}</span><p>${d.p}</p><span class="lec"><span>${d.lec}</span></span>`;
      press(
        btns,
        btns.find((b) => b.dataset.tab === key),
      );
    };
    btns.forEach((b) => b.addEventListener("click", () => show(b.dataset.tab)));
    show("wall");
  }

  /* ------------------------------------------------------------------ */
  /* 08 · Raft cluster                                                   */
  /* ------------------------------------------------------------------ */
  function initRaft() {
    const s = sk("raft");
    if (!s) return;
    const slide = s.svg.closest("section");
    const out = $("[data-raft-out]", slide);
    const POS = [
      [280, 70],
      [120, 250],
      [440, 250],
    ];
    const CLIENT = [280, 352];
    let st;
    const fresh = () => ({
      up: [true, true, true],
      leader: 0,
      term: 1,
      logs: [3, 3, 3],
      iso: null,
      seq: 3,
      busy: false,
    });
    st = fresh();
    const edges = s.g();
    const nodes = s.g();
    const fx = s.g();
    const say = (html) => {
      out.innerHTML = html;
    };

    function render() {
      s.clear(edges);
      s.clear(nodes);
      s.seed = 900;
      const pairs = [
        [0, 1],
        [0, 2],
        [1, 2],
      ];
      pairs.forEach(([a, b]) => {
        const cut = st.iso !== null && (a === st.iso || b === st.iso);
        const down = !st.up[a] || !st.up[b];
        s.line(
          POS[a][0],
          POS[a][1],
          POS[b][0],
          POS[b][1],
          {
            strokeLineDash: cut || down ? [6, 10] : undefined,
            strokeWidth: 1.4,
            stroke: cut ? C.pink : "rgba(232,227,211,0.55)",
          },
          null,
          edges,
        );
      });
      if (st.iso !== null) {
        const [x, y] = POS[st.iso];
        s.text(x, y - 66, "✂ partitioned", { size: 15, fill: C.pink }, edges);
      }
      if (st.leader !== null)
        s.line(
          CLIENT[0],
          CLIENT[1] - 14,
          POS[st.leader][0],
          POS[st.leader][1] + 50,
          { strokeWidth: 1.2, strokeLineDash: [3, 7], stroke: C.teal3 },
          null,
          edges,
        );
      s.rect(
        CLIENT[0] - 50,
        CLIENT[1] - 14,
        100,
        30,
        { fill: C.purple95, fillStyle: "solid", stroke: C.teal },
        null,
        nodes,
      );
      s.text(
        CLIENT[0],
        CLIENT[1] + 7,
        "agent",
        { size: 16, fill: C.teal3 },
        nodes,
      );
      POS.forEach(([x, y], i) => {
        const lead = st.leader === i;
        const g = s.g(
          {
            "data-click": i,
            tabindex: 0,
            role: "button",
            "aria-label": `Server S${i + 1}, ${
              st.up[i] ? "up" : "down"
            }. Toggle crash.`,
            class: st.up[i] ? (lead ? "hot" : "") : "dead",
          },
          nodes,
        );
        s.circle(
          x,
          y,
          92,
          {
            fill: C.purple95,
            fillStyle: "solid",
            stroke: lead ? C.teal : C.gold2,
            strokeWidth: lead ? 3.4 : 2,
          },
          null,
          g,
        );
        s.text(x, y - 4, `S${i + 1}`, { size: 24, fill: C.white }, g);
        s.text(
          x,
          y + 20,
          st.up[i] ? (lead ? `leader · t${st.term}` : "follower") : "crashed",
          { size: 14, fill: lead ? C.teal3 : C.gold2 },
          g,
        );
        // log boxes
        const n = Math.min(st.logs[i], 9),
          w = 13,
          x0 = x - (n * w) / 2;
        for (let k = 0; k < n; k++) {
          s.rect(
            x0 + k * w,
            y + 54,
            w - 3,
            16,
            {
              fill: k >= 3 ? C.teal : C.gold,
              fillStyle: "solid",
              strokeWidth: 0.8,
              roughness: 0.6,
            },
            null,
            g,
          );
        }
        s.text(
          x,
          y + 90,
          `log → ${st.logs[i]}`,
          { size: 13, cls: "mono", fill: C.gold2 },
          g,
        );
      });
      $$("[data-click]", s.svg).forEach((n) => {
        n.addEventListener("click", () => toggle(+n.dataset.click));
        n.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            e.stopPropagation();
            toggle(+n.dataset.click);
          }
        });
      });
    }

    const reachable = (i) => st.up[i] && i !== st.iso;
    async function elect(reason) {
      // Only servers that are up and on the majority side can win a vote.
      const live = [0, 1, 2].filter(reachable);
      if (live.length >= 2) {
        await wait(500);
        const best = live.sort((a, b) => st.logs[b] - st.logs[a])[0];
        st.leader = best;
        st.term++;
        render();
        say(
          `${reason}<br>election: <b>S${best + 1}</b> leads, term ${st.term}`,
        );
        return true;
      }
      st.leader = null;
      render();
      say(
        `${reason}<br>✕ no majority reachable → <b>no commits</b>. Consistent, not available (CP).`,
      );
      return false;
    }
    async function toggle(i) {
      if (st.busy) return;
      st.busy = true;
      st.up[i] = !st.up[i];
      if (!st.up[i] && st.leader === i) {
        st.leader = null;
        render();
        await elect(`S${i + 1} (leader) crashed · heartbeats stop`);
      } else if (st.up[i]) {
        st.logs[i] = Math.max(...st.logs.filter((_, k) => st.up[k]));
        render();
        say(
          `S${i + 1} restarts → catches up from the log / snapshot to ${
            st.logs[i]
          }`,
        );
        if (st.leader === null) await elect("a majority is back");
      } else {
        render();
        const live = [0, 1, 2].filter(reachable).length;
        say(
          `S${i + 1} crashed · ${live} of 3 up ${
            live >= 2 ? "→ still a majority" : "→ no majority"
          }`,
        );
      }
      // the node was redrawn; give keyboard focus back to it
      $$("[data-click]", s.svg)
        .find((n) => +n.dataset.click === i)
        ?.focus();
      st.busy = false;
    }
    async function write() {
      if (st.busy) return;
      st.busy = true;
      const L = st.leader;
      if (L === null) {
        say("✕ no leader with a majority → write waits, never acknowledged");
        st.busy = false;
        return;
      }
      await s.dot(CLIENT[0], CLIENT[1] - 14, POS[L][0], POS[L][1] + 46, {
        parent: fx,
      });
      const fol = [0, 1, 2].filter((k) => k !== L && st.up[k]);
      if (L === st.iso) {
        await Promise.all(
          fol.map((k) =>
            s.dot(POS[L][0], POS[L][1], POS[k][0], POS[k][1], {
              lost: true,
              parent: fx,
            }),
          ),
        );
        say(
          "S" +
            (L + 1) +
            " can't reach a majority → <b>504 outcome_unknown</b>, then CheckQuorum → <b>421 not_leader</b>",
        );
        await wait(700);
        s.clear(fx);
        const old = L;
        const won = await elect(`S${old + 1} steps down`);
        if (won) {
          await wait(500);
          const N = st.leader;
          await s.dot(CLIENT[0], CLIENT[1] - 14, POS[N][0], POS[N][1] + 46, {
            parent: fx,
          });
          const f2 = [0, 1, 2].filter((k) => k !== N && reachable(k));
          await Promise.all(
            f2.map((k) =>
              s.dot(POS[N][0], POS[N][1], POS[k][0], POS[k][1], { parent: fx }),
            ),
          );
          st.seq++;
          [N, ...f2].forEach((k) => (st.logs[k] = st.seq));
          render();
          say(
            `agent retries with the <b>same key</b> → committed <b>seq ${
              st.seq
            }</b> on S${N + 1}. The cut-off server never acked.`,
          );
        }
      } else {
        const reach = fol.filter((k) => k !== st.iso);
        await Promise.all(
          fol.map((k) =>
            s.dot(POS[L][0], POS[L][1], POS[k][0], POS[k][1], {
              lost: k === st.iso,
              parent: fx,
            }),
          ),
        );
        if (reach.length + 1 >= 2) {
          await Promise.all(
            reach.map((k) =>
              s.dot(POS[k][0], POS[k][1], POS[L][0], POS[L][1], { parent: fx }),
            ),
          );
          st.seq++;
          [L, ...reach].forEach((k) => (st.logs[k] = st.seq));
          render();
          await s.dot(POS[L][0], POS[L][1] + 46, CLIENT[0], CLIENT[1] - 14, {
            parent: fx,
          });
          say(
            `✓ committed <b>seq ${st.seq}</b> · ${
              reach.length + 1
            } of 3 stored it before the ack`,
          );
        } else {
          say(
            "✕ leader alone → entry not committed, <b>never acknowledged</b>",
          );
        }
      }
      await wait(500);
      s.clear(fx);
      st.busy = false;
    }
    const partBtn = $('[data-raft="partition"]', slide);
    partBtn.addEventListener("click", () => {
      if (st.busy) return;
      st.iso = st.iso === null ? st.leader ?? 0 : null;
      partBtn.setAttribute("aria-pressed", String(st.iso !== null));
      render();
      say(
        st.iso !== null
          ? `S${
              st.iso + 1
            } cut off from the others. It still thinks it leads. Now write.`
          : "network healed",
      );
    });
    $('[data-raft="write"]', slide).addEventListener("click", write);
    $('[data-raft="reset"]', slide).addEventListener("click", () => {
      st = fresh();
      partBtn.setAttribute("aria-pressed", "false");
      s.clear(fx);
      render();
      say("click a server to crash it · then write");
    });
    render();
  }

  /* ------------------------------------------------------------------ */
  /* 09 · locks                                                          */
  /* ------------------------------------------------------------------ */
  function drawLocks() {
    const s = sk("locks");
    if (!s) return;
    const panel = (x, title) => {
      const g = s.g({ class: "fragment" });
      s.rect(
        x,
        10,
        350,
        360,
        { fill: C.white, fillStyle: "solid", strokeWidth: 1.6 },
        null,
        g,
      );
      s.text(x + 175, 48, title, { size: 22 }, g);
      return g;
    };
    // 1 mutex
    let g = panel(0, "Mutex needs a round trip");
    s.rect(110, 80, 130, 60, { fill: "#efe9f7", fillStyle: "solid" }, null, g);
    s.text(175, 117, "coordinator", { size: 17 }, g);
    s.rect(110, 250, 130, 70, { fill: C.gold05, fillStyle: "solid" }, null, g);
    s.text(175, 283, "laptop", { size: 17 }, g);
    s.text(175, 305, "on a plane", { size: 13, cls: "body", fill: C.grey }, g);
    s.path(
      "M 175 248 L 160 220 L 190 200 L 162 176 L 175 144",
      { stroke: C.badLight, strokeWidth: 2.4 },
      null,
      g,
    );
    s.text(
      225,
      205,
      "REQUEST ✕",
      { size: 16, fill: C.badLight, anchor: "start" },
      g,
    );
    s.text(
      175,
      352,
      "no OK → no write",
      { size: 16, cls: "body", fill: C.badLight },
      g,
    );
    // 2 lease
    g = panel(385, "A lease vs a long session");
    const x0 = 410,
      px = 5;
    s.arrow(x0, 280, x0 + 300, 280, { strokeWidth: 1.4 }, null, g);
    [0, 15, 30, 45, 60].forEach((m) =>
      s.text(
        x0 + m * px,
        304,
        `${m}m`,
        { size: 13, cls: "mono", fill: C.grey },
        g,
      ),
    );
    s.rect(
      x0,
      120,
      40 * px,
      34,
      { fill: C.purple, fillStyle: "hachure", hachureGap: 6 },
      null,
      g,
    );
    s.text(
      x0 + 4,
      112,
      "agent edits for 40 min",
      { size: 15, anchor: "start" },
      g,
    );
    s.rect(x0, 200, 10 * px, 34, { fill: C.gold, fillStyle: "solid" }, null, g);
    s.text(x0 + 62, 222, "lease: 10 min", { size: 15, anchor: "start" }, g);
    s.line(
      x0 + 50,
      122,
      x0 + 50,
      250,
      { stroke: C.badLight, strokeWidth: 2.4, strokeLineDash: [6, 6] },
      null,
      g,
    );
    s.text(
      x0 + 62,
      248,
      "expired mid-edit ✕",
      { size: 15, fill: C.badLight, anchor: "start" },
      g,
    );
    s.text(
      560,
      352,
      "short = lost work · long = blocked",
      { size: 16, cls: "body", fill: C.grey },
      g,
    );
    // 3 2PC
    g = panel(770, "2PC: nothing to coordinate");
    s.text(
      945,
      104,
      "prepare → vote → commit",
      { size: 17, cls: "mono", fill: C.grey },
      g,
    );
    s.line(
      820,
      98,
      1070,
      98,
      { stroke: C.badLight, strokeWidth: 2.4 },
      null,
      g,
    );
    s.rect(800, 150, 120, 56, { fill: C.gold05, fillStyle: "solid" }, null, g);
    s.text(860, 184, "1 intent", { size: 17 }, g);
    s.arrow(922, 178, 966, 178, {}, null, g);
    s.rect(968, 150, 120, 56, { fill: "#efe9f7", fillStyle: "solid" }, null, g);
    s.text(1028, 184, "1 log entry", { size: 17 }, g);
    s.arrow(1028, 208, 1028, 244, {}, null, g);
    s.rect(
      940,
      246,
      176,
      56,
      { fill: C.white, fillStyle: "solid", strokeWidth: 2.6 },
      null,
      g,
    );
    s.text(1028, 280, "1 state machine", { size: 17 }, g);
    s.text(
      945,
      352,
      "atomic by construction",
      { size: 16, cls: "body", fill: C.goodLight },
      g,
    );
  }

  /* ------------------------------------------------------------------ */
  /* 10 · exactly once                                                   */
  /* ------------------------------------------------------------------ */
  function initEO() {
    const s = sk("eo");
    if (!s) return;
    const slide = s.svg.closest("section");
    const X = { A: 80, L: 350, F: 610 };
    const out = $("[data-eo-out]", slide),
      cnt = $("[data-eo-count]", slide);
    const keyBtn = $('[data-eo="key"]', slide);
    let key = false,
      busy = false;
    const lanes = s.g(),
      dyn = s.g();
    function drawLanes(newLeader) {
      s.clear(lanes);
      s.seed = 50;
      [
        ["A", "agent"],
        ["L", newLeader ? "S1 (dead)" : "leader S1"],
        ["F", newLeader ? "S2 · new leader" : "followers"],
      ].forEach(([k, name]) => {
        s.rect(
          X[k] - 78,
          8,
          156,
          38,
          {
            fill: C.purple95,
            fillStyle: "solid",
            stroke: k === "F" && newLeader ? C.teal : C.gold2,
          },
          null,
          lanes,
        );
        s.text(
          X[k],
          33,
          name,
          { size: 16, fill: k === "F" && newLeader ? C.teal3 : C.gold2 },
          lanes,
        );
        s.line(
          X[k],
          48,
          X[k],
          372,
          {
            strokeLineDash: [4, 8],
            strokeWidth: 1.2,
            stroke: "rgba(232,227,211,0.45)",
          },
          null,
          lanes,
        );
      });
    }
    drawLanes(false);
    const hint = s.text(345, 210, "pick a scenario →", {
      size: 20,
      fill: C.teal3,
    });
    let y = 70,
      applied = 0;
    const msg = async (from, to, label, { lost = false, col } = {}) => {
      const x1 = X[from],
        x2 = X[to];
      const lostMark = await s.dot(x1, y, x2, y, { lost, parent: dyn });
      if (!lost)
        s.arrow(
          x1,
          y,
          x2 + (x2 > x1 ? -4 : 4),
          y,
          { stroke: col || C.gold2, strokeWidth: 1.6 },
          null,
          dyn,
        );
      s.text(
        (x1 + x2) / 2,
        y - 8,
        label,
        { size: 14, cls: "mono", fill: lost ? C.pink : col || C.gold2 },
        dyn,
      );
      y += 38;
      return lostMark;
    };
    const note = (x, label, col) => {
      s.text(x, y - 10, label, { size: 15, fill: col || C.teal3 }, dyn);
      y += 30;
    };
    const bump = () => {
      applied++;
      cnt.textContent = applied;
    };
    async function run(kind) {
      if (busy) return;
      busy = true;
      hint.remove();
      s.clear(dyn);
      y = 70;
      applied = 0;
      cnt.textContent = "0";
      out.innerHTML = "&nbsp;";
      drawLanes(false);
      const k = key ? " k=7f" : "";
      await msg("A", "L", `write${k} base 3`);
      await msg("L", "F", "append");
      await msg("F", "L", "stored ✓");
      note(X.L, "commit + apply → seq 8");
      bump();
      if (kind === "lost") {
        await msg("L", "A", "ok seq 8", { lost: true });
        note(X.A, "timeout… retry", C.gold);
        await msg("A", "L", `retry${k} (same body)`);
        if (key) {
          await msg("L", "A", "duplicate → seq 8", { col: C.green });
          out.innerHTML =
            "✓ the key is in the replicated table → answered, <b>not re-applied</b>";
        } else {
          await msg("L", "F", "append");
          note(X.L, "apply again → seq 9", C.pink);
          bump();
          out.innerHTML =
            "✕ at-least-once without idempotence = <b>duplicate write</b>";
        }
      } else {
        note(X.L, "✕ S1 dies before replying", C.pink);
        drawLanes(true);
        note(X.A, "timeout… retry", C.gold);
        await msg("A", "F", `retry${k} (same body)`);
        if (key) {
          await msg("F", "A", "duplicate → seq 8", { col: C.green });
          out.innerHTML =
            "✓ S2 applied the same log, so it has the key too → <b>original seq, applied once</b> (#135)";
        } else {
          note(X.F, "new entry → seq 9", C.pink);
          bump();
          out.innerHTML =
            "✕ the new leader can't tell a retry from a new write";
        }
      }
      busy = false;
    }
    keyBtn.addEventListener("click", () => {
      key = !key;
      keyBtn.setAttribute("aria-pressed", String(key));
      keyBtn.textContent = `Idempotency key: ${key ? "on" : "off"}`;
    });
    $('[data-eo="lost"]', slide).addEventListener("click", () => run("lost"));
    $('[data-eo="failover"]', slide).addEventListener("click", () =>
      run("failover"),
    );
  }

  /* ------------------------------------------------------------------ */
  /* 11 · merge playground                                               */
  /* ------------------------------------------------------------------ */
  const M = {
    lines: {
      base: "title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.\nLogs replicate in order.",
      a: 'title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.\nLogs replicate in order.\n<span class="chg">Snapshots catch up laggards.</span>',
      b: 'title: Raft notes\ntags: [raft]\n---\n<span class="chg-b">A leader needs</span> a majority.\nLogs replicate in order.',
      out: 'title: Raft notes\ntags: [raft]\n---\n<span class="chg-b">A leader needs</span> a majority.\nLogs replicate in order.\n<span class="chg">Snapshots catch up laggards.</span>',
      o: ["good", "✓ merged · seq 5"],
      bh: 'B · <span class="mono">base_version=3</span>',
    },
    tags: {
      base: "title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.",
      a: 'title: Raft notes\ntags: [raft, <span class="chg">consensus</span>]\n---\nLeader wins a majority.',
      b: 'title: Raft notes\ntags: [raft, <span class="chg-b">tcss558</span>]\n---\nLeader wins a majority.',
      out: 'title: Raft notes\ntags: [raft,\n  <span class="chg">consensus</span>, <span class="chg-b">tcss558</span>]\n---\nLeader wins a majority.\n\n# add-wins set (OR-Set).\n# upstream: whole list,\n# one tag lost',
      o: ["good", "✓ both tags survive"],
      bh: 'B · <span class="mono">base_version=3</span>',
    },
    field: {
      base: "title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.",
      a: 'title: <span class="chg">Raft</span>\ntags: [raft]\n---\nLeader wins a majority.',
      b: 'title: <span class="chg-b">Raft consensus</span>\ntags: [raft]\n---\nLeader wins a majority.',
      out: 'title: Raft\ntags: [raft]\n---\nLeader wins a majority.\n\n<span class="cfl">open conflict c5 · title\nbase · current · incoming</span>\n# a person or agent calls\n# okf_resolve',
      o: ["bad", "◷ preserved conflict"],
      bh: 'B · <span class="mono">base_version=3</span>',
    },
    blind: {
      base: "title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.",
      a: 'title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.\n<span class="chg">Terms never go back.</span>',
      b: 'title: Raft notes\ntags: [raft]\n---\nLeader wins a majority.\n<span class="chg-b">Followers forward writes.</span>',
      out: '<span class="cfl">refused:\nshared write without\nbase_version</span>\n\nnothing appended.\nA\'s line is safe.\n\n# PR #111',
      o: ["bad", "✕ refused"],
      bh: 'B · <span class="mono">no base_version</span>',
    },
  };
  function initMerge() {
    const view = $("[data-merge-view]");
    if (!view) return;
    const slide = view.closest("section");
    const btns = $$("[data-merge]", slide);
    const show = (k) => {
      const d = M[k];
      ["base", "a", "b", "out"].forEach(
        (f) => ($(`[data-m="${f}"]`, view).innerHTML = d[f]),
      );
      $$(".m-col .m-h", view)[2].innerHTML = d.bh;
      const oc = $("[data-m-outcome]", view);
      oc.className = `m-h ${d.o[0]}`;
      oc.textContent = d.o[1];
      press(
        btns,
        btns.find((b) => b.dataset.merge === k),
      );
    };
    btns.forEach((b) =>
      b.addEventListener("click", () => show(b.dataset.merge)),
    );
    show("lines");
  }

  /* ------------------------------------------------------------------ */
  /* 12 · deletes                                                        */
  /* ------------------------------------------------------------------ */
  function initDel() {
    const s = sk("del");
    if (!s) return;
    const slide = s.svg.closest("section");
    const out = $("[data-del-out]", slide);
    const certBtn = $('[data-del="cert"]', slide);
    let cert = false;
    const HY = 80,
      RY = 220;
    s.text(20, HY + 6, "hub", { size: 20, anchor: "start" });
    s.text(20, RY + 6, "replica", { size: 20, anchor: "start" });
    s.arrow(110, HY, 1100, HY, { strokeWidth: 1.6 });
    s.line(110, RY, 300, RY, { strokeWidth: 1.6 });
    s.line(300, RY, 1100, RY, { strokeWidth: 1.6, strokeLineDash: [8, 8] });
    s.text(560, RY + 34, "offline", { size: 15, cls: "body", fill: C.grey });
    s.rect(150, HY - 22, 110, 44, { fill: C.gold05, fillStyle: "solid" });
    s.text(205, HY + 6, "create v7", { size: 16 });
    s.arrow(220, HY + 24, 240, RY - 6, { strokeWidth: 1.4 });
    s.text(252, 150, "pull", {
      size: 14,
      cls: "body",
      fill: C.grey,
      anchor: "start",
    });
    s.rect(380, RY - 22, 150, 44, { fill: C.gold05, fillStyle: "solid" });
    s.text(455, RY + 6, "edit · base 7", { size: 16 });
    s.rect(560, HY - 22, 150, 44, { fill: "#efe9f7", fillStyle: "solid" });
    s.text(635, HY + 6, "seq 9: delete", { size: 16 });
    const certG = s.g({ class: "fade-in hidden" });
    s.rect(
      565,
      HY + 32,
      140,
      36,
      { fill: C.white, fillStyle: "solid", strokeLineDash: [5, 5] },
      null,
      certG,
    );
    s.text(635, HY + 56, "☩ deleted@9", { size: 15, cls: "mono" }, certG);
    const dyn = s.g();
    async function play() {
      s.clear(dyn);
      s.seed = 3000;
      await s.dot(840, RY - 6, 840, HY + 24, { parent: dyn, ms: 600 });
      s.arrow(840, RY - 6, 840, HY + 24, { strokeWidth: 1.8 }, null, dyn);
      s.text(
        852,
        160,
        "sync: edit · base 7",
        { size: 14, cls: "mono", anchor: "start" },
        dyn,
      );
      const g = s.g({ class: cert ? "good" : "bad" }, dyn);
      s.rect(
        900,
        HY - 26,
        190,
        52,
        {
          fill: C.white,
          fillStyle: "solid",
          strokeWidth: 3,
          stroke: cert ? C.goodLight : C.badLight,
        },
        null,
        g,
      );
      s.text(
        995,
        HY + 6,
        cert ? "preserved conflict" : "concept is back!",
        { size: 17, fill: cert ? C.goodLight : C.badLight },
        dyn,
      );
      out.innerHTML = cert
        ? '<span class="v-good">no resurrection</span> &nbsp;the certificate says v7 is stale → held as a conflict (G4)'
        : '<span class="v-bad">resurrected</span> &nbsp;no trace of the delete, so the stale edit looks like a create';
    }
    certBtn.addEventListener("click", () => {
      cert = !cert;
      certBtn.setAttribute("aria-pressed", String(cert));
      certBtn.textContent = `Death certificates: ${cert ? "on" : "off"}`;
      certG.classList.toggle("hidden", !cert);
      s.clear(dyn);
      out.innerHTML = "&nbsp;";
    });
    $('[data-del="play"]', slide).addEventListener("click", play);
  }

  /* ------------------------------------------------------------------ */
  /* 13 · CAP                                                            */
  /* ------------------------------------------------------------------ */
  function initCap() {
    const s = sk("cap");
    if (!s) return;
    const slide = s.svg.closest("section");
    const seqEl = $("[data-cap-seq]", slide);
    const cutBtn = $('[data-cap="cut"]', slide);
    let st = { cut: false, q: 0, hub: 3, seen: 3 };
    const base = s.g(),
      dyn = s.g(),
      fx = s.g();
    // static
    s.rect(
      20,
      70,
      250,
      220,
      { fill: C.purple95, fillStyle: "solid" },
      null,
      base,
    );
    s.text(145, 104, "laptop · okf-sync", { size: 18, fill: C.white }, base);
    s.rect(
      440,
      50,
      240,
      280,
      { strokeLineDash: [8, 8], strokeWidth: 1.4 },
      null,
      base,
    );
    s.text(560, 78, "hub · majority", { size: 16 }, base);
    [
      [500, 150],
      [620, 150],
      [560, 260],
    ].forEach(([x, y], i) => {
      s.circle(
        x,
        y,
        66,
        { fill: C.purple95, fillStyle: "solid", stroke: C.teal },
        null,
        base,
      );
      s.text(x, y + 6, `S${i + 1}`, { size: 18, fill: C.white }, base);
    });
    function render() {
      s.clear(dyn);
      s.seed = 5000;
      s.line(
        272,
        180,
        438,
        180,
        {
          strokeWidth: 2,
          stroke: st.cut ? C.pink : C.teal,
          strokeLineDash: st.cut ? [6, 10] : undefined,
        },
        null,
        dyn,
      );
      if (st.cut) {
        s.path(
          "M 340 140 L 360 165 L 345 185 L 368 215",
          { stroke: C.pink, strokeWidth: 3 },
          null,
          dyn,
        );
        s.text(355, 240, "partition", { size: 15, fill: C.pink }, dyn);
      }
      s.text(
        40,
        150,
        "reads",
        { size: 17, anchor: "start", fill: C.gold2 },
        dyn,
      );
      s.text(
        250,
        150,
        "✓ local",
        { size: 17, anchor: "end", fill: C.green },
        dyn,
      );
      s.text(
        40,
        190,
        "writes",
        { size: 17, anchor: "start", fill: C.gold2 },
        dyn,
      );
      s.text(
        250,
        190,
        st.cut ? "✓ queued" : "✓ commit",
        { size: 17, anchor: "end", fill: C.green },
        dyn,
      );
      s.text(
        40,
        230,
        "queue",
        { size: 17, anchor: "start", fill: C.gold2 },
        dyn,
      );
      for (let k = 0; k < st.q; k++)
        s.rect(
          130 + k * 22,
          216,
          16,
          18,
          { fill: C.gold, fillStyle: "solid", roughness: 0.6, strokeWidth: 1 },
          null,
          dyn,
        );
      if (!st.q)
        s.text(
          250,
          230,
          "empty",
          { size: 15, anchor: "end", fill: C.gold2 },
          dyn,
        );
      s.text(
        40,
        270,
        `seen ≥ seq ${st.seen}`,
        { size: 15, anchor: "start", cls: "mono", fill: C.teal3 },
        dyn,
      );
      s.text(
        560,
        320,
        `committed through seq ${st.hub}`,
        { size: 15, cls: "mono", fill: C.teal3 },
        dyn,
      );
      seqEl.textContent = st.seen;
    }
    async function write() {
      if (st.cut) {
        st.q++;
        st.hub++; // other agents keep committing on the majority side
        render();
      } else {
        await s.dot(272, 180, 438, 180, { parent: fx });
        st.hub++;
        st.seen = st.hub;
        render();
      }
    }
    async function heal() {
      if (!st.cut) return;
      st.cut = false;
      cutBtn.setAttribute("aria-pressed", "false");
      render();
      while (st.q > 0) {
        await s.dot(272, 180, 438, 180, { parent: fx, ms: 300 });
        st.q--;
        st.hub++;
        render();
      }
      await s.dot(438, 180, 272, 180, { parent: fx, ms: 380 });
      st.seen = st.hub;
      render();
    }
    cutBtn.addEventListener("click", () => {
      st.cut = !st.cut;
      cutBtn.setAttribute("aria-pressed", String(st.cut));
      render();
    });
    $('[data-cap="write"]', slide).addEventListener("click", write);
    $('[data-cap="heal"]', slide).addEventListener("click", heal);
    render();
  }

  /* ------------------------------------------------------------------ */
  /* 14 · clocks                                                         */
  /* ------------------------------------------------------------------ */
  function drawClocks() {
    const s = sk("clocks");
    if (!s) return;
    const srv = [
      [110, "S1", "+20 s", 50],
      [320, "S2", "±0", 0],
      [530, "S3", "−1 h", -100],
    ];
    srv.forEach(([x, name, skew, ang], i) => {
      s.rect(x - 90, 20, 180, 210, { fill: C.white, fillStyle: "solid" });
      s.text(x, 52, name + (i === 0 ? " · leader" : ""), { size: 19 });
      s.circle(x, 130, 110, { fill: C.gold05, fillStyle: "solid" });
      const a = ((ang - 90) * Math.PI) / 180;
      s.line(x, 130, x + 38 * Math.cos(a), 130 + 38 * Math.sin(a), {
        strokeWidth: 3,
      });
      s.line(x, 130, x + 26 * Math.cos(a + 1.9), 130 + 26 * Math.sin(a + 1.9), {
        strokeWidth: 3,
      });
      s.text(x, 212, skew, {
        size: 20,
        cls: "mono",
        fill: ang ? C.badLight : C.grey,
      });
    });
    const kill = s.g({ class: "fragment", "data-fragment-index": "0" });
    s.line(
      30,
      30,
      190,
      220,
      { stroke: C.badLight, strokeWidth: 4 },
      null,
      kill,
    );
    s.line(
      190,
      30,
      30,
      220,
      { stroke: C.badLight, strokeWidth: 4 },
      null,
      kill,
    );
    s.text(110, 258, "SIGKILL", { size: 18, fill: C.badLight }, kill);
    const ok = s.g({ class: "fragment", "data-fragment-index": "2" });
    s.text(
      320,
      300,
      "key k = 1 entry on S1, S2, S3",
      { size: 20, cls: "mono", fill: C.goodLight },
      ok,
    );
  }

  /* ------------------------------------------------------------------ */
  /* 16 · milestones                                                     */
  /* ------------------------------------------------------------------ */
  const MS = [
    {
      id: "M9",
      x: 170,
      due: "Nov 1",
      done: 3,
      tot: 3,
      t: "One-server sequencer and hub",
      items: [
        ["#85", "okf-mcp is a drop-in for Go okf (PR #118, #119)"],
        ["#86", "durable Raft log + bundle state machine (#104)"],
        ["#87", "intents, read context, death certificates (#111)"],
      ],
    },
    {
      id: "M10",
      x: 356,
      due: "Nov 11",
      done: 12,
      tot: 16,
      t: "Replica, harness, minimum results",
      items: [
        ["#88", "replica crash windows + session watermark (#120, #121)"],
        ["#89", "Docker fault harness, checker, replay (#129–#133, #139)"],
        ["#143", "duplicated-lines fix (#145)"],
        ["#124", "checker: lost certificates, crashed peers (#126, #127)"],
        ["#90", "baselines B0–B3, ablations", 1],
        ["#91", "W1/W2 workloads (#137, #138, #140 in)", 1],
        ["#92", "minimum E1, E2, E4 results", 1],
      ],
    },
    {
      id: "M11",
      x: 617,
      due: "Nov 25",
      done: 2,
      tot: 3,
      t: "Three-server Raft and failover",
      items: [
        ["#93", "3 servers, PreVote, CheckQuorum, ReadIndex (#112)"],
        ["#94", "replicated payload-bound idempotency (#135)"],
        ["#95", "full E1/E2 + E5 failover results", 1],
      ],
    },
    {
      id: "M12",
      x: 914,
      due: "Dec 11",
      done: 1,
      tot: 2,
      t: "Durable Object demo, E3",
      items: [
        ["#97", "E3 partition sweep → stretch no-go (#113)"],
        [
          "#96",
          "one Durable Object per bundle + live demo (workerd parity #136 in)",
          1,
        ],
      ],
    },
    {
      id: "M13",
      x: 1044,
      due: "Dec 18",
      done: 0,
      tot: 2,
      t: "Final report and artifacts",
      items: [
        ["#98", "presentation and report draft", 1],
        ["#99", "final report, code, data, scripts", 1],
      ],
    },
  ];
  function initTimeline() {
    const s = sk("timeline");
    if (!s) return;
    const info = $("[data-ms-info]");
    s.arrow(30, 110, 1100, 110, { strokeWidth: 2.4 });
    s.line(542, 36, 542, 168, {
      stroke: C.gold7,
      strokeLineDash: [6, 6],
      strokeWidth: 2,
    });
    s.text(542, 28, "today · Nov 21", { size: 15, fill: C.gold7 });
    const nodes = MS.map((m) => {
      const g = s.g({
        "data-click": m.id,
        tabindex: 0,
        role: "button",
        "aria-label": `${m.id}: ${m.t}`,
      });
      const frac = m.done / m.tot;
      s.circle(
        m.x,
        110,
        52,
        { fill: C.white, fillStyle: "solid", strokeWidth: 2.4 },
        null,
        g,
      );
      if (frac > 0)
        s.rect(
          m.x - 22,
          110 + 22 - 44 * frac,
          44,
          44 * frac,
          {
            fill: frac === 1 ? C.purple : C.lav,
            fillStyle: "solid",
            stroke: "none",
            roughness: 0.5,
          },
          null,
          g,
        );
      s.text(m.x, 64, m.id, { size: 22 }, g);
      s.text(
        m.x,
        160,
        `${m.done}/${m.tot}\n${m.due}`,
        { size: 15, cls: "mono", fill: C.grey },
        g,
      );
      return g;
    });
    const show = (id) => {
      const m = MS.find((x) => x.id === id);
      info.innerHTML = `<h2 class="card-h">${m.id} · ${m.t}</h2><ul>${m.items
        .map(
          ([n, t, open]) =>
            `<li class="${open ? "open" : ""}"><span class="mono">${
              open ? "◷" : "✓"
            } ${n}</span>${t}</li>`,
        )
        .join("")}</ul>`;
      nodes.forEach((n) => n.classList.toggle("hot", n.dataset.click === id));
    };
    nodes.forEach((n) => {
      n.addEventListener("click", () => show(n.dataset.click));
      n.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          show(n.dataset.click);
        }
      });
    });
    show("M10");
  }

  /* ------------------------------------------------------------------ */
  /* 17 · harness pipeline                                               */
  /* ------------------------------------------------------------------ */
  function drawHarness() {
    const s = sk("harness");
    if (!s) return;
    const steps = [
      ["seeded workload", "W1 measured mix\nW2 hot concepts"],
      ["inject faults", "kill · pause\npartition · netem\ndrop/dup/reorder"],
      ["record history", "every op\n+ its outcome"],
      ["check", "G1–G4\nexactly-once\nlog-replay oracle"],
      ["replay by seed", "→ regression\ntest"],
    ];
    const w = 194,
      gap = 37;
    steps.forEach(([h, b], i) => {
      const x = 8 + i * (w + gap);
      s.rect(x, 30, w, 170, {
        fill: C.purple95,
        fillStyle: "solid",
        stroke: i === 3 ? C.teal : C.gold2,
        strokeWidth: i === 3 ? 3 : 2,
      });
      s.text(x + w / 2, 66, h, { size: 19, fill: i === 3 ? C.teal3 : C.white });
      s.text(x + w / 2, 104, b, {
        size: 15,
        cls: "mono",
        fill: C.gold2,
        lh: 1.45,
      });
      if (i < steps.length - 1)
        s.arrow(x + w + 4, 115, x + w + gap - 4, 115, { stroke: C.teal });
    });
    s.path("M 1060 204 C 1040 290, 120 290, 100 206", {
      stroke: C.gold,
      strokeWidth: 2,
      strokeLineDash: [8, 8],
    });
    s.arrow(104, 230, 100, 204, { stroke: C.gold });
    s.text(580, 286, "every failure found becomes a seeded case", {
      size: 16,
      fill: C.gold,
    });
  }

  /* ------------------------------------------------------------------ */
  /* 18 · flip cards                                                     */
  /* ------------------------------------------------------------------ */
  function initFlips() {
    $$("button.flip").forEach((b) =>
      b.addEventListener("click", () =>
        b.setAttribute(
          "aria-pressed",
          String(b.getAttribute("aria-pressed") !== "true"),
        ),
      ),
    );
  }

  /* ------------------------------------------------------------------ */
  /* 20 · scoreboard                                                     */
  /* ------------------------------------------------------------------ */
  const H = {
    h1: {
      now: [
        "leader/follower SIGKILL + SIGSTOP: retried key once on every replica (#112)",
        "replica killed at 4 points: each write lands once (#120)",
        "E3: 0 safety violations (#113)",
        "checker fails a quorum-bypass build (#131)",
      ],
      next: [
        "E1 minimum: C₁ vs B1 under crashes (#92)",
        "E1 full: B0–B3, ablations, partitions, loss, dup, reorder (#95)",
      ],
      refute: "Any committed write in C missing or applied twice.",
    },
    h2: {
      now: [
        "pre-study: 199 consecutive edit pairs from 4 bundles; C's rules merged 69% of B3's conflicts",
        "typed tag/link sets + three-way line merge in okf-core",
      ],
      next: [
        "conflicts per 1k writes on measured W1 (#90, #91)",
        "overlap sweep 0→100%: where C's edge disappears",
      ],
      refute:
        "C's human-needed conflicts are not at most half of B3's on the measured mix.",
    },
    h3: {
      now: [
        "round batching: 48 concurrent writes → 3–5 fsyncs vs 96 appends (#112)",
        "workload runner with B1 and C adapters (#141)",
      ],
      next: [
        "E2: 1–64 agents, surviving writes/s, p50/p99/p99.9 (#92, #95)",
        "C₁ vs C₃: the price of replication",
      ],
      refute: "C's surviving writes/s fall below B1's or B3's at 16+ agents.",
    },
    h4: {
      now: [
        "two of three keep committing after a leader or follower crash (#112)",
        "frozen followers: 504, then 421 after CheckQuorum",
        "replica syncs through a new leader after SIGKILL (#121)",
      ],
      next: [
        "E5: kill the leader before/after majority and before reply; timeout sweep; without PreVote/CheckQuorum (#95)",
      ],
      refute:
        "A minority-side acknowledgment, or no commits while a majority is up.",
    },
  };
  function initScore() {
    const root = $("[data-score]");
    if (!root) return;
    const slide = root.closest("section");
    const btns = $$("[data-h]", root);
    const show = (k) => {
      const d = H[k];
      $('[data-ev="now"]', slide).innerHTML = d.now
        .map((x) => `<li>${x}</li>`)
        .join("");
      $('[data-ev="next"]', slide).innerHTML = d.next
        .map((x) => `<li>${x}</li>`)
        .join("");
      $('[data-ev="refute"]', slide).textContent = d.refute;
      press(
        btns,
        btns.find((b) => b.dataset.h === k),
      );
    };
    btns.forEach((b) => b.addEventListener("click", () => show(b.dataset.h)));
    show("h1");
  }

  /* ------------------------------------------------------------------ */
  /* 21 · course map                                                     */
  /* ------------------------------------------------------------------ */
  const D = [
    "D1 One log, not clocks",
    "D2 Raft, 2f+1",
    "D3 No locks, no 2PC",
    "D4 Idempotency keys",
    "D5 Read context + merge",
    "D6 Death certificates",
    "D7 CP commit · AP replica",
    "D8 No clock in safety",
  ];
  const LMAP = {
    L1: ["Overview", "fallacies · partial failure", [1, 6]],
    L2: [
      "Communication",
      "lost replies · idempotence · persistent msgs",
      [3, 6],
    ],
    L3: ["Time & clocks", "drift · Lamport · vector · conflicts", [0, 4, 7]],
    L4: ["Coordination", "mutual exclusion · coordinators", [2, 1]],
    L5: [
      "Election & replication",
      "elections · causal vs concurrent",
      [1, 4, 7],
    ],
    L6: ["Consistency & FT", "primary · quorum · 2f+1 vs 3f+1", [1, 6, 7]],
    P: ["Papers", "Demers '87 · Dynamo · Bayou · Calvin", [0, 4, 5]],
  };
  function initMap() {
    const s = sk("map");
    if (!s) return;
    const slide = s.svg.closest("section");
    const btns = $$("[data-lec]", slide);
    const dyn = s.g();
    const Y = (i) => 30 + i * 52;
    const boxes = D.map((d, i) => {
      const g = s.g();
      s.rect(
        430,
        Y(i) - 20,
        320,
        42,
        { fill: C.white, fillStyle: "solid" },
        null,
        g,
      );
      s.text(446, Y(i) + 7, d, { size: 17, anchor: "start" }, g);
      return g;
    });
    const show = (k) => {
      const [name, sub, links] = LMAP[k];
      s.clear(dyn);
      s.seed = 7000;
      s.rect(
        10,
        170,
        220,
        84,
        { fill: "#efe9f7", fillStyle: "solid", strokeWidth: 2.6 },
        null,
        dyn,
      );
      s.text(
        120,
        206,
        `${k === "P" ? "" : k + " · "}${name}`,
        { size: 18 },
        dyn,
      );
      s.text(120, 232, sub, { size: 12.5, cls: "body", fill: C.grey }, dyn);
      links.forEach((i) =>
        s.arrow(
          232,
          212,
          426,
          Y(i),
          { stroke: C.teal, strokeWidth: 2.4 },
          null,
          dyn,
        ),
      );
      boxes.forEach((b, i) => {
        b.classList.toggle("dead", !links.includes(i));
        b.classList.toggle("hot", links.includes(i));
      });
      press(
        btns,
        btns.find((b) => b.dataset.lec === k),
      );
    };
    btns.forEach((b) => b.addEventListener("click", () => show(b.dataset.lec)));
    show("L3");
  }

  /* ------------------------------------------------------------------ */
  /* boot                                                                */
  /* ------------------------------------------------------------------ */
  /* ------------------------------------------------------------------ */
  /* Running timer (as in the cross-viss deck): starts the first time   */
  /* the deck leaves slide 1. T pauses/resumes, R resets. Gold from     */
  /* WARN_MIN, pink from OVER_MIN (a ~20-minute slot).                  */
  /* ------------------------------------------------------------------ */
  const WARN_MIN = 17,
    OVER_MIN = 20;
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

  /* Only the current slide is focusable or exposed to assistive tech.
     Reveal hides the others visually, but their buttons would otherwise
     stay in the Tab order. */
  function initInert() {
    const sync = () => {
      const cur = Reveal.getCurrentSlide();
      const strayFocus = !cur.contains(document.activeElement);
      Reveal.getSlides().forEach((sl) => {
        sl.inert = sl !== cur;
      });
      // After a slide change, focus moves to the new slide, so the next Tab
      // lands on this slide's first control (not a hidden slide or the chrome).
      if (strayFocus && Reveal.isReady()) {
        cur.setAttribute("tabindex", "-1");
        cur.focus({ preventScroll: true });
      }
    };
    Reveal.on("slidechanged", sync);
    sync();
  }

  function boot() {
    initInert();
    initTimer();
    initRace();
    drawWriters();
    drawArch();
    initOrder();
    initRaft();
    drawLocks();
    initEO();
    initMerge();
    initDel();
    initCap();
    drawClocks();
    initTimeline();
    drawHarness();
    initFlips();
    initScore();
    initMap();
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
    transitionSpeed: "fast",
    plugins: [RevealNotes],
  }).then(() => {
    try {
      boot();
    } catch (e) {
      console.error("[deck]", e);
    }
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
