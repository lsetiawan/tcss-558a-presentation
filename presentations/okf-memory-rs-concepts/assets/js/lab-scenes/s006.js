/* Session 006 lab scenes, copied from tcss-558a
 * lectures/.../session-006/visual/src.html (code unchanged; prettier re-indented it). Scene ids get the
 * "s006-" prefix (lab.js deck patch). */
Lab.prefix = "s006-";
(function () {
  "use strict";
  const { scene, page } = Lab;
  const later = (S, ms, fn) => S.wait(ms).then(fn);
  function xmark(S, id, x, y, s = 9) {
    return S.path(
      id,
      `M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${
        y + s
      }`,
      { color: "bad", sw: 3, layer: "top" },
    );
  }
  function recolor(S, id, c) {
    const e = S.items[id];
    if (!e) return;
    e.style.stroke = `var(--${c})`;
    e.setAttribute("marker-end", S.marker(c));
    const t = S.items[id + ":t"];
    if (t) t.style.fill = `var(--${c})`;
  }
  function ckpt(S, id, lane, x, o = {}) {
    const y = S.laneY(lane);
    S.line(id, x, y - 13, x, y + 13, {
      color: o.color || "ink",
      sw: 4,
      layer: "top",
    });
    if (o.label)
      S.text(id + ":l", x, y + 26, o.label, {
        mono: true,
        size: 11,
        color: o.color || "muted",
        layer: "top",
      });
  }

  /* 1 ─ primary-backup */
  scene("primary", {
    label:
      "Primary-backup protocol: a write is forwarded to the primary, which updates backups, collects acknowledgements and confirms; a second client reads locally",
    intro:
      "Four replicas of item x. The primary is in blue. A writing client sits near S1, a reading client near S2.",
    controls(ui) {
      ui.seg(
        "mode",
        "primary replies",
        [
          ["block", "after backups ACK (blocking)"],
          ["nonblock", "right away (nonblocking)"],
        ],
        "block",
      );
    },
    setup(S) {
      S.rect("store", 40, 160, 720, 140, {
        rx: 16,
        dash: "6 5",
        fill: "var(--surface)",
      });
      S.text("storet", 745, 284, "data store", {
        mono: true,
        size: 12,
        color: "muted",
        anchor: "end",
      });
      S.node("S1", 150, 225, { label: "S1", sub: "x = 0" });
      S.node("P", 330, 225, {
        label: "P",
        sub: "x = 0",
        state: "leader",
        badge: "PRIMARY",
      });
      S.node("S2", 510, 225, { label: "S2", sub: "x = 0" });
      S.node("S3", 680, 225, {
        label: "S3",
        sub: "x = 0",
        badge: "backup",
        badgeColor: "muted",
      });
      S.node("CW", 150, 70, { shape: "box", w: 92, label: "client W" });
      S.node("CR", 510, 70, { shape: "box", w: 92, label: "client R" });
      S.link("S1", "P");
      S.link("P", "S2");
      S.link("S2", "S3");
      S.link("CW", "S1");
      S.link("CR", "S2");
      S.data.hops = 0;
    },
    steps: [
      {
        say: "<b>W1</b>: client W asks its nearby server S1 to write x = 1. <b>W2</b>: S1 can't apply it alone, so it forwards the request to the primary.",
        run: async (S) => {
          await S.msg("CW", "S1", { label: "W1 write x=1" });
          S.data.hops++;
          await S.msg("S1", "P", { label: "W2 forward" });
          S.data.hops++;
        },
      },
      {
        say: (ui) =>
          ui.values.mode === "block"
            ? "The primary applies x = 1 to its own copy. In blocking mode the client keeps waiting."
            : "The primary applies x = 1 and <b>immediately</b> sends OK back. The client continues after only 4 message delays, before any backup has the write.",
        run: async (S, ui) => {
          S.setNode("P", { sub: "x = 1" });
          await S.pulse(330, 225);
          if (ui.values.mode === "nonblock") {
            await S.msg("P", "S1", { label: "OK", color: "ok", dur: 700 });
            await S.msg("S1", "CW", {
              label: "W5 OK",
              color: "ok",
              dur: 700,
            });
            S.data.hops += 2;
            S.text(
              "lat",
              400,
              30,
              `client waited ${S.data.hops} message delays`,
              { mono: true, size: 14, color: "ok", weight: 600 },
            );
          }
        },
      },
      {
        say: "<b>W3</b>: the primary tells every backup to update. <b>W4</b>: each backup applies x = 1 and ACKs.",
        run: async (S) => {
          await S.all([
            S.msg("P", "S1", { label: "W3", dur: 800 }),
            S.msg("P", "S2", { label: "W3", dur: 800 }),
            S.msg("P", "S3", { label: "W3", dur: 1100, arc: -70 }),
          ]);
          ["S1", "S2", "S3"].forEach((n) => S.setNode(n, { sub: "x = 1" }));
          await S.all([
            S.msg("S1", "P", { label: "W4 ACK", color: "ok", dur: 800 }),
            S.msg("S2", "P", { label: "W4", color: "ok", dur: 800 }),
            S.msg("S3", "P", {
              label: "W4",
              color: "ok",
              dur: 1100,
              arc: 70,
            }),
          ]);
          S.data.hops += 2;
        },
      },
      {
        say: (ui) =>
          ui.values.mode === "block"
            ? "<b>W5</b>: only now does the primary confirm. The client waited <b>6 message delays</b>, but it knows the write is on every replica. That wait is the slide's <b>latency</b> limitation."
            : "Nothing left to confirm: the client already continued at step 2. Had the primary crashed before W3, the confirmed write would have existed only on the primary (book §7.5).",
        run: async (S, ui) => {
          if (ui.values.mode === "block") {
            await S.msg("P", "S1", { label: "OK", color: "ok", dur: 700 });
            await S.msg("S1", "CW", {
              label: "W5 OK",
              color: "ok",
              dur: 700,
            });
            S.data.hops += 2;
            S.text(
              "lat",
              400,
              30,
              `client waited ${S.data.hops} message delays`,
              { mono: true, size: 14, color: "warn", weight: 600 },
            );
          } else await S.wait(300);
        },
      },
      {
        say: "<b>R1/R2</b>: client R reads from its nearby replica S2 and gets x = 1 with no trip to the primary. Reads are cheap and local, which is why this suits <b>read-heavy</b> systems.",
        run: async (S) => {
          await S.msg("CR", "S2", { label: "R1 read x" });
          await S.msg("S2", "CR", { label: "R2 x = 1", color: "ok" });
        },
      },
      {
        ask: {
          q: "The primary crashes. What still works?",
          options: [
            "Nothing",
            "Reads work, writes stall",
            "Everything, a backup takes over instantly",
          ],
          answer: 1,
          why: "Every write must pass through the primary, so it is a <b>single point of failure</b> for writes. Replicas can still serve reads.",
        },
        say: "The primary is down. Client W's next write has nowhere to go, but client R still reads from S2. The primary is a <b>single point of failure</b> for writes.",
        run: async (S) => {
          S.setNode("P", { state: "dead", badge: "" });
          await S.msg("CW", "S1", { label: "W1 x=2", dur: 600 });
          await S.msg("S1", "P", { label: "W2", drop: 0.8 });
          S.text("stall", 240, 330, "writes stall", {
            mono: true,
            size: 13,
            color: "bad",
            weight: 600,
          });
          await S.msg("CR", "S2", { label: "R1", dur: 600 });
          await S.msg("S2", "CR", { label: "x = 1", color: "ok", dur: 600 });
          S.text("rok", 600, 330, "reads still served", {
            mono: true,
            size: 13,
            color: "ok",
            weight: 600,
          });
        },
      },
    ],
  });

  /* 2 ─ quorum voting on 12 replicas */
  const L12 = "ABCDEFGHIJKL".split("");
  const QPRE = { a: [3, 10], b: [7, 6], c: [1, 12], d: [2, 7] };
  const qpos = (i) => [330 + (i % 4) * 115, 120 + Math.floor(i / 4) * 110];
  scene("quorum", {
    view: "0 0 800 440",
    label:
      "Twelve replicas A to L; a writer updates a write quorum, a reader queries a read quorum, and two writers race",
    intro:
      "Every replica holds version v1 of x. Pick a configuration, then step: a write, a read, and two concurrent writes.",
    controls(ui) {
      ui.seg(
        "cfg",
        "N = 12,",
        [
          ["a", "(a) NR 3 · NW 10"],
          ["b", "(b) NR 7 · NW 6"],
          ["c", "(c) NR 1 · NW 12"],
          ["d", "NR 2 · NW 7"],
        ],
        "a",
      );
    },
    setup(S, ui) {
      const [R, W] = QPRE[ui.values.cfg];
      const N = 12;
      L12.forEach((n, i) => {
        const [x, y] = qpos(i);
        S.node(n, x, y, { label: n, sub: "v1", r: 24 });
      });
      S.node("W1", 95, 110, { shape: "box", w: 96, label: "writer" });
      S.node("RD", 95, 230, { shape: "box", w: 96, label: "reader" });
      S.node("W2", 95, 350, { shape: "box", w: 96, label: "writer 2" });
      const r1 = R + W > N,
        r2 = W > N / 2;
      S.text(
        "rule1",
        330,
        30,
        `NR + NW = ${R + W} ${r1 ? ">" : "≤"} 12 ${r1 ? "✓" : "✗"}`,
        {
          mono: true,
          size: 14,
          weight: 600,
          color: r1 ? "ok" : "bad",
          anchor: "start",
        },
      );
      S.text(
        "rule2",
        560,
        30,
        `NW = ${W} ${r2 ? ">" : "≤"} 6 ${r2 ? "✓" : "✗"}`,
        {
          mono: true,
          size: 14,
          weight: 600,
          color: r2 ? "ok" : "bad",
          anchor: "start",
        },
      );
    },
    steps: [
      {
        say: (ui) => {
          const W = QPRE[ui.values.cfg][1];
          return `The writer gets permission from a write quorum of <b>${W}</b> replicas (here ${
            L12[12 - W]
          }–L) and gives each the new version <b>v2</b>. The rest still hold v1.`;
        },
        run: async (S, ui) => {
          const W = QPRE[ui.values.cfg][1];
          const set = L12.slice(12 - W);
          await S.all(
            set.map((n, k) =>
              later(S, k * 40, () =>
                S.msg("W1", n, {
                  dur: 700,
                  label: k === 0 ? "write v2" : "",
                }),
              ),
            ),
          );
          set.forEach((n) => S.setNode(n, { sub: "v2", state: "hi" }));
        },
      },
      {
        ask: (ui) => {
          const [R, W] = QPRE[ui.values.cfg];
          return {
            q: `The reader asks ${R} replica${
              R > 1 ? "s" : ""
            }, starting from A: the worst case, as far from the write as possible. Will it find v2?`,
            options: ["Yes", "No, it may read stale v1"],
            answer: R + W > 12 ? 0 : 1,
            why:
              R + W > 12
                ? `${R} + ${W} > 12, so the two sets <b>must</b> share at least one replica, and that one has v2.`
                : `${R} + ${W} ≤ 12, so the read set can miss the write set entirely: a <b>read-write conflict</b>.`,
          };
        },
        say: (ui) => {
          const [R, W] = QPRE[ui.values.cfg];
          return R + W > 12
            ? `The read quorum overlaps the write quorum (highlighted). The reader keeps the highest version it sees: <b>v2</b>, correct.`
            : `The read quorum A–${
                L12[R - 1]
              } misses the write quorum completely. The reader sees only v1: a <b>stale read</b>. Rule 1 (NR + NW > N) is what prevents this.`;
        },
        run: async (S, ui) => {
          const [R, W] = QPRE[ui.values.cfg];
          const rs = L12.slice(0, R),
            ws = new Set(L12.slice(12 - W));
          rs.forEach((n) => {
            const [x, y] = qpos(L12.indexOf(n));
            S.circle("ring" + n, x, y, 31, {
              fill: "none",
              stroke: "ok",
              sw: 2.5,
              layer: "top",
            });
          });
          await S.all(rs.map((n) => S.msg("RD", n, { dur: 700 })));
          await S.all(
            rs.map((n) =>
              S.msg(n, "RD", {
                dur: 700,
                color: ws.has(n) ? "accent" : "muted",
                label: ws.has(n) ? "v2" : "",
              }),
            ),
          );
          const hit = rs.some((n) => ws.has(n));
          rs.filter((n) => ws.has(n)).forEach((n) =>
            S.setNode(n, { state: "leader" }),
          );
          S.text("readres", 95, 285, hit ? "max = v2 ✓" : "max = v1 ✗ stale", {
            mono: true,
            size: 13,
            weight: 600,
            color: hit ? "ok" : "bad",
          });
        },
      },
      {
        ask: (ui) => {
          const W = QPRE[ui.values.cfg][1];
          return {
            q: `Writer and writer 2 each write version v3, with different values, to ${W} replicas at the same time. Can both succeed without noticing?`,
            options: ["Yes", "No"],
            answer: W > 6 ? 1 : 0,
            why:
              W > 6
                ? `${W} > 6, so the two write sets share a replica. That replica accepts only one of them, so the other write can't gather its quorum.`
                : `${W} ≤ 6, so the two write sets can be disjoint: both "succeed", and replicas disagree about v3. That's a <b>write-write conflict</b>.`,
          };
        },
        say: (ui) => {
          const W = QPRE[ui.values.cfg][1];
          return W > 6
            ? "The write sets <b>overlap</b>. Shared replicas accept the first writer only, so writer 2 can't collect a quorum and must retry. Rule 2 (NW > N/2) at work."
            : "The write sets are <b>disjoint</b>. Both writes succeed, and half the replicas say v3 = a while the other half say v3 = b. Nobody noticed. This is the slide's example (b).";
        },
        run: async (S, ui) => {
          const W = QPRE[ui.values.cfg][1];
          const s1 = L12.slice(0, W),
            s2 = L12.slice(12 - W),
            both = new Set(s1.filter((n) => s2.includes(n)));
          for (const n of L12) S.remove("ring" + n);
          await S.all([
            ...s1.map((n) => S.msg("W1", n, { dur: 800, color: "msg" })),
            ...s2.map((n) =>
              later(S, 120, () => S.msg("W2", n, { dur: 800, color: "warn" })),
            ),
          ]);
          s1.forEach((n) => S.setNode(n, { sub: "v3=a", state: "hi" }));
          s2.forEach((n) => {
            if (!both.has(n)) S.setNode(n, { sub: "v3=b", state: "warn" });
            else S.setNode(n, { state: "leader" });
          });
          if (both.size) {
            await S.all(
              [...both].map((n) =>
                S.msg(n, "W2", {
                  dur: 700,
                  color: "bad",
                  label: n === [...both][0] ? "reject" : "",
                }),
              ),
            );
            S.text("wres", 95, 400, `writer 2: ${W - both.size}/${W}, retry`, {
              mono: true,
              size: 12,
              weight: 600,
              color: "bad",
            });
            S.text("wres1", 95, 160, "writer: done ✓", {
              mono: true,
              size: 12,
              weight: 600,
              color: "ok",
            });
          } else {
            S.text("wres", 95, 400, "writer 2: done", {
              mono: true,
              size: 12,
              weight: 600,
              color: "warn",
            });
            S.text("wres1", 95, 160, "writer: done", {
              mono: true,
              size: 12,
              weight: 600,
              color: "warn",
            });
            S.text("conf", 560, 420, "two different v3s: conflict undetected", {
              mono: true,
              size: 13,
              weight: 600,
              color: "bad",
            });
          }
        },
      },
    ],
  });

  /* 3 ─ quorum availability vs traffic */
  const QF = { rowa: [1, 5], maj: [3, 3] };
  scene("quorum-fail", {
    view: "0 0 800 360",
    label:
      "Five replicas with some crashed; a client tries to gather a write quorum and a read quorum",
    intro:
      "Pick a read-write split and a number of crashed replicas, then step.",
    controls(ui) {
      ui.seg(
        "cfg",
        "split",
        [
          ["rowa", "read-heavy: NR 1 · NW 5"],
          ["maj", "balanced: NR 3 · NW 3"],
        ],
        "rowa",
      );
      ui.seg(
        "down",
        "crashed",
        [
          [0, "0"],
          [1, "1"],
          [2, "2"],
          [3, "3"],
        ],
        1,
      );
    },
    setup(S, ui) {
      [1, 2, 3, 4, 5].forEach((i) =>
        S.node("R" + i, 260 + (i - 1) * 120, 190, {
          label: "R" + i,
          sub: "replica",
        }),
      );
      S.node("C", 90, 190, { shape: "box", w: 84, label: "client" });
      const [R, W] = QF[ui.values.cfg];
      S.text("need", 500, 60, `N = 5 · read needs ${R} · write needs ${W}`, {
        mono: true,
        size: 14,
        weight: 600,
      });
    },
    steps: [
      {
        say: (ui) =>
          ui.values.down
            ? `${ui.values.down} replica${
                ui.values.down > 1 ? "s" : ""
              } crash. There's no primary, so no single crash is fatal by itself.`
            : "Nothing has crashed yet.",
        run: async (S, ui) => {
          for (let k = 0; k < ui.values.down; k++)
            S.setNode("R" + (5 - k), { state: "dead", sub: "down" });
          await S.wait(300);
        },
      },
      {
        ask: (ui) => {
          const W = QF[ui.values.cfg][1],
            live = 5 - ui.values.down;
          return {
            q: `${ui.values.down} crashed, ${live} alive. Can a write gather its quorum of ${W}?`,
            options: ["Yes", "No"],
            answer: live >= W ? 0 : 1,
            why:
              live >= W
                ? `${live} live replicas ≥ ${W}.`
                : `Only ${live} replicas can answer, and the write needs ${W}. ${
                    ui.values.cfg === "rowa"
                      ? "Write-all means <b>any</b> crash blocks writes."
                      : "More than a minority is down."
                  }`,
          };
        },
        say: (ui) => {
          const W = QF[ui.values.cfg][1],
            live = 5 - ui.values.down;
          return live >= W
            ? `Write: ${live} replicas grant permission, ${W} are needed. The write succeeds.`
            : `Write: only ${live} replicas answer, ${W} are needed. The write is <b>blocked</b>.`;
        },
        run: async (S, ui) => {
          const W = QF[ui.values.cfg][1],
            live = 5 - ui.values.down;
          await S.all(
            [1, 2, 3, 4, 5].map((i) =>
              S.msg("C", "R" + i, {
                dur: 800,
                drop: i > live ? 0.85 : null,
                label: i === 1 ? "write?" : "",
              }),
            ),
          );
          await S.all(
            [1, 2, 3, 4, 5]
              .filter((i) => i <= live)
              .map((i) => S.msg("R" + i, "C", { dur: 700, color: "ok" })),
          );
          S.text("wr", 90, 260, live >= W ? "write ✓" : "write blocked", {
            mono: true,
            size: 13,
            weight: 600,
            color: live >= W ? "ok" : "bad",
          });
        },
      },
      {
        say: (ui) => {
          const R = QF[ui.values.cfg][0],
            live = 5 - ui.values.down;
          return live >= R
            ? `Read: ${
                R === 1
                  ? "any one live replica is enough"
                  : `${R} live replicas answer`
              }. The read succeeds.`
            : `Read: only ${live} replicas answer, ${R} are needed. The read is blocked too.`;
        },
        run: async (S, ui) => {
          const R = QF[ui.values.cfg][0],
            live = 5 - ui.values.down;
          const ask = [1, 2, 3, 4, 5].slice(
            0,
            Math.max(R, Math.min(5, R + ui.values.down)),
          );
          await S.all(
            ask.map((i) =>
              S.msg("C", "R" + i, {
                dur: 700,
                color: "accent",
                drop: i > live ? 0.85 : null,
                label: i === 1 ? "read?" : "",
              }),
            ),
          );
          await S.all(
            ask
              .filter((i) => i <= live)
              .map((i) => S.msg("R" + i, "C", { dur: 600, color: "ok" })),
          );
          S.text("rd", 90, 285, live >= R ? "read ✓" : "read blocked", {
            mono: true,
            size: 13,
            weight: 600,
            color: live >= R ? "ok" : "bad",
          });
        },
      },
      {
        say: (ui) => {
          const [R, W] = QF[ui.values.cfg];
          return `The price is <b>more traffic</b>: each write costs ${
            2 * W
          } messages and each read ${
            2 * R
          }, where a primary-based read costs 2. You trade read cost against write cost by moving N<sub>R</sub> and N<sub>W</sub>.`;
        },
        run: async (S, ui) => {
          const [R, W] = QF[ui.values.cfg];
          S.text(
            "cost",
            500,
            320,
            `messages per write: ${2 * W} · per read: ${2 * R}`,
            { mono: true, size: 14, weight: 600, color: "accent" },
          );
          await S.wait(200);
        },
      },
    ],
  });

  /* 4 ─ Raft-style majority commit */
  const FPOS = [
    [520, 70],
    [650, 165],
    [650, 275],
    [520, 370],
  ];
  scene("majority", {
    label:
      "A leader replicates an operation to four followers and commits once a majority of five servers has it",
    intro:
      "Five servers: one leader and four followers. Choose how many followers have crashed, then send an operation.",
    controls(ui) {
      ui.seg(
        "k",
        "crashed followers",
        [
          [0, "0"],
          [1, "1"],
          [2, "2"],
          [3, "3"],
        ],
        2,
      );
    },
    setup(S, ui) {
      S.node("C", 80, 220, { shape: "box", w: 84, label: "client" });
      S.node("L", 300, 220, {
        label: "L",
        state: "leader",
        badge: "LEADER",
        sub: "log: []",
      });
      FPOS.forEach(([x, y], i) => {
        S.node("F" + (i + 1), x, y, { label: "F" + (i + 1), sub: "log: []" });
        S.link("L", "F" + (i + 1));
      });
      S.link("C", "L");
      for (let i = 0; i < ui.values.k; i++)
        S.setNode("F" + (4 - i), { state: "dead", sub: "crashed" });
      S.text(
        "maj",
        200,
        400,
        "majority of 5 = 3 servers (leader counts as one)",
        { mono: true, size: 12, color: "muted" },
      );
    },
    steps: [
      {
        say: "The client sends the operation <code>x ← 1</code> to the leader. The leader appends it to its log, <b>uncommitted</b> for now.",
        run: async (S) => {
          await S.msg("C", "L", { label: "x ← 1" });
          S.setNode("L", { sub: "log: [x←1?]" });
          await S.pulse(300, 220);
        },
      },
      {
        say: "The leader sends the entry to every follower. Live followers append it and ACK. Crashed ones say nothing.",
        run: async (S, ui) => {
          const live = 4 - ui.values.k;
          await S.all(
            [1, 2, 3, 4].map((i) =>
              S.msg("L", "F" + i, {
                dur: 800,
                drop: i > live ? 0.8 : null,
                label: i === 1 ? "append" : "",
              }),
            ),
          );
          for (let i = 1; i <= live; i++)
            S.setNode("F" + i, { sub: "log: [x←1]" });
          await S.all(
            [1, 2, 3, 4]
              .filter((i) => i <= live)
              .map((i) =>
                S.msg("F" + i, "L", {
                  dur: 700,
                  color: "ok",
                  label: i === 1 ? "ack" : "",
                }),
              ),
          );
          S.text("cnt", 300, 290, `copies: ${1 + live} of 5`, {
            mono: true,
            size: 13,
            weight: 600,
            color: 1 + live >= 3 ? "ok" : "bad",
          });
        },
      },
      {
        ask: (ui) => ({
          q: `${ui.values.k} of 4 followers crashed. Will the leader commit x ← 1?`,
          options: ["Yes", "No"],
          answer: 1 + 4 - ui.values.k >= 3 ? 0 : 1,
          why:
            1 + 4 - ui.values.k >= 3
              ? `${
                  5 - ui.values.k
                } of 5 servers have the entry: a majority. 2f + 1 = 5 servers tolerate f = 2 crashes.`
              : `Only ${
                  5 - ui.values.k
                } of 5 have it, short of a majority of 3. Committing now could lose the entry if those servers crashed.`,
        }),
        say: (ui) =>
          5 - ui.values.k >= 3
            ? "A majority has the entry, so the leader <b>commits</b> it, executes it and replies. The crashed servers are <b>masked</b>: the client can't tell they're gone."
            : "No majority. The leader <b>does not commit</b> and keeps retrying. No progress, but no wrong answer either: Raft chooses safety.",
        run: async (S, ui) => {
          if (5 - ui.values.k >= 3) {
            S.setNode("L", { sub: "log: [x←1 ✓]" });
            await S.msg("L", "C", { label: "done", color: "ok" });
            S.text("res", 80, 290, "committed ✓", {
              mono: true,
              size: 13,
              weight: 600,
              color: "ok",
            });
          } else {
            await S.all(
              [1, 2, 3, 4]
                .filter((i) => i > 4 - ui.values.k)
                .map((i) =>
                  S.msg("L", "F" + i, {
                    dur: 700,
                    drop: 0.8,
                    color: "warn",
                    label: "retry",
                  }),
                ),
            );
            S.text("res", 80, 290, "waiting…", {
              mono: true,
              size: 13,
              weight: 600,
              color: "warn",
            });
          }
        },
      },
    ],
  });

  /* 5 ─ how many nodes for f failures */
  const MODEL = { stop: 1, noisy: 2, byz: 3 };
  function hmN(ui) {
    return (
      MODEL[ui.values.m] * ui.values.f + 1 - (ui.values.size === "less" ? 1 : 0)
    );
  }
  function hmRoles(ui) {
    const n = hmN(ui),
      f = ui.values.f,
      m = ui.values.m;
    return [...Array(n).keys()].map((i) => {
      if (i >= n - f)
        return m === "stop" ? "dead" : m === "noisy" ? "silent" : "liar";
      if (m === "byz" && i >= n - 2 * f) return "slow";
      return "good";
    });
  }
  function hmOutcome(ui) {
    const n = hmN(ui),
      f = ui.values.f,
      m = ui.values.m,
      roles = hmRoles(ui);
    const good = roles.filter((r) => r === "good").length,
      liars = roles.filter((r) => r === "liar").length;
    if (m === "stop")
      return good >= 1
        ? { ok: true, txt: "first live reply: x = 5 → decide 5" }
        : { ok: false, txt: "no node left to answer" };
    if (m === "noisy") {
      const q = Math.floor(n / 2) + 1;
      return good >= q
        ? { ok: true, txt: `${good} replies ≥ majority ${q} → decide 5` }
        : { ok: false, txt: `${good} replies < majority ${q} → stuck` };
    }
    return good > liars
      ? {
          ok: true,
          txt: `waited for n − f = ${
            n - f
          }: 5 ×${good} vs 9 ×${liars} → decide 5`,
        }
      : {
          ok: false,
          txt: `waited for n − f = ${
            n - f
          }: 5 ×${good} vs 9 ×${liars} → tie, can't decide`,
        };
  }
  scene("howmany", {
    label:
      "A client queries a group of nodes where f of them fail-stop, fail silently, or lie; the group size decides whether the client can still decide correctly",
    intro:
      'Pick what "fail" means and how many failures (f) to survive. The group is built at the minimum size. Then try one node fewer.',
    controls(ui) {
      ui.seg(
        "m",
        "fail means",
        [
          ["stop", "fail-stop"],
          ["noisy", "fail-noisy"],
          ["byz", "Byzantine"],
        ],
        "noisy",
      );
      ui.seg(
        "f",
        "f =",
        [
          [1, "1"],
          [2, "2"],
        ],
        1,
      );
      ui.seg(
        "size",
        "",
        [
          ["min", "minimum n"],
          ["less", "one node fewer"],
        ],
        "min",
      );
    },
    setup(S, ui) {
      const n = hmN(ui);
      for (let i = 0; i < n; i++) {
        const a = ((-90 + (360 / n) * i) * Math.PI) / 180;
        S.node("p" + i, 480 + 150 * Math.cos(a), 215 + 150 * Math.sin(a), {
          label: String(i + 1),
        });
      }
      S.node("C", 95, 215, { shape: "box", w: 84, label: "client" });
      const form = { stop: "f + 1", noisy: "2f + 1", byz: "3f + 1" }[
        ui.values.m
      ];
      S.text("form", 95, 60, `n = ${n}`, {
        size: 22,
        weight: 600,
        color: ui.values.size === "min" ? "accent" : "bad",
      });
      S.text(
        "form2",
        95,
        90,
        ui.values.size === "min"
          ? `${form}, f = ${ui.values.f}`
          : `${form} − 1`,
        { mono: true, size: 13, color: "muted" },
      );
    },
    steps: [
      {
        say: 'The client sends its request ("read x") to every node in the group. Healthy nodes would all answer x = 5.',
        run: async (S, ui) => {
          const n = hmN(ui);
          await S.all(
            [...Array(n).keys()].map((i) => S.msg("C", "p" + i, { dur: 800 })),
          );
        },
      },
      {
        say: (ui) =>
          ({
            stop: `<b>${ui.values.f}</b> node${
              ui.values.f > 1 ? "s" : ""
            } crash, and a perfect detector tells us so (fail-stop). We know not to wait for them.`,
            noisy: `<b>${ui.values.f}</b> node${
              ui.values.f > 1 ? "s" : ""
            } crash, and nobody can tell. A silent node might just be slow (fail-noisy), so we can't wait for them forever.`,
            byz: `<b>${ui.values.f}</b> node${
              ui.values.f > 1 ? "s" : ""
            } turn Byzantine and will lie. Worse, ${ui.values.f} honest node${
              ui.values.f > 1 ? "s are" : " is"
            } slow, so the client can only wait for n − f replies, and f of those may be lies.`,
          })[ui.values.m],
        run: async (S, ui) => {
          hmRoles(ui).forEach((r, i) => {
            if (r === "dead")
              S.setNode("p" + i, {
                state: "dead",
                badge: "known down",
                badgeColor: "bad",
              });
            if (r === "silent")
              S.setNode("p" + i, {
                state: "warn",
                badge: "slow? dead?",
                badgeColor: "warn",
              });
            if (r === "liar")
              S.setNode("p" + i, {
                state: "bad",
                badge: "liar",
                badgeColor: "bad",
              });
            if (r === "slow")
              S.setNode("p" + i, {
                state: "warn",
                badge: "honest, slow",
                badgeColor: "warn",
              });
          });
          await S.wait(400);
        },
      },
      {
        ask: (ui) => ({
          q: `n = ${hmN(ui)}, f = ${
            ui.values.f
          }. Can the client still reach the right answer, x = 5?`,
          options: ["Yes", "No"],
          answer: hmOutcome(ui).ok ? 0 : 1,
          why:
            ui.values.size === "min"
              ? "This is the minimum group size for this kind of failure, so it just works."
              : "One node short of the minimum, and the guarantee breaks.",
        }),
        say: (ui) => {
          const o = hmOutcome(ui),
            m = ui.values.m;
          if (o.ok)
            return {
              stop: "Any surviving node's answer is correct, so <b>f + 1</b> nodes suffice: one is always left.",
              noisy:
                "A majority answered. Any two majorities overlap, so no other group could have decided differently: <b>2f + 1</b>.",
              byz: "The f + 1 honest replies outvote the f lies: <b>3f + 1</b>.",
            }[m];
          return {
            stop: "Every node crashed. Nobody is left to answer.",
            noisy:
              "Only half replied. Waiting longer might be forever, and deciding now could split the group into two halves deciding differently.",
            byz: "Honest and lying replies tie. The client can't tell which half is honest.",
          }[m];
        },
        run: async (S, ui) => {
          const roles = hmRoles(ui);
          await S.all(
            roles.map((r, i) =>
              r === "good"
                ? S.msg("p" + i, "C", { dur: 900, color: "ok", label: "5" })
                : r === "liar"
                  ? S.msg("p" + i, "C", {
                      dur: 900,
                      color: "bad",
                      label: "9",
                    })
                  : Promise.resolve(),
            ),
          );
          const o = hmOutcome(ui);
          S.text("out", 400, 405, o.txt, {
            mono: true,
            size: 14,
            weight: 600,
            color: o.ok ? "ok" : "bad",
          });
        },
      },
    ],
  });

  /* 6 ─ checkpoint instead of 2f+1 */
  const FAIL_AT = 170;
  scene("ckpt-cost", {
    view: "0 0 800 360",
    label:
      "Cost of triple replication for 1000-node training versus periodic checkpoints, with a failure rolling everyone back",
    intro:
      "1,000 GPU nodes train one model for 4 hours. Set how often they checkpoint, then step.",
    controls(ui) {
      ui.range("I", "checkpoint every", 20, 120, 10, 60, (v) => v + " min");
    },
    setup(S) {
      const X = (t) => 100 + t * (680 / 240);
      S.data.X = X;
      for (let t = 0; t <= 240; t += 60) {
        S.line("g" + t, X(t), 200, X(t), 300, {
          color: "var(--grid)",
          sw: 1,
        });
        S.text("gt" + t, X(t), 316, t + " min", {
          mono: true,
          size: 12,
          color: "muted",
        });
      }
      S.lane("job", 250, "training", { x0: 96, x1: 784 });
      S.rect("store", 650, 150, 130, 34, {
        rx: 8,
        fill: "var(--surface-2)",
        stroke: "accent",
      });
      S.text("storet", 715, 167, "stable storage", {
        mono: true,
        size: 12,
        color: "accent",
      });
    },
    steps: [
      {
        say: "Masking one crash the consensus way needs 2f + 1 = <b>3 full copies</b> of the cluster: 3,000 nodes. Checkpointing keeps 1,000 nodes and adds storage.",
        run: async (S) => {
          [0, 1, 2].forEach((k) =>
            S.rect("rep" + k, 100 + k * 92, 40, 84, 44, {
              rx: 8,
              fill: k
                ? "color-mix(in srgb, var(--bad) 12%, var(--surface))"
                : "var(--surface-2)",
              stroke: k ? "bad" : "ink",
            }),
          );
          [0, 1, 2].forEach((k) =>
            S.text("rept" + k, 142 + k * 92, 62, "1,000", {
              mono: true,
              size: 13,
              weight: 600,
            }),
          );
          S.text("repl", 230, 104, "2f + 1 replicas = 3,000 nodes", {
            mono: true,
            size: 12,
            color: "bad",
          });
          S.rect("ck", 470, 40, 84, 44, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: "ink",
          });
          S.text("ckt", 512, 62, "1,000", {
            mono: true,
            size: 13,
            weight: 600,
          });
          S.text("ckl", 560, 104, "checkpointing = 1,000 nodes + storage", {
            mono: true,
            size: 12,
            color: "ok",
          });
          await S.wait(400);
        },
      },
      {
        say: (ui) =>
          `Training runs. Every <b>${ui.values.I} min</b> all nodes save their state to storage (bars). Each save pauses training briefly.`,
        run: async (S, ui) => {
          const X = S.data.X,
            I = ui.values.I;
          const bar = S.line("prog", X(0), 250, X(0), 250, {
            color: "ok",
            sw: 8,
            opacity: 0.55,
          });
          const marks = [];
          for (let t = I; t < FAIL_AT; t += I) marks.push(t);
          let done = 0;
          await S.tween(2400, (tt) => {
            const t = tt * FAIL_AT;
            bar.setAttribute("x2", X(t));
            while (done < marks.length && marks[done] <= t) {
              ckpt(S, "c" + done, "job", X(marks[done]), { label: "ckpt" });
              done++;
            }
          });
          S.data.last = marks.length ? marks[marks.length - 1] : 0;
          S.data.n = marks.length;
          await S.msg(
            { x: X(S.data.last), y: 236 },
            { x: 650, y: 175 },
            { dur: 600, color: "accent", label: "save" },
          );
        },
      },
      {
        ask: (ui) => {
          const I = ui.values.I,
            lost = FAIL_AT % I;
          const opts = [
            `${lost} min`,
            `${I} min`,
            `${FAIL_AT} min (everything)`,
          ];
          return {
            q: `Checkpoints every ${I} min. One of the 1,000 nodes dies at ${FAIL_AT} min. How much training is lost?`,
            options: opts,
            answer: 0,
            why: `The last checkpoint was at ${
              FAIL_AT - lost
            } min. <b>All</b> nodes roll back to it, so ${FAIL_AT} − ${
              FAIL_AT - lost
            } = ${lost} min of work is redone.`,
          };
        },
        say: (ui) =>
          `At ${FAIL_AT} min one node fails. <b>All 1,000 nodes</b> roll back to the latest checkpoint (${
            FAIL_AT - (FAIL_AT % ui.values.I)
          } min) and redo the lost work.`,
        run: async (S) => {
          const X = S.data.X;
          xmark(S, "fx", X(FAIL_AT), 250);
          S.text("fxt", X(FAIL_AT), 222, "node fails", {
            mono: true,
            size: 12,
            color: "bad",
            weight: 600,
          });
          const lost = S.line("lost", X(FAIL_AT), 250, X(FAIL_AT), 250, {
            color: "bad",
            sw: 8,
            opacity: 0.6,
            layer: "top",
          });
          await S.tween(900, (t) =>
            lost.setAttribute("x2", X(FAIL_AT - (FAIL_AT - S.data.last) * t)),
          );
          await S.msg(
            { x: 670, y: 186 },
            { x: X(S.data.last), y: 238 },
            { dur: 700, color: "accent", label: "restore" },
          );
        },
      },
      {
        say: (ui) =>
          `The trade-off: ${S_lost(
            ui,
          )} min of work lost to this failure, against ${
            Math.ceil(FAIL_AT / ui.values.I) - 1
          } checkpoint pauses so far. Shorter intervals lose less work but pause more often.`,
        run: async (S, ui) => {
          S.text(
            "sum",
            440,
            344,
            `lost: ${S_lost(ui)} min   ·   checkpoints taken: ${S.data.n}`,
            { mono: true, size: 14, weight: 600, color: "accent" },
          );
          await S.wait(200);
        },
      },
    ],
  });
  function S_lost(ui) {
    return FAIL_AT % ui.values.I;
  }

  /* 7 ─ recovery line */
  scene("recovery-line", {
    view: "0 0 800 320",
    label:
      "Two processes with checkpoints and messages; after P2 crashes the latest checkpoints are inconsistent and the rollback finds the recovery line",
    intro:
      "Two processes, P1 and P2. Step to run them, crash P2, and search for a consistent pair of checkpoints.",
    setup(S) {
      S.lane("P1", 100, "P1", { x0: 80, x1: 784 });
      S.lane("P2", 220, "P2", { x0: 80, x1: 784 });
    },
    steps: [
      {
        say: "Both processes run, take checkpoints on their own (bars) and exchange messages m1, m2 and m3.",
        run: async (S) => {
          ckpt(S, "a0", "P1", 110);
          ckpt(S, "b0", "P2", 110);
          await S.arrow("m1", "P1", 190, "P2", 240, {
            label: "m1",
            dur: 500,
          });
          ckpt(S, "b1", "P2", 300);
          ckpt(S, "a1", "P1", 330);
          await S.arrow("m2", "P2", 360, "P1", 420, {
            label: "m2",
            dur: 500,
          });
          ckpt(S, "a2", "P1", 470);
          await S.arrow("m3", "P1", 500, "P2", 540, {
            label: "m3",
            dur: 500,
          });
          ckpt(S, "b2", "P2", 580);
        },
      },
      {
        say: "P2 <b>crashes</b>. It must restart from a checkpoint, and P1 may have to roll back with it.",
        run: async (S) => {
          xmark(S, "crash", 650, 220);
          S.line("deadP2", 660, 220, 780, 220, {
            color: "bad",
            sw: 3,
            dash: "3 5",
            layer: "top",
          });
          await S.pulse(650, 220, { color: "bad" });
        },
      },
      {
        ask: {
          q: "Can both restart from their most recent checkpoints (P1 at its third bar, P2 at its third bar)?",
          options: ["Yes", "No"],
          answer: 1,
          why: "P2's checkpoint has <b>received</b> m3, but P1's checkpoint was taken before it <b>sent</b> m3. Restored, P2 would hold a message nobody sent.",
        },
        say: "The latest pair is <b>inconsistent</b>: P2's checkpoint records receiving m3, and P1's records no send. So P2 must roll back further.",
        run: async (S) => {
          S.path("try1", "M470,100 L580,220", {
            color: "warn",
            sw: 2,
            dash: "6 4",
          });
          recolor(S, "m3", "bad");
          S.text("why1", 640, 160, "m3 received, never sent", {
            mono: true,
            size: 12,
            color: "bad",
            weight: 600,
          });
          await S.wait(500);
        },
      },
      {
        say: "P2 rolls back to its second checkpoint. Now <b>m2</b> breaks it: P1 recorded receiving m2, which P2's restored state never sent. So P1 must roll back too. This is a <b>cascading rollback</b>.",
        run: async (S) => {
          S.remove("try1");
          S.remove("why1");
          recolor(S, "m3", "muted");
          S.path("try2", "M470,100 L300,220", {
            color: "warn",
            sw: 2,
            dash: "6 4",
          });
          recolor(S, "m2", "bad");
          S.text("why2", 450, 160, "m2 received, never sent", {
            mono: true,
            size: 12,
            color: "bad",
            weight: 600,
          });
          await S.wait(500);
        },
      },
      {
        say: "P1 rolls back to its second checkpoint. Now m1 was sent and received inside both states: consistent. That pair is the <b>recovery line</b>, and both processes restart from it.",
        run: async (S) => {
          S.remove("try2");
          S.remove("why2");
          recolor(S, "m2", "muted");
          const ln = S.path("rl", "M330,88 L300,232", {
            color: "accent",
            sw: 3,
          });
          S.text("rlt", 330, 60, "recovery line", {
            mono: true,
            size: 13,
            color: "accent",
            weight: 600,
          });
          recolor(S, "m1", "ok");
          await S.all([S.pulse(330, 100), S.pulse(300, 220)]);
          void ln;
        },
      },
    ],
  });

  /* 8 ─ domino effect vs coordinated */
  const DOM = [
    // [from, x1, to, x2, label]; P1 checkpoints 120,260,420,580; P2 checkpoints 120,330,500,650
    ["P2", 150, "P1", 220, "m1"],
    ["P1", 280, "P2", 310, "m2"],
    ["P2", 350, "P1", 400, "m3"],
    ["P1", 440, "P2", 480, "m4"],
    ["P2", 530, "P1", 560, "m5"],
    ["P1", 600, "P2", 630, "m6"],
  ];
  scene("domino", {
    view: "0 0 800 360",
    label:
      "Independent checkpoints cause a cascade of rollbacks back to the start; coordinated checkpoints give a consistent line at once",
    intro: "Same work, same crash. Pick how the processes take checkpoints.",
    controls(ui) {
      ui.seg(
        "mode",
        "checkpointing",
        [
          ["ind", "independent"],
          ["coord", "coordinated"],
        ],
        "ind",
      );
    },
    setup(S, ui) {
      if (ui.values.mode === "ind") {
        S.lane("P1", 110, "P1", { x0: 80, x1: 784 });
        S.lane("P2", 240, "P2", { x0: 80, x1: 784 });
      } else {
        S.lane("P1", 80, "P1 (coord.)", { x0: 110, x1: 784 });
        S.lane("P2", 180, "P2", { x0: 110, x1: 784 });
        S.lane("P3", 280, "P3", { x0: 110, x1: 784 });
      }
    },
    steps: [
      {
        say: (ui) =>
          ui.values.mode === "ind"
            ? "Each process checkpoints whenever it likes. Between every pair of checkpoints, a message crosses in the other direction."
            : "Normal work, then P1 coordinates a checkpoint: <b>REQUEST</b> to all, each saves and <b>ACK</b>s, then <b>DONE</b>. Outgoing messages are queued while blocked.",
        run: async (S, ui) => {
          if (ui.values.mode === "ind") {
            ckpt(S, "a0", "P1", 120);
            ckpt(S, "b0", "P2", 120);
            S.text("st0", 120, 80, "start", {
              mono: true,
              size: 11,
              color: "muted",
            });
            const CPS = [
              [260, "a1", "P1"],
              [330, "b1", "P2"],
              [420, "a2", "P1"],
              [500, "b2", "P2"],
              [580, "a3", "P1"],
              [650, "b3", "P2"],
            ];
            const evs = [
              ...DOM.map((d) => ({ x: d[1], m: d })),
              ...CPS.map((c) => ({ x: c[0], c })),
            ].sort((a, b) => a.x - b.x);
            for (const e of evs) {
              if (e.m) {
                const [f, x1, t, x2, l] = e.m;
                await S.arrow(l, f, x1, t, x2, { label: l, dur: 380 });
              } else ckpt(S, e.c[1], e.c[2], e.c[0]);
            }
          } else {
            await S.arrow("w1", "P2", 140, "P1", 200, {
              label: "m1",
              dur: 400,
            });
            await S.arrow("w2", "P1", 220, "P3", 280, {
              label: "m2",
              dur: 400,
            });
            ckpt(S, "c1", "P1", 320, { color: "accent" });
            await S.all([
              S.arrow("rq2", "P1", 322, "P2", 350, {
                label: "REQ",
                color: "accent",
                dur: 400,
              }),
              S.arrow("rq3", "P1", 322, "P3", 350, {
                color: "accent",
                dur: 400,
              }),
            ]);
            ckpt(S, "c2", "P2", 356, { color: "accent" });
            ckpt(S, "c3", "P3", 356, { color: "accent" });
            const q = S.line("queue", 356, 180, 356, 180, {
              color: "warn",
              sw: 6,
              opacity: 0.5,
            });
            await S.all([
              S.arrow("ak2", "P2", 362, "P1", 390, {
                label: "ACK",
                color: "ok",
                dur: 400,
              }),
              S.arrow("ak3", "P3", 362, "P1", 392, { color: "ok", dur: 400 }),
              S.tween(400, (t) => q.setAttribute("x2", 356 + 60 * t)),
            ]);
            S.text("qt", 386, 200, "queued", {
              mono: true,
              size: 11,
              color: "warn",
            });
            await S.all([
              S.arrow("dn2", "P1", 396, "P2", 418, {
                label: "DONE",
                color: "accent",
                dur: 400,
              }),
              S.arrow("dn3", "P1", 396, "P3", 418, {
                color: "accent",
                dur: 400,
              }),
            ]);
            await S.arrow("w3", "P2", 430, "P3", 490, {
              label: "m3",
              dur: 400,
            });
            await S.arrow("w4", "P3", 520, "P1", 580, {
              label: "m4",
              dur: 400,
            });
            await S.arrow("w5", "P1", 600, "P2", 650, {
              label: "m5",
              dur: 400,
            });
          }
        },
      },
      {
        say: "P2 <b>crashes</b>.",
        run: async (S, ui) => {
          const y = S.laneY("P2");
          xmark(S, "crash", 700, y);
          S.line("deadP2", 710, y, 780, y, {
            color: "bad",
            sw: 3,
            dash: "3 5",
            layer: "top",
          });
          await S.pulse(700, y, { color: "bad" });
        },
      },
      {
        ask: (ui) =>
          ui.values.mode === "ind"
            ? {
                q: "P2 restarts from its last checkpoint. How far back will the two processes end up?",
                options: [
                  "One checkpoint each",
                  "Two checkpoints each",
                  "All the way to the start",
                ],
                answer: 2,
                why: 'Every rollback creates a new "received but never sent" message on the other side, so the rollbacks knock each other over like dominoes.',
              }
            : null,
        say: (ui) =>
          ui.values.mode === "ind"
            ? "<b>Domino effect</b>: each rollback leaves a message received but never sent, forcing the other process back one more checkpoint."
            : "Roll everyone back to the coordinated checkpoint. It's consistent by construction: no process recorded a message sent after the REQUEST, because those were queued.",
        run: async (S, ui) => {
          if (ui.values.mode === "ind") {
            const seq = [
              ["m6", 580, 650],
              ["m5", 580, 500],
              ["m4", 420, 500],
              ["m3", 420, 330],
              ["m2", 260, 330],
              ["m1", 260, 120],
            ];
            for (const [m, a, b] of seq) {
              recolor(S, m, "bad");
              S.path("line", `M${a},110 L${b},240`, {
                color: "warn",
                sw: 2,
                dash: "6 4",
                layer: "top",
              });
              await S.wait(650);
              recolor(S, m, "muted");
            }
            S.remove("line");
          } else {
            S.path("rl", "M320,64 L356,196 L356,296", {
              color: "accent",
              sw: 3,
              layer: "top",
            });
            S.text("rlt", 320, 44, "recovery line", {
              mono: true,
              size: 13,
              weight: 600,
              color: "accent",
            });
            await S.wait(500);
          }
        },
      },
      {
        say: (ui) =>
          ui.values.mode === "ind"
            ? "The only consistent state is the <b>start</b>. All the work is lost, and every checkpoint after it was wasted effort."
            : "Only the work after the checkpoint is lost. The price was paid up front: control messages (REQ, ACK, DONE: 3 per participant) and a pause while everyone saved. That's the slide's \"how expensive?\"",
        run: async (S, ui) => {
          if (ui.values.mode === "ind") {
            S.path("rl", "M120,96 L120,254", {
              color: "accent",
              sw: 3,
              layer: "top",
            });
            S.text("rlt", 120, 290, "recovery line = start", {
              mono: true,
              size: 13,
              weight: 600,
              color: "accent",
            });
            S.text("lost", 450, 330, "work lost: everything", {
              mono: true,
              size: 14,
              weight: 600,
              color: "bad",
            });
          } else {
            S.text("lost", 560, 330, "work lost: only after the line", {
              mono: true,
              size: 14,
              weight: 600,
              color: "ok",
            });
            S.text("cost", 240, 330, "cost: 6 control msgs + blocking", {
              mono: true,
              size: 13,
              weight: 600,
              color: "warn",
            });
          }
          await S.wait(200);
        },
      },
    ],
  });

  page();
})();
