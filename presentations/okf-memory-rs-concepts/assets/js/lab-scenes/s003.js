/* Session 003 lab scenes, copied from tcss-558a
 * lectures/.../session-003/visual/src.html (code unchanged; prettier re-indented it). Scene ids get the
 * "s003-" prefix (lab.js deck patch). */
Lab.prefix = "s003-";
(function () {
  "use strict";
  const { scene, page } = Lab;
  const later = (S, ms, fn) => S.wait(ms).then(fn);
  const vt = (v) => "(" + v.join(",") + ")";
  function xmark(S, id, x, y, s = 8) {
    return S.path(
      id,
      `M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${
        y + s
      }`,
      { color: "bad", sw: 3, layer: "top" },
    );
  }
  function ring(S, id, x, y, color = "accent", r = 12) {
    return S.circle(id, x, y, r, {
      fill: "none",
      stroke: color,
      sw: 2.5,
      layer: "top",
    });
  }

  /* 1 ─ physical clock skew */
  const hm = (m) => {
    const h = 10 + Math.floor(m / 60),
      mm = ((m % 60) + 60) % 60;
    return `${h}:${String(mm).padStart(2, "0")}`;
  };
  scene("skew", {
    view: "0 0 800 360",
    label:
      "Two nodes' clocks drawn along real time; a message sent at 10:10 on A is stamped earlier on B when B's clock is behind",
    intro:
      "The vertical grid is real time, which no node can see. Each line is labelled with what that node's own clock reads.",
    controls(ui) {
      ui.seg(
        "off",
        "B's clock is",
        [
          [0, "in sync"],
          [-3, "3 min behind"],
          [-6, "6 min behind"],
        ],
        -6,
      );
    },
    setup(S, ui) {
      const X = (m) => 150 + (m - 8) * 120;
      S.data.X = X;
      for (let m = 8; m <= 12; m++) {
        S.line("g" + m, X(m), 70, X(m), 290, { color: "var(--grid)", sw: 1 });
        S.text("gt" + m, X(m), 312, "real " + hm(m), {
          mono: true,
          size: 11,
          color: "muted",
        });
      }
      S.lane("A", 110, "node A", { x0: 110, x1: 784 });
      S.lane("B", 240, "node B", { x0: 110, x1: 784 });
    },
    steps: [
      {
        say: (ui) =>
          `Each node reads its own clock. A agrees with real time. B ${
            ui.values.off
              ? "runs <b>" + -ui.values.off + " minutes behind</b>"
              : "happens to agree"
          }. Neither node can tell.`,
        run: async (S, ui) => {
          for (let m = 8; m <= 12; m++) {
            S.text("ca" + m, S.data.X(m), 88, hm(m), {
              mono: true,
              size: 12,
              color: "muted",
            });
            S.text("cb" + m, S.data.X(m), 218, hm(m + ui.values.off), {
              mono: true,
              size: 12,
              color: ui.values.off ? "warn" : "muted",
            });
            await S.wait(140);
          }
        },
      },
      {
        say: "A sends a message at <b>10:10</b> on its clock. It takes about a minute to arrive.",
        run: async (S) => {
          const X = S.data.X;
          S.ev("snd", "A", X(10), { label: "send 10:10", size: 12 });
          await S.arrow("m", "A", X(10), "B", X(11), { dur: 1100 });
        },
      },
      {
        ask: (ui) => {
          const r = hm(11 + ui.values.off);
          const opts = ["10:11", "10:08", "10:05"];
          return {
            q: `B's clock is ${
              ui.values.off ? -ui.values.off + " min behind" : "in sync"
            }. What does B stamp on the receive?`,
            options: opts,
            answer: opts.indexOf(r),
            why: `Real time is 10:11, and B reads ${
              -ui.values.off || 0
            } min less: ${r}.`,
          };
        },
        say: (ui) =>
          ui.values.off
            ? `B stamps the receive with its own clock: <b>${hm(
                11 + ui.values.off,
              )}</b>. A central log now shows a message received <b>before it was sent</b>.`
            : "With clocks in sync the log looks fine. Real clocks are never exactly in sync, though; they only agree to milliseconds at best.",
        run: async (S, ui) => {
          const X = S.data.X,
            r = hm(11 + ui.values.off),
            bad = ui.values.off < 0;
          S.ev("rcv", "B", X(11), {
            label: "recv " + r,
            below: true,
            size: 12,
            color: bad ? "bad" : "ok",
          });
          S.rect("log", 470, 6, 314, 40, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: bad ? "bad" : "ok",
          });
          S.text("logt", 627, 26, `log: sent 10:10 → received ${r}`, {
            mono: true,
            size: 13,
            weight: 600,
            color: bad ? "bad" : "ok",
          });
          if (bad) await S.pulse(X(11), 240, { color: "bad" });
        },
      },
      {
        say: (ui) =>
          ui.values.off
            ? `Preview of the fix: treat the readings as counters. B sets its clock to max(10:10, ${hm(
                11 + ui.values.off,
              )}) + 1 = <b>10:11</b>. The order is right now, even though it no longer matches B's wall clock. That is a Lamport clock.`
            : "Preview of the fix: on every receive, B sets its clock to max(own, sent) + 1. Here that changes nothing, because 10:11 is already later than 10:10.",
        run: async (S) => {
          const X = S.data.X;
          S.text(
            "fix",
            X(11) + 6,
            280,
            "Lamport: max(10:10, recv) + 1 = 10:11",
            {
              mono: true,
              size: 12,
              color: "accent",
              weight: 600,
              anchor: "middle",
            },
          );
          S.text("logt", 627, 26, "log: sent 10:10 → received 10:11", {
            mono: true,
            size: 13,
            weight: 600,
            color: "accent",
          });
          S.rect("log", 470, 6, 314, 40, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: "accent",
          });
          await S.wait(200);
        },
      },
    ],
  });

  /* 2 ─ make and clock skew */
  scene("make", {
    view: "0 0 800 330",
    label:
      "Compiler and editor machines with clocks two ticks apart; an edit made after compiling gets an older timestamp so make skips it",
    intro:
      "Same moment in real time, different readings: the compiler machine says 2144 when the editor machine says 2142.",
    setup(S) {
      S.lane("C", 110, "compiler", { x0: 120, x1: 784 });
      S.lane("E", 230, "editor", { x0: 120, x1: 784 });
      [0, 1, 2, 3].forEach((k) => {
        const x = 200 + k * 160;
        S.line("g" + k, x, 80, x, 260, { color: "var(--grid)", sw: 1 });
        S.text("tc" + k, x, 90, String(2144 + k), {
          mono: true,
          size: 12,
          color: "muted",
        });
        S.text("te" + k, x, 210, String(2142 + k), {
          mono: true,
          size: 12,
          color: "warn",
        });
      });
      S.text("rt", 460, 290, "real time →", {
        mono: true,
        size: 11,
        color: "muted",
      });
    },
    steps: [
      {
        say: "The compiler machine builds <code>output.o</code>. Its clock reads <b>2144</b>.",
        run: async (S) => {
          S.ev("o", "C", 210, {
            label: "output.o @ 2144",
            below: true,
            color: "ok",
            size: 12,
          });
          await S.pulse(210, 110, { color: "ok" });
        },
      },
      {
        say: "Shortly <i>afterwards</i> in real time, you edit <code>output.c</code> on the editor machine. Its clock is behind, so the file gets <b>2143</b>.",
        run: async (S) => {
          S.ev("c", "E", 370, {
            label: "output.c @ 2143",
            below: true,
            color: "warn",
            size: 12,
          });
          await S.pulse(370, 230, { color: "warn" });
        },
      },
      {
        ask: {
          q: "make compares output.c (2143) with output.o (2144). Does it recompile?",
          options: [
            "Yes, the source changed",
            "No, it thinks the binary is newer",
          ],
          answer: 1,
          why: 'make only compares timestamps. 2143 &lt; 2144 looks like "source older than binary", so your edit is silently ignored.',
        },
        say: "<code>make</code> sees 2143 &lt; 2144 and skips the recompile, so your change never gets built. All <code>make</code> needed was the right <b>order</b> of the two events, not the absolute time.",
        run: async (S) => {
          S.rect("mk", 470, 260, 314, 46, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: "bad",
          });
          S.text("mkt", 627, 283, "make: 'output.o' is up to date ✗", {
            mono: true,
            size: 13,
            weight: 600,
            color: "bad",
          });
          S.path("ord", "M210,128 C 260,190 320,200 362,216", {
            color: "warn",
            dash: "4 4",
            arrow: true,
          });
          S.text("ordt", 300, 160, "really happened first", {
            mono: true,
            size: 11,
            color: "warn",
          });
          await S.wait(200);
        },
      },
    ],
  });

  /* 3 ─ NTP */
  scene("ntp", {
    view: "0 0 800 360",
    label:
      "NTP exchange: client A records T1 and T4, server B records T2 and T3; offset and delay are computed from them",
    intro:
      "Each side stamps with its own clock. One-way network delay is 2 time units each way.",
    controls(ui) {
      ui.range(
        "th",
        "B is ahead of A by",
        -12,
        12,
        1,
        8,
        (v) => (v > 0 ? "+" : "") + v,
      );
    },
    setup(S, ui) {
      S.lane("A", 100, "A (client)", { x0: 140, x1: 784 });
      S.lane("B", 230, "B (server)", { x0: 140, x1: 784 });
      const th = ui.values.th;
      S.data.T = { T1: 100, T2: 102 + th, T3: 104 + th, T4: 106 };
    },
    steps: [
      {
        say: "A sends a request and records <b>T1</b> on its own clock.",
        run: async (S) => {
          const T = S.data.T;
          S.ev("t1", "A", 180, { label: "T1 = " + T.T1 });
          await S.arrow("q", "A", 180, "B", 330, { label: "request" });
        },
      },
      {
        say: (ui) =>
          `B stamps the arrival <b>T2</b> and the reply <b>T3</b> on <i>its</i> clock, which is ${
            ui.values.th >= 0
              ? ui.values.th + " ahead"
              : -ui.values.th + " behind"
          }.`,
        run: async (S) => {
          const T = S.data.T;
          S.ev("t2", "B", 330, { label: "T2 = " + T.T2, below: true });
          await S.wait(300);
          S.ev("t3", "B", 420, { label: "T3 = " + T.T3, below: true });
          await S.arrow("r", "B", 420, "A", 570, {
            label: "reply (T2, T3)",
            color: "ok",
          });
        },
      },
      {
        say: "A records <b>T4</b> when the reply arrives. Now it has all four numbers.",
        run: async (S) => {
          const T = S.data.T;
          S.ev("t4", "A", 570, { label: "T4 = " + T.T4 });
          await S.pulse(570, 100);
        },
      },
      {
        ask: (ui) => {
          const th = ui.values.th;
          return {
            q: `A computes θ = ${th}. What should A do?`,
            options:
              th === 0
                ? [
                    "Nothing, the clocks agree",
                    "Set its clock back",
                    "Speed up",
                  ]
                : th > 0
                  ? [
                      "Jump straight back in time",
                      "Advance gradually until it gains " + th,
                      "Ignore it",
                    ]
                  : [
                      "Set its clock back " + -th + " at once",
                      "Slow down gradually until it loses " + -th,
                      "Ignore it",
                    ],
            answer: th === 0 ? 0 : 1,
            why: '"Time is not allowed to run backward." NTP adjusts gradually, e.g. adding 9 ms per 10 ms tick, rather than jumping.',
          };
        },
        say: (ui) =>
          `θ = ((T2 − T1) + (T3 − T4)) / 2 = <b>${ui.values.th}</b>, exactly B's real offset. δ = ((T4 − T1) − (T3 − T2)) / 2 = <b>2</b>. The estimate is exact here only because the delay is symmetric.`,
        run: async (S, ui) => {
          const T = S.data.T,
            th = ui.values.th;
          S.rect("calc", 140, 282, 644, 62, {
            rx: 10,
            fill: "var(--surface-2)",
            stroke: "accent",
          });
          S.text(
            "c1",
            160,
            302,
            `θ = ((${T.T2} − ${T.T1}) + (${T.T3} − ${T.T4})) / 2 = ${th}`,
            {
              mono: true,
              size: 13,
              anchor: "start",
              weight: 600,
              color: "accent",
            },
          );
          S.text(
            "c2",
            160,
            326,
            `δ = ((${T.T4} − ${T.T1}) − (${T.T3} − ${T.T2})) / 2 = 2`,
            { mono: true, size: 13, anchor: "start", color: "ink" },
          );
          await S.wait(200);
        },
      },
    ],
  });

  /* 4 ─ happens-before */
  scene("hb", {
    view: "0 0 800 380",
    label:
      "Three processes with events a, b, c, e and d; arrows show local order, a message, and transitivity, while d stays concurrent",
    intro:
      "Three processes and five events. Which pairs are ordered, and which are concurrent?",
    setup(S) {
      S.lane("P1", 90, "P1");
      S.lane("P2", 200, "P2");
      S.lane("P3", 310, "P3");
      S.ev("a", "P1", 160, { label: "a" });
      S.ev("b", "P1", 320, { label: "b (send)" });
      S.ev("c", "P2", 440, { label: "c (recv)", below: true });
      S.ev("e", "P2", 600, { label: "e", below: true });
      S.ev("d", "P3", 220, { label: "d", below: true });
    },
    steps: [
      {
        say: "<b>Local order</b>: a and b happen on the same process, a first. So <b>a → b</b>.",
        run: async (S) => {
          ring(S, "ra", 160, 90);
          ring(S, "rb", 320, 90);
          await S.tween(500, () => {});
          S.path("l1", "M168,72 Q240,40 312,72", {
            color: "accent",
            arrow: true,
            sw: 2,
          });
          S.text("l1t", 240, 44, "a → b", {
            mono: true,
            size: 13,
            color: "accent",
            weight: 600,
          });
        },
      },
      {
        say: "<b>Message</b>: b sends a message that c receives. So <b>b → c</b>.",
        run: async (S) => {
          S.remove("ra");
          await S.arrow("m", "P1", 320, "P2", 440, {
            label: "b → c",
            dx: -20,
          });
          ring(S, "rc", 440, 200);
        },
      },
      {
        say: "<b>Transitivity</b>: a → b and b → c, so <b>a → c</b>. And c → e locally, so a → e too.",
        run: async (S) => {
          S.remove("rb");
          ring(S, "ra", 160, 90);
          ring(S, "re", 600, 200);
          S.path("tr", "M160,104 C 200,250 380,240 430,214", {
            color: "ok",
            dash: "5 4",
            arrow: true,
            sw: 2,
          });
          S.text("trt", 250, 230, "a → c → e", {
            mono: true,
            size: 13,
            color: "ok",
            weight: 600,
          });
          await S.pulse(600, 200, { color: "ok" });
        },
      },
      {
        ask: {
          q: "Event d on P3 is drawn to the left of b. Is d → b?",
          options: [
            "Yes, d is earlier",
            "No, b → d",
            "Neither: they're concurrent",
          ],
          answer: 2,
          why: "No chain of local steps and messages connects d with b, c or e. Where an event is drawn says nothing about order.",
        },
        say: 'd has no message path to or from P1 or P2. So d is <b>concurrent</b> with a, b, c and e (written d ∥ b). Concurrent means "can\'t tell which came first", not "at the same moment".',
        run: async (S) => {
          ["ra", "rc", "re"].forEach((r) => S.remove(r));
          ring(S, "rd", 220, 310, "warn");
          S.text("dt", 220, 270, "d ∥ a, b, c, e", {
            mono: true,
            size: 13,
            color: "warn",
            weight: 600,
          });
          await S.pulse(220, 310, { color: "warn" });
        },
      },
    ],
  });

  /* 5 ─ Lamport clock rules on lamport-clock.png */
  function lc(S, lane, v) {
    S.text("C" + lane, 742, S.laneY(lane), "C = " + v, {
      mono: true,
      size: 14,
      weight: 600,
      color: "accent",
      anchor: "start",
    });
  }
  scene("lamport", {
    view: "0 0 800 380",
    label:
      "Three sites incrementing Lamport counters and applying max plus one on each receive",
    intro:
      "Three sites, all counters at 0. Every event first adds 1; every receive takes max(C, t) + 1.",
    setup(S) {
      ["S1", "S2", "S3"].forEach((l, i) => {
        S.lane(l, 90 + i * 110, "Site " + (i + 1), { x0: 90, x1: 690 });
        lc(S, l, 0);
      });
      S.text("rule", 400, 24, "", {
        mono: true,
        size: 14,
        weight: 600,
        color: "ink",
      });
    },
    steps: [
      {
        say: "Each site has one local event. <b>Before any event, C = C + 1</b>: every counter goes from 0 to 1.",
        run: async (S) => {
          S.text("rule", 400, 24, "rule: before each event, C = C + 1", {
            mono: true,
            size: 14,
            weight: 600,
          });
          S.ev("e11", "S1", 140, { label: "1" });
          S.ev("e21", "S2", 140, { label: "1" });
          S.ev("e31", "S3", 140, { label: "1" });
          S.text("a", 140, 334, "a", {
            mono: true,
            size: 13,
            color: "warn",
            weight: 600,
          });
          ["S1", "S2", "S3"].forEach((l) => lc(S, l, 1));
          await S.wait(300);
        },
      },
      {
        say: "Site 1 has a local event x (C = 2). Site 2's next event is a <b>send</b>: C becomes 2, and the message carries t = 2. There's no second increment for the send.",
        run: async (S) => {
          S.text(
            "rule",
            400,
            24,
            "rule: send(m, C), the send itself was the event",
            { mono: true, size: 14, weight: 600 },
          );
          S.ev("e12", "S1", 230, { label: "2" });
          S.text("x", 230, 112, "x", {
            mono: true,
            size: 13,
            color: "warn",
            weight: 600,
          });
          lc(S, "S1", 2);
          S.ev("e22", "S2", 210, { label: "2" });
          lc(S, "S2", 2);
          await S.arrow("m1", "S2", 210, "S3", 320, {
            label: "t = 2",
            dx: -22,
          });
        },
      },
      {
        ask: {
          q: "Site 3 is at C = 1 and receives a message stamped t = 2. What is C after the receive?",
          options: ["2", "3", "4"],
          answer: 1,
          why: "max(1, 2) + 1 = 3.",
        },
        say: "<b>Receive</b>: C = max(C, t) + 1 = max(1, 2) + 1 = <b>3</b>.",
        run: async (S) => {
          S.text(
            "rule",
            400,
            24,
            "rule: on receive (m, t), C = max(C, t) + 1",
            { mono: true, size: 14, weight: 600, color: "accent" },
          );
          S.ev("e33", "S3", 320, { label: "3", color: "accent" });
          lc(S, "S3", 3);
          await S.pulse(320, 310);
        },
      },
      {
        say: "Site 3 sends at C = 4. Site 1 is at 2, so it jumps: max(2, 4) + 1 = <b>5</b>.",
        run: async (S) => {
          S.ev("e34", "S3", 370, { label: "4" });
          lc(S, "S3", 4);
          await S.arrow("m2", "S3", 370, "S1", 400, {
            label: "t = 4",
            dx: 26,
          });
          S.ev("e15", "S1", 400, { label: "5", color: "accent" });
          lc(S, "S1", 5);
          await S.pulse(400, 90);
        },
      },
      {
        say: "Site 1 sends at 6. Site 2 is still at 2: max(2, 6) + 1 = <b>7</b>, event b. Meanwhile Site 3 ticks on to 5 (event y), 6, 7, and Site 1 to 7.",
        run: async (S) => {
          S.ev("e16", "S1", 470, { label: "6" });
          lc(S, "S1", 6);
          await S.all([
            S.arrow("m3", "S1", 470, "S2", 530, { label: "t = 6", dx: 26 }),
            (async () => {
              for (const [x, v] of [
                [450, 5],
                [530, 6],
                [600, 7],
              ]) {
                await S.wait(250);
                S.ev("e3" + v, "S3", x, { label: String(v) });
                lc(S, "S3", v);
              }
            })(),
          ]);
          S.ev("e27", "S2", 530, { label: "7", color: "accent" });
          lc(S, "S2", 7);
          S.text("b", 530, 222, "b", {
            mono: true,
            size: 13,
            color: "warn",
            weight: 600,
          });
          S.text("y", 450, 334, "y", {
            mono: true,
            size: 13,
            color: "warn",
            weight: 600,
          });
          S.ev("e17", "S1", 600, { label: "7" });
          lc(S, "S1", 7);
        },
      },
      {
        ask: {
          q: "C(a) = 1 and C(x) = 2. Can you conclude a → x?",
          options: ["Yes, 1 &lt; 2", "No"],
          answer: 1,
          why: "a reaches Site 1 only through the message received at 5, which is after x. a and x are concurrent, yet their counters are ordered.",
        },
        say: "The guarantee runs one way only: a → b ⇒ C(a) &lt; C(b). Here C(a) &lt; C(x) and C(y) &lt; C(b), but both pairs are <b>concurrent</b>. Three unrelated events also share C = 7; ties are broken with ⟨C, process id⟩.",
        run: async (S) => {
          S.text("rule", 400, 24, "C(a) < C(b) does NOT imply a → b", {
            mono: true,
            size: 14,
            weight: 600,
            color: "bad",
          });
          ring(S, "ra", 140, 310, "warn");
          ring(S, "rx", 230, 90, "warn");
          ring(S, "ry", 450, 310, "warn");
          ring(S, "rb", 530, 200, "warn");
          await S.pulse(140, 310, { color: "warn" });
        },
      },
    ],
  });

  /* 6 ─ Figure 5.7 */
  const RATE = { P1: 6, P2: 8, P3: 10 };
  const TX = (k) => 110 + k * 62;
  scene("fig57", {
    view: "0 0 800 360",
    label:
      "Figure 5.7: three processes with clocks ticking at 6, 8 and 10; messages m3 and m4 arrive at impossible times and are corrected by Lamport's rule",
    intro:
      "Each dot is one clock tick. P1 counts by 6, P2 by 8, P3 by 10, so the clocks disagree from the start.",
    controls(ui) {
      ui.seg(
        "mode",
        "panel",
        [
          ["a", "(a) raw clocks"],
          ["b", "(b) Lamport-corrected"],
        ],
        "b",
      );
    },
    setup(S) {
      ["P1", "P2", "P3"].forEach((p, i) => {
        S.lane(p, 90 + i * 110, p, { x0: 70, x1: 790 });
        for (let k = 0; k <= 10; k++)
          S.ev(`${p}t${k}`, p, TX(k), {
            label: String(k * RATE[p]),
            r: 3,
            color: "muted",
            labelColor: "muted",
            size: 11,
          });
      });
    },
    steps: [
      {
        say: "m1 leaves P1 at 6 and arrives when P2 reads 16. m2 leaves P2 at 24 and arrives when P3 reads 40. Both are <b>plausible</b>: the receive is later than the send.",
        run: async (S) => {
          await S.arrow("m1", "P1", TX(1), "P2", TX(2), {
            label: "m1",
            dx: -14,
          });
          S.ev("P2t2", "P2", TX(2), {
            label: "16 ✓",
            r: 4,
            color: "ok",
            size: 11,
          });
          await S.arrow("m2", "P2", TX(3), "P3", TX(4), {
            label: "m2",
            dx: -14,
          });
          S.ev("P3t4", "P3", TX(4), {
            label: "40 ✓",
            r: 4,
            color: "ok",
            size: 11,
          });
        },
      },
      {
        ask: (ui) =>
          ui.values.mode === "b"
            ? {
                q: "m3 left P3 at 60. P2's clock reads 56 when it arrives. What does Lamport's rule set P2 to?",
                options: ["57", "60", "61"],
                answer: 2,
                why: "max(56, 60) + 1 = 61. P2 then keeps its own +8 rate: 69, 77, 85.",
              }
            : null,
        say: (ui) =>
          ui.values.mode === "a"
            ? "m3 leaves P3 at <b>60</b> and arrives when P2 reads <b>56</b>: received before it was sent. This is the 10:10 → 10:05 problem again."
            : "P2 <b>fast-forwards</b>: max(56, 60) + 1 = <b>61</b>, then keeps ticking by 8: 69, 77, 85.",
        run: async (S, ui) => {
          await S.arrow("m3", "P3", TX(6), "P2", TX(7), {
            label: "m3 (t = 60)",
            dx: 34,
          });
          if (ui.values.mode === "a") {
            S.ev("P2t7", "P2", TX(7), {
              label: "56 ✗",
              r: 5,
              color: "bad",
              size: 12,
            });
            await S.pulse(TX(7), 200, { color: "bad" });
          } else {
            [61, 69, 77, 85].forEach((v, j) =>
              S.ev("P2t" + (7 + j), "P2", TX(7 + j), {
                label: String(v),
                r: j ? 3 : 5,
                color: "accent",
                size: j ? 11 : 12,
              }),
            );
            S.text("adj2", TX(8), 236, "P2 adjusts its clock", {
              mono: true,
              size: 11,
              color: "accent",
            });
            await S.pulse(TX(7), 200);
          }
        },
      },
      {
        say: (ui) =>
          ui.values.mode === "a"
            ? "m4 leaves P2 at <b>64</b> and arrives when P1 reads <b>54</b>. Impossible again."
            : "m4 now leaves P2 at <b>69</b>. P1 reads 54, so it fast-forwards: max(54, 69) + 1 = <b>70</b>, then 76.",
        run: async (S, ui) => {
          const b = ui.values.mode === "b";
          await S.arrow("m4", "P2", TX(8), "P1", TX(9), {
            label: `m4 (t = ${b ? 69 : 64})`,
            dx: -40,
          });
          if (!b) {
            S.ev("P1t9", "P1", TX(9), {
              label: "54 ✗",
              r: 5,
              color: "bad",
              size: 12,
            });
            await S.pulse(TX(9), 90, { color: "bad" });
          } else {
            S.ev("P1t9", "P1", TX(9), {
              label: "70",
              r: 5,
              color: "accent",
              size: 12,
            });
            S.ev("P1t10", "P1", TX(10), {
              label: "76",
              r: 3,
              color: "accent",
              size: 11,
            });
            S.text("adj1", TX(9), 126, "P1 adjusts its clock", {
              mono: true,
              size: 11,
              color: "accent",
            });
            await S.pulse(TX(9), 90);
          }
        },
      },
    ],
  });

  /* 7 ─ vector clocks, Figure 5.12 */
  const OPS = {
    a: [
      ["P2", "send", "m1"],
      ["P1", "recv", "m1"],
      ["P1", "send", "m2"],
      ["P1", "local"],
      ["P1", "send", "m3"],
      ["P3", "recv", "m2"],
      ["P2", "recv", "m3"],
      ["P2", "send", "m4"],
      ["P3", "recv", "m4"],
    ],
    b: [
      ["P2", "send", "m1"],
      ["P1", "recv", "m1"],
      ["P1", "send", "m3"],
      ["P1", "local"],
      ["P1", "send", "m2"],
      ["P2", "recv", "m3"],
      ["P2", "send", "m4"],
      ["P3", "recv", "m4"],
      ["P3", "recv", "m2"],
    ],
  };
  function trace(mode) {
    const vc = { P1: [0, 0, 0], P2: [0, 0, 0], P3: [0, 0, 0] },
      ix = { P1: 0, P2: 1, P3: 2 },
      ts = {},
      sentX = {};
    return OPS[mode].map(([p, kind, m], i) => {
      const before = vc[p].slice(),
        x = 130 + i * 68;
      let merged = null;
      if (kind === "recv") {
        merged = vc[p].map((v, k) => Math.max(v, ts[m][k]));
        vc[p] = merged.slice();
      }
      vc[p][ix[p]] += 1;
      if (kind === "send") {
        ts[m] = vc[p].slice();
        sentX[m] = x;
      }
      return {
        p,
        kind,
        m,
        x,
        before,
        merged,
        after: vc[p].slice(),
        ts: m ? ts[m] : null,
        sx: m ? sentX[m] : null,
      };
    });
  }
  const vcSay = (o) =>
    o.kind === "local"
      ? `${o.p} local event: own entry +1 → <b>${vt(o.after)}</b>.`
      : o.kind === "send"
        ? `${o.p} sends ${o.m}: own entry +1 → <b>${vt(
            o.after,
          )}</b>, and the whole vector rides along as ts(${o.m}).`
        : `${o.p} receives ${o.m} with ts ${vt(o.ts)}. Entry-wise max with ${vt(
            o.before,
          )} gives ${vt(o.merged)}, then own entry +1 → <b>${vt(o.after)}</b>.`;
  scene("vector", {
    view: "0 0 800 400",
    label:
      "Figure 5.12: three processes updating vector timestamps on local events, sends and receives, then comparing ts(m2) with ts(m4)",
    intro: "All vectors start at (0,0,0). Entries are (P1, P2, P3).",
    controls(ui) {
      ui.seg(
        "mode",
        "figure",
        [
          ["a", "5.12 (a)"],
          ["b", "5.12 (b)"],
        ],
        "a",
      );
    },
    setup(S, ui) {
      ["P1", "P2", "P3"].forEach((p, i) =>
        S.lane(p, 90 + i * 110, p, { x0: 70, x1: 790 }),
      );
      S.data.tr = trace(ui.values.mode);
    },
    steps: [
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({
        say: (ui) => vcSay(trace(ui.values.mode)[i]),
        ask:
          i === 8
            ? (ui) => {
                const o = trace(ui.values.mode)[8];
                const wrongA = vt(o.merged),
                  wrongB = vt(o.before.map((v, k) => v + o.ts[k]));
                return {
                  q: `${o.p} holds ${vt(o.before)} and receives ts = ${vt(
                    o.ts,
                  )}. New vector?`,
                  options: [wrongA, vt(o.after), wrongB],
                  answer: 1,
                  why: `Entry-wise max gives ${wrongA}; then increment ${
                    o.p
                  }'s own entry: ${vt(o.after)}.`,
                };
              }
            : null,
        run: async (S) => {
          const o = S.data.tr[i],
            above = o.p !== "P3";
          if (o.kind === "recv")
            await S.arrow(
              "ar" + o.m,
              { P1: "P1", P2: "P2", P3: "P3" }[OPS_FROM(S, o.m)],
              o.sx,
              o.p,
              o.x,
              Math.abs(S.laneY(o.p) - S.laneY(OPS_FROM(S, o.m))) > 150
                ? { label: o.m, dx: -28, dy: -46, dur: 700 }
                : { label: o.m, dx: -10, dur: 700 },
            );
          S.ev("v" + i, o.p, o.x, {
            label: vt(o.after),
            below: !above,
            size: 12,
            color:
              o.kind === "recv" ? "accent" : o.kind === "send" ? "msg" : "ink",
          });
          await S.pulse(o.x, S.laneY(o.p), { r: 14 });
        },
      })),
      {
        ask: (ui) => ({
          q:
            ui.values.mode === "a"
              ? "ts(m2) = (2,1,0), ts(m4) = (4,3,0). How are they related?"
              : "ts(m2) = (4,1,0), ts(m4) = (2,3,0). How are they related?",
          options: [
            "m2 may causally precede m4",
            "m4 may causally precede m2",
            "Concurrent: they may conflict",
          ],
          answer: ui.values.mode === "a" ? 0 : 2,
          why:
            ui.values.mode === "a"
              ? "Every entry of (2,1,0) is ≤ the matching entry of (4,3,0), and some are smaller."
              : "4 &gt; 2 in the first entry but 1 &lt; 3 in the second. Neither is ≤ the other everywhere.",
        }),
        say: (ui) =>
          ui.values.mode === "a"
            ? "(2,1,0) &lt; (4,3,0) entry by entry, so <b>m2 may causally precede m4</b>. P3 ends at (4,3,2)."
            : "(4,1,0) vs (2,3,0) is <b>incomparable</b>, so m2 and m4 <b>may conflict</b>. P3 still ends at (4,3,2), but it now knows the two are concurrent.",
        run: async (S, ui) => {
          const tr = S.data.tr,
            m2 = tr.find((o) => o.kind === "send" && o.m === "m2"),
            m4 = tr.find((o) => o.kind === "send" && o.m === "m4");
          ring(S, "r2", m2.x, S.laneY(m2.p), "accent", 14);
          ring(S, "r4", m4.x, S.laneY(m4.p), "accent", 14);
          const a = ui.values.mode === "a";
          S.text(
            "cmp",
            400,
            380,
            `ts(m2) ${vt(m2.after)} ${a ? "<" : "∥"} ts(m4) ${vt(m4.after)}: ${
              a ? "m2 may causally precede m4" : "concurrent, may conflict"
            }`,
            { mono: true, size: 14, weight: 600, color: a ? "ok" : "warn" },
          );
          await S.wait(200);
        },
      },
    ],
  });
  function OPS_FROM(S, m) {
    const o = S.data.tr.find((t) => t.kind === "send" && t.m === m);
    return o.p;
  }

  /* 8 ─ comparing vector timestamps */
  const PAIRS = {
    p1: [
      [2, 1, 0],
      [4, 3, 0],
    ],
    p2: [
      [4, 1, 0],
      [2, 3, 0],
    ],
    p3: [
      [4, 3, 2],
      [2, 1, 1],
    ],
    p4: [
      [2, 1, 1],
      [4, 3, 0],
    ],
  };
  const rel = (a, b) => {
    const le = a.every((v, k) => v <= b[k]) && a.some((v, k) => v < b[k]);
    const ge = b.every((v, k) => v <= a[k]) && b.some((v, k) => v < a[k]);
    return le ? 0 : ge ? 1 : 2;
  };
  scene("compare", {
    view: "0 0 800 340",
    label:
      "Two vector timestamps compared entry by entry, each comparison coloured, ending in a verdict",
    intro: "Pick a pair, then compare one entry at a time.",
    controls(ui) {
      ui.seg(
        "pair",
        "pair",
        [
          ["p1", "(2,1,0) · (4,3,0)"],
          ["p2", "(4,1,0) · (2,3,0)"],
          ["p3", "(4,3,2) · (2,1,1)"],
          ["p4", "(2,1,1) · (4,3,0)"],
        ],
        "p1",
      );
    },
    setup(S, ui) {
      const [a, b] = PAIRS[ui.values.pair];
      S.text("la", 190, 90, "a", { mono: true, size: 18, weight: 600 });
      S.text("lb", 190, 230, "b", { mono: true, size: 18, weight: 600 });
      ["P1", "P2", "P3"].forEach((p, k) => {
        const x = 300 + k * 120;
        S.text("h" + k, x, 40, p, { mono: true, size: 12, color: "muted" });
        S.rect("ba" + k, x - 34, 66, 68, 48, {
          rx: 8,
          fill: "var(--surface-2)",
        });
        S.text("ta" + k, x, 90, String(a[k]), {
          mono: true,
          size: 20,
          weight: 600,
        });
        S.rect("bb" + k, x - 34, 206, 68, 48, {
          rx: 8,
          fill: "var(--surface-2)",
        });
        S.text("tb" + k, x, 230, String(b[k]), {
          mono: true,
          size: 20,
          weight: 600,
        });
      });
    },
    steps: [
      ...[0, 1, 2].map((k) => ({
        say: (ui) => {
          const [a, b] = PAIRS[ui.values.pair];
          return `Entry ${k + 1} (${["P1", "P2", "P3"][k]}): ${a[k]} ${
            a[k] < b[k] ? "&lt;" : a[k] > b[k] ? "&gt;" : "="
          } ${b[k]}.`;
        },
        run: async (S, ui) => {
          const [a, b] = PAIRS[ui.values.pair],
            x = 300 + k * 120,
            c = a[k] < b[k] ? "ok" : a[k] > b[k] ? "bad" : "muted";
          S.text(
            "op" + k,
            x,
            160,
            a[k] < b[k] ? "≤" : a[k] > b[k] ? "≥" : "=",
            { size: 34, weight: 600, color: c },
          );
          S.rect("ba" + k, x - 34, 66, 68, 48, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: c,
            sw: 2,
          });
          S.rect("bb" + k, x - 34, 206, 68, 48, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: c,
            sw: 2,
          });
          await S.pulse(x, 160, { color: c, r: 20 });
        },
      })),
      {
        ask: (ui) => {
          const [a, b] = PAIRS[ui.values.pair];
          return {
            q: `So how do a = ${vt(a)} and b = ${vt(b)} relate?`,
            options: [
              "a &lt; b: a may causally precede b",
              "b &lt; a: b may causally precede a",
              "Concurrent: may conflict",
            ],
            answer: rel(a, b),
            why: "Green ≤ marks favour a &lt; b, red ≥ marks favour b &lt; a. Mixed colours mean neither holds.",
          };
        },
        say: (ui) =>
          [
            "<b>a &lt; b</b>: every entry ≤ and at least one strictly smaller. a may causally precede b.",
            "<b>b &lt; a</b>: b may causally precede a.",
            "<b>Incomparable</b>: some entries go each way, so the events are concurrent and may conflict. The clock can't break the tie; often it doesn't need to.",
          ][rel(...PAIRS[ui.values.pair])],
        run: async (S, ui) => {
          const r = rel(...PAIRS[ui.values.pair]);
          S.text(
            "verdict",
            420,
            310,
            [
              "a < b  ·  a may causally precede b",
              "b < a  ·  b may causally precede a",
              "a ∥ b  ·  concurrent, may conflict",
            ][r],
            {
              mono: true,
              size: 16,
              weight: 600,
              color: r === 2 ? "warn" : "ok",
            },
          );
          await S.wait(200);
        },
      },
    ],
  });

  /* 9 ─ totally ordered multicast */
  const money = (v) =>
    "$" +
    v.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
  scene("tom", {
    label:
      "Two bank replicas receive a deposit and an interest update in different orders and diverge, unless messages are delivered in total order",
    intro:
      "Both replicas start at $1,000. Customer at SF: +$100. Employee at NY: +1% interest. They happen at the same time.",
    controls(ui) {
      ui.seg(
        "mode",
        "delivery",
        [
          ["none", "as messages arrive"],
          ["total", "totally ordered"],
        ],
        "none",
      );
    },
    setup(S) {
      S.node("SF", 220, 210, {
        shape: "box",
        w: 120,
        h: 56,
        label: "San Francisco",
        size: 13,
      });
      S.node("NY", 580, 210, {
        shape: "box",
        w: 120,
        h: 56,
        label: "New York",
        size: 13,
      });
      S.link("SF", "NY");
      S.text("bSF", 220, 280, "$1,000", {
        mono: true,
        size: 22,
        weight: 600,
      });
      S.text("bNY", 580, 280, "$1,000", {
        mono: true,
        size: 22,
        weight: 600,
      });
      S.text("uSF", 220, 120, "deposit +$100  ⟨5, SF⟩", {
        mono: true,
        size: 12,
        color: "msg",
      });
      S.text("uNY", 580, 120, "interest +1%  ⟨5, NY⟩", {
        mono: true,
        size: 12,
        color: "msg",
      });
    },
    steps: [
      {
        say: "Each update is multicast to both replicas, the sender included, stamped with its Lamport time. Here both stamps are 5, so the tie breaks on process id: SF before NY.",
        run: async (S) => {
          await S.all([
            S.msg("SF", "NY", { label: "+$100", arc: -40 }),
            S.msg("NY", "SF", { label: "+1%", arc: -40 }),
          ]);
        },
      },
      {
        ask: (ui) =>
          ui.values.mode === "none"
            ? {
                q: "Each replica applies its own update first, then the other one. Do the balances end up equal?",
                options: ["Yes", "No"],
                answer: 1,
                why: "SF: (1000 + 100) × 1.01 = 1,111. NY: 1000 × 1.01 + 100 = 1,110.",
              }
            : {
                q: "Both replicas deliver in timestamp order: ⟨5, SF⟩ first, then ⟨5, NY⟩. Final balance?",
                options: [
                  "$1,111 at both",
                  "$1,110 at both",
                  "Different at each",
                ],
                answer: 0,
                why: "Same operations in the same order: (1000 + 100) × 1.01 = 1,111 everywhere.",
              },
        say: (ui) =>
          ui.values.mode === "none"
            ? "Without ordering, each replica applies whatever it sees first. Its own update arrives first, so the replicas apply the two updates in <b>opposite orders</b>."
            : "With total order, each replica queues both updates by timestamp and acknowledges them to everyone. Each delivers only the queue head, and only once everyone has acknowledged it.",
        run: async (S, ui) => {
          const tween = (id, x, from, to) =>
            S.tween(900, (t) =>
              S.text(id, x, 280, money(from + (to - from) * t), {
                mono: true,
                size: 22,
                weight: 600,
              }),
            );
          if (ui.values.mode === "none") {
            S.text("oSF", 220, 320, "+$100, then +1%", {
              mono: true,
              size: 12,
              color: "muted",
            });
            S.text("oNY", 580, 320, "+1%, then +$100", {
              mono: true,
              size: 12,
              color: "muted",
            });
            await S.all([
              tween("bSF", 220, 1000, 1100),
              tween("bNY", 580, 1000, 1010),
            ]);
            await S.all([
              tween("bSF", 220, 1100, 1111),
              tween("bNY", 580, 1010, 1110),
            ]);
          } else {
            S.text("qSF", 220, 160, "queue: ⟨5,SF⟩ ⟨5,NY⟩", {
              mono: true,
              size: 12,
              color: "accent",
            });
            S.text("qNY", 580, 160, "queue: ⟨5,SF⟩ ⟨5,NY⟩", {
              mono: true,
              size: 12,
              color: "accent",
            });
            await S.all([
              S.msg("SF", "NY", {
                label: "ACK",
                color: "accent",
                arc: 40,
                dur: 600,
              }),
              S.msg("NY", "SF", {
                label: "ACK",
                color: "accent",
                arc: 40,
                dur: 600,
              }),
            ]);
            S.text("oSF", 220, 320, "+$100, then +1%", {
              mono: true,
              size: 12,
              color: "muted",
            });
            S.text("oNY", 580, 320, "+$100, then +1%", {
              mono: true,
              size: 12,
              color: "muted",
            });
            await S.all([
              tween("bSF", 220, 1000, 1100),
              tween("bNY", 580, 1000, 1100),
            ]);
            await S.all([
              tween("bSF", 220, 1100, 1111),
              tween("bNY", 580, 1100, 1111),
            ]);
          }
        },
      },
      {
        say: (ui) =>
          ui.values.mode === "none"
            ? "The replicas <b>disagree</b>: $1,111 vs. $1,110. Neither is wrong on its own; together they are inconsistent."
            : "Both replicas hold <b>$1,111</b>. Same operations in the same order give the same state: state machine replication.",
        run: async (S, ui) => {
          const ok = ui.values.mode === "total";
          S.setNode("SF", { state: ok ? "ok" : "bad" });
          S.setNode("NY", { state: ok ? "ok" : "bad" });
          S.text(
            "res",
            400,
            370,
            ok
              ? "consistent: $1,111 = $1,111"
              : "inconsistent: $1,111 ≠ $1,110",
            { mono: true, size: 16, weight: 600, color: ok ? "ok" : "bad" },
          );
          await S.pulse(400, 210, { color: ok ? "ok" : "bad", r: 40 });
        },
      },
    ],
  });

  /* 10 ─ mutual exclusion */
  const TOKEN = [0, 1, 2, 3].map((i) => {
    const a = ((-90 + i * 90) * Math.PI) / 180;
    return [400 + 140 * Math.cos(a), 215 + 140 * Math.sin(a)];
  });
  scene("mutex", {
    label:
      "Mutual exclusion with a central coordinator, with Ricart–Agrawala timestamps, and with a circulating token",
    intro:
      "Pick an algorithm, then step through: request, contention, release.",
    controls(ui) {
      ui.seg(
        "alg",
        "algorithm",
        [
          ["cent", "centralized"],
          ["ra", "Ricart–Agrawala"],
          ["tok", "token ring"],
        ],
        "cent",
      );
    },
    setup(S, ui) {
      const a = ui.values.alg;
      if (a === "cent") {
        S.node("C", 400, 100, { shape: "box", w: 120, label: "coordinator" });
        [
          ["P0", 150],
          ["P1", 400],
          ["P2", 650],
        ].forEach(([p, x]) => {
          S.node(p, x, 320, { label: p });
          S.link(p, "C");
        });
        S.text("q", 560, 100, "queue: empty", {
          mono: true,
          size: 12,
          color: "muted",
          anchor: "start",
        });
      }
      if (a === "ra") {
        S.node("P0", 200, 110, { label: "P0" });
        S.node("P1", 600, 110, { label: "P1" });
        S.node("P2", 400, 330, { label: "P2" });
        S.link("P0", "P1");
        S.link("P1", "P2");
        S.link("P2", "P0");
      }
      if (a === "tok") {
        TOKEN.forEach(([x, y], i) => S.node("P" + i, x, y, { label: "P" + i }));
        [0, 1, 2, 3].forEach((i) => S.link("P" + i, "P" + ((i + 1) % 4)));
        S.circle("tk", TOKEN[0][0], TOKEN[0][1] - 40, 9, {
          fill: "accent",
          layer: "top",
        });
        S.text("tkt", TOKEN[0][0] + 18, TOKEN[0][1] - 40, "token", {
          mono: true,
          size: 12,
          color: "accent",
          anchor: "start",
        });
      }
    },
    steps: [
      {
        say: (ui) =>
          ({
            cent: "P1 sends <b>REQUEST</b> to the coordinator. Nobody holds the resource, so it replies <b>OK</b> and P1 enters the critical section.",
            ra: "P0 (Lamport time <b>8</b>) and P2 (time <b>12</b>) want the resource at the same moment. Each sends REQUEST with its timestamp to <b>everyone</b>.",
            tok: "The token travels around the logical ring. Only the holder may enter. Nobody wants it yet, so each process just passes it on.",
          })[ui.values.alg],
        run: async (S, ui) => {
          const a = ui.values.alg;
          if (a === "cent") {
            await S.msg("P1", "C", { label: "REQUEST" });
            await S.msg("C", "P1", { label: "OK", color: "ok" });
            S.setNode("P1", { state: "hi", badge: "in CS" });
          }
          if (a === "ra") {
            S.setNode("P0", { badge: "ts 8" });
            S.setNode("P2", { badge: "ts 12" });
            await S.all([
              S.msg("P0", "P1", { label: "REQ 8" }),
              S.msg("P0", "P2", { label: "REQ 8", arc: 20 }),
              S.msg("P2", "P0", { label: "REQ 12", arc: 20 }),
              S.msg("P2", "P1", { label: "REQ 12" }),
            ]);
          }
          if (a === "tok") {
            for (const i of [0, 1, 2]) {
              const [x2, y2] = TOKEN[i + 1],
                [x1, y1] = TOKEN[i];
              const dx = x2 - x1,
                dy = y2 - y1;
              await S.msg("P" + i, "P" + (i + 1), {
                color: "accent",
                label: "token",
                dur: 700,
              });
              const off = (j) => [
                TOKEN[j][0] + (TOKEN[j][0] - 400) * 0.28,
                TOKEN[j][1] + (TOKEN[j][1] - 215) * 0.28,
              ];
              const [tx, ty] = off(i + 1);
              S.circle("tk", tx, ty, 9, { fill: "accent", layer: "top" });
              S.text("tkt", tx + 18, ty, "token", {
                mono: true,
                size: 12,
                color: "accent",
                anchor: "start",
              });
              void dx;
              void dy;
            }
          }
        },
      },
      {
        say: (ui) =>
          ({
            cent: 'P2 asks too. The resource is busy, so the coordinator <b>queues</b> P2 and sends nothing back. P2 blocks, and it can\'t tell "denied" from "coordinator dead".',
            ra: "P1 doesn't want the resource, so it OKs both. P2 sees 8 &lt; 12: <b>the lowest timestamp wins</b>, so it OKs P0. P0 sees 12 &gt; 8 and <b>queues</b> P2's request. P0 has all N − 1 OKs and enters.",
            tok: "P3 wants the resource. When the token reaches it, P3 <b>keeps</b> the token and enters the critical section.",
          })[ui.values.alg],
        run: async (S, ui) => {
          const a = ui.values.alg;
          if (a === "cent") {
            await S.msg("P2", "C", { label: "REQUEST" });
            S.text("q", 560, 100, "queue: P2", {
              mono: true,
              size: 12,
              color: "warn",
              anchor: "start",
            });
            S.setNode("P2", { state: "warn", sub: "waiting" });
            await S.wait(300);
          }
          if (a === "ra") {
            await S.all([
              S.msg("P1", "P0", { label: "OK", color: "ok" }),
              S.msg("P1", "P2", { label: "OK", color: "ok" }),
              S.msg("P2", "P0", { label: "OK", color: "ok", arc: 20 }),
            ]);
            S.text("qP0", 200, 50, "P0 queue: P2 (12)", {
              mono: true,
              size: 12,
              color: "warn",
            });
            S.setNode("P0", { state: "hi", badge: "in CS" });
            S.setNode("P2", { state: "warn", sub: "has 1 of 2 OKs" });
          }
          if (a === "tok") {
            await S.msg("P2", "P3", {
              color: "accent",
              label: "token",
              dur: 700,
            });
            const [x, y] = TOKEN[3];
            S.circle("tk", x - 40, y, 9, { fill: "accent", layer: "top" });
            S.text("tkt", x - 40, y - 20, "token", {
              mono: true,
              size: 12,
              color: "accent",
            });
            S.setNode("P3", { state: "hi", sub: "in CS" });
          }
        },
      },
      {
        ask: (ui) =>
          ({
            cent: {
              q: "P1 sends RELEASE. What happens to P2?",
              options: ["P2 must ask again", "The coordinator sends OK to P2"],
              answer: 1,
              why: "The coordinator grants queued requests in arrival order: fair, with no starvation.",
            },
            ra: {
              q: "P0 leaves the critical section. What does it do?",
              options: ["Nothing", "Sends OK to everyone in its queue"],
              answer: 1,
              why: "Deferred requests get their OK on exit. Now P2 holds all N − 1 = 2 OKs.",
            },
            tok: {
              q: "Suppose the token is lost in transit. How long until someone notices?",
              options: ["About one hop", "There's no bound"],
              answer: 1,
              why: "The time between token appearances is unbounded, so a lost token is hard to tell from one that is just being held.",
            },
          })[ui.values.alg],
        say: (ui) =>
          ({
            cent: "RELEASE, then the coordinator grants P2. Three messages per use: request, grant, release. It's simple and fair, but the coordinator is a single point of failure.",
            ra: "P0 exits and OKs P2, and P2 enters. That costs 2(N − 1) messages per entry. Any silent process looks like a refusal, so there are <b>N points of failure</b>.",
            tok: "P3 exits and passes the token on. Entry costs between 1 and ∞ messages: the token keeps circulating even when nobody wants it.",
          })[ui.values.alg],
        run: async (S, ui) => {
          const a = ui.values.alg;
          if (a === "cent") {
            S.setNode("P1", { state: "idle", badge: "" });
            await S.msg("P1", "C", { label: "RELEASE", color: "muted" });
            S.text("q", 560, 100, "queue: empty", {
              mono: true,
              size: 12,
              color: "muted",
              anchor: "start",
            });
            await S.msg("C", "P2", { label: "OK", color: "ok" });
            S.setNode("P2", { state: "hi", badge: "in CS", sub: "" });
          }
          if (a === "ra") {
            S.setNode("P0", { state: "idle", badge: "" });
            S.remove("qP0");
            await S.msg("P0", "P2", { label: "OK", color: "ok", arc: 20 });
            S.setNode("P2", { state: "hi", badge: "in CS", sub: "" });
          }
          if (a === "tok") {
            S.setNode("P3", { state: "idle", sub: "" });
            await S.msg("P3", "P0", {
              color: "accent",
              label: "token",
              dur: 700,
            });
            S.circle("tk", TOKEN[0][0], TOKEN[0][1] - 40, 9, {
              fill: "accent",
              layer: "top",
            });
            S.text("tkt", TOKEN[0][0] + 18, TOKEN[0][1] - 40, "token", {
              mono: true,
              size: 12,
              color: "accent",
              anchor: "start",
            });
          }
        },
      },
    ],
  });

  /* 11 ─ election */
  const EPOS = [...Array(8).keys()].map((i) => {
    const a = ((-90 + i * 45) * Math.PI) / 180;
    return [400 + 160 * Math.cos(a), 212 + 160 * Math.sin(a)];
  });
  scene("election", {
    view: "0 0 800 430",
    label:
      "Eight processes elect a new coordinator after P7 crashes, using the bully algorithm or the ring algorithm",
    intro:
      "P7 was the coordinator, and it has crashed. Pick an algorithm and step through the election.",
    controls(ui) {
      ui.seg(
        "alg",
        "algorithm",
        [
          ["bully", "bully"],
          ["ring", "ring"],
        ],
        "bully",
      );
    },
    setup(S, ui) {
      EPOS.forEach(([x, y], i) =>
        S.node("p" + i, x, y, { label: "P" + i, r: 24 }),
      );
      if (ui.values.alg === "ring")
        for (let i = 0; i < 8; i++)
          S.link("p" + i, "p" + ((i + 1) % 8), { color: "line" });
      S.setNode("p7", { state: "dead", badge: "old leader" });
    },
    steps: [
      {
        say: (ui) =>
          ui.values.alg === "bully"
            ? "P4 notices P7 is gone. It sends <b>ELECTION</b> to every <b>higher</b> id: 5, 6 and 7."
            : "P3 notices first. It starts an ELECTION message carrying the list <b>[3]</b> and sends it to its successor.",
        run: async (S, ui) => {
          if (ui.values.alg === "bully") {
            S.setNode("p4", { state: "hi" });
            await S.all(
              [5, 6, 7].map((j) =>
                S.msg("p4", "p" + j, {
                  label: j === 5 ? "ELECTION" : "",
                  drop: j === 7 ? 0.8 : null,
                }),
              ),
            );
          } else {
            S.setNode("p3", { state: "hi" });
            let list = [3];
            for (const j of [4, 5, 6]) {
              await S.msg("p" + (j - 1), "p" + j, {
                label: "[" + list.join(",") + "]",
                dur: 650,
              });
              list.push(j);
            }
            S.data.list = list;
          }
        },
      },
      {
        say: (ui) =>
          ui.values.alg === "bully"
            ? 'P5 and P6 are alive and higher, so they answer <b>OK</b>: "I\'ll take over." P4 drops out. P7 stays silent.'
            : "Each process appends its id. P6 tries P7, gets no answer, and <b>skips the dead successor</b>. The message carries on through 0, 1 and 2.",
        run: async (S, ui) => {
          if (ui.values.alg === "bully") {
            await S.all(
              [5, 6].map((j) =>
                S.msg("p" + j, "p4", { label: "OK", color: "ok" }),
              ),
            );
            S.setNode("p4", { state: "idle", sub: "out" });
          } else {
            const list = [3, 4, 5, 6];
            await S.msg("p6", "p7", {
              label: "[" + list.join(",") + "]",
              drop: 0.8,
              dur: 650,
            });
            S.link("p6", "p0", { color: "accent", dash: "5 5" });
            let prev = 6;
            for (const j of [0, 1, 2]) {
              await S.msg("p" + prev, "p" + j, {
                label: "[" + list.join(",") + "]",
                dur: 650,
              });
              list.push(j);
              prev = j;
            }
          }
        },
      },
      {
        say: (ui) =>
          ui.values.alg === "bully"
            ? "Now P5 and P6 each hold their own election. P5 asks 6 and 7; P6 asks 7. P6 answers P5 with OK. Nobody answers P6."
            : "P2 passes the list <b>[3,4,5,6,0,1,2]</b> back to P3. P3 sees its own id and knows the message has gone all the way round.",
        run: async (S, ui) => {
          if (ui.values.alg === "bully") {
            await S.all([
              S.msg("p5", "p6", { label: "ELECTION" }),
              S.msg("p5", "p7", { drop: 0.8 }),
              S.msg("p6", "p7", { drop: 0.8 }),
            ]);
            await S.msg("p6", "p5", { label: "OK", color: "ok" });
            S.setNode("p5", { sub: "out" });
          } else {
            await S.msg("p2", "p3", { label: "[3,4,5,6,0,1,2]", dur: 700 });
            await S.pulse(EPOS[3][0], EPOS[3][1]);
          }
        },
      },
      {
        ask: {
          q: "Who becomes the new coordinator?",
          options: [
            "P4, who noticed first",
            "P6, the highest live id",
            "P0, the lowest id",
          ],
          answer: 1,
          why: "Both algorithms elect the highest-id process that is still alive.",
        },
        say: (ui) =>
          ui.values.alg === "bully"
            ? "No higher process answered P6, so P6 wins and sends <b>COORDINATOR</b> to everyone. If P7 recovers later, it bullies everyone back."
            : "P3 picks the highest id in the list, 6, and circulates <b>COORDINATOR(6)</b>. Two processes starting at once would produce the same result; the extra messages only cost bandwidth.",
        run: async (S) => {
          S.setNode("p6", { state: "leader", badge: "COORDINATOR" });
          await S.all(
            [0, 1, 2, 3, 4, 5].map((j) =>
              S.msg("p6", "p" + j, {
                label: j === 4 ? "COORDINATOR" : "",
                color: "accent",
                dur: 800,
              }),
            ),
          );
        },
      },
    ],
  });

  page();
})();
