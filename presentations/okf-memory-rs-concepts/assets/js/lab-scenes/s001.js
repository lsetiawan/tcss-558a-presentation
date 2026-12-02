/* Session 001 lab scenes, copied from tcss-558a
 * lectures/.../session-001/visual/src.html (code unchanged; prettier re-indented it). Scene ids get the
 * "s001-" prefix (lab.js deck patch). */
Lab.prefix = "s001-";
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

  /* 1 ─ many machines, one system */
  scene("coherent", {
    label:
      "A user talks to what looks like one mail server; the curtain lifts to show five cooperating machines",
    intro:
      "You send an email. From where you sit, there is exactly one thing on the other end.",
    setup(S) {
      S.node("you", 90, 210, { shape: "box", w: 84, label: "you" });
      S.rect("frame", 250, 40, 525, 340, {
        rx: 16,
        stroke: "ink",
        fill: "var(--surface)",
        sw: 2,
      });
      S.rect("veil", 250, 40, 525, 340, {
        rx: 16,
        stroke: "ink",
        fill: "var(--surface-2)",
        sw: 2,
        layer: "top",
      });
      S.text("brand", 512, 196, "smtp.gmail.com", {
        size: 26,
        weight: 600,
        layer: "top",
      });
      S.text("brand2", 512, 230, "one coherent system", {
        size: 14,
        color: "muted",
        mono: true,
        layer: "top",
      });
    },
    steps: [
      {
        say: "Your mail goes to <b>smtp.gmail.com</b> and an OK comes back. One name, one answer.",
        run: async (S) => {
          await S.msg("you", { x: 248, y: 210 }, { label: "send mail" });
          await S.msg({ x: 248, y: 210 }, "you", {
            label: "250 OK",
            color: "ok",
          });
        },
      },
      {
        say: "Lift the curtain. Behind the one name are many <b>autonomous</b> machines, each with its own CPU, memory and clock.",
        run: async (S) => {
          await S.all([
            S.fade("veil", 0, 700),
            S.fade("brand", 0, 500),
            S.fade("brand2", 0, 500),
          ]);
          const sub = "own CPU · RAM · clock";
          S.node("fe", 360, 210, { shape: "box", w: 96, label: "front end" });
          S.node("m1", 530, 115, { shape: "box", w: 84, label: "mail-1" });
          S.node("m2", 530, 305, { shape: "box", w: 84, label: "mail-2" });
          S.node("s1", 690, 115, {
            shape: "box",
            w: 84,
            label: "store-1",
            sub,
          });
          S.node("s2", 690, 305, {
            shape: "box",
            w: 84,
            label: "store-2",
            sub,
          });
          for (const [a, b] of [
            ["fe", "m1"],
            ["fe", "m2"],
            ["m1", "s1"],
            ["m2", "s2"],
            ["s1", "s2"],
          ])
            S.link(a, b);
          await S.pulse(360, 210);
        },
      },
      {
        say: "They cooperate <b>only by sending messages</b>. Your mail is stored on store-1 and copied to store-2, a replica.",
        run: async (S) => {
          await S.msg("you", "fe", { label: "mail" });
          await S.msg("fe", "m1", { label: "deliver" });
          await S.msg("m1", "s1", { label: "write" });
          await S.msg("s1", "s2", { label: "copy" });
          await S.msg("m1", "fe", { color: "ok", dur: 600 });
          await S.msg("fe", "you", { label: "OK", color: "ok" });
        },
      },
      {
        ask: {
          q: "store-1 crashes. You open your inbox. What do you see?",
          options: [
            "An error page",
            "Your mail, as usual",
            "Your mail is gone",
          ],
          answer: 1,
          why: "store-2 holds a copy, so the system answers from it. You never learn that anything failed. That is <b>failure transparency</b>.",
        },
        say: "<b>Partial failure</b>: store-1 dies, the rest keeps running. The request is retried against the copy on store-2, and you get your inbox.",
        run: async (S) => {
          S.setNode("s1", { state: "dead", sub: "crashed" });
          await S.msg("you", "fe", { label: "open inbox" });
          await S.msg("fe", "m1", {});
          await S.msg("m1", "s1", { label: "read", drop: 0.7 });
          S.link("m1", "s2", { dash: "5 5", color: "accent" });
          await S.msg("m1", "s2", { label: "read copy", color: "accent" });
          await S.msg("s2", "m1", { color: "ok" });
          await S.msg("m1", "fe", { color: "ok", dur: 600 });
          await S.msg("fe", "you", { label: "inbox", color: "ok" });
        },
      },
      {
        say: "Curtain down. You saw one system the whole time. Hiding location, copies and failures is <b>distribution transparency</b>. It's never perfect, because latency and failures leak through.",
        run: async (S) => {
          await S.all([
            S.fade("veil", 0.94, 700),
            S.fade("brand", 1, 700),
            S.fade("brand2", 1, 700),
          ]);
          S.text("brand2", 512, 230, "still one coherent system", {
            size: 14,
            color: "muted",
            mono: true,
            layer: "top",
          });
        },
      },
    ],
  });

  /* 2 ─ parallel vs distributed */
  scene("parallel", {
    view: "0 0 800 440",
    label:
      "Side-by-side: four cores sharing memory and a clock versus four networked nodes with separate memory and clocks",
    intro:
      "Left: one machine, four cores. Right: four machines on a network. Step through memory, clock, failure and goal.",
    setup(S) {
      S.rect("pl", 16, 16, 372, 408, { rx: 14, fill: "var(--surface)" });
      S.rect("pr", 412, 16, 372, 408, { rx: 14, fill: "var(--surface)" });
      S.text("plt", 202, 44, "PARALLEL", {
        mono: true,
        size: 13,
        weight: 600,
        color: "muted",
      });
      S.text("prt", 598, 44, "DISTRIBUTED", {
        mono: true,
        size: 13,
        weight: 600,
        color: "muted",
      });
      S.text("gclk", 202, 84, "global clock 12:00:00.000", {
        mono: true,
        size: 13,
      });
      [70, 157, 244, 331].forEach((x, i) =>
        S.node("c" + i, x + 3, 160, {
          shape: "box",
          w: 64,
          h: 42,
          label: "core " + i,
          size: 12,
        }),
      );
      S.rect("mem", 44, 248, 316, 44, {
        rx: 8,
        fill: "color-mix(in srgb, var(--accent) 10%, var(--surface))",
        stroke: "accent",
      });
      S.text("memt", 202, 270, "shared memory   x = 5", {
        mono: true,
        size: 13,
      });
      const P = [
        [500, 140],
        [700, 140],
        [500, 320],
        [700, 320],
      ];
      P.forEach(([x, y], i) =>
        S.node("n" + i, x, y, {
          label: "n" + i,
          sub: i === 3 ? "own RAM: x = 5" : "own RAM",
          badge: "12:00:00.000",
          badgeColor: "muted",
        }),
      );
      for (const [a, b] of [
        [0, 1],
        [1, 3],
        [3, 2],
        [2, 0],
        [0, 3],
      ])
        S.link("n" + a, "n" + b);
    },
    steps: [
      {
        say: "<b>Memory.</b> Cores read <code>x</code> straight from shared memory. Node n0 has no way to see n3's memory, so it must <b>ask with a message</b> and wait for the reply.",
        run: async (S) => {
          await S.all(
            [0, 1, 2, 3].map((i) =>
              S.msg(
                "c" + i,
                { x: 73 + i * 87, y: 246 },
                { dur: 400, color: "accent" },
              ),
            ),
          );
          await S.msg("n0", "n3", { label: "get x" });
          await S.msg("n3", "n0", { label: "x = 5", color: "ok" });
        },
      },
      {
        say: '<b>Clock.</b> The cores share one clock. Each node keeps its own, and they <b>drift apart</b>. No node can say exactly what time it is "everywhere".',
        run: async (S) => {
          const drift = [0, 0.031, -0.024, 0.052],
            off = [0, 4, -7, 11];
          const fmt = (ms) => {
            ms = Math.round(ms);
            const s = Math.floor(ms / 1000),
              r = ms % 1000;
            return `12:00:0${s}.${String(r).padStart(3, "0")}`;
          };
          await S.tween(2000, (t) => {
            const base = t * 2000;
            S.text("gclk", 202, 84, "global clock " + fmt(base), {
              mono: true,
              size: 13,
            });
            [0, 1, 2, 3].forEach((i) =>
              S.setNode("n" + i, {
                badge: fmt(
                  Math.max(0, base * (1 + drift[i]) + off[i] * t * 10),
                ),
                badgeColor: i ? "warn" : "muted",
              }),
            );
          });
        },
      },
      {
        ask: {
          q: "One core fails on the left, one node fails on the right. What happens to each system?",
          options: [
            "Both stop",
            "Left stops, right keeps going",
            "Both keep going",
          ],
          answer: 1,
          why: "A parallel job is usually all-or-nothing, so it restarts. A distributed system expects <b>partial failure</b> and keeps serving.",
        },
        say: "<b>Failure.</b> On the left the whole job aborts and restarts from a checkpoint. On the right n2 is gone and the others <b>keep working</b>. The instructor called this the most notable difference.",
        run: async (S) => {
          S.setNode("c2", { state: "dead" });
          await S.wait(300);
          [0, 1, 3].forEach((i) => S.setNode("c" + i, { state: "bad" }));
          S.text("pfail", 202, 340, "whole job aborts → restart", {
            mono: true,
            size: 13,
            color: "bad",
            weight: 600,
          });
          S.setNode("n2", { state: "dead" });
          await S.msg("n0", "n1", { label: "work" });
          await S.msg("n1", "n3", { label: "work" });
          S.text("dfail", 598, 400, "n2 down, others keep serving", {
            mono: true,
            size: 13,
            color: "ok",
            weight: 600,
          });
        },
      },
      {
        say: "<b>Goal.</b> Parallel computing is mostly about speed. Distributed computing is about scale, availability and geography. Most real systems are both, like a 4-GPU server.",
        run: async (S) => {
          S.text("pgoal", 202, 392, "goal: speed", {
            size: 16,
            weight: 600,
            color: "accent",
          });
          S.text("dgoal", 598, 76, "goal: scale · availability · geography", {
            size: 14,
            weight: 600,
            color: "accent",
          });
          await S.wait(200);
        },
      },
    ],
  });

  /* 3 ─ the 8 fallacies */
  const FALL = [
    [
      "1 · The network is reliable",
      "Messages get lost, duplicated, or arrive out of order.",
    ],
    [
      "2 · Latency is zero",
      "Light in fiber needs about 5 µs per km. Every round trip costs time.",
    ],
    ["3 · Bandwidth is infinite", "A narrow link makes messages queue up."],
    [
      "4 · The network is secure",
      "Anyone on the path may read or alter traffic.",
    ],
    [
      "5 · Topology doesn't change",
      "Links switch from wired to Wi-Fi, machines move, old laptops leave.",
    ],
    [
      "6 · There is one administrator",
      "Different owners set different, conflicting policies.",
    ],
    [
      "7 · Transport cost is zero",
      "Cables, power and the electricity bill. Not time: money.",
    ],
    [
      "8 · The network is homogeneous",
      "Machines differ in hardware, byte order and data formats.",
    ],
  ];
  function fallClean(S, k) {
    for (const id of Object.keys(S.items))
      if (id.startsWith("x:")) S.remove(id);
    for (const id of Object.keys(S.nodes))
      if (id !== "A" && id !== "B") S.removeNode(id);
    for (const id of Object.keys(S.links)) S.unlink(id);
    S.moveNode("B", 650, 210, 0);
    S.link("A", "B", { sw: 3 });
    S.setNode("A", { state: "idle", sub: "" });
    S.setNode("B", { state: "idle", sub: "" });
    S.text("ft", 400, 48, FALL[k][0], { size: 22, weight: 600 });
    S.text("fs", 400, 80, FALL[k][1], { size: 14, color: "muted" });
  }
  scene("fallacies", {
    view: "0 0 800 400",
    label:
      "Two machines A and B on one link; each step breaks one of the eight fallacies",
    intro:
      "Two machines, A and B, and one link between them. On a single computer, all eight of these would be true.",
    controls(ui, api) {
      ui.note("Jump to:");
      FALL.forEach((f, i) =>
        ui.button(String(i + 1), () => api.goto(i).then(() => api.next())),
      );
    },
    setup(S) {
      S.node("A", 150, 210, { shape: "box", w: 90, label: "A" });
      S.node("B", 650, 210, { shape: "box", w: 90, label: "B" });
      S.link("A", "B", { sw: 3 });
      S.text("ft", 400, 48, "Eight things you can't assume", {
        size: 22,
        weight: 600,
      });
      S.text("fs", 400, 80, "Step to break them one by one.", {
        size: 14,
        color: "muted",
      });
    },
    steps: [
      {
        say: "A sends three messages. <b>The second one never arrives.</b> TCP retries hide some of this, but a crashed router or a cut cable can't be hidden forever.",
        run: async (S) => {
          fallClean(S, 0);
          await S.all([
            S.msg("A", "B", { label: "m1" }),
            later(S, 350, () => S.msg("A", "B", { label: "m2", drop: 0.55 })),
            later(S, 700, () => S.msg("A", "B", { label: "m3" })),
          ]);
        },
      },
      {
        say: "A message takes real time to cross. A chatty design that is fast on a LAN becomes slow when the two ends are an ocean apart.",
        run: async (S) => {
          fallClean(S, 1);
          await S.all([
            S.msg("A", "B", { label: "request", dur: 2600 }),
            S.tween(2600, (t) =>
              S.text(
                "x:lat",
                400,
                160,
                `${Math.round(t * 75)} ms and counting`,
                { mono: true, size: 15, color: "warn", weight: 600 },
              ),
            ),
          ]);
        },
      },
      {
        say: "Six messages try to share a thin link. They <b>queue</b> and leave one at a time.",
        run: async (S) => {
          fallClean(S, 2);
          S.setLink("A~B", { sw: 1 });
          S.text("x:bw", 400, 160, "link: 1 message at a time", {
            mono: true,
            size: 14,
            color: "warn",
          });
          await S.all(
            [0, 1, 2, 3, 4, 5].map((i) =>
              later(S, i * 420, () => {
                S.text("x:q", 150, 270, `queued: ${5 - i}`, {
                  mono: true,
                  size: 13,
                  color: "muted",
                });
                return S.msg("A", "B", { label: "m" + (i + 1), dur: 800 });
              }),
            ),
          );
        },
      },
      {
        say: "Eve sits on the path and <b>copies everything</b>, including the password. Security has to be designed in: encryption, authentication, authorization.",
        run: async (S) => {
          fallClean(S, 3);
          S.node("E", 400, 320, { label: "Eve", state: "bad" });
          S.line("x:tap", 400, 210, 400, 294, { color: "bad", dash: "4 4" });
          await S.all([
            S.msg("A", "B", { label: "password=hunter2" }),
            later(S, 430, () =>
              S.msg({ x: 400, y: 210 }, "E", {
                label: "copy",
                color: "bad",
                dur: 600,
              }),
            ),
          ]);
        },
      },
      {
        say: "The direct link drops when B moves to Wi-Fi. Traffic must find <b>another route</b> through router R.",
        run: async (S) => {
          fallClean(S, 4);
          await S.msg("A", "B", { label: "ok" });
          S.setLink("A~B", { color: "bad", dash: "6 6" });
          S.text("x:down", 400, 196, "link down", {
            mono: true,
            size: 13,
            color: "bad",
          });
          S.node("R", 400, 320, { label: "R", shape: "box", w: 60 });
          S.link("A", "R");
          S.link("R", "B");
          await S.moveNode("B", 650, 150, 600);
          await S.msg("A", "R", { label: "rerouted" });
          await S.msg("R", "B", {});
        },
      },
      {
        say: "A's network says <b>allow port 443</b>. B's network says <b>block it</b>. Nobody owns the whole path, so the message dies at the border.",
        run: async (S) => {
          fallClean(S, 5);
          S.rect("x:da", 40, 120, 340, 180, {
            dash: "6 5",
            fill: "var(--surface)",
          });
          S.rect("x:db", 420, 120, 340, 180, {
            dash: "6 5",
            fill: "var(--surface)",
          });
          S.text("x:dat", 210, 140, "campus IT: allow :443", {
            mono: true,
            size: 12,
            color: "ok",
          });
          S.text("x:dbt", 590, 140, "cloud team: block :443", {
            mono: true,
            size: 12,
            color: "bad",
          });
          await S.msg("A", "B", { label: "HTTPS", drop: 0.5 });
        },
      },
      {
        say: "Every message costs <b>money and energy</b>: cables, switches, power, the electricity bill.",
        run: async (S) => {
          fallClean(S, 6);
          for (let i = 1; i <= 5; i++) {
            await S.msg("A", "B", { label: "data", dur: 500 });
            S.text(
              "x:cost",
              400,
              160,
              `energy used: ${i} units   cost: $${(i * 0.4).toFixed(2)}`,
              { mono: true, size: 14, color: "warn", weight: 600 },
            );
          }
        },
      },
      {
        say: "A writes the integer 1 in little-endian bytes. B reads them big-endian and gets <b>16,777,216</b>. Middleware must agree on formats (marshalling) so this can't happen.",
        run: async (S) => {
          fallClean(S, 7);
          S.setNode("A", { sub: "little-endian" });
          S.setNode("B", { sub: "big-endian" });
          S.text("x:in", 150, 150, "x = 1", { mono: true, size: 14 });
          await S.msg("A", "B", { label: "01 00 00 00" });
          S.text("x:out", 650, 150, "x = 16,777,216", {
            mono: true,
            size: 14,
            color: "bad",
            weight: 600,
          });
        },
      },
    ],
  });

  /* 4 ─ hello_mpi: no global order */
  scene("noclock", {
    view: "0 0 800 400",
    label:
      "Space-time diagram of four MPI ranks printing hello in a different order each run, then a barrier and a message exchange",
    intro:
      "Four ranks, four lines of output. Press Step to launch them. <b>Run it again</b> reruns with different timing.",
    controls(ui, api) {
      ui.values.run = 1;
      ui.button("Run it again", () => {
        ui.values.run++;
        api.goto(1).then(() => api.next());
      });
    },
    setup(S, ui) {
      S._seed = 1000 + ui.values.run * 7919;
      S.rect("term", 586, 52, 200, 316, { rx: 10, fill: "var(--surface-2)" });
      S.text("termt", 600, 74, `stdout · run #${ui.values.run}`, {
        mono: true,
        size: 12,
        color: "muted",
        anchor: "start",
      });
      S.data.tl = 0;
      S.data.x = [0, 1, 2, 3].map(() => 160 + Math.round(S.rand() * 180));
    },
    steps: [
      {
        say: "<code>mpiexec -n 4</code> starts <b>four separate processes</b>, rank 0 to 3, each with its own memory. Nothing connects their timelines yet.",
        run: async (S) => {
          [0, 1, 2, 3].forEach((i) => {
            S.lane("r" + i, 100 + i * 80, "rank " + i, { x0: 96, x1: 570 });
            S.ev("st" + i, "r" + i, 120, { color: "muted", r: 4 });
          });
          await S.wait(300);
        },
      },
      {
        ask: {
          q: 'Each rank prints "hello". If you run the program again, will the lines come out in the same order?',
          options: [
            "Yes, always 0, 1, 2, 3",
            "Yes, same as this run",
            "Not necessarily",
          ],
          answer: 2,
          why: "The processes run independently and nothing orders their prints. There is <b>no global order of events</b>.",
        },
        say: "Each rank prints when <i>it</i> gets there. The order on stdout is whatever order the prints happened to land in. Try <b>Run it again</b>.",
        run: async (S) => {
          const order = [0, 1, 2, 3].sort((a, b) => S.data.x[a] - S.data.x[b]);
          for (const i of order) {
            S.ev("h" + i, "r" + i, S.data.x[i], {
              label: "print",
              color: "msg",
              size: 11,
            });
            S.text(
              "tl" + S.data.tl,
              600,
              102 + S.data.tl * 22,
              `hello from rank ${i} of 4`,
              { mono: true, size: 12, anchor: "start" },
            );
            S.data.tl++;
            await S.wait(380);
          }
        },
      },
      {
        say: "<code>Barrier()</code>: everyone waits (dashed) until the slowest rank arrives. It synchronizes from here on, but it can't reorder the prints that already happened.",
        run: async (S) => {
          const bx = Math.max(...S.data.x) + 40;
          S.data.bx = bx;
          S.line("bar", bx, 70, bx, 370, {
            color: "accent",
            sw: 2,
            dash: "6 4",
          });
          S.text("bart", bx, 62, "Barrier()", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          await S.all(
            [0, 1, 2, 3].map((i) => {
              const y = 100 + i * 80;
              const ln = S.line("w" + i, S.data.x[i], y, S.data.x[i], y, {
                color: "warn",
                sw: 5,
                opacity: 0.6,
              });
              return S.tween(700, (t) =>
                ln.setAttribute("x2", S.data.x[i] + (bx - S.data.x[i]) * t),
              );
            }),
          );
        },
      },
      {
        say: 'Rank 1 calls <code>recv(source=0, tag=0)</code> and <b>blocks</b>. Rank 0 sends <code>{"greeting": "hi"}</code>.',
        run: async (S) => {
          const bx = S.data.bx;
          const ln = S.line("blk", bx, 180, bx, 180, {
            color: "warn",
            sw: 5,
            opacity: 0.6,
          });
          await S.all([
            S.tween(900, (t) => ln.setAttribute("x2", bx + 80 * t)),
            S.arrow("a1", "r0", bx + 8, "r1", bx + 80, {
              label: "{greeting: hi}",
              dy: -4,
            }),
          ]);
          S.text("blkt", bx + 40, 196, "recv() blocks", {
            mono: true,
            size: 11,
            color: "warn",
          });
          S.text(
            "tl" + S.data.tl,
            600,
            102 + S.data.tl * 22,
            "r1 got {greeting: hi}",
            { mono: true, size: 12, anchor: "start", color: "accent" },
          );
          S.data.tl++;
        },
      },
      {
        say: "Rank 1 replies with tag 1 and rank 0 prints it. Ranks 2 and 3 have nothing to do. Rank 0 acting as coordinator is MPI convention, a leader-based style.",
        run: async (S) => {
          const bx = S.data.bx;
          await S.arrow("a2", "r1", bx + 95, "r0", bx + 160, {
            label: "reply, tag 1",
            color: "ok",
            dy: 4,
          });
          S.text("tl" + S.data.tl, 600, 102 + S.data.tl * 22, "r0 got reply", {
            mono: true,
            size: 12,
            anchor: "start",
            color: "accent",
          });
          S.data.tl++;
          S.text("i2", bx + 60, 248, "idle", {
            mono: true,
            size: 11,
            color: "muted",
          });
          S.text("i3", bx + 60, 328, "idle", {
            mono: true,
            size: 11,
            color: "muted",
          });
        },
      },
    ],
  });

  /* 5 ─ slow or dead */
  const sodRuns = new Map();
  scene("slowdead", {
    view: "0 0 800 340",
    label:
      "Monitor pings a server and waits up to a timeout; the verdict alive or dead is compared with the truth",
    intro:
      "Choose the server's real behaviour and the monitor's timeout, then Play. The monitor never sees the truth label; you do.",
    controls(ui) {
      ui.seg(
        "mode",
        "server really is",
        [
          ["slow", "slow (replies at 3 s)"],
          ["dead", "dead"],
        ],
        "slow",
      );
      ui.range("T", "timeout", 0.5, 6, 0.5, 1, (v) => v.toFixed(1) + " s");
    },
    setup(S, ui) {
      const X = (t) => 110 + t * (660 / 6);
      S.data.X = X;
      for (let t = 0; t <= 6; t++) {
        S.line("g" + t, X(t), 80, X(t), 270, { color: "var(--grid)", sw: 1 });
        S.text("gt" + t, X(t), 292, t + " s", {
          mono: true,
          size: 12,
          color: "muted",
        });
      }
      S.lane("mon", 120, "monitor", { x0: 106, x1: 784 });
      S.lane("srv", 230, "server", { x0: 106, x1: 784 });
      const T = ui.values.T;
      S.line("to", X(T), 86, X(T), 266, {
        color: "accent",
        sw: 2,
        dash: "6 4",
      });
      S.text("tot", X(T), 74, `timeout ${T.toFixed(1)} s`, {
        mono: true,
        size: 12,
        color: "accent",
        weight: 600,
      });
      S.text(
        "truth",
        784,
        322,
        `truth (hidden from monitor): ${ui.values.mode}`,
        { mono: true, size: 12, color: "warn", anchor: "end" },
      );
    },
    steps: [
      {
        say: "At t = 0 the monitor (rank 0) sends <b>ping</b> and starts its clock.",
        run: async (S) => {
          const X = S.data.X;
          S.ev("p0", "mon", X(0), { r: 5 });
          await S.arrow("ping", "mon", X(0), "srv", X(0.2), {
            label: "ping",
            dur: 600,
          });
        },
      },
      {
        say: (ui) =>
          `The monitor polls with <code>iprobe()</code> every 10 ms: "any reply yet?" Meanwhile the server is ${
            ui.values.mode === "slow"
              ? "working, slowly"
              : "<b>dead</b> and will never answer"
          }.`,
        run: async (S, ui) => {
          const X = S.data.X,
            T = ui.values.T,
            slow = ui.values.mode === "slow";
          const end = slow && 3 <= T ? 3.1 : T;
          if (slow) {
            const w = S.line("work", X(0.2), 230, X(0.2), 230, {
              color: "warn",
              sw: 6,
              opacity: 0.5,
            });
            S.text("workt", X(1.6), 252, "working…", {
              mono: true,
              size: 11,
              color: "warn",
            });
            S.data.work = w;
          } else {
            xmark(S, "crash", X(0.2), 230);
            S.text("crt", X(0.2), 254, "crashed", {
              mono: true,
              size: 11,
              color: "bad",
            });
          }
          const cur = S.circle("cur", X(0.2), 120, 6, {
            fill: "accent",
            layer: "top",
          });
          const poll = S.line("poll", X(0.2), 120, X(0.2), 120, {
            color: "accent",
            sw: 4,
            opacity: 0.4,
          });
          await S.tween(500 * end, (t) => {
            const x = X(0.2 + (end - 0.2) * t);
            cur.setAttribute("cx", x);
            poll.setAttribute("x2", x);
            if (slow)
              S.data.work.setAttribute(
                "x2",
                X(0.2 + (Math.min(3, end) - 0.2) * t),
              );
          });
          S.text("pollt", X(0.2) + 8, 104, "iprobe? no · iprobe? no · …", {
            mono: true,
            size: 11,
            color: "accent",
            anchor: "start",
          });
        },
      },
      {
        ask: (ui) => {
          const T = ui.values.T,
            slow = ui.values.mode === "slow",
            alive = slow && 3 <= T;
          return {
            q: `The server is ${ui.values.mode}, the timeout is ${T.toFixed(
              1,
            )} s. What will the monitor declare?`,
            options: ["ALIVE", "DEAD"],
            answer: alive ? 0 : 1,
            why: alive
              ? "The reply at 3 s arrives before the timeout, so the verdict is right, but a real crash would have taken " +
                T.toFixed(1) +
                " s to notice."
              : slow
                ? "The monitor gives up before the 3 s reply: a <b>false suspicion</b>. It can't tell slow from dead."
                : "Correct verdict, but only after waiting the full timeout.",
          };
        },
        say: (ui) => {
          const T = ui.values.T,
            slow = ui.values.mode === "slow";
          return slow && 3 <= T
            ? "Reply at 3 s, inside the timeout: <b>ALIVE</b>. Right, this time."
            : slow
              ? `Timeout at ${T.toFixed(
                  1,
                )} s: <b>DEAD</b>. Then the reply shows up anyway. The server was only slow.`
              : `Timeout at ${T.toFixed(
                  1,
                )} s: <b>DEAD</b>. Correct, and it took the whole timeout to find out.`;
        },
        run: async (S, ui) => {
          const X = S.data.X,
            T = ui.values.T,
            slow = ui.values.mode === "slow";
          if (slow && 3 <= T) {
            await S.arrow("pong", "srv", X(3), "mon", X(3.1), {
              label: "pong",
              color: "ok",
              dur: 500,
            });
            S.text("v", X(3.1), 96, "ALIVE", {
              size: 18,
              weight: 600,
              color: "ok",
              layer: "top",
            });
          } else {
            S.text("v", X(T), 46, "DEAD", {
              size: 18,
              weight: 600,
              color: "bad",
              layer: "top",
            });
            await S.pulse(X(T), 120, { color: "bad" });
            if (slow && 3.1 <= 6) {
              await S.arrow("pong", "srv", X(3), "mon", X(3.1), {
                label: "pong (too late)",
                color: "warn",
                dur: 600,
              });
              S.text("fs", X(3.1), 96, "false suspicion", {
                mono: true,
                size: 12,
                color: "warn",
                weight: 600,
                layer: "top",
              });
            }
          }
        },
      },
      {
        say: "Logged below. Change the mode or timeout and run again: no single timeout is right for both slow and dead servers.",
        run: async (S, ui) => {
          const T = ui.values.T,
            mode = ui.values.mode,
            verdict = mode === "slow" && 3 <= T ? "ALIVE" : "DEAD";
          const key = mode + T;
          if (sodRuns.has(key)) return;
          const right = (verdict === "DEAD") === (mode === "dead");
          sodRuns.set(key, true);
          const empty = document.getElementById("sod-empty");
          if (empty) empty.remove();
          const tr = document.createElement("tr");
          tr.className = "fresh";
          tr.innerHTML = `<td><code>${mode} ${T}</code></td><td>${T.toFixed(
            1,
          )} s</td><td>${mode}</td><td>${verdict}${
            verdict === "ALIVE" ? " at 3.0 s" : " at " + T.toFixed(1) + " s"
          }</td><td style="color:var(${
            right ? "--ok" : "--bad"
          });font-weight:600">${right ? "yes" : "no: false suspicion"}</td>`;
          document.getElementById("sod-rows").appendChild(tr);
          await S.wait(100);
        },
      },
    ],
  });

  /* 6 ─ coordination styles */
  const RING = [0, 1, 2, 3, 4].map((i) => {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    return [400 + 150 * Math.cos(a), 215 + 150 * Math.sin(a)];
  });
  scene("coord", {
    label:
      "Five nodes coordinated by a fixed hub, an elected leader, or peer-to-peer; then the coordinator fails",
    intro:
      "Five nodes. Pick a coordination style above, then step: normal work, a failure, and what happens next.",
    controls(ui) {
      ui.seg(
        "style",
        "style",
        [
          ["central", "centralized"],
          ["leader", "leader-based"],
          ["p2p", "peer-to-peer"],
        ],
        "central",
      );
    },
    setup(S, ui) {
      const st = ui.values.style;
      RING.forEach(([x, y], i) =>
        S.node("n" + (i + 1), x, y, {
          label: String(i + 1),
          sub: "id " + (i + 1),
        }),
      );
      if (st === "central") {
        S.node("hub", 400, 215, {
          shape: "box",
          w: 86,
          label: "router",
          sub: "fixed hub",
        });
        for (let i = 1; i <= 5; i++) S.link("n" + i, "hub");
      }
      if (st === "leader") {
        for (let i = 1; i <= 5; i++)
          for (let j = i + 1; j <= 5; j++) S.link("n" + i, "n" + j, { sw: 1 });
        S.setNode("n5", { state: "leader", badge: "LEADER" });
      }
      if (st === "p2p") {
        for (let i = 1; i <= 5; i++) S.link("n" + i, "n" + ((i % 5) + 1));
        S.link("n1", "n3");
        S.link("n2", "n4");
        S.link("n5", "n2");
      }
    },
    steps: [
      {
        say: (ui) =>
          ({
            central:
              "Every client talks to the one <b>fixed</b> router, which answers everyone.",
            leader:
              "Node 5 was <b>elected</b> leader. Followers send requests to it, and it coordinates.",
            p2p: "No one is in charge. Each node trades with its <b>neighbours</b> as an equal, like Bitcoin peers.",
          })[ui.values.style],
        run: async (S, ui) => {
          const st = ui.values.style;
          if (st === "central") {
            await S.all(
              [1, 2, 3, 4, 5].map((i) => S.msg("n" + i, "hub", { dur: 700 })),
            );
            await S.all(
              [1, 2, 3, 4, 5].map((i) =>
                S.msg("hub", "n" + i, { dur: 700, color: "ok" }),
              ),
            );
          }
          if (st === "leader") {
            await S.all(
              [1, 2, 3, 4].map((i) => S.msg("n" + i, "n5", { dur: 800 })),
            );
            await S.all(
              [1, 2, 3, 4].map((i) =>
                S.msg("n5", "n" + i, { dur: 800, color: "accent" }),
              ),
            );
          }
          if (st === "p2p") {
            await S.all(
              [
                [1, 2],
                [3, 4],
                [5, 1],
              ].map(([a, b]) => S.msg("n" + a, "n" + b, { dur: 800 })),
            );
            await S.all(
              [
                [2, 4],
                [4, 5],
                [1, 3],
              ].map(([a, b]) => S.msg("n" + a, "n" + b, { dur: 800 })),
            );
          }
        },
      },
      {
        say: (ui) =>
          ({
            central:
              "The router <b>crashes</b>. Every request now goes nowhere.",
            leader:
              "The leader <b>crashes</b>. Followers' requests go unanswered.",
            p2p: "Node 3 <b>crashes</b>.",
          })[ui.values.style],
        run: async (S, ui) => {
          const st = ui.values.style;
          if (st === "central") {
            S.setNode("hub", { state: "dead" });
            await S.all(
              [1, 2, 3, 4, 5].map((i) =>
                S.msg("n" + i, "hub", { dur: 700, drop: 0.8 }),
              ),
            );
            [1, 2, 3, 4, 5].forEach((i) =>
              S.setNode("n" + i, { state: "warn", sub: "stuck" }),
            );
          }
          if (st === "leader") {
            S.setNode("n5", { state: "dead", badge: "" });
            await S.all(
              [1, 2, 3, 4].map((i) =>
                S.msg("n" + i, "n5", { dur: 800, drop: 0.85 }),
              ),
            );
            [1, 2, 3, 4].forEach((i) =>
              S.setNode("n" + i, { state: "warn", sub: "no leader" }),
            );
          }
          if (st === "p2p") {
            S.setNode("n3", { state: "dead" });
            await S.msg("n2", "n3", { drop: 0.8 });
          }
        },
      },
      {
        ask: (ui) =>
          ({
            central: {
              q: "The router is down. What happens next?",
              options: [
                "Another node takes over",
                "Nothing, until someone replaces the router",
              ],
              answer: 1,
              why: "A centralized design has a fixed coordinator: a <b>single point of failure</b>.",
            },
            leader: {
              q: "The leader crashed. What happens next?",
              options: [
                "The system stays down",
                "The survivors elect a new leader",
              ],
              answer: 1,
              why: "That's the whole point of leader-<i>based</i>: the role can move. Session 3 covers election algorithms in detail.",
            },
            p2p: {
              q: "Node 3 is gone. Do the others need to elect a replacement?",
              options: [
                "Yes, a new coordinator",
                "No, there's no coordinator to replace",
              ],
              answer: 1,
              why: "Peers route around the hole. Losing one peer only loses its share of the work.",
            },
          })[ui.values.style],
        say: (ui) =>
          ({
            central:
              "Nothing moves until a human fixes the router. Centralized coordination is simple, but its hub is a <b>single point of failure</b>.",
            leader:
              "Survivors run an <b>election</b>: the highest live id wins. Node 4 becomes leader and work resumes.",
            p2p: "The others keep talking around node 3. There was never a coordinator to lose.",
          })[ui.values.style],
        run: async (S, ui) => {
          const st = ui.values.style;
          if (st === "central") {
            S.text("spof", 400, 30, "single point of failure", {
              mono: true,
              size: 14,
              color: "bad",
              weight: 600,
            });
            await S.pulse(400, 215, { color: "bad", r: 46 });
          }
          if (st === "leader") {
            await S.all(
              [
                [1, 4],
                [2, 4],
                [3, 4],
                [1, 3],
                [2, 3],
              ].map(([a, b]) =>
                S.msg("n" + a, "n" + b, {
                  label: a === 1 && b === 4 ? "ELECTION" : "",
                  dur: 700,
                  color: "warn",
                }),
              ),
            );
            await S.all(
              [1, 2, 3].map((i) =>
                S.msg("n4", "n" + i, {
                  label: i === 2 ? "I'm leader" : "",
                  dur: 700,
                  color: "accent",
                }),
              ),
            );
            S.setNode("n4", {
              state: "leader",
              badge: "LEADER",
              sub: "id 4",
            });
            [1, 2, 3].forEach((i) =>
              S.setNode("n" + i, { state: "idle", sub: "id " + i }),
            );
            await S.all(
              [1, 2, 3].map((i) => S.msg("n" + i, "n4", { dur: 700 })),
            );
          }
          if (st === "p2p") {
            await S.all(
              [
                [2, 4],
                [4, 5],
                [5, 1],
                [1, 2],
              ].map(([a, b]) => S.msg("n" + a, "n" + b, { dur: 800 })),
            );
          }
        },
      },
    ],
  });

  /* 7 ─ replication vs partitioning */
  const RECS = ["Alice", "Bao", "Grace", "Hana", "Mei", "Zoe"];
  const owner = (r) => (r[0] <= "G" ? "db1" : "db2");
  scene("state", {
    label:
      "An app writes six student records to two databases, either copied to both or split by name, then one database crashes",
    intro:
      "Pick <b>replicate</b> or <b>partition</b>, then step through writes, reads, and a crash.",
    controls(ui) {
      ui.seg(
        "mode",
        "state style",
        [
          ["rep", "replicate (full copies)"],
          ["part", "partition (A–G | H–Z)"],
        ],
        "rep",
      );
    },
    setup(S, ui) {
      const rep = ui.values.mode === "rep";
      S.node("app", 110, 210, { shape: "box", w: 84, label: "app" });
      S.node("db1", 470, 110, {
        shape: "box",
        w: 96,
        label: "DB1",
        sub: rep ? "full copy" : "students A–G",
      });
      S.node("db2", 470, 310, {
        shape: "box",
        w: 96,
        label: "DB2",
        sub: rep ? "full copy" : "students H–Z",
      });
      S.link("app", "db1");
      S.link("app", "db2");
      S.data.n = { db1: 0, db2: 0 };
    },
    steps: [
      {
        say: (ui) =>
          ui.values.mode === "rep"
            ? "<b>Replication</b>: every write goes to <i>both</i> databases. Each holds a full copy."
            : "<b>Partitioning</b> (sharding): each record goes to the one database that owns its range. Each holds only its share.",
        run: async (S, ui) => {
          const rep = ui.values.mode === "rep";
          for (const r of RECS) {
            const tg = rep ? ["db1", "db2"] : [owner(r)];
            await S.all(tg.map((d) => S.msg("app", d, { label: r, dur: 450 })));
            tg.forEach((d) => {
              const k = S.data.n[d]++;
              S.text(
                `rec:${d}:${r}`,
                548 + (k % 3) * 74,
                (d === "db1" ? 96 : 296) + Math.floor(k / 3) * 22,
                r,
                { mono: true, size: 13, anchor: "start" },
              );
            });
          }
        },
      },
      {
        say: (ui) =>
          ui.values.mode === "rep"
            ? "Reads can go to <b>either copy</b>, which spreads the read load: Grace from DB1, Mei from DB2."
            : "A read must go to the record's <b>owner</b>: Grace from DB1, Mei from DB2.",
        run: async (S) => {
          await S.all([
            S.msg("app", "db1", { label: "get Grace", dur: 600 }),
            S.msg("app", "db2", { label: "get Mei", dur: 600 }),
          ]);
          await S.all([
            S.msg("db1", "app", { color: "ok", dur: 600 }),
            S.msg("db2", "app", { color: "ok", dur: 600 }),
          ]);
        },
      },
      {
        say: "DB2 <b>crashes</b>.",
        run: async (S) => {
          S.setNode("db2", { state: "dead" });
          RECS.forEach((r) => {
            const e = S.items[`rec:db2:${r}`];
            if (e) e.style.opacity = 0.3;
          });
          await S.pulse(470, 310, { color: "bad", r: 50 });
        },
      },
      {
        ask: (ui) => ({
          q: "DB2 is down. Can the app still read Mei's record?",
          options: ["Yes", "No"],
          answer: ui.values.mode === "rep" ? 0 : 1,
          why:
            ui.values.mode === "rep"
              ? "DB1 holds a full copy. Replication buys <b>availability</b>."
              : "Mei lives only on DB2. Partitioning buys capacity, not availability. Alice, Bao and Grace are still fine.",
        }),
        say: (ui) =>
          ui.values.mode === "rep"
            ? "DB1 has a copy, so Mei's record is still there. The price is that every write must reach every copy and the copies must agree (session 4: consistency)."
            : "Mei is <b>unavailable</b>, while A–G students are still readable. Real systems combine both: partition for capacity, replicate each partition for availability.",
        run: async (S, ui) => {
          if (ui.values.mode === "rep") {
            await S.msg("app", "db1", { label: "get Mei", dur: 700 });
            await S.msg("db1", "app", {
              label: "Mei ✓",
              color: "ok",
              dur: 700,
            });
          } else {
            await S.msg("app", "db2", {
              label: "get Mei",
              drop: 0.75,
              dur: 800,
            });
            S.text("unav", 110, 290, "Mei unavailable", {
              mono: true,
              size: 13,
              color: "bad",
              weight: 600,
            });
            await S.msg("app", "db1", { label: "get Alice", dur: 600 });
            await S.msg("db1", "app", {
              label: "Alice ✓",
              color: "ok",
              dur: 600,
            });
          }
        },
      },
    ],
  });

  /* 8 ─ failure models */
  scene("failures", {
    view: "0 0 800 360",
    label:
      "Space-time diagram of a client request to a server under crash, omission, timing, response and Byzantine failures",
    intro:
      "Pick a failure model. Step 1 is a healthy request. Step 2 is the same request under that failure.",
    controls(ui) {
      ui.seg(
        "m",
        "failure",
        [
          ["crash", "crash"],
          ["omit", "omission"],
          ["timing", "timing"],
          ["resp", "response"],
          ["byz", "Byzantine"],
        ],
        "crash",
      );
    },
    setup(S) {
      S.lane("cA", 80, "client A", { x0: 106, x1: 784 });
      S.lane("srv", 180, "server", { x0: 106, x1: 784 });
      S.lane("cB", 280, "client B", { x0: 106, x1: 784 });
    },
    steps: [
      {
        say: "A healthy exchange: client A asks for <code>x</code> and gets <code>x = 5</code> back <b>before its deadline</b>.",
        run: async (S) => {
          S.line("dl1", 330, 60, 330, 100, { color: "accent", sw: 2 });
          S.text("dl1t", 330, 50, "deadline", {
            mono: true,
            size: 11,
            color: "accent",
          });
          await S.arrow("q1", "cA", 140, "srv", 200, {
            label: "read x",
            dx: -16,
          });
          await S.arrow("r1", "srv", 215, "cA", 275, {
            label: "x = 5",
            color: "ok",
            dx: 18,
          });
        },
      },
      {
        say: (ui) =>
          ({
            crash:
              "<b>Crash</b>: the server halts. It worked fine until it stopped. The request lands on a dead machine.",
            omit: "<b>Omission</b>: the server is up, but its reply is <b>lost</b> on the way out (a send omission).",
            timing:
              "<b>Timing</b>: the right answer, but <b>too late</b>. It lands after the deadline.",
            resp: "<b>Response</b>: an answer arrives on time, but it's <b>wrong</b>: x = 7.",
            byz: "<b>Byzantine</b>: the server tells A that x = 5 and tells B that x = 9. Both replies look perfectly valid.",
          })[ui.values.m],
        run: async (S, ui) => {
          const m = ui.values.m;
          S.line("dl2", 560, 60, 560, 100, { color: "accent", sw: 2 });
          S.text("dl2t", 560, 50, "deadline", {
            mono: true,
            size: 11,
            color: "accent",
          });
          if (m === "crash") {
            xmark(S, "cx", 380, 180);
            S.text("cxt", 380, 206, "crash", {
              mono: true,
              size: 11,
              color: "bad",
            });
            S.line("deadseg", 392, 180, 780, 180, {
              color: "bad",
              sw: 3,
              dash: "3 5",
            });
          }
          const reqs = [
            S.arrow("q2", "cA", 400, "srv", 460, {
              label: "read x",
              dx: -16,
            }),
          ];
          if (m === "byz") {
            S.line("dl3", 560, 260, 560, 300, { color: "accent", sw: 2 });
            reqs.push(
              S.arrow("q3", "cB", 400, "srv", 460, {
                label: "read x",
                dx: -16,
              }),
            );
          }
          await S.all(reqs);
          if (m === "omit") {
            const ln = S.line("lost", 475, 173, 475, 173, {
              color: "msg",
              sw: 2,
              layer: "top",
            });
            await S.tween(500, (t) => {
              ln.setAttribute("x2", 475 + 30 * t);
              ln.setAttribute("y2", 173 - 45 * t);
            });
            xmark(S, "ox", 505, 128);
            S.text("oxt", 540, 128, "lost", {
              mono: true,
              size: 11,
              color: "bad",
              anchor: "start",
            });
          }
          if (m === "timing")
            await S.arrow("r2", "srv", 610, "cA", 670, {
              label: "x = 5 (late)",
              color: "warn",
              dx: 30,
            });
          if (m === "resp")
            await S.arrow("r2", "srv", 475, "cA", 535, {
              label: "x = 7",
              color: "bad",
              dx: 18,
            });
          if (m === "byz")
            await S.all([
              S.arrow("r2", "srv", 475, "cA", 535, {
                label: "x = 5",
                dx: 18,
              }),
              S.arrow("r3", "srv", 475, "cB", 535, {
                label: "x = 9",
                dx: 18,
              }),
            ]);
          if (m === "crash" || m === "omit")
            S.text("sil", 650, 80, "… silence", {
              mono: true,
              size: 13,
              color: "muted",
              weight: 600,
            });
        },
      },
      {
        ask: (ui) =>
          ui.values.m === "crash" || ui.values.m === "omit"
            ? {
                q: "Client A heard nothing by its deadline. Can it tell whether the server crashed or just lost the reply?",
                options: ["Yes", "No"],
                answer: 1,
                why: "Both look like silence. In an asynchronous system it might even just be slow. That's why crash and omission are hard to tell apart.",
              }
            : null,
        say: (ui) =>
          ({
            crash:
              "What A sees: <b>silence</b>. Identical to omission, and to a server that is just slow.",
            omit: "What A sees: <b>silence</b>. Exactly what a crash looks like from outside.",
            timing:
              'What A sees: a <b>late</b> answer. The book counts "too late" as a performance failure.',
            resp: "What A sees: a <b>wrong</b> value, delivered on time. A value failure.",
            byz: "What A and B see: <b>conflicting</b> answers that each look legitimate. Only comparing notes reveals it. Tolerating this needs 3f + 1 nodes (book §8.2).",
          })[ui.values.m],
        run: async (S, ui) => {
          const sees = {
            crash: "sees: silence",
            omit: "sees: silence",
            timing: "sees: late answer",
            resp: "sees: wrong answer",
            byz: "sees: conflicting answers",
          }[ui.values.m];
          S.rect("seeb", 560, 316, 224, 34, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: "accent",
          });
          S.text("see", 672, 333, "client " + sees, {
            mono: true,
            size: 12,
            weight: 600,
            color: "accent",
          });
          await S.wait(200);
        },
      },
    ],
  });

  /* 9 ─ scaling out */
  function load(S, id, x, y, pct) {
    S.rect(id + ":bg", x - 50, y, 100, 10, {
      rx: 5,
      fill: "var(--surface-2)",
      stroke: "line",
      layer: "top",
    });
    S.rect(id + ":fg", x - 50, y, Math.min(100, pct), 10, {
      rx: 5,
      fill: pct > 100 ? "bad" : pct > 70 ? "warn" : "ok",
      stroke: pct > 100 ? "bad" : pct > 70 ? "warn" : "ok",
      layer: "top",
    });
    S.text(id + ":t", x + 58, y + 5, `${pct}%`, {
      mono: true,
      size: 12,
      anchor: "start",
      color: pct > 100 ? "bad" : "muted",
      layer: "top",
    });
  }
  scene("scale", {
    label:
      "A central server overloads as clients grow, then the work is partitioned across three servers and replicated near distant users",
    intro: "One central server. Step to add users and watch where it breaks.",
    setup(S) {
      S.node("srv", 400, 210, { shape: "box", w: 92, label: "server" });
      [0, 1, 2].forEach((i) =>
        S.node("c" + i, 90, 120 + i * 90, { r: 14, label: "", sub: "" }),
      );
    },
    steps: [
      {
        say: "Three users, one server. Load is fine.",
        run: async (S) => {
          await S.all(
            [0, 1, 2].map((i) => S.msg("c" + i, "srv", { dur: 700 })),
          );
          load(S, "L", 400, 250, 30);
          await S.all(
            [0, 1, 2].map((i) =>
              S.msg("srv", "c" + i, { dur: 600, color: "ok" }),
            ),
          );
        },
      },
      {
        say: "Twelve users. The one server runs out of CPU, disk I/O and network: <b>size scalability</b> hits its limit. Requests queue and some are dropped.",
        run: async (S) => {
          for (let i = 3; i < 12; i++)
            S.node("c" + i, 60 + (i % 3) * 50, 60 + Math.floor(i / 3) * 72, {
              r: 12,
              label: "",
            });
          [0, 1, 2].forEach((i) => S.moveNode("c" + i, 60 + i * 50, 60, 0));
          await S.all(
            [...Array(12).keys()].map((i) =>
              later(S, i * 60, () =>
                S.msg("c" + i, "srv", {
                  dur: 700,
                  drop: i % 4 === 3 ? 0.85 : null,
                }),
              ),
            ),
          );
          load(S, "L", 400, 250, 140);
          S.setNode("srv", { state: "bad", sub: "overloaded" });
        },
      },
      {
        say: "<b>Partition</b> the work: three servers, each owning one range of keys. Each request goes to its range's owner, and each server carries about a third of the load.",
        run: async (S) => {
          S.setNode("srv", { state: "idle", label: "H–P", sub: "" });
          S.remove("L:bg");
          S.remove("L:fg");
          S.remove("L:t");
          S.node("s1", 400, 80, { shape: "box", w: 92, label: "A–G" });
          S.node("s3", 400, 340, { shape: "box", w: 92, label: "Q–Z" });
          await S.all(
            [...Array(12).keys()].map((i) =>
              later(S, i * 50, () =>
                S.msg("c" + i, ["s1", "srv", "s3"][i % 3], { dur: 700 }),
              ),
            ),
          );
          load(S, "L1", 400, 112, 45);
          load(S, "L", 400, 242, 50);
          load(S, "L3", 400, 372, 45);
        },
      },
      {
        say: "Far-away users pay <b>120 ms</b> per trip. <b>Replicate</b> a copy near them and reads take <b>8 ms</b>: geographical scalability. The cost is keeping copies consistent. The third technique, <b>hiding latency</b>, means doing useful work instead of blocking, such as checking a form on the client.",
        run: async (S) => {
          [0, 1, 2].forEach((i) =>
            S.node("f" + i, 740, 130 + i * 70, { r: 12, label: "" }),
          );
          S.text("far", 740, 92, "far users", {
            mono: true,
            size: 12,
            color: "muted",
          });
          await S.all(
            [0, 1, 2].map((i) =>
              S.msg("f" + i, "srv", {
                dur: 1600,
                label: i === 1 ? "120 ms" : "",
                color: "warn",
              }),
            ),
          );
          S.node("rep", 640, 210, {
            shape: "box",
            w: 84,
            label: "replica",
            sub: "H–P copy",
            state: "hi",
          });
          S.link("srv", "rep", { dash: "5 5", color: "accent" });
          await S.all(
            [0, 1, 2].map((i) =>
              S.msg("f" + i, "rep", {
                dur: 350,
                label: i === 1 ? "8 ms" : "",
                color: "ok",
              }),
            ),
          );
          await S.msg("srv", "rep", {
            label: "sync",
            color: "accent",
            dur: 700,
          });
        },
      },
    ],
  });

  page();
})();
