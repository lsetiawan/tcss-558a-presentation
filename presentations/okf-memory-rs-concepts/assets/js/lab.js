/* Copied from tcss-558a lectures/_lab/lab.js (Don's lecture lab engine).
 * The only edits are marked "deck patch": scenes by id (Lab.get), a session
 * prefix for ids (Lab.prefix), and Lab.noAsk to skip predict prompts. */
/* TCSS 558 visual lab engine.
 *
 * A page is a column of <section class="scene" id="..."> blocks, each holding an empty
 * <div class="card" data-scene="..."></div>. Lab.scene(id, def) fills that card with an SVG
 * stage, transport controls (back / play / step / reset / speed), optional custom controls,
 * a "predict" prompt and the narration line.
 *
 * def = {
 *   view: "0 0 800 420",            // SVG viewBox
 *   intro: "text shown before step 1",
 *   controls(ui, scene) {},         // optional: add ui.seg / ui.range / ui.button
 *   setup(S, ui) {},                // draw the starting picture (called on every reset)
 *   steps: [{ say: "html", run: async (S, ui) => {}, ask: { q, options: [...], answer: i, why } }]
 * }
 *
 * Stepping back replays steps 0..k-1 instantly, so every run() must be deterministic given ui.values
 * (use S.rand(), which is seeded per reset, never Math.random()).
 */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const RM =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  class Abort extends Error {}
  const COLORS = {
    ink: "var(--ink)",
    muted: "var(--muted)",
    msg: "var(--msg)",
    ok: "var(--ok)",
    bad: "var(--bad)",
    warn: "var(--warn)",
    accent: "var(--accent)",
  };
  const col = (c) => COLORS[c] || c || COLORS.msg;
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === "text") e.textContent = v;
      else if (k === "style" && typeof v === "object")
        Object.assign(e.style, v);
      else e.setAttribute(k, v);
    }
    if (parent) parent.appendChild(e);
    return e;
  }
  function h(tag, attrs, parent) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === "text") e.textContent = v;
      else if (k === "html") e.innerHTML = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v);
    }
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------------- Stage: drawing + animation primitives ---------------- */
  class Stage {
    constructor(svg) {
      this.svg = svg;
      const vb = svg.viewBox.baseVal;
      this.W = vb.width;
      this.H = vb.height;
      this.gen = 0;
      this.fast = false;
      this.speed = 1;
      this.defs = el("defs", {}, svg);
      for (const c of Object.keys(COLORS)) {
        const m = el(
          "marker",
          {
            id: svg.id + "-ah-" + c,
            viewBox: "0 0 10 10",
            refX: 9,
            refY: 5,
            markerWidth: 7,
            markerHeight: 7,
            orient: "auto-start-reverse",
          },
          this.defs,
        );
        el("path", { d: "M0,0 L10,5 L0,10 z", style: { fill: COLORS[c] } }, m);
      }
      this.root = el("g", {}, svg);
      this.reset();
    }
    reset() {
      this.root.innerHTML = "";
      this.gBack = el("g", {}, this.root);
      this.gLinks = el("g", {}, this.root);
      this.gNodes = el("g", {}, this.root);
      this.gMsgs = el("g", {}, this.root);
      this.gTop = el("g", {}, this.root);
      this.nodes = {};
      this.links = {};
      this.items = {};
      this.data = {};
      this._seed = 1234567;
    }
    /* deterministic random in [0,1) */
    rand() {
      this._seed = (this._seed * 1103515245 + 12345) & 0x7fffffff;
      return this._seed / 0x7fffffff;
    }
    marker(c) {
      return "url(#" + this.svg.id + "-ah-" + (COLORS[c] ? c : "ink") + ")";
    }
    _d(ms) {
      if (this.fast || RM) return 0;
      return ms / this.speed;
    }
    tween(ms, fn) {
      const d = this._d(ms);
      const g = this.gen;
      if (d <= 0) {
        fn(1);
        return Promise.resolve();
      }
      return new Promise((res, rej) => {
        const t0 = performance.now();
        const tick = (now) => {
          if (this.gen !== g) return rej(new Abort());
          const t = Math.min(1, (now - t0) / d);
          fn(t);
          if (t < 1) requestAnimationFrame(tick);
          else res();
        };
        requestAnimationFrame(tick);
      });
    }
    wait(ms) {
      if (this.fast) return Promise.resolve();
      const g = this.gen;
      return new Promise((res, rej) =>
        setTimeout(
          () => (this.gen !== g ? rej(new Abort()) : res()),
          ms / this.speed,
        ),
      );
    }
    all(list) {
      return Promise.all(list);
    }

    /* --- generic shapes, addressable by id (re-calling with the same id updates) --- */
    _put(id, tag, attrs, layer) {
      let e = id && this.items[id];
      if (e && e.tagName !== tag) {
        e.remove();
        e = null;
      }
      if (!e) {
        e = el(tag, {}, layer || this.gBack);
        if (id) this.items[id] = e;
      }
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null) continue;
        if (k === "text") e.textContent = v;
        else if (k === "style") Object.assign(e.style, v);
        else e.setAttribute(k, v);
      }
      return e;
    }
    text(id, x, y, str, o = {}) {
      return this._put(
        id,
        "text",
        {
          x,
          y,
          text: str,
          "text-anchor": o.anchor || "middle",
          "dominant-baseline": o.baseline || "middle",
          class: o.mono ? "mono" : null,
          "font-size": o.size || 14,
          "font-weight": o.weight || null,
          style: {
            fill: col(o.color || "ink"),
            opacity: o.opacity == null ? 1 : o.opacity,
          },
        },
        o.layer === "top"
          ? this.gTop
          : o.layer === "nodes"
            ? this.gNodes
            : this.gBack,
      );
    }
    rect(id, x, y, w, hgt, o = {}) {
      return this._put(
        id,
        "rect",
        {
          x,
          y,
          width: w,
          height: hgt,
          rx: o.rx == null ? 8 : o.rx,
          style: {
            fill: o.fill ? col(o.fill) : "var(--surface-2)",
            stroke: o.stroke ? col(o.stroke) : "var(--line)",
            strokeWidth: o.sw || 1.5,
            strokeDasharray: o.dash || "none",
            opacity: o.opacity == null ? 1 : o.opacity,
          },
        },
        o.layer === "top"
          ? this.gTop
          : o.layer === "nodes"
            ? this.gNodes
            : this.gBack,
      );
    }
    line(id, x1, y1, x2, y2, o = {}) {
      return this._put(
        id,
        "line",
        {
          x1,
          y1,
          x2,
          y2,
          "marker-end": o.arrow ? this.marker(o.color || "ink") : null,
          style: {
            stroke: col(o.color || "line"),
            strokeWidth: o.sw || 1.5,
            strokeDasharray: o.dash || "none",
            opacity: o.opacity == null ? 1 : o.opacity,
          },
        },
        o.layer === "top"
          ? this.gTop
          : o.layer === "links"
            ? this.gLinks
            : this.gBack,
      );
    }
    path(id, d, o = {}) {
      return this._put(
        id,
        "path",
        {
          d,
          "marker-end": o.arrow ? this.marker(o.color || "ink") : null,
          style: {
            fill: o.fill ? col(o.fill) : "none",
            stroke: col(o.color || "ink"),
            strokeWidth: o.sw || 1.5,
            strokeDasharray: o.dash || "none",
            opacity: o.opacity == null ? 1 : o.opacity,
          },
        },
        o.layer === "top" ? this.gTop : this.gBack,
      );
    }
    circle(id, x, y, r, o = {}) {
      return this._put(
        id,
        "circle",
        {
          cx: x,
          cy: y,
          r,
          style: {
            fill: o.fill ? col(o.fill) : "var(--node)",
            stroke: o.stroke ? col(o.stroke) : "none",
            strokeWidth: o.sw || 1.5,
            opacity: o.opacity == null ? 1 : o.opacity,
          },
        },
        o.layer === "top"
          ? this.gTop
          : o.layer === "nodes"
            ? this.gNodes
            : this.gBack,
      );
    }
    remove(id) {
      const e = this.items[id];
      if (e) {
        e.remove();
        delete this.items[id];
      }
      if (this.nodes[id]) this.removeNode(id);
    }
    fade(id, to, ms = 400) {
      const e = this.items[id] || (this.nodes[id] && this.nodes[id].g);
      if (!e) return Promise.resolve();
      const from = parseFloat(e.style.opacity === "" ? 1 : e.style.opacity);
      return this.tween(
        ms,
        (t) => (e.style.opacity = from + (to - from) * ease(t)),
      );
    }
    /* draw a highlight ring that expands once */
    async pulse(x, y, o = {}) {
      if (RM || this.fast) return;
      const c = el(
        "circle",
        {
          cx: x,
          cy: y,
          r: o.r || 28,
          style: {
            fill: "none",
            stroke: col(o.color || "accent"),
            strokeWidth: 2,
          },
        },
        this.gTop,
      );
      try {
        await this.tween(o.ms || 600, (t) => {
          c.setAttribute("r", (o.r || 28) + 22 * t);
          c.style.opacity = 1 - t;
        });
      } finally {
        c.remove();
      }
    }

    /* --- nodes (machines / processes) --- */
    node(id, x, y, o = {}) {
      if (this.nodes[id]) this.removeNode(id);
      const g = el("g", { transform: `translate(${x},${y})` }, this.gNodes);
      const box = o.shape === "box";
      const w = o.w || 92,
        hh = o.h || 48,
        r = o.r || 26;
      const shape = box
        ? el("rect", { x: -w / 2, y: -hh / 2, width: w, height: hh, rx: 9 }, g)
        : el("circle", { r }, g);
      const cross = el(
        "path",
        {
          d: box
            ? `M${-w / 2 + 8},${-hh / 2 + 8} L${w / 2 - 8},${hh / 2 - 8} M${
                w / 2 - 8
              },${-hh / 2 + 8} L${-w / 2 + 8},${hh / 2 - 8}`
            : `M${-r * 0.55},${-r * 0.55} L${r * 0.55},${r * 0.55} M${
                r * 0.55
              },${-r * 0.55} L${-r * 0.55},${r * 0.55}`,
          style: { stroke: "var(--bad)", strokeWidth: 2.5, display: "none" },
        },
        g,
      );
      const label = el(
        "text",
        {
          "text-anchor": "middle",
          "dominant-baseline": "middle",
          "font-size": o.size || 14,
          "font-weight": 600,
          style: { fill: "var(--node-ink)" },
        },
        g,
      );
      const ext = box ? hh / 2 : r;
      const sub = el(
        "text",
        {
          y: ext + 16,
          "text-anchor": "middle",
          "dominant-baseline": "middle",
          "font-size": 12,
          class: "mono",
          style: { fill: "var(--muted)" },
        },
        g,
      );
      const badge = el(
        "text",
        {
          y: -ext - 12,
          "text-anchor": "middle",
          "dominant-baseline": "middle",
          "font-size": 12,
          "font-weight": 600,
          class: "mono",
          style: { fill: "var(--accent)" },
        },
        g,
      );
      const n = {
        id,
        g,
        x,
        y,
        box,
        w,
        h: hh,
        r,
        shape,
        label,
        sub,
        badge,
        cross,
        state: null,
      };
      this.nodes[id] = n;
      this.setNode(id, {
        label: o.label == null ? id : o.label,
        sub: o.sub || "",
        badge: o.badge || "",
        state: o.state || "idle",
      });
      return n;
    }
    setNode(id, o = {}) {
      const n = this.nodes[id];
      if (!n) return;
      if (o.label != null) n.label.textContent = o.label;
      if (o.sub != null) n.sub.textContent = o.sub;
      if (o.badge != null) n.badge.textContent = o.badge;
      if (o.badgeColor) n.badge.style.fill = col(o.badgeColor);
      if (o.state) {
        n.state = o.state;
        const S = {
          idle: ["var(--node)", "var(--ink)", 2, "none", 1],
          ok: [
            "color-mix(in srgb, var(--ok) 14%, var(--node))",
            "var(--ok)",
            2.5,
            "none",
            1,
          ],
          hi: [
            "color-mix(in srgb, var(--accent) 14%, var(--node))",
            "var(--accent)",
            2.5,
            "none",
            1,
          ],
          leader: [
            "color-mix(in srgb, var(--accent) 22%, var(--node))",
            "var(--accent)",
            3.5,
            "none",
            1,
          ],
          warn: [
            "color-mix(in srgb, var(--warn) 14%, var(--node))",
            "var(--warn)",
            2.5,
            "5 4",
            1,
          ],
          slow: [
            "color-mix(in srgb, var(--warn) 14%, var(--node))",
            "var(--warn)",
            2.5,
            "5 4",
            1,
          ],
          bad: [
            "color-mix(in srgb, var(--bad) 14%, var(--node))",
            "var(--bad)",
            2.5,
            "none",
            1,
          ],
          dead: [
            "color-mix(in srgb, var(--bad) 10%, var(--node))",
            "var(--bad)",
            2,
            "3 3",
            0.75,
          ],
          ghost: ["var(--node)", "var(--line)", 1.5, "4 4", 0.5],
        }[o.state] || ["var(--node)", "var(--ink)", 2, "none", 1];
        Object.assign(n.shape.style, {
          fill: S[0],
          stroke: S[1],
          strokeWidth: S[2],
          strokeDasharray: S[3],
        });
        n.g.style.opacity = S[4];
        n.cross.style.display = o.state === "dead" ? "" : "none";
      }
      if (o.fill) n.shape.style.fill = col(o.fill);
    }
    removeNode(id) {
      const n = this.nodes[id];
      if (!n) return;
      n.g.remove();
      delete this.nodes[id];
      for (const k in this.links)
        if (this.links[k].a === id || this.links[k].b === id) this.unlink(k);
    }
    pos(id) {
      if (typeof id === "object") return id;
      const n = this.nodes[id];
      return n ? { x: n.x, y: n.y } : { x: 0, y: 0 };
    }
    /* point on the boundary of node `id` facing point p */
    edge(id, p, pad = 4) {
      const n = this.nodes[id];
      const c = this.pos(id);
      if (!n) return c;
      const dx = p.x - c.x,
        dy = p.y - c.y,
        L = Math.hypot(dx, dy) || 1;
      let k;
      if (n.box)
        k =
          Math.min(
            (n.w / 2 + pad) / (Math.abs(dx) || 1e-9),
            (n.h / 2 + pad) / (Math.abs(dy) || 1e-9),
          ) * L;
      else k = n.r + pad;
      k = Math.min(k, L / 2);
      return { x: c.x + (dx / L) * k, y: c.y + (dy / L) * k };
    }
    moveNode(id, x, y, ms = 600) {
      const n = this.nodes[id];
      if (!n) return Promise.resolve();
      const x0 = n.x,
        y0 = n.y;
      return this.tween(ms, (t) => {
        const e = ease(t);
        n.x = x0 + (x - x0) * e;
        n.y = y0 + (y - y0) * e;
        n.g.setAttribute("transform", `translate(${n.x},${n.y})`);
        this._relink(id);
      });
    }
    link(a, b, o = {}) {
      const id = o.id || a + "~" + b;
      if (this.links[id]) this.unlink(id);
      const ln = el(
        "line",
        {
          style: {
            stroke: col(o.color || "line"),
            strokeWidth: o.sw || 2,
            strokeDasharray: o.dash || "none",
          },
        },
        this.gLinks,
      );
      this.links[id] = { id, a, b, ln };
      this._place(this.links[id]);
      return id;
    }
    setLink(id, o = {}) {
      const L = this.links[id] || this.links[id.split("~").reverse().join("~")];
      if (!L) return;
      if (o.color) L.ln.style.stroke = col(o.color);
      if (o.dash != null) L.ln.style.strokeDasharray = o.dash;
      if (o.sw) L.ln.style.strokeWidth = o.sw;
      if (o.opacity != null) L.ln.style.opacity = o.opacity;
    }
    unlink(id) {
      const L = this.links[id] || this.links[id.split("~").reverse().join("~")];
      if (!L) return;
      L.ln.remove();
      delete this.links[L.id];
    }
    _place(L) {
      const pa = this.pos(L.a),
        pb = this.pos(L.b);
      L.ln.setAttribute("x1", pa.x);
      L.ln.setAttribute("y1", pa.y);
      L.ln.setAttribute("x2", pb.x);
      L.ln.setAttribute("y2", pb.y);
    }
    _relink(id) {
      for (const k in this.links)
        if (this.links[k].a === id || this.links[k].b === id)
          this._place(this.links[k]);
    }

    /* --- a message in flight from a to b (node ids or {x,y}) ---
       o: { label, color, dur, drop (0..1 fraction where it is lost), r, arc (curvature px), keep } */
    msg(a, b, o = {}) {
      const ca = this.pos(a),
        cb = this.pos(b);
      const p0 = typeof a === "object" ? ca : this.edge(a, cb);
      const p1 = typeof b === "object" ? cb : this.edge(b, ca);
      const c = col(o.color || "msg");
      const arc = o.arc || 0;
      const mx = (p0.x + p1.x) / 2,
        my = (p0.y + p1.y) / 2;
      const L = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1;
      const cx = mx + (-(p1.y - p0.y) / L) * arc,
        cy = my + ((p1.x - p0.x) / L) * arc;
      const at = (t) => ({
        x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * cx + t * t * p1.x,
        y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * cy + t * t * p1.y,
      });
      const g = el("g", {}, this.gMsgs);
      const trail = el(
        "path",
        {
          d: `M${p0.x},${p0.y} Q${cx},${cy} ${p1.x},${p1.y}`,
          style: {
            fill: "none",
            stroke: c,
            strokeWidth: 1.5,
            strokeDasharray: "3 5",
            opacity: 0.55,
          },
        },
        g,
      );
      const dot = el(
        "circle",
        {
          r: o.r || 7,
          style: { fill: c, stroke: "var(--surface)", strokeWidth: 2 },
        },
        g,
      );
      let tag = null;
      if (o.label)
        tag = el(
          "text",
          {
            "text-anchor": "middle",
            "font-size": 12,
            class: "mono",
            "font-weight": 600,
            style: {
              fill: c,
              paintOrder: "stroke",
              stroke: "var(--surface)",
              strokeWidth: 4,
            },
            text: o.label,
          },
          g,
        );
      const end = o.drop == null ? 1 : o.drop;
      const place = (t) => {
        const p = at(t);
        dot.setAttribute("cx", p.x);
        dot.setAttribute("cy", p.y);
        if (tag) {
          tag.setAttribute("x", p.x);
          tag.setAttribute("y", p.y - 13);
        }
      };
      place(0);
      const dur = (o.dur || 900) * end;
      const done = async () => {
        if (o.drop != null) {
          const p = at(end);
          el(
            "path",
            {
              d: `M${p.x - 9},${p.y - 9} L${p.x + 9},${p.y + 9} M${p.x + 9},${
                p.y - 9
              } L${p.x - 9},${p.y + 9}`,
              style: { stroke: "var(--bad)", strokeWidth: 3 },
            },
            g,
          );
          dot.style.opacity = 0.35;
          await this.wait(450);
          if (!o.keep) await this.tween(350, (t) => (g.style.opacity = 1 - t));
        } else if (!o.keep) {
          await this.tween(180, (t) => (g.style.opacity = 1 - t));
        }
        if (!o.keep) g.remove();
        else trail.style.opacity = 0.35;
      };
      return this.tween(dur, (t) => place(t * end)).then(done);
    }

    /* --- space-time diagrams --- */
    lane(id, y, label, o = {}) {
      const x0 = o.x0 == null ? 90 : o.x0,
        x1 = o.x1 == null ? this.W - 24 : o.x1;
      this.line(id + ":ln", x0, y, x1, y, {
        color: o.color || "muted",
        sw: 2,
        arrow: true,
      });
      this.text(id + ":lb", x0 - 14, y, label, {
        anchor: "end",
        weight: 600,
        mono: true,
        size: 14,
      });
      this.data["lane:" + id] = { y, x0, x1 };
      return y;
    }
    laneY(id) {
      return this.data["lane:" + id].y;
    }
    ev(id, laneId, x, o = {}) {
      const y = this.laneY(laneId);
      this.circle(id, x, y, o.r || 6, { fill: o.color || "ink", layer: "top" });
      if (o.label != null)
        this.text(id + ":t", x, y + (o.below ? 20 : -18), o.label, {
          mono: true,
          size: o.size || 13,
          weight: 600,
          color: o.labelColor || o.color || "ink",
          layer: "top",
        });
      return { x, y };
    }
    /* animated arrow drawn from (laneA, x1) to (laneB, x2) */
    arrow(id, laneA, x1, laneB, x2, o = {}) {
      const y1 = this.laneY(laneA),
        y2 = this.laneY(laneB);
      const c = o.color || "msg";
      const dy = y2 > y1 ? 7 : -7;
      const ln = this.line(id, x1, y1 + dy, x1, y1 + dy, {
        color: c,
        sw: 2,
        arrow: true,
        layer: "top",
        dash: o.dash,
      });
      let tag = null;
      return this.tween(o.dur || 800, (t) => {
        const e = ease(t);
        ln.setAttribute("x2", x1 + (x2 - x1) * e);
        ln.setAttribute("y2", y1 + dy + (y2 - dy - y1 - dy) * e);
      }).then(() => {
        if (o.label) {
          const mx = (x1 + x2) / 2,
            my = (y1 + y2) / 2;
          tag = this.text(
            id + ":t",
            mx + (o.dx || 0),
            my + (o.dy || 0),
            o.label,
            { mono: true, size: 12, weight: 600, color: c, layer: "top" },
          );
          tag.style.paintOrder = "stroke";
          tag.style.stroke = "var(--surface)";
          tag.style.strokeWidth = 4;
        }
      });
    }
  }

  /* ---------------- Scene controller ---------------- */
  const scenes = [];
  const byId = new Map(); // deck patch: scenes by (prefixed) id for Lab.get
  function scene(id, def) {
    // deck patch: session scripts set Lab.prefix ("s004-") so ids that repeat
    // across sessions (bully, compare) stay distinct in one page.
    id = (window.Lab.prefix || "") + id;
    const host = document.querySelector(`[data-scene="${id}"]`);
    if (!host) {
      console.warn("no scene host", id);
      return;
    }
    const svg = el(
      "svg",
      {
        id: "stage-" + id,
        class: "stage",
        viewBox: def.view || "0 0 800 420",
        role: "img",
        "aria-label": def.label || "animation",
      },
      host,
    );
    const prog = h("div", { class: "progress" }, host);
    const progI = h("i", {}, prog);
    const extra = h("div", { class: "extra" }, host);
    const bar = h("div", { class: "bar" }, host);
    const ask = h("div", { class: "ask", hidden: "" }, host);
    const say = h("div", { class: "say", "aria-live": "polite" }, host);
    const sayN = h("div", { class: "step-n" }, say);
    const sayP = h("p", {}, say);

    const S = new Stage(svg);
    const steps = def.steps || [];
    const n = steps.length;
    let answered = {};
    const sayOf = (k) =>
      typeof steps[k].say === "function"
        ? steps[k].say(ui, S)
        : steps[k].say || "";
    const askOf = (k) =>
      window.Lab.noAsk // deck patch: never block the talk on a predict prompt
        ? null
        : typeof steps[k].ask === "function"
          ? steps[k].ask(ui, S)
          : steps[k].ask;
    const ui = { values: {}, el: extra };
    let idx = 0,
      running = false,
      playing = false;

    const bBack = h(
      "button",
      {
        class: "btn",
        type: "button",
        "aria-label": "Previous step",
        html: "&#9664;&#xFE0E; <span class='lbl-long'>Back</span>",
        onclick: () => back(),
      },
      bar,
    );
    const bPlay = h(
      "button",
      {
        class: "btn primary",
        type: "button",
        html: "&#9654;&#xFE0E; Play",
        onclick: () => toggle(),
      },
      bar,
    );
    const bNext = h(
      "button",
      {
        class: "btn",
        type: "button",
        "aria-label": "Next step",
        html: "<span class='lbl-long'>Step</span> &#9654;&#xFE0E;&#x258F;",
        onclick: () => next(),
      },
      bar,
    );
    const bReset = h(
      "button",
      {
        class: "btn",
        type: "button",
        html: "&#8634; Reset",
        onclick: () => reset(),
      },
      bar,
    );
    h("span", { class: "sp" }, bar);
    const sp = h("label", { class: "speed", html: "speed " }, bar);
    const sel = h(
      "select",
      { id: "speed-" + id, "aria-label": "Animation speed" },
      sp,
    );
    for (const [v, t] of [
      [0.5, "0.5×"],
      [1, "1×"],
      [2, "2×"],
    ]) {
      const o = h("option", { value: v, text: t }, sel);
      if (v === 1) o.selected = true;
    }
    sel.addEventListener("change", () => (S.speed = parseFloat(sel.value)));
    const cnt = h("span", { class: "count" }, bar);

    ui.seg = (key, label, options, value, onchange) => {
      ui.values[key] = value;
      const w = h("span", { class: "ctl" }, extra);
      if (label) h("span", { text: label }, w);
      const seg = h(
        "span",
        { class: "seg", role: "group", "aria-label": label || key },
        w,
      );
      const bs = options.map(([v, t]) => {
        const b = h(
          "button",
          {
            type: "button",
            "aria-pressed": String(v === value),
            text: t,
            onclick: () => {
              ui.values[key] = v;
              bs.forEach((x) =>
                x.setAttribute("aria-pressed", String(x === b)),
              );
              if (onchange) onchange(v);
              else reset();
            },
          },
          seg,
        );
        return b;
      });
      return seg;
    };
    ui.range = (key, label, min, max, stepv, value, fmt, onchange) => {
      ui.values[key] = value;
      const w = h("label", { class: "ctl" }, extra);
      h("span", { text: label }, w);
      const r = h(
        "input",
        {
          type: "range",
          id: "rng-" + id + "-" + key,
          min,
          max,
          step: stepv,
          value,
        },
        w,
      );
      const out = h("output", { text: fmt ? fmt(value) : value }, w);
      r.addEventListener("input", () => {
        const v = parseFloat(r.value);
        ui.values[key] = v;
        out.textContent = fmt ? fmt(v) : v;
      });
      r.addEventListener("change", () => {
        if (onchange) onchange(ui.values[key]);
        else reset();
      });
      return r;
    };
    ui.button = (label, onclick) =>
      h(
        "button",
        { class: "btn", type: "button", text: label, onclick },
        extra,
      );
    ui.note = (html) => h("span", { class: "ctl", html }, extra);

    const api = {
      id,
      S,
      ui,
      next,
      back,
      reset,
      goto,
      get idx() {
        return idx;
      },
    };
    if (def.controls) def.controls(ui, api);

    function render() {
      cnt.textContent = `${idx} / ${n}`;
      progI.style.width = (n ? (idx / n) * 100 : 0) + "%";
      bBack.disabled = idx === 0 && !running;
      bNext.disabled = idx >= n || running;
      bPlay.innerHTML = playing
        ? "&#10074;&#10074; Pause"
        : idx >= n
          ? "&#8634; Replay"
          : "&#9654;&#xFE0E; Play";
      if (!running) {
        if (idx === 0) {
          sayN.textContent = "Start";
          sayP.innerHTML =
            def.intro || "Press Play, or Step through one move at a time.";
        } else {
          sayN.textContent = `Step ${idx} of ${n}`;
          sayP.innerHTML = sayOf(idx - 1);
        }
      }
    }
    function showAsk(k) {
      const a = askOf(k);
      ask.innerHTML = "";
      ask.hidden = false;
      h("div", { class: "q", html: a.q }, ask);
      const opts = h("div", { class: "opts" }, ask);
      const why = h("p", { class: "why", hidden: "", html: a.why || "" }, ask);
      const go = h(
        "button",
        {
          class: "btn primary",
          type: "button",
          hidden: "",
          html: "Watch it &#9654;&#xFE0E;",
          onclick: () => {
            ask.hidden = true;
            run(k);
          },
        },
        ask,
      );
      a.options.forEach((t, i) => {
        h(
          "button",
          {
            class: "btn",
            type: "button",
            html: t,
            onclick: (ev) => {
              answered[k] = true;
              [...opts.children].forEach((b, j) => {
                b.disabled = true;
                if (j === a.answer) b.classList.add("right");
              });
              if (i !== a.answer) ev.currentTarget.classList.add("wrong");
              why.hidden = false;
              go.hidden = false;
              go.focus();
            },
          },
          opts,
        );
      });
    }
    async function run(k) {
      running = true;
      const g = S.gen;
      sayN.textContent = `Step ${k + 1} of ${n}`;
      sayP.innerHTML = sayOf(k);
      render();
      try {
        await steps[k].run(S, ui, api);
      } catch (e) {
        if (e instanceof Abort) return;
        throw e;
      }
      if (S.gen !== g) return;
      idx = k + 1;
      running = false;
      if (idx >= n) playing = false;
      render();
      if (playing) {
        try {
          await S.wait(900);
        } catch (e) {
          return;
        }
        if (playing && S.gen === g) next();
      }
    }
    function next() {
      if (running || idx >= n) return;
      ask.hidden = true;
      if (!answered[idx] && askOf(idx)) {
        playing = false;
        render();
        showAsk(idx);
        return;
      }
      run(idx);
    }
    async function goto(k) {
      S.gen++;
      running = false;
      ask.hidden = true;
      S.reset();
      S.fast = true;
      if (def.setup) def.setup(S, ui, api);
      for (let i = 0; i < k; i++) {
        try {
          await steps[i].run(S, ui, api);
        } catch (e) {
          if (!(e instanceof Abort)) throw e;
        }
      }
      S.fast = false;
      idx = k;
      render();
    }
    function back() {
      playing = false;
      goto(Math.max(0, idx - 1));
    }
    function reset() {
      playing = false;
      answered = {};
      return goto(0);
    }
    function toggle() {
      if (playing) {
        playing = false;
        render();
        return;
      }
      if (idx >= n) {
        goto(0).then(() => {
          playing = true;
          render();
          next();
        });
        return;
      }
      playing = true;
      render();
      if (!running) next();
    }
    host.tabIndex = 0;
    host.addEventListener("keydown", (e) => {
      if (e.target.closest("button, input, select")) return;
      if (e.key === " ") {
        e.preventDefault();
        toggle();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      } else if (e.key === "r") reset();
    });
    goto(0);
    scenes.push(api);
    byId.set(id, api); // deck patch
    return api;
  }

  /* sticky scene index + active highlight */
  function page() {
    const toc = document.querySelector(".toc");
    if (!toc) return;
    const links = [];
    document.querySelectorAll("section.scene").forEach((s, i) => {
      const t = s.querySelector("h2");
      const a = h(
        "a",
        {
          href: "#" + s.id,
          html: `<span>${String(i + 1).padStart(2, "0")}</span>${
            t ? t.textContent : s.id
          }`,
        },
        toc,
      );
      links.push([s, a]);
    });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (es) => {
          es.forEach((e) => {
            if (e.isIntersecting)
              links.forEach(([s, a]) =>
                a.classList.toggle("on", s === e.target),
              );
          });
        },
        { rootMargin: "-30% 0px -60% 0px" },
      );
      links.forEach(([s]) => io.observe(s));
    }
  }

  window.Lab = {
    scene,
    page,
    el,
    h,
    Abort,
    RM,
    get: (id) => byId.get(id), // deck patch
    noAsk: false, // deck patch
    prefix: "", // deck patch
  };
})();
