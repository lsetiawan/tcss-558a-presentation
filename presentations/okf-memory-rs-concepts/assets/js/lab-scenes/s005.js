/* Session 005 lab scenes, copied from tcss-558a
 * lectures/.../session-005/visual/src.html (code unchanged; prettier re-indented it). Scene ids get the
 * "s005-" prefix (lab.js deck patch). */
Lab.prefix = "s005-";
(function () {
  "use strict";
  const { scene, page } = Lab;
  const later = (S, ms, fn) => S.wait(ms).then(fn);
  const onCircle = (i, n, cx, cy, r) => {
    const a = ((-90 + (i * 360) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  function xmark(S, id, x, y, s = 9) {
    return S.path(
      id,
      `M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${
        y + s
      }`,
      { color: "bad", sw: 3, layer: "top" },
    );
  }

  /* 1 ─ why elect a leader */
  scene("whyleader", {
    label:
      "Five processes use a coordinator for a lock; the coordinator crashes and requests go unanswered",
    intro:
      "Five processes share a lock. P4 is the coordinator that queues requests and grants the lock.",
    setup(S) {
      for (let i = 0; i < 5; i++) {
        const [x, y] = onCircle(i, 5, 400, 215, 150);
        S.node("p" + i, x, y, { label: "P" + i, sub: "id " + i });
      }
      S.setNode("p4", { state: "leader", badge: "COORDINATOR" });
      for (let i = 0; i < 4; i++) S.link("p" + i, "p4", { sw: 1.5 });
    },
    steps: [
      {
        say: "P0 and P2 both ask the coordinator for the lock. P4 <b>grants</b> it to P0 and <b>queues</b> P2.",
        run: async (S) => {
          await S.all([
            S.msg("p0", "p4", { label: "REQUEST" }),
            later(S, 200, () => S.msg("p2", "p4", { label: "REQUEST" })),
          ]);
          S.text("q", 610, 60, "queue: [P2]", {
            mono: true,
            size: 13,
            color: "accent",
            weight: 600,
          });
          await S.msg("p4", "p0", { label: "GRANT", color: "ok" });
          S.setNode("p0", { state: "ok", sub: "holds lock" });
        },
      },
      {
        ask: {
          q: "The coordinator P4 crashes. P0 releases the lock and P1 asks for it. What happens?",
          options: [
            "P2 gets the lock next",
            "Another node takes over the queue automatically",
            "Nothing: requests go unanswered",
          ],
          answer: 2,
          why: "Nothing in the mutual exclusion algorithm replaces the coordinator. That's the job of an election.",
        },
        say: "P4 <b>crashes</b>. P0's RELEASE and P1's REQUEST land on a dead machine. P2 waits forever in a queue that no longer exists.",
        run: async (S) => {
          S.setNode("p4", { state: "dead", badge: "" });
          S.remove("q");
          S.setNode("p0", { state: "idle", sub: "id 0" });
          await S.all([
            S.msg("p0", "p4", { label: "RELEASE", drop: 0.8 }),
            later(S, 250, () =>
              S.msg("p1", "p4", { label: "REQUEST", drop: 0.8 }),
            ),
          ]);
          S.setNode("p2", { state: "warn", sub: "waiting…" });
          S.setNode("p1", { state: "warn", sub: "waiting…" });
        },
      },
      {
        say: "So the survivors must <b>pick a new coordinator</b>. Requirements: <b>one and only one</b> leader, <b>everyone agrees</b> on it, and it's chosen <b>quickly</b>.",
        run: async (S) => {
          [
            "one and only one leader",
            "all nodes agree on it",
            "replaced quickly",
          ].forEach((t, i) =>
            S.text("rq" + i, 570, 330 + i * 24, "✓ " + t, {
              mono: true,
              size: 12,
              anchor: "start",
              color: "accent",
            }),
          );
          await S.all(
            [0, 1, 2, 3].map((i) =>
              S.pulse(...onCircle(i, 5, 400, 215, 150), { color: "warn" }),
            ),
          );
        },
      },
      {
        say: "What each process knows: every <b>ID</b> (unique), but <b>not which processes are up</b>. That uncertainty is why the algorithms message more than one node.",
        run: async (S) => {
          [0, 1, 2, 3].forEach((i) =>
            S.setNode("p" + i, {
              state: "idle",
              sub: "knows 0–4 · who's up?",
            }),
          );
          await S.wait(300);
        },
      },
    ],
  });

  /* 2 ─ bully */
  function bullyPlan(I, dead) {
    const ids = [0, 1, 2, 3, 4, 5, 6, 7],
      live = ids.filter((i) => !dead.includes(i));
    const higher = (j) => ids.filter((k) => k > j);
    const liveHigher = (j) => live.filter((k) => k > j);
    const wave2 = liveHigher(I);
    return { live, higher, liveHigher, wave2, winner: Math.max(...live) };
  }
  const BP = (i) => onCircle(i, 8, 400, 212, 165);
  scene("bully", {
    label:
      "Eight processes on a circle run the bully election: ELECTION to higher IDs, OK objections, and a COORDINATOR announcement",
    intro: "P7 was the coordinator. Choose who notices it's gone, then step.",
    controls(ui) {
      ui.seg(
        "I",
        "noticed by",
        [
          [4, "P4 (book)"],
          [1, "P1"],
          [5, "P5"],
        ],
        4,
      );
      ui.seg(
        "dead",
        "down",
        [
          ["7", "P7"],
          ["67", "P6 and P7"],
        ],
        "7",
      );
    },
    setup(S, ui) {
      const dead = ui.values.dead.split("").map(Number);
      for (let i = 0; i < 8; i++) {
        const [x, y] = BP(i);
        S.node("b" + i, x, y, {
          label: "P" + i,
          r: 23,
          state: dead.includes(i) ? "dead" : "idle",
        });
      }
      S.setNode("b7", { badge: "old leader", badgeColor: "muted" });
      S.data.plan = bullyPlan(ui.values.I, dead);
      S.data.dead = dead;
    },
    steps: [
      {
        say: (ui) =>
          `P${ui.values.I} pings the coordinator P7 and gets no answer, for much longer than usual. It <b>suspects a failure</b>.`,
        run: async (S, ui) => {
          const I = ui.values.I;
          S.setNode("b" + I, { state: "warn", sub: "suspects P7" });
          await S.msg("b" + I, "b7", { label: "ping", drop: 0.85 });
        },
      },
      {
        say: (ui) =>
          `P${ui.values.I} sends <b>ELECTION</b> to <b>every higher ID</b>, alive or not, because it doesn't know who is up.`,
        run: async (S, ui) => {
          const I = ui.values.I,
            P = S.data.plan;
          S.setNode("b" + I, { sub: "election!" });
          await S.all(
            P.higher(I).map((k, n) =>
              S.msg("b" + I, "b" + k, {
                label: n === 0 ? "ELECTION" : "",
                color: "warn",
                dur: 900,
              }),
            ),
          );
        },
      },
      {
        say: (ui, S) => {
          const P = S.data.plan,
            w = P.wave2;
          return w.length
            ? `Live higher processes ${w
                .map((k) => "P" + k)
                .join(", ")} reply <b>OK</b>, meaning "I object". P${
                ui.values.I
              } <b>drops out</b>.`
            : `Nobody higher is alive, so no OK comes back. P${ui.values.I} has no objection to wait for.`;
        },
        run: async (S, ui) => {
          const I = ui.values.I,
            P = S.data.plan;
          await S.all(
            P.wave2.map((k, n) =>
              S.msg("b" + k, "b" + I, {
                label: n === 0 ? "OK" : "",
                color: "accent",
                dur: 800,
              }),
            ),
          );
          if (P.wave2.length)
            S.setNode("b" + I, { state: "idle", sub: "dropped out" });
        },
      },
      {
        say: (ui, S) => {
          const w = S.data.plan.wave2;
          return w.length
            ? `Each objector now <b>holds its own election</b>, sending ELECTION to everyone above it. These elections run concurrently.`
            : "No one else needs to run an election.";
        },
        run: async (S) => {
          const P = S.data.plan;
          P.wave2.forEach((k) =>
            S.setNode("b" + k, { state: "warn", sub: "election!" }),
          );
          await S.all(
            P.wave2.flatMap((j) =>
              P.higher(j).map((k) =>
                S.msg("b" + j, "b" + k, { color: "warn", dur: 900 }),
              ),
            ),
          );
        },
      },
      {
        say: (ui, S) => {
          const P = S.data.plan;
          return P.wave2.length
            ? `Every live process with someone alive above it gets an <b>OK</b> and drops out. P${P.winner} hears <b>no objection</b>.`
            : `P${P.winner} hears no objection.`;
        },
        run: async (S) => {
          const P = S.data.plan;
          await S.all(
            P.wave2.flatMap((j) =>
              P.liveHigher(j).map((k) =>
                S.msg("b" + k, "b" + j, { color: "accent", dur: 800 }),
              ),
            ),
          );
          P.wave2
            .filter((j) => j !== P.winner)
            .forEach((j) =>
              S.setNode("b" + j, { state: "idle", sub: "dropped out" }),
            );
        },
      },
      {
        ask: (ui, S) => {
          const opts = [ui.values.I, 5, 6, 7].filter(
            (v, i, a) => a.indexOf(v) === i,
          );
          return {
            q: "Who becomes the new coordinator?",
            options: opts.map((v) => "P" + v),
            answer: opts.indexOf(S.data.plan.winner),
            why: `The highest <b>live</b> ID, P${S.data.plan.winner}: the only process that gets no OK back.`,
          };
        },
        say: (ui, S) =>
          `P${S.data.plan.winner} is the highest live ID. It sends <b>COORDINATOR</b> to every running process.`,
        run: async (S) => {
          const P = S.data.plan,
            w = P.winner;
          S.setNode("b" + w, {
            state: "leader",
            badge: "LEADER",
            badgeColor: "accent",
            sub: "",
          });
          await S.all(
            P.live
              .filter((k) => k !== w)
              .map((k, n) =>
                S.msg("b" + w, "b" + k, {
                  label: n === 0 ? "COORDINATOR" : "",
                  color: "ok",
                  dur: 900,
                }),
              ),
          );
          P.live
            .filter((k) => k !== w)
            .forEach((k) => S.setNode("b" + k, { state: "idle", sub: "" }));
        },
      },
      {
        say: "Later P7 <b>recovers</b>. It holds an election, nobody is higher to object, so it announces itself and takes over. The biggest ID always wins: the <b>bully</b>.",
        run: async (S) => {
          const P = S.data.plan;
          S.setNode("b7", { state: "warn", badge: "", sub: "back online" });
          await S.wait(300);
          P.live.forEach((k) =>
            S.setNode("b" + k, { state: "idle", badge: "" }),
          );
          S.setNode("b7", {
            state: "leader",
            badge: "LEADER",
            badgeColor: "accent",
            sub: "",
          });
          await S.all(
            P.live.map((k, n) =>
              S.msg("b7", "b" + k, {
                label: n === 0 ? "COORDINATOR" : "",
                color: "ok",
                dur: 900,
              }),
            ),
          );
        },
      },
    ],
  });

  /* 3 ─ ring */
  const RP = (i) => onCircle(i, 8, 360, 212, 160);
  async function ringHop(S, from, to, o) {
    if ((from + 1) % 8 !== to) {
      // skip a dead node: route outside it
      const skip = (from + 1) % 8;
      const [x, y] = onCircle(skip, 8, 360, 212, 212);
      await S.msg("r" + from, { x, y }, { ...o, dur: 300 });
      await S.msg({ x, y }, "r" + to, { ...o, dur: 300 });
    } else await S.msg("r" + from, "r" + to, o);
  }
  const nextLive = (i) => ((i + 1) % 8 === 7 ? 0 : (i + 1) % 8);
  async function ringLoop(S, start, kind, list, slot) {
    let cur = start;
    let n = 0;
    do {
      const nx = nextLive(cur);
      const lbl = kind === "E" ? "[" + list.join(",") + "]" : "COORD 6";
      await ringHop(S, cur, nx, {
        label: lbl,
        color: kind === "E" ? (start === 3 ? "warn" : "msg") : "ok",
        dur: 420,
      });
      n++;
      if (kind === "E" && nx !== start) list.push(nx);
      const c = start === 3 ? "warn" : "msg";
      S.text(
        "listh" + slot,
        600,
        104 + slot * 84,
        `${kind === "E" ? "ELECTION" : "COORDINATOR"} from P${start}`,
        { mono: true, size: 12, anchor: "start", color: c, weight: 600 },
      );
      S.text(
        "list" + slot,
        600,
        122 + slot * 84,
        kind === "E" ? "[" + list.join(", ") + "]" : "coord = 6",
        { mono: true, size: 12, anchor: "start", color: c },
      );
      cur = nx;
    } while (cur !== start);
    return n;
  }
  scene("ring", {
    label:
      "Eight nodes on a ring; ELECTION messages travel hop by hop collecting IDs, skipping the dead P7, then COORDINATOR circulates",
    intro:
      "P7, the coordinator, is down. Choose one or two initiators, then step.",
    controls(ui) {
      ui.seg(
        "two",
        "initiators",
        [
          [false, "P3 only"],
          [true, "P3 and P6 at once"],
        ],
        false,
      );
    },
    setup(S) {
      for (let i = 0; i < 8; i++) {
        const [x, y] = RP(i);
        S.node("r" + i, x, y, {
          label: "P" + i,
          r: 22,
          state: i === 7 ? "dead" : "idle",
        });
      }
      for (let i = 0; i < 8; i++)
        S.link("r" + i, "r" + ((i + 1) % 8), { sw: 1.5 });
      S.rect("panel", 584, 70, 210, 280, {
        rx: 10,
        fill: "var(--surface-2)",
      });
      S.text("pt", 598, 86, "messages in flight", {
        mono: true,
        size: 11,
        anchor: "start",
        color: "muted",
      });
      S.data.lists = { 3: [3], 6: [6] };
    },
    steps: [
      {
        say: (ui) =>
          ui.values.two
            ? "P3 and P6 <b>both</b> notice P7 is down and start elections at the same time."
            : "P3 notices P7 is down and starts an election.",
        run: async (S, ui) => {
          const ini = ui.values.two ? [3, 6] : [3];
          ini.forEach((i) =>
            S.setNode("r" + i, { state: "warn", sub: "initiator" }),
          );
          await S.pulse(...RP(3), { color: "warn" });
        },
      },
      {
        ask: {
          q: "The ELECTION message will visit every node on the ring. Will P7's ID end up in the list?",
          options: ["Yes", "No"],
          answer: 1,
          why: "A crashed node can't append itself. Its predecessor skips it, which is why each node must know its successor's successor too.",
        },
        say: "ELECTION goes to the <b>next live node</b>. Each node appends its ID and forwards. P6 <b>skips</b> the dead P7 and sends straight to P0.",
        run: async (S, ui) => {
          const ini = ui.values.two ? [3, 6] : [3];
          S.data.lists = { 3: [3], 6: [6] };
          await S.all(
            ini.map((i, k) => ringLoop(S, i, "E", S.data.lists[i], k)),
          );
        },
      },
      {
        ask: {
          q: "P3's message comes back with [3, 4, 5, 6, 0, 1, 2]. Who is the new coordinator?",
          options: ["P3, who started it", "P6", "P7"],
          answer: 1,
          why: "The initiator sees its own ID, so the loop is done, and takes max(list) = 6.",
        },
        say: (ui) =>
          `The message is back at its initiator, who sees <b>its own ID</b>: one full loop. coord = max(list) = <b>6</b>.${
            ui.values.two ? " P6's loop computes 6 too." : ""
          }`,
        run: async (S, ui) => {
          const ini = ui.values.two ? [3, 6] : [3];
          ini.forEach((i, k) =>
            S.text("max" + k, 600, 142 + k * 84, "max = 6", {
              mono: true,
              size: 13,
              anchor: "start",
              color: "accent",
              weight: 600,
            }),
          );
          S.setNode("r6", { state: "leader", badge: "LEADER" });
          await S.pulse(...RP(6), { color: "accent" });
        },
      },
      {
        say: "<b>COORDINATOR(6)</b> circulates once more, one hop at a time. The class noted this is not a true broadcast.",
        run: async (S, ui) => {
          const ini = ui.values.two ? [3, 6] : [3];
          await S.all(ini.map((i, k) => ringLoop(S, i, "C", [], k)));
          [0, 1, 2, 3, 4, 5].forEach((i) =>
            S.setNode("r" + i, { state: "idle", sub: "" }),
          );
        },
      },
      {
        say: (ui) =>
          ui.values.two
            ? 'Two elections, two loops each: <b>28 messages</b> for the same answer. Correct, just wasteful: "latency, redundancy".'
            : "7 ELECTION hops + 7 COORDINATOR hops = <b>14 messages</b>, about <b>2N</b>. No broadcasts, but every hop adds latency.",
        run: async (S, ui) => {
          const n = ui.values.two ? 28 : 14;
          S.text("cnt", 600, 300, `total: ${n} messages`, {
            mono: true,
            size: 15,
            anchor: "start",
            weight: 600,
            color: ui.values.two ? "warn" : "ok",
          });
          S.text(
            "cnt2",
            600,
            324,
            ui.values.two
              ? "same winner, twice the traffic"
              : "≈ 2N for N = 7 live nodes",
            { mono: true, size: 12, anchor: "start", color: "muted" },
          );
          await S.wait(200);
        },
      },
    ],
  });

  /* 4 ─ Raft */
  const RAFT = [0, 1, 2, 3, 4].map((i) => onCircle(i, 5, 400, 205, 140));
  const TO = [0.8, 0.62, 0.35, 0.7, 0.9]; // fraction of timeout left after leader dies: S3 lowest
  function timer(S, i, f) {
    const [x, y] = RAFT[i];
    S.rect("tb" + i, x - 30, y + 30, 60, 7, {
      rx: 3,
      fill: "var(--surface-2)",
      stroke: "line",
      layer: "top",
    });
    S.rect("tf" + i, x - 30, y + 30, Math.max(0, 60 * f), 7, {
      rx: 3,
      fill: f < 0.15 ? "bad" : "warn",
      stroke: "none",
      layer: "top",
    });
  }
  scene("raft", {
    label:
      "Five Raft servers with timeout bars; the leader dies, the first server to time out becomes candidate and wins a majority vote",
    intro:
      "Five servers, S1 is leader in term 1. The bar under each follower is its election timeout.",
    setup(S) {
      RAFT.forEach(([x, y], i) =>
        S.node("s" + i, x, y, { label: "S" + (i + 1), r: 22, sub: "" }),
      );
      for (let i = 1; i < 5; i++) timer(S, i, 1);
      S.setNode("s0", { state: "leader", badge: "leader · term 1" });
    },
    steps: [
      {
        say: "The leader sends <b>heartbeats</b>. Each one resets a follower's timeout bar to full.",
        run: async (S) => {
          for (let r = 0; r < 2; r++) {
            await S.tween(600, (t) => {
              for (let i = 1; i < 5; i++) timer(S, i, 1 - 0.3 * t);
            });
            await S.all(
              [1, 2, 3, 4].map((i) =>
                S.msg("s0", "s" + i, {
                  dur: 500,
                  color: "accent",
                  label: i === 1 && r === 0 ? "heartbeat" : "",
                }),
              ),
            );
            for (let i = 1; i < 5; i++) timer(S, i, 1);
          }
        },
      },
      {
        say: "S1 <b>crashes</b>. No more heartbeats. Every follower's timer runs down, each at its own <b>randomized</b> length. S3's is shortest.",
        run: async (S) => {
          S.setNode("s0", { state: "dead", badge: "" });
          S.remove("tb0");
          S.remove("tf0");
          await S.tween(1600, (t) => {
            for (let i = 1; i < 5; i++)
              timer(
                S,
                i,
                1 - (1 - TO[i] + 0.35) * t > 0 ? 1 - (1 - TO[i] + 0.35) * t : 0,
              );
          });
        },
      },
      {
        ask: {
          q: "S3 becomes a candidate for term 2. How many votes (counting its own) does it need to win among 5 servers?",
          options: ["2", "3", "5, everyone"],
          answer: 1,
          why: "A <b>majority</b>: 3 of 5. Raft doesn't need the crashed S1 or the slow S5.",
        },
        say: "S3 times out first: it becomes a <b>candidate</b>, increments the term to 2, votes for itself, and asks everyone for a vote.",
        run: async (S) => {
          S.setNode("s2", {
            state: "warn",
            badge: "candidate · term 2",
            badgeColor: "warn",
          });
          await S.all(
            [0, 1, 3, 4].map((i) =>
              S.msg("s2", "s" + i, {
                label: i === 1 ? "RequestVote(2)" : "",
                color: "warn",
                dur: 800,
                drop: i === 0 ? 0.85 : null,
              }),
            ),
          );
        },
      },
      {
        say: "S2 and S4 vote for the first candidate they hear from in term 2. With its own vote that's <b>3 of 5, a majority</b>. S3 is leader, before S5's vote even arrives.",
        run: async (S) => {
          await S.all(
            [1, 3].map((i) =>
              S.msg("s" + i, "s2", {
                label: i === 1 ? "vote" : "",
                color: "ok",
                dur: 700,
              }),
            ),
          );
          S.text("votes", 400, 205, "votes: 3 / 5", {
            mono: true,
            size: 15,
            weight: 600,
            color: "ok",
          });
          S.setNode("s2", {
            state: "leader",
            badge: "leader · term 2",
            badgeColor: "accent",
          });
          await S.msg("s4", "s2", {
            label: "vote (late)",
            color: "muted",
            dur: 700,
          });
        },
      },
      {
        say: "The new leader sends heartbeats, and the other timers reset. If two candidates had split the vote, both would time out and try again in term 3.",
        run: async (S) => {
          await S.all(
            [1, 3, 4].map((i) =>
              S.msg("s2", "s" + i, { dur: 500, color: "accent" }),
            ),
          );
          [1, 3, 4].forEach((i) => timer(S, i, 1));
          S.remove("tb2");
          S.remove("tf2");
        },
      },
    ],
  });

  /* 5 ─ replication */
  scene("replication", {
    label:
      "Two replicas serve users near and far; then a write updates one replica and a read at the other returns a stale value",
    intro: "Data x = 1 is kept on two replicas: one in the US and one in Asia.",
    setup(S) {
      S.node("u1", 80, 120, { r: 18, label: "", sub: "user (US)" });
      S.node("u2", 720, 330, { r: 18, label: "", sub: "user (Asia)" });
      S.node("A", 290, 150, {
        shape: "box",
        w: 108,
        label: "replica US",
        sub: "x = 1",
      });
      S.node("B", 520, 300, {
        shape: "box",
        w: 116,
        label: "replica Asia",
        sub: "x = 1",
      });
      S.link("A", "B", { dash: "5 5" });
      S.link("u1", "A", { sw: 1 });
      S.link("u2", "B", { sw: 1 });
    },
    steps: [
      {
        say: "<b>Reliability</b>: the US replica crashes, and the US user is served from the copy in Asia. Slower, but the data survives.",
        run: async (S) => {
          S.setNode("A", { state: "dead" });
          await S.msg("u1", "A", { drop: 0.8, dur: 600 });
          await S.msg("u1", "B", { label: "read x (far)", dur: 1300 });
          await S.msg("B", "u1", { label: "x = 1", color: "ok", dur: 1300 });
          S.setNode("A", { state: "idle" });
        },
      },
      {
        say: "<b>Performance</b> through proximity: each user reads from the nearby copy, and <b>availability</b>: two copies serve twice the requests.",
        run: async (S) => {
          await S.all(
            [0, 1, 2].map((k) =>
              later(S, k * 220, () =>
                S.all([
                  S.msg("u1", "A", {
                    dur: 450,
                    label: k === 0 ? "5 ms" : "",
                  }),
                  S.msg("u2", "B", {
                    dur: 450,
                    label: k === 0 ? "5 ms" : "",
                  }),
                ]),
              ),
            ),
          );
        },
      },
      {
        ask: {
          q: "The US user writes x = 2 at the US replica. Right after, the Asia user reads x at the Asia replica. Can that read return the old value 1?",
          options: ["No, replication prevents it", "Yes"],
          answer: 1,
          why: '"Whenever a copy is modified, that copy becomes different from the rest" until the update propagates.',
        },
        say: "A <b>write</b> lands on one copy. Until the update propagates, the Asia read returns <b>x = 1: stale</b>. This is the price of replication.",
        run: async (S) => {
          await S.msg("u1", "A", { label: "write x = 2" });
          S.setNode("A", { sub: "x = 2", state: "ok" });
          await S.msg("u2", "B", { label: "read x" });
          S.setNode("B", { state: "warn" });
          await S.msg("B", "u2", { label: "x = 1 (stale)", color: "warn" });
        },
      },
      {
        say: '<b>Tight consistency</b>: the write isn\'t acknowledged until every copy has applied it, as one atomic step. That takes global synchronization, and the writer waits. "The cure may be worse than the disease", so systems <b>relax</b> consistency instead.',
        run: async (S) => {
          S.setNode("B", { state: "idle" });
          await S.msg("u1", "A", { label: "write x = 3" });
          S.setNode("A", { state: "warn", sub: "x = 3 (locked)" });
          S.setNode("u1", { state: "warn", sub: "waiting…" });
          await S.msg("A", "B", {
            label: "update",
            color: "accent",
            dur: 1200,
          });
          S.setNode("B", { sub: "x = 3" });
          await S.msg("B", "A", { label: "ack", color: "accent", dur: 1200 });
          S.setNode("A", { state: "ok", sub: "x = 3" });
          await S.msg("A", "u1", { label: "done", color: "ok" });
          S.setNode("u1", { state: "idle", sub: "user (US)" });
        },
      },
      {
        say: 'If the data is <b>read-only</b>, there\'s no write to propagate. Replicate "as many as you want".',
        run: async (S) => {
          S.node("C", 290, 330, {
            shape: "box",
            w: 92,
            label: "copy 3",
            sub: "read-only",
            state: "hi",
          });
          S.node("D", 520, 110, {
            shape: "box",
            w: 92,
            label: "copy 4",
            sub: "read-only",
            state: "hi",
          });
          S.setNode("A", { sub: "read-only", state: "idle" });
          S.setNode("B", { sub: "read-only" });
          await S.all([
            S.msg("A", "C", { color: "accent" }),
            S.msg("B", "D", { color: "accent" }),
          ]);
        },
      },
    ],
  });

  /* 6 ─ schedules */
  const SCH = {
    ex1: {
      name: "Example 1",
      ops: [
        [0, 140, "W", "a"],
        [1, 240, "W", "b"],
        [2, 380, "R", "b"],
        [2, 500, "R", "a"],
        [3, 400, "R", "b"],
        [3, 520, "R", "a"],
      ],
      seq: true,
      causal: true,
      links: [],
      order: "W(x)b · R3(x)b · R4(x)b · W(x)a · R3(x)a · R4(x)a",
      whyS: "Both readers see b then a, so put W(x)b first. Real time doesn't matter.",
      whyC: "No read connects the writes, so they're concurrent. And it already passed the stronger test.",
    },
    ex2: {
      name: "Example 2",
      ops: [
        [0, 140, "W", "a"],
        [1, 140, "W", "b"],
        [2, 380, "R", "a"],
        [2, 500, "R", "b"],
        [3, 400, "R", "b"],
        [3, 520, "R", "a"],
      ],
      seq: false,
      causal: true,
      links: [],
      order: null,
      whyS: "P3 sees a then b, P4 sees b then a. No single order explains both.",
      whyC: "The writes are concurrent (nothing links them), so readers may see them in different orders.",
    },
    f79a: {
      name: "Fig. 7.9(a)",
      ops: [
        [0, 140, "W", "a"],
        [1, 220, "R", "a"],
        [1, 300, "W", "b"],
        [2, 420, "R", "b"],
        [2, 540, "R", "a"],
        [3, 440, "R", "a"],
        [3, 560, "R", "b"],
      ],
      seq: false,
      causal: false,
      links: [[1, 220, 1, 300, "P2 read a, then wrote b"]],
      order: null,
      whyS: "P3 and P4 disagree on the order.",
      whyC: "P2 read a before writing b, so b may depend on a. Everyone must see a before b, and P3 doesn't.",
    },
    trap: {
      name: "Program-order trap",
      ops: [
        [0, 140, "W", "a"],
        [0, 260, "W", "b"],
        [2, 420, "R", "b"],
        [2, 540, "R", "a"],
        [3, 440, "R", "b"],
        [3, 560, "R", "a"],
      ],
      seq: false,
      causal: false,
      links: [[0, 140, 0, 260, "same process: a before b"]],
      order: null,
      whyS: "The readers agree on b, a, but P1 wrote a <i>then</i> b. Any valid order must keep P1's program order, and then the reads can't end with a.",
      whyC: "Two writes by one process are causally related: everyone must see a before b.",
    },
  };
  const LY = [70, 140, 210, 280];
  const valColor = (v) => (v === "a" ? "msg" : "accent");
  scene("schedules", {
    view: "0 0 800 380",
    label:
      "Space-time diagram of processes P1 to P4 writing and reading x, judged against sequential and causal consistency",
    intro:
      "Pick a schedule. Writes are W(x)v and reads are R(x)v. Time runs left to right.",
    controls(ui) {
      ui.seg(
        "k",
        "schedule",
        [
          ["ex1", "Example 1"],
          ["ex2", "Example 2"],
          ["f79a", "Fig. 7.9(a)"],
          ["trap", "program-order trap"],
        ],
        "ex1",
      );
    },
    setup(S) {
      ["P1", "P2", "P3", "P4"].forEach((p, i) =>
        S.lane("L" + i, LY[i], p, { x0: 70, x1: 784 }),
      );
    },
    steps: [
      {
        say: (ui) =>
          `The <b>writes</b> of ${SCH[ui.values.k].name}.${
            ui.values.k === "ex1"
              ? ' W(x)a really happens first, but only a "God\'s view" observer knows that.'
              : ""
          }`,
        run: async (S, ui) => {
          const s = SCH[ui.values.k];
          for (const [p, x, kd, v] of s.ops)
            if (kd === "W") {
              S.ev(`w${p}${x}`, "L" + p, x, {
                label: `W(x)${v}`,
                color: valColor(v),
                r: 7,
              });
              await S.pulse(x, LY[p], { color: valColor(v), r: 10 });
            }
        },
      },
      {
        say: (ui) =>
          ({
            ex1: "Each write <b>propagates</b> to the readers' copies. Both happen to receive b first.",
            ex2: "Different link latencies: P3 is nearer P1 and P4 is nearer P2, so <b>each reader sees its nearer write first</b>. Perfectly possible in practice.",
            f79a: "P2 <b>reads a</b>, then writes b. Updates reach P3 and P4 in different orders.",
            trap: "Both of P1's writes propagate, but b overtakes a on the way to the readers.",
          })[ui.values.k],
        run: async (S, ui) => {
          const s = SCH[ui.values.k];
          const writes = s.ops.filter((o) => o[2] === "W");
          const reads = s.ops.filter((o) => o[2] === "R");
          await S.all(
            reads.map(([p, x, , v], n) => {
              const w = writes.find((o) => o[3] === v);
              return later(S, n * 120, () =>
                S.arrow(`pr${p}${x}`, "L" + w[0], w[1] + 4, "L" + p, x - 4, {
                  color: valColor(v),
                  dash: "4 4",
                  dur: 700,
                }).then(() =>
                  S.ev(`r${p}${x}`, "L" + p, x, {
                    label: `R(x)${v}`,
                    color: valColor(v),
                    below: true,
                    r: 6,
                  }),
                ),
              );
            }),
          );
        },
      },
      {
        ask: (ui) => ({
          q: `Is ${SCH[ui.values.k].name} sequentially consistent?`,
          options: ["Yes", "No"],
          answer: SCH[ui.values.k].seq ? 0 : 1,
          why: SCH[ui.values.k].whyS,
        }),
        say: (ui) =>
          (SCH[ui.values.k].seq
            ? "<b>Sequential: yes.</b> "
            : "<b>Sequential: no.</b> ") + SCH[ui.values.k].whyS,
        run: async (S, ui) => {
          const s = SCH[ui.values.k];
          S.rect("sb", 70, 318, 714, 44, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: s.seq ? "ok" : "bad",
          });
          S.text("sbl", 84, 340, "one total order:", {
            mono: true,
            size: 12,
            anchor: "start",
            color: "muted",
          });
          await S.tween(500, () => {});
          S.text(
            "sbo",
            210,
            340,
            s.seq
              ? s.order
              : ui.values.k === "trap"
                ? "W(x)a must precede W(x)b → reads b, a impossible ✗"
                : "P3: a→b   but   P4: b→a   ✗ no single order",
            {
              mono: true,
              size: 12.5,
              anchor: "start",
              weight: 600,
              color: s.seq ? "ok" : "bad",
            },
          );
        },
      },
      {
        ask: (ui) => ({
          q: `Is ${SCH[ui.values.k].name} causally consistent?`,
          options: ["Yes", "No"],
          answer: SCH[ui.values.k].causal ? 0 : 1,
          why: SCH[ui.values.k].whyC,
        }),
        say: (ui) =>
          (SCH[ui.values.k].causal
            ? "<b>Causal: yes.</b> "
            : "<b>Causal: no.</b> ") + SCH[ui.values.k].whyC,
        run: async (S, ui) => {
          const s = SCH[ui.values.k];
          if (!s.links.length)
            S.text(
              "nol",
              400,
              30,
              "no causal link between W(x)a and W(x)b → concurrent",
              { mono: true, size: 13, weight: 600, color: "ok" },
            );
          for (const [p1, x1, p2, x2, t] of s.links) {
            const y = LY[p1] - 30;
            S.path(
              "cl" + x1,
              `M${x1},${LY[p1] - 10} Q${(x1 + x2) / 2},${y - 22} ${x2},${
                LY[p2] - 10
              }`,
              { color: "accent", sw: 2.5, arrow: true, layer: "top" },
            );
            S.text(
              "clt" + x1,
              (x1 + x2) / 2 + 70,
              y - 22,
              t + " → causally related",
              {
                mono: true,
                size: 12,
                weight: 600,
                color: "accent",
                anchor: "start",
                layer: "top",
              },
            );
            await S.pulse(x2, LY[p2], { color: "accent", r: 12 });
          }
          S.rect("sb", 70, 318, 714, 44, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: s.causal ? "ok" : "bad",
          });
          S.text("sbl", 84, 340, "verdict:", {
            mono: true,
            size: 12,
            anchor: "start",
            color: "muted",
          });
          S.text(
            "sbo",
            160,
            340,
            `sequential ${s.seq ? "✓" : "✗"}    causal ${s.causal ? "✓" : "✗"}`,
            {
              mono: true,
              size: 13,
              anchor: "start",
              weight: 600,
              color: s.causal ? "ok" : "bad",
            },
          );
          await S.wait(100);
        },
      },
    ],
  });

  /* 7 ─ later is not caused */
  scene("concurrent", {
    view: "0 0 800 360",
    label:
      "Two writes at different real times; adding a read of a before writing b creates a causal link that forces readers to agree",
    intro: "Choose whether P2 reads x before it writes b, then step.",
    controls(ui) {
      ui.seg(
        "rd",
        "P2 reads x first?",
        [
          ["no", "no (Fig. 7.9b)"],
          ["yes", "yes (Fig. 7.9a)"],
        ],
        "no",
      );
    },
    setup(S) {
      ["P1", "P2", "P3", "P4"].forEach((p, i) =>
        S.lane("L" + i, LY[i], p, { x0: 70, x1: 784 }),
      );
    },
    steps: [
      {
        say: "P1 writes a. Clearly <b>later</b> in real time, P2 writes b.",
        run: async (S) => {
          S.ev("wa", "L0", 140, { label: "W(x)a", color: "msg", r: 7 });
          await S.wait(300);
          S.ev("wb", "L1", 360, { label: "W(x)b", color: "accent", r: 7 });
          await S.pulse(360, LY[1], { color: "accent", r: 10 });
        },
      },
      {
        ask: (ui) => ({
          q: "Are W(x)a and W(x)b causally related?",
          options: ["Yes", "No"],
          answer: ui.values.rd === "yes" ? 0 : 1,
          why:
            ui.values.rd === "yes"
              ? "P2 read a before writing b, so b may depend on a: a happens-before b."
              : "Nothing flowed from P1 to P2 before b was written. Being later on the timeline doesn't create a dependency.",
        }),
        say: (ui) =>
          ui.values.rd === "yes"
            ? "P2 <b>reads a</b> before writing b. Information flowed from W(x)a into P2, so W(x)a <b>happens-before</b> W(x)b."
            : "No message, no read: <b>no path</b> from W(x)a to W(x)b. They're <b>concurrent</b>, even though one is drawn later.",
        run: async (S, ui) => {
          if (ui.values.rd === "yes") {
            await S.arrow("pa", "L0", 144, "L1", 266, {
              color: "msg",
              dash: "4 4",
              dur: 700,
            });
            S.ev("ra", "L1", 270, {
              label: "R(x)a",
              color: "msg",
              below: true,
              r: 6,
            });
            S.path(
              "hb",
              `M150,${LY[0] - 12} Q260,${LY[0] - 60} 356,${LY[1] - 14}`,
              { color: "accent", sw: 2.5, arrow: true, layer: "top" },
            );
            S.text("hbt", 430, 24, "a → b: causally related", {
              mono: true,
              size: 13,
              weight: 600,
              color: "accent",
            });
          } else {
            S.text("hbt", 430, 24, "no path from a to b: concurrent", {
              mono: true,
              size: 13,
              weight: 600,
              color: "ok",
            });
            await S.pulse(140, LY[0], { color: "muted" });
          }
        },
      },
      {
        say: (ui) =>
          ui.values.rd === "yes"
            ? "P3 sees a, b but P4 sees b, a. Related writes must be seen in the <b>same order</b> by everyone: <b>causal violation</b>."
            : "P3 sees a, b and P4 sees b, a. For concurrent writes that's <b>allowed</b> under causal consistency, as in the book's Fig. 7.9(b).",
        run: async (S, ui) => {
          const rd = [
            [2, 480, "a"],
            [2, 600, "b"],
            [3, 500, "b"],
            [3, 620, "a"],
          ];
          await S.all(
            rd.map(([p, x, v], n) =>
              later(S, n * 120, () =>
                S.arrow(
                  `p${p}${x}`,
                  v === "a" ? "L0" : "L1",
                  v === "a" ? 144 : 364,
                  "L" + p,
                  x - 4,
                  {
                    color: v === "a" ? "msg" : "accent",
                    dash: "4 4",
                    dur: 700,
                  },
                ).then(() =>
                  S.ev(`r${p}${x}`, "L" + p, x, {
                    label: `R(x)${v}`,
                    color: v === "a" ? "msg" : "accent",
                    below: true,
                    r: 6,
                  }),
                ),
              ),
            ),
          );
          const ok = ui.values.rd === "no";
          S.rect("vb", 70, 312, 714, 40, {
            rx: 8,
            fill: "var(--surface-2)",
            stroke: ok ? "ok" : "bad",
          });
          S.text(
            "vt",
            427,
            332,
            ok
              ? "causally consistent ✓   (not sequential: readers disagree)"
              : "violates causal consistency ✗   (and sequential)",
            { mono: true, size: 13, weight: 600, color: ok ? "ok" : "bad" },
          );
        },
      },
    ],
  });

  /* 8 ─ stronger / weaker */
  function dot(S, id, x, y, label, c) {
    S.circle(id, x, y, 9, {
      fill: c,
      stroke: "var(--surface)",
      sw: 2,
      layer: "top",
    });
    S.text(id + "t", x, y + 22, label, {
      mono: true,
      size: 12,
      weight: 600,
      color: c,
      layer: "top",
    });
  }
  scene("strength", {
    label:
      "Nested regions: all schedules contain causally consistent schedules, which contain sequentially consistent ones; examples are placed in each",
    intro: "The regions are sets of schedules. Step to place each example.",
    setup(S) {
      S.rect("all", 30, 30, 740, 360, {
        rx: 18,
        fill: "var(--surface)",
        stroke: "line",
      });
      S.text("allt", 50, 54, "every possible schedule", {
        mono: true,
        size: 12,
        anchor: "start",
        color: "muted",
      });
      S.rect("cau", 110, 80, 560, 270, {
        rx: 18,
        fill: "color-mix(in srgb, var(--ok) 7%, var(--surface))",
        stroke: "ok",
      });
      S.text("caut", 130, 104, "causally consistent (weaker)", {
        mono: true,
        size: 12,
        anchor: "start",
        color: "ok",
        weight: 600,
      });
      S.rect("seq", 200, 130, 280, 170, {
        rx: 18,
        fill: "color-mix(in srgb, var(--accent) 10%, var(--surface))",
        stroke: "accent",
      });
      S.text("seqt", 220, 154, "sequentially consistent (stronger)", {
        mono: true,
        size: 12,
        anchor: "start",
        color: "accent",
        weight: 600,
      });
    },
    steps: [
      {
        say: "Example 1 is sequentially consistent. The sequential region sits <b>inside</b> the causal one, so it's causally consistent for free. PhD ⇒ bachelor's.",
        run: async (S) => {
          await S.tween(600, (t) =>
            dot(S, "e1", 340, 40 + 180 * t, "Example 1", "accent"),
          );
        },
      },
      {
        ask: {
          q: "Example 2 is causally consistent. Does that make it sequentially consistent?",
          options: ["Yes", "No, not necessarily"],
          answer: 1,
          why: "Weaker doesn't imply stronger. No PhD doesn't mean no bachelor's, and a bachelor's doesn't mean a PhD.",
        },
        say: "Example 2 lands in the causal ring but <b>outside</b> the sequential box. Passing the weaker test says nothing about the stronger one.",
        run: async (S) => {
          await S.tween(600, (t) =>
            dot(S, "e2", 580, 40 + 200 * t, "Example 2", "ok"),
          );
        },
      },
      {
        say: "Fig. 7.9(a) and the program-order trap fail <b>both</b>: failing the weaker model means failing every stronger one too.",
        run: async (S) => {
          await S.all([
            S.tween(600, (t) =>
              dot(S, "e3", 720, 40 + 300 * t, "Fig. 7.9(a)", "bad"),
            ),
            S.tween(600, (t) => dot(S, "e4", 70, 40 + 300 * t, "trap", "bad")),
          ]);
        },
      },
      {
        say: "The cost runs the other way: the stronger the model, the more replicas must <b>coordinate</b>. Sequential needs everyone to agree on one global order. Causal only needs to track dependencies.",
        run: async (S) => {
          S.text("c1", 340, 270, "more coordination ↑", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          S.text("c2", 580, 330, "less coordination", {
            mono: true,
            size: 12,
            color: "ok",
            weight: 600,
          });
          await S.pulse(340, 220, { color: "accent" });
        },
      },
    ],
  });

  /* 9 ─ eventual consistency */
  scene("eventual", {
    label:
      "Three replicas; a write at one replica gradually propagates to the others until all agree",
    intro: "Three replicas of a DNS-style record, all at x = 1.",
    setup(S) {
      S.node("ra", 200, 140, {
        shape: "box",
        w: 96,
        label: "replica A",
        sub: "x = 1",
      });
      S.node("rb", 600, 140, {
        shape: "box",
        w: 96,
        label: "replica B",
        sub: "x = 1",
      });
      S.node("rc", 400, 320, {
        shape: "box",
        w: 96,
        label: "replica C",
        sub: "x = 1",
      });
      S.node("w", 70, 300, { r: 16, label: "", sub: "writer" });
      S.node("rd", 720, 320, { r: 16, label: "", sub: "reader" });
      S.link("ra", "rb", { dash: "5 5" });
      S.link("rb", "rc", { dash: "5 5" });
      S.link("ra", "rc", { dash: "5 5" });
    },
    steps: [
      {
        say: "A writer updates x = 2 at replica A only. The write returns immediately: <b>cheap</b>.",
        run: async (S) => {
          await S.msg("w", "ra", { label: "x = 2" });
          S.setNode("ra", { sub: "x = 2", state: "ok" });
        },
      },
      {
        ask: {
          q: "A reader asks replica C and gets x = 1. Under eventual consistency, is that a violation?",
          options: ["Yes", "No"],
          answer: 1,
          why: "Eventual consistency only promises that updates propagate eventually. A stale read in the meantime is allowed.",
        },
        say: "A reader at C still sees <b>x = 1</b>. Allowed: the contract only promises that updates <b>eventually</b> reach every replica.",
        run: async (S) => {
          await S.msg("rd", "rc", { label: "read x" });
          S.setNode("rc", { state: "warn" });
          await S.msg("rc", "rd", { label: "x = 1", color: "warn" });
        },
      },
      {
        say: "In the background the update spreads replica to replica.",
        run: async (S) => {
          await S.msg("ra", "rb", {
            label: "x = 2",
            color: "accent",
            dur: 1000,
          });
          S.setNode("rb", { sub: "x = 2", state: "ok" });
          await S.msg("rb", "rc", {
            label: "x = 2",
            color: "accent",
            dur: 1000,
          });
          S.setNode("rc", { sub: "x = 2", state: "ok" });
        },
      },
      {
        say: "No more updates, and <b>all replicas agree</b>. When two writes conflict, systems often declare one the winner. Causal consistency can be layered on top to rule out going back to an older value.",
        run: async (S) => {
          await S.msg("rd", "rc", { label: "read x" });
          await S.msg("rc", "rd", { label: "x = 2", color: "ok" });
          S.text("conv", 400, 40, "converged: A = B = C = 2", {
            mono: true,
            size: 14,
            weight: 600,
            color: "ok",
          });
        },
      },
    ],
  });

  page();
})();
