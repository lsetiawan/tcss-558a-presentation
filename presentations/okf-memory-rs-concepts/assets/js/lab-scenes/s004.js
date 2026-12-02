/* Session 004 lab scenes, copied from tcss-558a
 * lectures/.../session-004/visual/src.html (code unchanged; prettier re-indented it). Scene ids get the
 * "s004-" prefix (lab.js deck patch). */
Lab.prefix = "s004-";
(function () {
  "use strict";
  const { scene, page } = Lab;
  const later = (S, ms, fn) => S.wait(ms).then(fn);
  const ring = (n, cx = 400, cy = 215, r = 150) =>
    [...Array(n).keys()].map((i) => {
      const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
      return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    });
  const R8 = ring(8);

  /* 1 ─ why a local lock fails */
  scene("locallock", {
    label:
      "Three machines; the variable x and its lock live on OS 2; OS 1 and OS 3 update x over the network and lose an update",
    intro:
      "x = 10 lives on OS 2. Both OS 1 and OS 3 want to add 1 to it, so the right answer is 12.",
    setup(S) {
      S.node("os1", 130, 230, { shape: "box", w: 96, label: "OS 1" });
      S.node("os2", 400, 230, {
        shape: "box",
        w: 120,
        h: 64,
        label: "OS 2",
        sub: "x = 10",
      });
      S.node("os3", 670, 230, { shape: "box", w: 96, label: "OS 3" });
      S.link("os1", "os2");
      S.link("os3", "os2");
      S.text("xval", 400, 140, "x = 10", {
        mono: true,
        size: 18,
        weight: 600,
      });
    },
    steps: [
      {
        say: "A thread on OS 2 takes OS 2's lock. Other threads <b>on OS 2</b> will respect it: they share OS 2's memory.",
        run: async (S) => {
          S.rect("lk", 330, 290, 140, 30, {
            rx: 6,
            stroke: "accent",
            fill: "var(--surface-2)",
          });
          S.text("lkt", 400, 305, "lock: held (local)", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          await S.pulse(400, 230, { r: 40 });
        },
      },
      {
        ask: {
          q: "OS 1 and OS 3 each read x over the network, add 1, and write it back. Does OS 2's lock stop them?",
          options: ["Yes, they wait for it", "No, they never see it"],
          answer: 1,
          why: "The lock lives in OS 2's memory. Remote nodes don't share that memory, so for them the lock doesn't exist.",
        },
        say: "Both remote nodes read <b>x = 10</b> at the same time. Neither knows the lock exists.",
        run: async (S) => {
          await S.all([
            S.msg("os1", "os2", { label: "read x" }),
            S.msg("os3", "os2", { label: "read x" }),
          ]);
          await S.all([
            S.msg("os2", "os1", { label: "10", color: "ok" }),
            S.msg("os2", "os3", { label: "10", color: "ok" }),
          ]);
          S.setNode("os1", { sub: "computes 11" });
          S.setNode("os3", { sub: "computes 11" });
        },
      },
      {
        say: "Both write back 11. One update is <b>lost</b>: x should be 12. Mutual exclusion across machines has to be built from <b>messages</b>. The next three scenes show three ways.",
        run: async (S) => {
          await S.all([
            S.msg("os1", "os2", { label: "x = 11" }),
            later(S, 250, () => S.msg("os3", "os2", { label: "x = 11" })),
          ]);
          S.text("xval", 400, 140, "x = 11   (should be 12)", {
            mono: true,
            size: 18,
            weight: 600,
            color: "bad",
          });
          S.setNode("os2", { state: "bad", sub: "x = 11" });
          S.text(
            "algs",
            400,
            380,
            "token ring  ·  centralized  ·  distributed",
            { mono: true, size: 14, color: "accent", weight: 600 },
          );
        },
      },
    ],
  });

  /* 2 ─ token ring */
  const tokenTo = async (S, a, b, o = {}) => {
    S.setNode("p" + a, { badge: "" });
    await S.msg("p" + a, "p" + b, {
      label: "token",
      color: "accent",
      dur: 550,
      drop: o.drop,
    });
    if (o.drop == null)
      S.setNode("p" + b, { badge: "TOKEN", badgeColor: "accent" });
  };
  const useCS = async (S, i) => {
    S.setNode("p" + i, { state: "ok", sub: "in critical region" });
    await S.msg("p" + i, "res", { color: "ok", dur: 500 });
    S.text("rest", 400, 230, "held by P" + i, {
      mono: true,
      size: 12,
      color: "ok",
    });
    await S.wait(500);
    S.text("rest", 400, 230, "free", {
      mono: true,
      size: 12,
      color: "muted",
    });
    S.setNode("p" + i, { state: "idle", sub: "done" });
  };
  scene("tokenring", {
    label:
      "Eight processes in a ring pass a single token; holders that want the resource enter the critical region; a dead neighbour is skipped or the token is lost",
    intro:
      "P0 starts with the token. P2 and P5 want the resource (marked <i>wants D</i>).",
    controls(ui) {
      ui.seg(
        "sc",
        "scenario",
        [
          ["skip", "P7 is down"],
          ["lost", "holder crashes"],
        ],
        "skip",
      );
    },
    setup(S, ui) {
      R8.forEach(([x, y], i) =>
        S.node("p" + i, x, y, {
          label: "P" + i,
          sub: i === 2 || i === 5 ? "wants D" : "",
        }),
      );
      for (let i = 0; i < 8; i++) S.link("p" + i, "p" + ((i + 1) % 8));
      S.node("res", 400, 205, {
        shape: "box",
        w: 110,
        h: 44,
        label: "resource D",
      });
      S.text("rest", 400, 230, "free", {
        mono: true,
        size: 12,
        color: "muted",
      });
      S.setNode("p0", { badge: "TOKEN", badgeColor: "accent" });
      if (ui.values.sc === "skip")
        S.setNode("p7", { state: "dead", sub: "down" });
    },
    steps: [
      {
        say: "P0 holds the token but doesn't need D, so it passes the token to P1. P1 doesn't need it either and passes it to P2.",
        run: async (S) => {
          await tokenTo(S, 0, 1);
          await tokenTo(S, 1, 2);
        },
      },
      {
        say: "P2 wants D. It enters the critical region <b>once</b>, releases, then passes the token on. It may not re-enter with the same token.",
        run: async (S) => {
          await useCS(S, 2);
          await tokenTo(S, 2, 3);
        },
      },
      {
        say: "P3 and P4 pass. P5 uses D once.",
        run: async (S) => {
          await tokenTo(S, 3, 4);
          await tokenTo(S, 4, 5);
          await useCS(S, 5);
        },
      },
      {
        say: (ui) =>
          ui.values.sc === "skip"
            ? "P5 → P6 → P7, but P7 is down and never acknowledges the hand-off. P6 <b>skips</b> it and passes to P0. That's why everyone must know the ring."
            : "P6 gets the token, starts using D, and <b>crashes</b>. The token dies with it.",
        run: async (S, ui) => {
          await tokenTo(S, 5, 6);
          if (ui.values.sc === "skip") {
            await tokenTo(S, 6, 7, { drop: 0.85 });
            S.setNode("p6", { badge: "TOKEN", badgeColor: "accent" });
            S.link("p6", "p0", { dash: "5 5", color: "accent" });
            await tokenTo(S, 6, 0);
          } else {
            S.setNode("p6", { state: "ok", sub: "in critical region" });
            await S.msg("p6", "res", { color: "ok", dur: 500 });
            S.setNode("p6", { state: "dead", badge: "", sub: "crashed" });
            S.text("rest", 400, 230, "token lost?", {
              mono: true,
              size: 12,
              color: "bad",
            });
          }
        },
      },
      {
        ask: (ui) =>
          ui.values.sc === "lost"
            ? {
                q: "P1 usually sees the token about once an hour. It hasn't for 24 hours. Can it conclude the token is lost?",
                options: ["Yes, regenerate it now", "Not for sure"],
                answer: 1,
                why: "The gap between sightings is unbounded: someone may just be using D for a long time. And if two nodes regenerate, there are two tokens. Exactly one node must do it, which is why we need leader election.",
              }
            : null,
        say: (ui) =>
          ui.values.sc === "skip"
            ? "The token keeps circling even when nobody wants D, so messages per entry range from 1 to ∞. Each node waits at most N − 1 hand-offs: fair, but linear."
            : "P1 waits… 1 h, 6 h, 24 h. <b>Lost, or just slow?</b> It can't know. Someone has to regenerate exactly one token: a job for an elected leader.",
        run: async (S, ui) => {
          if (ui.values.sc === "skip") {
            for (let i = 0; i < 4; i++) await tokenTo(S, i, i + 1);
            S.text(
              "idle",
              400,
              20,
              "circulating with no takers: messages but no entries",
              { mono: true, size: 12, color: "warn" },
            );
          } else {
            await S.tween(1800, (t) =>
              S.setNode("p1", {
                state: "warn",
                sub: `no token for ${Math.round(1 + t * 23)} h`,
              }),
            );
          }
        },
      },
    ],
  });

  /* 3 ─ centralized */
  scene("central", {
    label:
      "A coordinator grants P1 access, queues P2's request, grants P2 after P1 releases, then crashes",
    intro:
      "Three processes and a coordinator with an empty queue. This follows the book's Figure 5.14.",
    setup(S) {
      S.node("c", 400, 100, { shape: "box", w: 120, label: "coordinator" });
      S.rect("qb", 500, 80, 170, 40, { rx: 8, fill: "var(--surface-2)" });
      S.text("q", 585, 100, "queue: (empty)", {
        mono: true,
        size: 12,
        color: "muted",
      });
      [
        ["p0", 170],
        ["p1", 400],
        ["p2", 630],
      ].forEach(([id, x]) => S.node(id, x, 320, { label: id.toUpperCase() }));
      ["p0", "p1", "p2"].forEach((p) => S.link(p, "c"));
      S.text("cnt", 20, 400, "messages: 0", {
        mono: true,
        size: 13,
        anchor: "start",
        color: "muted",
      });
      S.data.m = 0;
    },
    steps: [
      {
        say: "P1 sends <b>REQUEST</b>. D is free, so the coordinator replies <b>OK</b> and P1 enters the critical region.",
        run: async (S) => {
          await S.msg("p1", "c", { label: "REQUEST" });
          S.data.m++;
          await S.msg("c", "p1", { label: "OK", color: "ok" });
          S.data.m++;
          S.setNode("p1", { state: "ok", sub: "in critical region" });
          S.text("cnt", 20, 400, `messages: ${S.data.m}`, {
            mono: true,
            size: 13,
            anchor: "start",
            color: "muted",
          });
        },
      },
      {
        ask: {
          q: "Now P2 sends REQUEST while P1 is still inside. What does the coordinator send back?",
          options: ["OK", "Nothing yet; P2 goes in the queue"],
          answer: 1,
          why: 'D is busy, so the coordinator holds the request. Some versions send an explicit "denied" instead, but either way P2 waits its turn.',
        },
        say: "The coordinator <b>doesn't reply</b>. It queues P2, and P2 blocks.",
        run: async (S) => {
          await S.msg("p2", "c", { label: "REQUEST" });
          S.text("q", 585, 100, "queue: P2", {
            mono: true,
            size: 12,
            color: "warn",
            weight: 600,
          });
          S.setNode("p2", { state: "warn", sub: "waiting" });
        },
      },
      {
        say: "P1 finishes and sends <b>RELEASE</b>.",
        run: async (S) => {
          await S.msg("p1", "c", { label: "RELEASE" });
          S.data.m++;
          S.setNode("p1", { state: "idle", sub: "" });
          S.text("cnt", 20, 400, `messages: ${S.data.m}`, {
            mono: true,
            size: 13,
            anchor: "start",
            color: "muted",
          });
        },
      },
      {
        say: "The coordinator dequeues the head of its queue and sends P2 <b>OK</b>. Per entry: request + grant + release = <b>3 messages</b>, granted in arrival order.",
        run: async (S) => {
          S.text("q", 585, 100, "queue: (empty)", {
            mono: true,
            size: 12,
            color: "muted",
          });
          await S.msg("c", "p2", { label: "OK", color: "ok" });
          S.setNode("p2", { state: "ok", sub: "in critical region" });
          S.text("cnt", 20, 400, "3 messages per entry: REQUEST, OK, RELEASE", {
            mono: true,
            size: 13,
            anchor: "start",
            color: "accent",
            weight: 600,
          });
        },
      },
      {
        say: "Now the coordinator <b>crashes</b>. P0's request vanishes, and P0 can't tell a dead coordinator from a busy one. <b>Single point of failure.</b>",
        run: async (S) => {
          S.setNode("c", { state: "dead" });
          await S.msg("p0", "c", { label: "REQUEST", drop: 0.85 });
          S.setNode("p0", { state: "warn", sub: "dead? or busy?" });
          S.text("spof", 400, 30, "single point of failure", {
            mono: true,
            size: 14,
            color: "bad",
            weight: 600,
          });
        },
      },
    ],
  });

  /* 4 ─ Ricart–Agrawala trace */
  scene("ricart", {
    label:
      "P0 and P2 broadcast timestamped requests; P1 replies OK to both; the lower timestamp wins and the loser waits in the winner's queue",
    intro:
      "P0 and P2 both want resource D. P1 doesn't. P0's Lamport time is 8; choose P2's.",
    controls(ui) {
      ui.seg(
        "t2",
        "P2's timestamp",
        [
          [12, "12 (Figure 5.15)"],
          [5, "5"],
          [8, "8 (tie)"],
        ],
        12,
      );
    },
    setup(S, ui) {
      S.node("p0", 170, 310, { label: "P0", sub: "wants D · ts 8" });
      S.node("p1", 400, 100, { label: "P1", sub: "not interested" });
      S.node("p2", 630, 310, {
        label: "P2",
        sub: `wants D · ts ${ui.values.t2}`,
      });
      S.link("p0", "p1");
      S.link("p1", "p2");
      S.link("p0", "p2");
      S.node("res", 400, 250, {
        shape: "box",
        w: 110,
        h: 40,
        label: "resource D",
      });
    },
    steps: [
      {
        say: (ui) =>
          `Each requester sends REQUEST(D, its ID, its Lamport time) to <b>everyone</b>: P0 with 8, P2 with ${ui.values.t2}.`,
        run: async (S, ui) => {
          const t2 = ui.values.t2;
          await S.all([
            S.msg("p0", "p1", { label: "REQ 8" }),
            S.msg("p0", "p2", { label: "REQ 8", arc: 30 }),
            S.msg("p2", "p1", { label: `REQ ${t2}` }),
            S.msg("p2", "p0", { label: `REQ ${t2}`, arc: 30 }),
          ]);
        },
      },
      {
        say: 'P1 doesn\'t want D, so it replies <b>OK</b> to both right away. P1 is "off the game, so you guys can fight".',
        run: async (S) => {
          await S.all([
            S.msg("p1", "p0", { label: "OK", color: "ok" }),
            S.msg("p1", "p2", { label: "OK", color: "ok" }),
          ]);
        },
      },
      {
        ask: (ui) => {
          const t2 = ui.values.t2,
            w = t2 < 8 ? 2 : 0;
          return {
            q: `P0 (ts 8) and P2 (ts ${t2}) each see the other's request. Who enters first?`,
            options: ["P0", "P2"],
            answer: w === 0 ? 0 : 1,
            why:
              t2 === 8
                ? "A tie on Lamport time is broken by process ID: (8, P0) &lt; (8, P2). Everyone applies the same rule, so everyone agrees. That's the total order the algorithm needs."
                : `The lowest timestamp wins: ${Math.min(
                    8,
                    t2,
                  )} &lt; ${Math.max(
                    8,
                    t2,
                  )}. Everyone agrees on the order of timestamps, so nobody argues.`,
          };
        },
        say: (ui) => {
          const t2 = ui.values.t2;
          const [w, l] = t2 < 8 ? ["P2", "P0"] : ["P0", "P2"];
          return `${l} sees it lost, so it sends ${w} <b>OK</b>. ${w} sees its own request is lower${
            t2 === 8 ? " (tie, lower ID)" : ""
          }, so it <b>queues</b> ${l}'s request and doesn't reply yet.`;
        },
        run: async (S, ui) => {
          const t2 = ui.values.t2;
          const [w, l] = t2 < 8 ? ["p2", "p0"] : ["p0", "p2"];
          await S.msg(l, w, { label: "OK", color: "ok", arc: 30 });
          S.setNode(w, { sub: `queue: ${l.toUpperCase()}` });
          S.setNode(l, { state: "warn", sub: "waiting for 1 more OK" });
        },
      },
      {
        say: (ui) =>
          `${
            ui.values.t2 < 8 ? "P2" : "P0"
          } has OKs from all N − 1 = 2 others, so it <b>enters</b> the critical region.`,
        run: async (S, ui) => {
          const w = ui.values.t2 < 8 ? "p2" : "p0";
          S.setNode(w, { state: "ok" });
          await S.msg(w, "res", { color: "ok", dur: 500 });
          S.setNode("res", { sub: `held by ${w.toUpperCase()}` });
        },
      },
      {
        say: (ui) => {
          const [w, l] = ui.values.t2 < 8 ? ["P2", "P0"] : ["P0", "P2"];
          return `${w} exits and sends OK to everyone in its queue. ${l} now has all its OKs and enters. No deadlock, no starvation.`;
        },
        run: async (S, ui) => {
          const [w, l] = ui.values.t2 < 8 ? ["p2", "p0"] : ["p0", "p2"];
          S.setNode(w, { state: "idle", sub: "done · queue empty" });
          S.setNode("res", { sub: "" });
          await S.msg(w, l, { label: "OK", color: "ok", arc: 30 });
          S.setNode(l, { state: "ok", sub: "in critical region" });
          await S.msg(l, "res", { color: "ok", dur: 500 });
          S.setNode("res", { sub: `held by ${l.toUpperCase()}` });
        },
      },
    ],
  });

  /* 5 ─ cost and fragility */
  scene("racost", {
    label:
      "P0 broadcasts a request to N minus 1 peers and waits for every OK; with one peer crashed it waits forever",
    intro:
      "P0 wants D; nobody else does. Set N and whether one node has crashed.",
    controls(ui) {
      ui.range("n", "N processes", 3, 10, 1, 6);
      ui.seg(
        "cr",
        "",
        [
          ["no", "all alive"],
          ["yes", "one node crashed"],
        ],
        "no",
      );
    },
    setup(S, ui) {
      const N = ui.values.n,
        P = ring(N, 400, 205, 145);
      P.forEach(([x, y], i) =>
        S.node("q" + i, x, y, { label: "P" + i, r: 22 }),
      );
      for (let i = 1; i < N; i++) S.link("q0", "q" + i, { sw: 1 });
      S.setNode("q0", { state: "hi", sub: "wants D" });
      S.data.dead = ui.values.cr === "yes" ? Math.ceil(N / 2) : -1;
      if (S.data.dead > 0) S.setNode("q" + S.data.dead, { state: "dead" });
      S.text("cnt", 20, 400, "messages: 0", {
        mono: true,
        size: 13,
        anchor: "start",
        color: "muted",
      });
    },
    steps: [
      {
        say: (ui) =>
          `P0 sends REQUEST to all N − 1 = <b>${ui.values.n - 1}</b> others.`,
        run: async (S, ui) => {
          const N = ui.values.n;
          await S.all(
            [...Array(N - 1).keys()].map((k) =>
              S.msg("q0", "q" + (k + 1), { dur: 800 }),
            ),
          );
          S.text("cnt", 20, 400, `messages: ${N - 1}`, {
            mono: true,
            size: 13,
            anchor: "start",
            color: "muted",
          });
        },
      },
      {
        say: (ui) =>
          ui.values.cr === "yes"
            ? `Every live node replies OK… except P${Math.ceil(
                ui.values.n / 2,
              )}, which is dead and stays silent.`
            : "Every node replies OK.",
        run: async (S, ui) => {
          const N = ui.values.n,
            d = S.data.dead;
          const live = [...Array(N - 1).keys()]
            .map((k) => k + 1)
            .filter((i) => i !== d);
          await S.all(
            live.map((i) => S.msg("q" + i, "q0", { dur: 800, color: "ok" })),
          );
          S.text(
            "cnt",
            20,
            400,
            `messages: ${N - 1 + live.length}   ·   OKs: ${live.length} of ${
              N - 1
            }`,
            { mono: true, size: 13, anchor: "start", color: "muted" },
          );
        },
      },
      {
        ask: (ui) =>
          ui.values.cr === "yes"
            ? {
                q: "P0 has every OK but one, from the crashed node. Will P0 ever enter?",
                options: ["Yes, a majority is enough", "No, it waits forever"],
                answer: 1,
                why: 'The algorithm needs OK from <b>every</b> other node. Silence is read as "not yet", so one crash blocks every requester: <b>N points of failure</b>.',
              }
            : null,
        say: (ui) =>
          ui.values.cr === "yes"
            ? "P0 waits forever. \"If any of the nodes is offline for any reason, then there's no progress.\" The book's patch: always reply (grant or deny), and use timeouts to declare nodes dead."
            : `All OKs in: P0 enters. Cost: 2(N − 1) = <b>${
                2 * (ui.values.n - 1)
              }</b> messages. Try a bigger N.`,
        run: async (S, ui) => {
          if (ui.values.cr === "yes") {
            S.setNode("q0", { state: "warn", sub: "waiting forever" });
            S.text("np", 400, 22, "N points of failure", {
              mono: true,
              size: 14,
              color: "bad",
              weight: 600,
            });
            await S.pulse(
              S.nodes["q" + S.data.dead].x,
              S.nodes["q" + S.data.dead].y,
              { color: "bad" },
            );
          } else {
            S.setNode("q0", { state: "ok", sub: "in critical region" });
            S.text(
              "cnt",
              20,
              400,
              `2(N − 1) = ${2 * (ui.values.n - 1)} messages per entry`,
              {
                mono: true,
                size: 13,
                anchor: "start",
                color: "accent",
                weight: 600,
              },
            );
            await S.pulse(400, 60, { color: "ok" });
          }
        },
      },
    ],
  });

  /* 6 ─ comparison bars */
  scene("compare", {
    view: "0 0 800 400",
    label:
      "Bar chart of messages per entry and delay before entry for the centralized, distributed and token-ring algorithms at a chosen N",
    intro: "Set N, then step: messages first, delay second.",
    controls(ui) {
      ui.range("n", "N processes", 2, 20, 1, 8);
    },
    setup(S, ui) {
      const N = ui.values.n;
      S.data.N = N;
      S.data.max = Math.max(38, 2 * (N - 1));
      const X0 = 200,
        W = 500;
      S.data.X0 = X0;
      S.data.W = W;
      S.text("h1", 20, 30, "MESSAGES PER ENTRY/EXIT", {
        mono: true,
        size: 12,
        color: "muted",
        anchor: "start",
        weight: 600,
      });
      S.text("h2", 20, 220, "DELAY BEFORE ENTRY (MTTU)", {
        mono: true,
        size: 12,
        color: "muted",
        anchor: "start",
        weight: 600,
      });
      ["Centralized", "Distributed", "Token ring"].forEach((n, i) => {
        S.text("l1" + i, 20, 64 + i * 42, n, {
          anchor: "start",
          size: 14,
          weight: 600,
        });
        S.text("l2" + i, 20, 254 + i * 42, n, {
          anchor: "start",
          size: 14,
          weight: 600,
        });
      });
      S.line("ax1", X0, 44, X0, 180, { color: "line" });
      S.line("ax2", X0, 234, X0, 370, { color: "line" });
      S.text("nlab", 780, 30, `N = ${N}`, {
        mono: true,
        size: 13,
        color: "accent",
        anchor: "end",
        weight: 600,
      });
    },
    steps: [
      {
        say: (ui) =>
          `Messages per entry at N = ${
            ui.values.n
          }: centralized always 3; distributed 2(N − 1) = ${
            2 * (ui.values.n - 1)
          }; token ring anywhere from 1 (someone is waiting) to ∞ (nobody wants D, the token circles forever).`,
        run: async (S) => {
          const { N, max, X0, W } = S.data,
            sc = (v) => (v / max) * W;
          const bars = [
            [3, "3", "accent"],
            [2 * (N - 1), `2(N − 1) = ${2 * (N - 1)}`, "msg"],
            [1, "1 … ∞", "warn"],
          ];
          await S.all(
            bars.map(([v, t, c], i) => {
              const r = S.rect("b1" + i, X0, 52 + i * 42, 0, 24, {
                rx: 4,
                fill: c,
                stroke: c,
              });
              return S.tween(800, (k) =>
                r.setAttribute("width", Math.max(1, sc(v) * k)),
              ).then(() =>
                S.text("v1" + i, X0 + sc(v) + 10, 64 + i * 42, t, {
                  mono: true,
                  size: 13,
                  anchor: "start",
                }),
              );
            }),
          );
          S.line("inf", X0 + sc(1), 64 + 84, X0 + W, 64 + 84, {
            color: "warn",
            dash: "4 5",
            sw: 2,
            arrow: true,
          });
          S.text("v12", X0 + W - 4, 64 + 84 - 18, "1 … ∞", {
            mono: true,
            size: 13,
            anchor: "end",
          });
        },
      },
      {
        say: (ui) =>
          `Delay before entry, sending one message at a time: centralized 2; distributed 2(N − 1) = ${
            2 * (ui.values.n - 1)
          }; token ring 0 (you hold it) to N − 1 = ${ui.values.n - 1} hops.`,
        run: async (S) => {
          const { N, max, X0, W } = S.data,
            sc = (v) => (v / max) * W;
          const bars = [
            [0, 2, "2", "accent"],
            [0, 2 * (N - 1), `${2 * (N - 1)}`, "msg"],
            [0, N - 1, `0 … ${N - 1}`, "warn"],
          ];
          await S.all(
            bars.map(([a, b, t, c], i) => {
              const r = S.rect("b2" + i, X0, 242 + i * 42, 0, 24, {
                rx: 4,
                fill: c,
                stroke: c,
                opacity: i === 2 ? 0.55 : 1,
              });
              return S.tween(800, (k) =>
                r.setAttribute("width", Math.max(1, sc(b) * k)),
              ).then(() =>
                S.text("v2" + i, X0 + sc(b) + 10, 254 + i * 42, t, {
                  mono: true,
                  size: 13,
                  anchor: "start",
                }),
              );
            }),
          );
        },
      },
      {
        say: "The book's irony: the distributed algorithm is the most fragile (N points of failure), so the simple <b>centralized</b> algorithm is the one widely used in practice.",
        run: async (S) => {
          const { X0 } = S.data;
          [
            ["SPOF", "bad"],
            ["N points of failure", "bad"],
            ["lost token", "warn"],
          ].forEach(([t, c], i) =>
            S.text("f" + i, 780, 64 + i * 42, t, {
              mono: true,
              size: 12,
              anchor: "end",
              color: c,
              weight: 600,
            }),
          );
          await S.pulse(X0 + 30, 64, { color: "accent" });
        },
      },
    ],
  });

  /* 7 ─ bully */
  const bset = (S, i, o) => S.setNode("b" + i, o);
  scene("bully", {
    label:
      "Eight processes; leader P7 crashes; the initiator sends ELECTION to higher IDs, higher live nodes reply OK and take over, P6 wins, then P7 recovers and bullies everyone",
    intro:
      "Eight processes, P0–P7. P7 is the leader. Pick who notices first when it crashes.",
    controls(ui) {
      ui.seg(
        "init",
        "who notices",
        [
          [4, "P4 (Figure 5.20)"],
          [1, "P1"],
        ],
        4,
      );
    },
    setup(S) {
      R8.forEach(([x, y], i) =>
        S.node("b" + i, x, y, { label: "P" + i, sub: "id " + i }),
      );
      for (let i = 0; i < 8; i++)
        for (let j = i + 1; j < 8; j++) S.link("b" + i, "b" + j, { sw: 0.6 });
      bset(S, 7, { state: "leader", badge: "LEADER" });
    },
    steps: [
      {
        say: (ui) =>
          `Leader P7 <b>crashes</b>. P${ui.values.init} sends it a request and gets nothing back.`,
        run: async (S, ui) => {
          bset(S, 7, { state: "dead", badge: "" });
          await S.msg("b" + ui.values.init, "b7", {
            label: "request",
            drop: 0.85,
          });
          bset(S, ui.values.init, { state: "warn", sub: "leader gone?" });
        },
      },
      {
        say: (ui) =>
          `P${ui.values.init} sends <b>ELECTION</b> to every process with a <b>higher</b> ID.`,
        run: async (S, ui) => {
          const i = ui.values.init;
          await S.all(
            [...Array(7 - i).keys()].map((k) =>
              S.msg("b" + i, "b" + (i + 1 + k), {
                color: "warn",
                dur: 800,
                label: k === 0 ? "ELECTION" : "",
                drop: i + 1 + k === 7 ? 0.85 : null,
              }),
            ),
          );
        },
      },
      {
        say: (ui) =>
          `Every live higher process replies <b>OK</b>: "I'll take it from here." P${ui.values.init}'s job is done.`,
        run: async (S, ui) => {
          const i = ui.values.init,
            ups = [...Array(6 - i).keys()].map((k) => i + 1 + k);
          await S.all(
            ups.map((j) =>
              S.msg("b" + j, "b" + i, {
                color: "ok",
                dur: 700,
                label: j === i + 1 ? "OK" : "",
              }),
            ),
          );
          bset(S, i, { state: "idle", sub: "id " + i });
          ups.forEach((j) =>
            bset(S, j, { state: "warn", sub: "holding election" }),
          );
        },
      },
      {
        ask: (ui) => ({
          q: `P${
            ui.values.init + 1
          }–P6 now each hold their own election. Who ends up leader?`,
          options: [`P${ui.values.init + 1}`, "P6", "P7"],
          answer: 1,
          why: "Each one challenges everyone above it. Every node up to P5 gets an OK from someone higher and backs off. P6 challenges only P7, which is dead, so nobody answers: P6 wins.",
        }),
        say: "Each one sends ELECTION upward and gets OK from anyone higher who's alive. Only <b>P6</b> hears nothing back, because P7 is dead.",
        run: async (S, ui) => {
          const i = ui.values.init,
            ups = [...Array(6 - i).keys()].map((k) => i + 1 + k);
          const el = [];
          ups.forEach((a) => {
            for (let b = a + 1; b <= 7; b++) el.push([a, b]);
          });
          await S.all(
            el.map(([a, b]) =>
              S.msg("b" + a, "b" + b, {
                color: "warn",
                dur: 800,
                drop: b === 7 ? 0.85 : null,
              }),
            ),
          );
          await S.all(
            el
              .filter(([, b]) => b !== 7)
              .map(([a, b]) =>
                S.msg("b" + b, "b" + a, { color: "ok", dur: 700 }),
              ),
          );
          ups
            .filter((j) => j !== 6)
            .forEach((j) => bset(S, j, { state: "idle", sub: "id " + j }));
          bset(S, 6, { state: "hi", sub: "no one answered" });
        },
      },
      {
        say: "P6 wins and broadcasts <b>COORDINATOR</b> to everyone. One leader, and every live node agrees.",
        run: async (S) => {
          await S.all(
            [0, 1, 2, 3, 4, 5].map((j) =>
              S.msg("b6", "b" + j, {
                color: "accent",
                dur: 800,
                label: j === 4 ? "COORDINATOR" : "",
              }),
            ),
          );
          bset(S, 6, { state: "leader", badge: "LEADER", sub: "id 6" });
        },
      },
      {
        say: 'Later P7 <b>recovers</b>. It holds an election, nobody is higher, so it sends COORDINATOR and "bullies them into submission". The biggest guy in town always wins.',
        run: async (S) => {
          bset(S, 7, { state: "hi", sub: "recovered" });
          await S.wait(400);
          await S.all(
            [0, 1, 2, 3, 4, 5, 6].map((j) =>
              S.msg("b7", "b" + j, {
                color: "accent",
                dur: 800,
                label: j === 6 ? "COORDINATOR" : "",
              }),
            ),
          );
          bset(S, 6, { state: "idle", badge: "", sub: "id 6" });
          bset(S, 7, { state: "leader", badge: "LEADER", sub: "id 7" });
        },
      },
    ],
  });

  /* 8 ─ ring election */
  const nextLive = (i) => {
    let j = (i + 1) % 8;
    if (j === 7) j = 0;
    return j;
  };
  async function circulate(S, start, kind, list) {
    let cur = start;
    const L = list.slice();
    do {
      const nx = (cur + 1) % 8;
      if (nx === 7) {
        await S.msg("r" + cur, "r7", {
          color: kind === "E" ? "warn" : "accent",
          dur: 420,
          drop: 0.8,
        });
      }
      const to = nextLive(cur);
      if (kind === "E" && to !== start) L.push(to);
      await S.msg("r" + cur, "r" + to, {
        color: kind === "E" ? "warn" : "accent",
        dur: 520,
        label: kind === "E" ? "[" + L.join(",") + "]" : "COORD 6",
      });
      if (kind === "C")
        S.setNode("r" + to, { sub: to === 6 ? "I'm leader" : "leader = 6" });
      cur = to;
    } while (cur !== start);
    return L;
  }
  scene("ringelect", {
    view: "0 0 800 440",
    label:
      "Ring election: an ELECTION message gathers live IDs around a ring that skips crashed P7, the initiator picks the maximum and circulates COORDINATOR",
    intro:
      "Eight processes in a ring; leader P7 has crashed. Choose one initiator or two at once.",
    controls(ui) {
      ui.seg(
        "who",
        "initiators",
        [
          ["one", "P3"],
          ["two", "P3 and P6 at once (Figure 5.21)"],
        ],
        "one",
      );
    },
    setup(S) {
      ring(8, 400, 225, 160).forEach(([x, y], i) =>
        S.node("r" + i, x, y, { label: "P" + i }),
      );
      for (let i = 0; i < 8; i++) S.link("r" + i, "r" + ((i + 1) % 8));
      S.setNode("r7", { state: "leader", badge: "LEADER" });
    },
    steps: [
      {
        say: (ui) =>
          `P7 <b>crashes</b>. ${
            ui.values.who === "two" ? "P3 and P6 both notice." : "P3 notices."
          }`,
        run: async (S, ui) => {
          S.setNode("r7", { state: "dead", badge: "" });
          S.link("r6", "r0", { dash: "5 5", color: "warn" });
          S.setNode("r3", { state: "warn", sub: "initiator" });
          if (ui.values.who === "two")
            S.setNode("r6", { state: "warn", sub: "initiator" });
          await S.pulse(S.nodes.r7.x, S.nodes.r7.y, { color: "bad" });
        },
      },
      {
        say: "The initiator sends <b>ELECTION([3])</b> to its successor. Each live node appends its ID and forwards it, <b>skipping</b> dead P7. No token, no broadcast.",
        run: async (S, ui) => {
          const runs = [circulate(S, 3, "E", [3]).then((L) => (S.data.L3 = L))];
          if (ui.values.who === "two")
            runs.push(
              later(S, 150, () =>
                circulate(S, 6, "E", [6]).then((L) => (S.data.L6 = L)),
              ),
            );
          await S.all(runs);
          S.text("l3", 400, 210, "P3: [" + S.data.L3.join(",") + "]", {
            mono: true,
            size: 13,
            weight: 600,
          });
          if (ui.values.who === "two")
            S.text("l6", 400, 236, "P6: [" + S.data.L6.join(",") + "]", {
              mono: true,
              size: 13,
              weight: 600,
            });
        },
      },
      {
        ask: {
          q: "The message comes back to P3 carrying [3, 4, 5, 6, 0, 1, 2]. How does P3 know it's over, and who is the new coordinator?",
          options: [
            "Its own ID is back; P6 = max",
            "Everyone replied; P0 = first",
            "A timeout fired; P3 itself",
          ],
          answer: 0,
          why: "Seeing its own ID in the list means one full loop is done. The coordinator is max(list) = 6. With two initiators, both lists hold the same members, so both pick 6: the extra messages are harmless, just redundant.",
        },
        say: (ui) =>
          ui.values.who === "two"
            ? "Both lists hold the same members. Both initiators compute <b>max = 6</b>. Concurrent elections are harmless, just redundant."
            : "P3 sees its own ID come home: one full loop. It computes <b>max(list) = 6</b>.",
        run: async (S, ui) => {
          S.text("mx", 400, 262, "coord = max = 6", {
            mono: true,
            size: 14,
            color: "accent",
            weight: 600,
          });
          S.setNode("r6", { state: "hi" });
          await S.pulse(S.nodes.r6.x, S.nodes.r6.y);
        },
      },
      {
        say: "The message type changes to <b>COORDINATOR</b> and goes around once more, telling everyone who leads and who's in the ring. Two trips around the ring: that's the latency limitation.",
        run: async (S) => {
          await circulate(S, 3, "C", []);
          S.setNode("r6", { state: "leader", badge: "LEADER" });
          S.setNode("r3", { state: "idle" });
        },
      },
    ],
  });

  page();
})();
