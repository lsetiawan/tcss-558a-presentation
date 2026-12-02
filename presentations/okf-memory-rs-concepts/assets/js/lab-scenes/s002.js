/* Session 002 lab scenes, copied from tcss-558a
 * lectures/.../session-002/visual/src.html (code unchanged; prettier re-indented it). Scene ids get the
 * "s002-" prefix (lab.js deck patch). */
Lab.prefix = "s002-";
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
  /* an arrow that stops part-way and is lost */
  async function lost(S, id, x1, y1, x2, y2, frac = 0.55) {
    const ln = S.line(id, x1, y1, x1, y1, {
      color: "msg",
      sw: 2,
      layer: "top",
    });
    const ex = x1 + (x2 - x1) * frac,
      ey = y1 + (y2 - y1) * frac;
    await S.tween(500, (t) => {
      ln.setAttribute("x2", x1 + (ex - x1) * t);
      ln.setAttribute("y2", y1 + (ey - y1) * t);
    });
    xmark(S, id + ":x", ex, ey);
  }
  /* a horizontal bar that grows from x1 to x2 */
  function grow(S, id, x1, x2, y, color, ms = 600, o = {}) {
    const ln = S.line(id, x1, y, x1, y, {
      color,
      sw: o.sw || 8,
      opacity: o.opacity == null ? 0.55 : o.opacity,
      dash: o.dash,
      layer: "top",
    });
    return S.tween(ms, (t) => ln.setAttribute("x2", x1 + (x2 - x1) * t));
  }
  /* four byte cells */
  function bytes(S, id, x, y, arr, color) {
    arr.forEach((b, i) => {
      S.rect(`${id}:r${i}`, x + i * 42, y, 38, 32, {
        rx: 5,
        fill: "var(--surface-2)",
        stroke: color || "line",
        layer: "top",
      });
      S.text(`${id}:t${i}`, x + i * 42 + 19, y + 16, b, {
        mono: true,
        size: 14,
        weight: 600,
        color: b === "01" ? "accent" : "ink",
        layer: "top",
      });
    });
  }

  /* 1 ─ protocol & endianness */
  scene("protocol", {
    view: "0 0 800 360",
    label:
      "A little-endian machine sends the integer 1 to a big-endian machine, with and without marshaling",
    intro:
      "Machine A (Intel, little-endian) wants to send the integer <b>x = 1</b> to machine B (big-endian). Choose whether the bytes are marshaled first.",
    controls(ui) {
      ui.seg(
        "m",
        "",
        [
          ["raw", "send raw memory bytes"],
          ["net", "marshal to network order"],
        ],
        "raw",
      );
    },
    setup(S) {
      S.node("A", 160, 110, {
        shape: "box",
        w: 150,
        label: "A · Intel x86",
        sub: "little-endian",
      });
      S.node("B", 640, 110, {
        shape: "box",
        w: 150,
        label: "B · IBM",
        sub: "big-endian",
      });
      S.link("A", "B", { sw: 2 });
      S.text("ax", 160, 200, "x = 1", { mono: true, size: 16, weight: 600 });
    },
    steps: [
      {
        say: "A stores 1 as four bytes. Little-endian puts the <b>least significant byte first</b>: <code>01 00 00 00</code>.",
        run: async (S) => {
          S.text("al", 160, 236, "A's memory", {
            mono: true,
            size: 12,
            color: "muted",
          });
          bytes(S, "am", 76, 252, ["01", "00", "00", "00"]);
          await S.pulse(160, 268, { r: 40 });
        },
      },
      {
        say: (ui) =>
          ui.values.m === "net"
            ? "The sender <b>marshals</b> the value into the agreed format, network byte order (big-endian): <code>00 00 00 01</code>."
            : "No marshaling. The bytes go out exactly as they sit in A's memory.",
        run: async (S, ui) => {
          if (ui.values.m === "net") {
            S.text("wl", 400, 236, "on the wire (marshaled)", {
              mono: true,
              size: 12,
              color: "accent",
            });
            bytes(S, "wire", 316, 252, ["00", "00", "00", "01"], "accent");
          } else {
            S.text("wl", 400, 236, "on the wire (raw)", {
              mono: true,
              size: 12,
              color: "muted",
            });
            bytes(S, "wire", 316, 252, ["01", "00", "00", "00"]);
          }
          await S.wait(400);
        },
      },
      {
        say: "The four bytes travel to B.",
        run: async (S, ui) => {
          await S.msg("A", "B", {
            label: ui.values.m === "net" ? "00 00 00 01" : "01 00 00 00",
            dur: 1100,
          });
        },
      },
      {
        ask: (ui) => ({
          q: "B reads those four bytes as a big-endian integer. What does it get?",
          options: ["1", "16,777,216"],
          answer: ui.values.m === "net" ? 0 : 1,
          why:
            ui.values.m === "net"
              ? "Both sides agreed on the format, so the meaning survives the trip. That agreement is the protocol."
              : "B reads 0x01000000 = 2²⁴. Same bytes, different meaning. Without an agreed format, data is just bits.",
        }),
        say: (ui) =>
          ui.values.m === "net"
            ? "B decodes big-endian and gets <b>1</b>. Correct."
            : "B decodes <code>01 00 00 00</code> big-endian and gets <b>16,777,216</b>. Switch to marshaling and rerun.",
        run: async (S, ui) => {
          const ok = ui.values.m === "net";
          S.text("bl", 640, 236, "B's memory", {
            mono: true,
            size: 12,
            color: "muted",
          });
          bytes(
            S,
            "bm",
            556,
            252,
            ok ? ["00", "00", "00", "01"] : ["01", "00", "00", "00"],
          );
          S.text("bx", 640, 200, ok ? "x = 1" : "x = 16,777,216", {
            mono: true,
            size: 16,
            weight: 600,
            color: ok ? "ok" : "bad",
          });
          S.setNode("B", { state: ok ? "ok" : "bad" });
          await S.pulse(640, 200, { color: ok ? "ok" : "bad", r: 30 });
        },
      },
    ],
  });

  /* 2 ─ RPC */
  const RP = {
    cp: [200, 90],
    cs: [200, 205],
    co: [200, 320],
    sp: [600, 90],
    ss: [600, 205],
    so: [600, 320],
  };
  scene("rpc", {
    label:
      "The ten steps of a remote procedure call through client stub, operating systems and server stub",
    intro:
      "The client program calls <code>doit(a, b)</code>. Step through every hop it takes.",
    setup(S) {
      S.rect("cm", 40, 30, 320, 360, { rx: 14, fill: "var(--surface)" });
      S.rect("sm", 440, 30, 320, 360, { rx: 14, fill: "var(--surface)" });
      S.text("cmt", 200, 50, "CLIENT MACHINE", {
        mono: true,
        size: 12,
        color: "muted",
        weight: 600,
      });
      S.text("smt", 600, 50, "SERVER MACHINE", {
        mono: true,
        size: 12,
        color: "muted",
        weight: 600,
      });
      const lab = {
        cp: "client: doit(a, b)",
        cs: "client stub",
        co: "client OS",
        sp: "server: doit()",
        ss: "server stub",
        so: "server OS",
      };
      for (const k in RP)
        S.node(k, RP[k][0], RP[k][1], {
          shape: "box",
          w: 180,
          h: 46,
          label: lab[k],
          size: 13,
        });
      S.link("cp", "cs");
      S.link("cs", "co");
      S.link("sp", "ss");
      S.link("ss", "so");
      S.link("co", "so", { dash: "6 5", color: "muted" });
      S.text("net", 400, 306, "network", {
        mono: true,
        size: 11,
        color: "muted",
      });
    },
    steps: [
      {
        say: "<b>1.</b> The client calls the client stub, exactly like a normal local procedure call.",
        run: async (S) => {
          S.setNode("cp", { state: "hi" });
          await S.msg("cp", "cs", { label: "doit(a, b)" });
        },
      },
      {
        say: "<b>2.</b> The client stub <b>marshals</b> the name and parameters into a message and calls its local OS.",
        run: async (S) => {
          S.text("pk1", 200, 252, "[doit | a | b]", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          await S.pulse(200, 205, { r: 60 });
          await S.msg("cs", "co", { label: "msg" });
        },
      },
      {
        say: "<b>3.</b> The client OS sends the message across the network to the remote OS.",
        run: async (S) => {
          await S.msg("co", "so", { label: "[doit | a | b]", dur: 1200 });
        },
      },
      {
        say: "<b>4.</b> The remote OS hands the message to the server stub.",
        run: async (S) => {
          await S.msg("so", "ss", { label: "msg" });
        },
      },
      {
        say: "<b>5.</b> The server stub <b>unmarshals</b> the parameters and calls the server procedure locally.",
        run: async (S) => {
          S.text("pk2", 600, 252, "a, b ← [doit | a | b]", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          await S.msg("ss", "sp", { label: "doit(a, b)" });
        },
      },
      {
        ask: {
          q: "The server is now doing the work. What is the client program doing meanwhile?",
          options: [
            "Carrying on with its next line",
            "Blocked, waiting for the result",
          ],
          answer: 1,
          why: "RPC mimics a local call, so the caller waits for the return value. RPC is <b>synchronous</b> (and transient).",
        },
        say: "<b>6.</b> The server does the work. The client program is <b>blocked</b> the whole time, as it would be on a local call.",
        run: async (S) => {
          S.setNode("cp", { state: "warn", sub: "blocked" });
          S.setNode("sp", { state: "hi" });
          await S.pulse(600, 90, { r: 50 });
          await S.wait(500);
          S.setNode("sp", { sub: "result = 42" });
        },
      },
      {
        say: "<b>7.</b> The server returns to its stub, which marshals the result and calls its OS.",
        run: async (S) => {
          await S.msg("sp", "ss", { label: "42", color: "ok" });
          S.text("pk2", 600, 252, "[result | 42]", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          await S.msg("ss", "so", { color: "ok" });
        },
      },
      {
        say: "<b>8.</b> The server OS sends the reply to the client OS.",
        run: async (S) => {
          await S.msg("so", "co", {
            label: "[result | 42]",
            color: "ok",
            dur: 1200,
          });
        },
      },
      {
        say: "<b>9.</b> The client OS hands it to the client stub.",
        run: async (S) => {
          await S.msg("co", "cs", { color: "ok" });
        },
      },
      {
        say: "<b>10.</b> The client stub unmarshals and returns. To the program, <code>doit(a, b)</code> simply returned 42: no visible message passing.",
        run: async (S) => {
          S.text("pk1", 200, 252, "42 ← [result | 42]", {
            mono: true,
            size: 12,
            color: "accent",
            weight: 600,
          });
          await S.msg("cs", "cp", { label: "return 42", color: "ok" });
          S.setNode("cp", { state: "ok", sub: "" });
          S.setNode("sp", { state: "idle" });
        },
      },
    ],
  });

  /* 3 ─ synchronous vs asynchronous */
  const SYNC_RESUME = { async: 175, accept: 262, receive: 392, reply: 630 };
  const SYNC_NAME = {
    async: "asynchronous",
    accept: "sync at submission",
    receive: "sync at delivery",
    reply: "sync after processing",
  };
  function syncBars(S, ui, reach) {
    const r = SYNC_RESUME[ui.values.sp];
    const p = [];
    if (reach > 170 && r > 170)
      p.push(grow(S, "blk", 170, Math.min(reach, r), 80, "warn", 500));
    if (reach > r) p.push(grow(S, "go", r, reach, 80, "ok", 500));
    if (reach >= r && !S.items["res"]) {
      S.ev("res", "snd", r, { color: "ok", label: "resumes", r: 5 });
    }
    return S.all(p);
  }
  scene("sync", {
    view: "0 0 800 330",
    label:
      "Space-time diagram of sender, middleware and receiver showing where a blocking sender resumes",
    intro:
      "Three lanes: sender, the communication middleware, and the receiver. Pick when the sender may continue, then step. Amber = blocked, green = running.",
    controls(ui) {
      ui.seg(
        "sp",
        "sender waits until",
        [
          ["async", "nothing (async)"],
          ["accept", "accepted"],
          ["receive", "received"],
          ["reply", "reply"],
        ],
        "reply",
      );
    },
    setup(S) {
      S.lane("snd", 80, "sender", { x0: 126, x1: 784 });
      S.lane("mw", 175, "middleware", { x0: 126, x1: 784 });
      S.lane("rcv", 270, "receiver", { x0: 126, x1: 784 });
    },
    steps: [
      {
        ask: (ui) => ({
          q: `The sender uses <i>${
            SYNC_NAME[ui.values.sp]
          }</i>. When does it get to continue?`,
          options: [
            "Right after sending",
            "When the middleware accepts",
            "When the receiver gets it",
            "When the reply arrives",
          ],
          answer: ["async", "accept", "receive", "reply"].indexOf(ui.values.sp),
          why: "Each synchrony point gives a stronger guarantee and costs a longer wait.",
        }),
        say: "The sender hands the message to the middleware.",
        run: async (S, ui) => {
          S.ev("s0", "snd", 170, { r: 5 });
          await S.all([
            S.arrow("m1", "snd", 170, "mw", 250, { label: "m", dur: 700 }),
            syncBars(S, ui, 260),
          ]);
          S.ev("acc", "mw", 256, {
            label: "accepted",
            color: "accent",
            r: 5,
            below: true,
          });
        },
      },
      {
        say: "The middleware forwards it, and the receiver <b>receives</b> it.",
        run: async (S, ui) => {
          await S.all([
            S.arrow("m2", "mw", 300, "rcv", 380, { label: "m", dur: 700 }),
            syncBars(S, ui, 390),
          ]);
          S.ev("rc", "rcv", 386, {
            label: "received",
            color: "accent",
            r: 5,
            below: true,
          });
        },
      },
      {
        say: "The receiver <b>processes</b> the message, then sends a reply back.",
        run: async (S, ui) => {
          await S.all([
            grow(S, "proc", 390, 520, 270, "accent", 900),
            syncBars(S, ui, 520),
          ]);
          S.text("proct", 455, 292, "processing", {
            mono: true,
            size: 11,
            color: "accent",
          });
          await S.all([
            S.arrow("m3", "rcv", 522, "snd", 620, {
              label: "reply",
              color: "ok",
              dur: 800,
            }),
            syncBars(S, ui, 640),
          ]);
        },
      },
      {
        say: (ui) =>
          ({
            async:
              "Asynchronous: the sender never waited. It knows nothing about delivery.",
            accept:
              "Sync at submission: the sender only knows the middleware <b>accepted</b> it. Accepted ≠ delivered.",
            receive:
              "Sync at delivery: the sender knows the receiver <b>has</b> it. Delivered ≠ processed.",
            reply:
              "Sync after processing: the sender knows the work is <b>done</b>. That's how RPC behaves, and it's the longest wait.",
          })[ui.values.sp],
        run: async (S, ui) => {
          await syncBars(S, ui, 784);
        },
      },
    ],
  });

  /* 4 ─ transient vs persistent */
  scene("persist", {
    view: "0 0 800 330",
    label:
      "A sender sends a message while the receiver is offline; a persistent queue stores it, a transient channel drops it",
    intro:
      "The receiver is <b>offline</b>. Pick transient or persistent, then send.",
    controls(ui) {
      ui.seg(
        "m",
        "",
        [
          ["trans", "transient (socket, MPI)"],
          ["pers", "persistent (message queue)"],
        ],
        "pers",
      );
    },
    setup(S, ui) {
      const p = ui.values.m === "pers";
      S.node("s", 120, 160, {
        shape: "box",
        w: 100,
        label: "sender",
        state: "ok",
        sub: "running",
      });
      S.node("q", 400, 160, {
        shape: "box",
        w: 150,
        h: 60,
        label: p ? "message queue" : "network",
        sub: p ? "stores messages" : "keeps nothing",
      });
      S.node("r", 680, 160, {
        shape: "box",
        w: 100,
        label: "receiver",
        state: "dead",
        sub: "offline",
      });
      S.link("s", "q");
      S.link("q", "r");
    },
    steps: [
      {
        say: "The sender sends <b>hello</b> while the receiver is offline.",
        run: async (S) => {
          await S.msg("s", "q", { label: "hello" });
        },
      },
      {
        ask: (ui) => ({
          q: "Nobody is there to receive it. What happens to the message?",
          options: [
            "It is kept until the receiver comes back",
            "It is dropped",
          ],
          answer: ui.values.m === "pers" ? 0 : 1,
          why:
            ui.values.m === "pers"
              ? 'Persistent: "stored until it is delivered; neither the sender nor the receiver needs to be running."'
              : 'Transient: "kept only while both sides are running; if it cannot be delivered, it is dropped."',
        }),
        say: (ui) =>
          ui.values.m === "pers"
            ? "The queue <b>stores</b> it."
            : "There's nowhere to put it. The message is <b>dropped</b>.",
        run: async (S, ui) => {
          if (ui.values.m === "pers") {
            S.rect("slot", 362, 210, 76, 26, {
              rx: 6,
              fill: "color-mix(in srgb, var(--msg) 20%, var(--surface))",
              stroke: "msg",
              layer: "top",
            });
            S.text("slott", 400, 223, "hello", {
              mono: true,
              size: 12,
              weight: 600,
              layer: "top",
            });
            await S.pulse(400, 223, { color: "msg" });
          } else {
            await S.msg("q", "r", { label: "hello", drop: 0.6 });
          }
        },
      },
      {
        say: "Later: the sender goes offline, and the receiver comes back.",
        run: async (S) => {
          S.setNode("s", { state: "dead", sub: "offline" });
          await S.wait(300);
          S.setNode("r", { state: "ok", sub: "running" });
          await S.pulse(680, 160, { color: "ok", r: 56 });
        },
      },
      {
        say: (ui) =>
          ui.values.m === "pers"
            ? "The queue delivers <b>hello</b>. Sender and receiver were never up at the same time: they're decoupled in time. That's email, voicemail, RabbitMQ."
            : "The receiver gets <b>nothing</b>. Like an unrecorded phone call, transient messaging only works while both sides are up.",
        run: async (S, ui) => {
          if (ui.values.m === "pers") {
            S.remove("slot");
            S.remove("slott");
            await S.msg("q", "r", { label: "hello", color: "ok" });
            S.setNode("r", { sub: "got: hello" });
          } else {
            S.setNode("r", { sub: "inbox empty" });
            await S.wait(400);
          }
        },
      },
    ],
  });

  /* 5 ─ four failure cases */
  const CASES = {
    lreq: "lost request",
    before: "crash before execution",
    after: "crash after execution",
    lrep: "lost reply",
  };
  function bal(S, v, color) {
    S.text("bal", 784, 316, `server balance: $${v}`, {
      mono: true,
      size: 13,
      weight: 600,
      anchor: "end",
      color: color || "ink",
    });
  }
  scene("timeouts", {
    view: "0 0 800 340",
    label:
      "Space-time diagram of a money transfer request failing in one of four ways, all of which look like a timeout to the client",
    intro:
      "Pick what really goes wrong. Then step through it from the client's side.",
    controls(ui) {
      ui.seg(
        "c",
        "",
        [
          ["lreq", "lost request"],
          ["before", "crash before"],
          ["after", "crash after"],
          ["lrep", "lost reply"],
        ],
        "lrep",
      );
    },
    setup(S) {
      S.lane("cl", 90, "client", { x0: 106, x1: 784 });
      S.lane("sv", 230, "server", { x0: 106, x1: 784 });
      bal(S, 500);
      S.data.bal = 500;
      S.data.exec = 0;
    },
    steps: [
      {
        say: "The client sends <b>transfer $100</b> and starts a timer.",
        run: async (S, ui) => {
          S.ev("c0", "cl", 150, { r: 5 });
          const timer = grow(S, "timer", 150, 420, 90, "warn", 1600, {
            sw: 6,
            opacity: 0.35,
          });
          if (ui.values.c === "lreq")
            await S.all([lost(S, "q1", 150, 97, 230, 223, 0.6), timer]);
          else
            await S.all([
              S.arrow("q1", "cl", 150, "sv", 230, {
                label: "transfer $100",
                dx: -50,
              }),
              timer,
            ]);
        },
      },
      {
        say: (ui) =>
          ({
            lreq: "The request was <b>lost</b> on the way. The server never got it.",
            before:
              "The server got it, then <b>crashed before</b> carrying it out.",
            after:
              "The server <b>carried it out</b> (balance −$100), then crashed before replying.",
            lrep: "The server <b>carried it out</b> (balance −$100) and replied, but the <b>reply was lost</b>.",
          })[ui.values.c],
        run: async (S, ui) => {
          const c = ui.values.c;
          if (c === "lreq") {
            S.text("nv", 260, 254, "never got it", {
              mono: true,
              size: 11,
              color: "muted",
            });
            await S.wait(400);
          }
          if (c === "before") {
            xmark(S, "cr", 250, 230);
            S.text("crt", 250, 254, "crash", {
              mono: true,
              size: 11,
              color: "bad",
            });
            await S.wait(300);
          }
          if (c === "after" || c === "lrep") {
            S.ev("ex1", "sv", 250, {
              color: "accent",
              label: "execute",
              below: true,
              r: 5,
            });
            S.data.bal -= 100;
            S.data.exec++;
            bal(S, S.data.bal);
            await S.wait(300);
          }
          if (c === "after") {
            xmark(S, "cr", 300, 230);
            S.text("crt", 300, 254, "crash", {
              mono: true,
              size: 11,
              color: "bad",
            });
          }
          if (c === "lrep") await lost(S, "r1", 300, 223, 380, 97, 0.55);
        },
      },
      {
        say: "The timer expires. In <b>every</b> one of the four cases, this is all the client knows: <b>timeout</b>.",
        run: async (S) => {
          S.text("to", 420, 60, "TIMEOUT", {
            size: 16,
            weight: 600,
            color: "warn",
          });
          await S.pulse(420, 90, { color: "warn" });
        },
      },
      {
        ask: (ui) => {
          const safe = ui.values.c === "lreq" || ui.values.c === "before";
          return {
            q: `In the "${
              CASES[ui.values.c]
            }" case, is it safe for the client to resend?`,
            options: ["Yes", "No"],
            answer: safe ? 0 : 1,
            why: safe
              ? "The transfer never happened, so resending makes it happen once."
              : "The transfer already happened. Resending moves the money twice.",
          };
        },
        say: (ui) =>
          ui.values.c === "lreq" || ui.values.c === "before"
            ? "The client resends. The transfer runs <b>once</b> in total. Safe, this time."
            : "The client resends. The transfer runs a <b>second time</b>: $200 gone. The client couldn't have known which case it was in.",
        run: async (S, ui) => {
          const c = ui.values.c;
          if (c === "before" || c === "after") {
            S.text("rs", 450, 254, "restarts", {
              mono: true,
              size: 11,
              color: "ok",
            });
            S.line("dn", 312, 230, 440, 230, {
              color: "bad",
              sw: 3,
              dash: "3 5",
              layer: "top",
            });
          }
          await S.arrow("q2", "cl", 470, "sv", 540, {
            label: "transfer $100 (again)",
            dx: 40,
          });
          S.ev("ex2", "sv", 560, {
            color: "accent",
            label: "execute",
            below: true,
            r: 5,
          });
          S.data.bal -= 100;
          S.data.exec++;
          bal(S, S.data.bal, S.data.exec > 1 ? "bad" : "ok");
          await S.arrow("r2", "sv", 580, "cl", 650, {
            label: "done",
            color: "ok",
            dx: 20,
          });
          S.text("ex", 784, 296, `executed ${S.data.exec}×`, {
            mono: true,
            size: 13,
            weight: 600,
            anchor: "end",
            color: S.data.exec > 1 ? "bad" : "ok",
          });
        },
      },
    ],
  });

  /* 6 ─ semantics + idempotence */
  scene("semantics", {
    view: "0 0 800 340",
    label:
      "The reply to a request is lost; the client gives up, resends, or resends with a sequence number, for an idempotent or non-idempotent operation",
    intro:
      "The first reply will be lost. Choose the strategy and the operation, then step.",
    controls(ui) {
      ui.seg(
        "st",
        "strategy",
        [
          ["amo", "at-most-once"],
          ["alo", "at-least-once"],
          ["seq", "at-least-once + seq #"],
        ],
        "alo",
      );
      ui.seg(
        "op",
        "operation",
        [
          ["xfer", "transfer $100"],
          ["read", "read first 1024 bytes"],
        ],
        "xfer",
      );
    },
    setup(S, ui) {
      S.lane("cl", 90, "client", { x0: 106, x1: 784 });
      S.lane("sv", 230, "server", { x0: 106, x1: 784 });
      S.data.exec = 0;
      S.data.bal = 500;
      S.text(
        "st",
        784,
        316,
        ui.values.op === "xfer" ? "balance: $500" : "file unchanged",
        { mono: true, size: 13, weight: 600, anchor: "end" },
      );
    },
    steps: [
      {
        say: (ui) =>
          `Request <b>#1</b>: ${
            ui.values.op === "xfer" ? "transfer $100" : "read first 1024 bytes"
          }. The server does it, but the <b>reply is lost</b>.`,
        run: async (S, ui) => {
          const lbl =
            ui.values.op === "xfer" ? "#1 transfer $100" : "#1 read 1024 B";
          await S.arrow("q1", "cl", 150, "sv", 230, { label: lbl, dx: -40 });
          S.ev("e1", "sv", 245, {
            color: "accent",
            label: "execute",
            below: true,
            r: 5,
          });
          S.data.exec = 1;
          if (ui.values.op === "xfer")
            S.text("st", 784, 316, "balance: $400", {
              mono: true,
              size: 13,
              weight: 600,
              anchor: "end",
            });
          if (ui.values.st === "seq")
            S.text("seen", 245, 290, "seen: #1", {
              mono: true,
              size: 11,
              color: "accent",
            });
          await lost(S, "r1", 260, 223, 340, 97, 0.55);
        },
      },
      {
        say: "The client's timer expires. It can't tell this apart from a lost request.",
        run: async (S) => {
          S.text("to", 400, 60, "TIMEOUT", {
            size: 16,
            weight: 600,
            color: "warn",
          });
          await S.pulse(400, 90, { color: "warn" });
        },
      },
      {
        ask: (ui) => ({
          q: "How many times does the server end up executing the operation?",
          options: ["0", "1", "2"],
          answer: ui.values.st === "alo" ? 2 : 1,
          why: {
            amo: "Once: it already ran. But the client gave up and reports failure, so it believes the opposite of the truth.",
            alo:
              ui.values.op === "xfer"
                ? "Twice. For a transfer that means $200 gone: a duplicate."
                : "Twice, but reading the same bytes twice has the same effect as once. Idempotent, so it's harmless.",
            seq: "Once. The server sees #1 again, refuses to redo it, and just resends the reply.",
          }[ui.values.st],
        }),
        say: (ui) =>
          ({
            amo: "<b>At-most-once</b>: the client gives up and reports failure. 0 or 1 executions. Here it was 1, and the client doesn't know.",
            alo:
              ui.values.op === "xfer"
                ? "<b>At-least-once</b>: resend until a reply. The transfer runs <b>twice</b>. Not idempotent, so that's a bug."
                : "<b>At-least-once</b>: resend until a reply. The read runs twice, with the <b>same effect as once</b>. At-least-once + idempotent ≈ exactly-once.",
            seq: "<b>Sequence numbers</b>: the server remembers it already did #1, <b>refuses</b> the repeat, and still replies. Effectively once.",
          })[ui.values.st],
        run: async (S, ui) => {
          const st = ui.values.st,
            xfer = ui.values.op === "xfer";
          if (st === "amo") {
            S.text("gu", 470, 60, 'give up → report "failed"', {
              mono: true,
              size: 13,
              weight: 600,
              color: "bad",
              anchor: "start",
            });
            await S.wait(400);
          } else {
            await S.arrow("q2", "cl", 440, "sv", 510, {
              label: xfer ? "#1 transfer $100" : "#1 read 1024 B",
              dx: 40,
            });
            if (st === "alo") {
              S.ev("e2", "sv", 525, {
                color: xfer ? "bad" : "accent",
                label: "execute again",
                below: true,
                r: 5,
              });
              S.data.exec = 2;
              if (xfer)
                S.text("st", 784, 316, "balance: $300  (duplicate!)", {
                  mono: true,
                  size: 13,
                  weight: 600,
                  anchor: "end",
                  color: "bad",
                });
              else
                S.text("st", 784, 316, "same bytes, file unchanged ✓", {
                  mono: true,
                  size: 13,
                  weight: 600,
                  anchor: "end",
                  color: "ok",
                });
            } else {
              S.ev("e2", "sv", 525, {
                color: "ok",
                label: "#1 seen → skip",
                below: true,
                r: 5,
              });
            }
            await S.arrow("r2", "sv", 545, "cl", 615, {
              label: "reply",
              color: "ok",
              dx: 22,
            });
          }
          S.text("ex", 784, 296, `executed ${S.data.exec}×`, {
            mono: true,
            size: 13,
            weight: 600,
            anchor: "end",
            color: S.data.exec > 1 && xfer ? "bad" : "ok",
          });
        },
      },
    ],
  });

  /* 7 ─ spanning tree broadcast */
  const TN = {
    r: [400, 60],
    a: [200, 160],
    b: [400, 160],
    c: [600, 160],
    d: [130, 260],
    e: [270, 260],
    f: [400, 260],
    g: [530, 260],
    h: [670, 260],
    i: [270, 350],
  };
  const TE = [
    ["r", "a"],
    ["r", "b"],
    ["r", "c"],
    ["a", "d"],
    ["a", "e"],
    ["b", "f"],
    ["c", "g"],
    ["c", "h"],
    ["e", "i"],
  ];
  const TLEV = [
    [
      ["r", "a"],
      ["r", "b"],
      ["r", "c"],
    ],
    [
      ["a", "d"],
      ["a", "e"],
      ["b", "f"],
      ["c", "g"],
      ["c", "h"],
    ],
    [["e", "i"]],
  ];
  const SUB_C = ["c", "g", "h"];
  scene("tree", {
    view: "0 0 800 400",
    label:
      "A message travels down a ten-node spanning tree level by level; optionally one link is cut",
    intro:
      "Ten nodes connected by a spanning tree. The root has the news. Choose whether the root–C link is cut.",
    controls(ui) {
      ui.seg(
        "cut",
        "",
        [
          ["ok", "all links up"],
          ["cut", "cut the root–C link"],
        ],
        "ok",
      );
    },
    setup(S, ui) {
      for (const k in TN)
        S.node(k, TN[k][0], TN[k][1], {
          r: 20,
          label: k === "r" ? "root" : k.toUpperCase(),
          size: k === "r" ? 11 : 14,
        });
      for (const [a, b] of TE) S.link(a, b, { sw: 2 });
      if (ui.values.cut === "cut") {
        S.setLink("r~c", { color: "bad", dash: "6 6" });
        S.text("cutt", 520, 98, "cut", {
          mono: true,
          size: 12,
          color: "bad",
          weight: 600,
        });
      }
      S.setNode("r", { state: "ok" });
      S.data.m = 0;
      S.text("cnt", 784, 384, "messages: 0", {
        mono: true,
        size: 13,
        anchor: "end",
        weight: 600,
      });
    },
    steps: TLEV.map((lev, li) => ({
      ask:
        li === 0
          ? (ui) =>
              ui.values.cut === "cut"
                ? {
                    q: "The root–C link is cut. Who misses the message?",
                    options: [
                      "Only C",
                      "C and everything below it",
                      "Nobody: it finds another path",
                    ],
                    answer: 1,
                    why: "A tree has exactly one path to each node. Lose a link and the whole <b>subtree</b> under it is cut off.",
                  }
                : {
                    q: "Ten nodes. How many messages will the broadcast take?",
                    options: ["9", "10", "20"],
                    answer: 0,
                    why: "Each node except the root receives exactly once: N − 1 = 9.",
                  }
          : null,
      say:
        [
          "Level 1: the root sends to its <b>children</b> only.",
          "Level 2: each informed node forwards to its own children, like each row passing it to the row behind.",
          "Level 3: the last leaf hears it.",
        ][li] + (li === 2 ? "" : ""),
      run: async (S, ui) => {
        const cut = ui.values.cut === "cut";
        await S.all(
          lev.map(([a, b]) => {
            const dead = cut && (b === "c" || SUB_C.includes(a));
            if (dead && a !== "r") return Promise.resolve();
            S.data.m++;
            return S.msg(a, b, { dur: 800, drop: dead ? 0.6 : null }).then(
              () => {
                if (!dead) S.setNode(b, { state: "ok" });
              },
            );
          }),
        );
        S.text("cnt", 784, 384, `messages: ${S.data.m}`, {
          mono: true,
          size: 13,
          anchor: "end",
          weight: 600,
        });
        if (li === 2) {
          if (cut) {
            SUB_C.forEach((k) => S.setNode(k, { state: "bad", sub: "missed" }));
            S.text("sum", 16, 384, "C's whole subtree never hears it", {
              mono: true,
              size: 13,
              anchor: "start",
              color: "bad",
              weight: 600,
            });
          } else
            S.text(
              "sum",
              16,
              384,
              "every node heard it exactly once: N − 1 = 9",
              {
                mono: true,
                size: 13,
                anchor: "start",
                color: "ok",
                weight: 600,
              },
            );
        }
      },
    })),
  });

  /* 8 ─ flooding */
  const FN = {
    a: [110, 200],
    b: [260, 90],
    c: [260, 310],
    d: [420, 60],
    e: [420, 200],
    f: [420, 340],
    g: [600, 120],
    h: [600, 290],
  };
  const FE = [
    ["a", "b"],
    ["a", "c"],
    ["b", "d"],
    ["b", "e"],
    ["c", "e"],
    ["c", "f"],
    ["d", "g"],
    ["e", "g"],
    ["e", "h"],
    ["f", "h"],
    ["g", "h"],
  ];
  const nbr = (k) =>
    FE.filter((e) => e.includes(k)).map((e) => (e[0] === k ? e[1] : e[0]));
  /* synchronous rounds: a node informed in round r forwards in round r+1 to all neighbours except its parent */
  const FROUNDS = (() => {
    const parent = { a: null },
      rounds = [];
    let frontier = ["a"];
    while (frontier.length) {
      const msgs = [];
      for (const u of frontier)
        for (const v of nbr(u)) if (v !== parent[u]) msgs.push([u, v]);
      if (!msgs.length) break;
      const next = [];
      const r = msgs.map(([u, v]) => {
        const first = !(v in parent);
        if (first) {
          parent[v] = u;
          next.push(v);
        }
        return [u, v, first];
      });
      rounds.push(r);
      frontier = next;
    }
    return rounds;
  })();
  scene("flood", {
    view: "0 0 800 400",
    label:
      "Flooding a message through an eight-node graph in rounds, counting first deliveries and duplicates",
    intro:
      "Node A starts. Green = has the message. Amber messages are <b>duplicates</b> that arrive at a node that already has it.",
    setup(S) {
      for (const k in FN)
        S.node(k, FN[k][0], FN[k][1], { r: 22, label: k.toUpperCase() });
      for (const [a, b] of FE) S.link(a, b, { sw: 2 });
      S.setNode("a", { state: "ok", badge: "start" });
      S.data.m = 0;
      S.data.dup = 0;
      S.text("cnt", 784, 384, "messages: 0 · duplicates: 0", {
        mono: true,
        size: 13,
        anchor: "end",
        weight: 600,
      });
      S.text("vf", 784, 24, "|V| = 8   |E| = 11", {
        mono: true,
        size: 13,
        anchor: "end",
        color: "muted",
      });
    },
    steps: FROUNDS.map((r, ri) => ({
      ask:
        ri === 0
          ? {
              q: "This graph has 8 nodes and 11 edges. How many messages will flooding send in total?",
              options: ["7", "11", "15", "22"],
              answer: 2,
              why: "2|E| − |V| + 1 = 22 − 8 + 1 = 15. The start node sends to all its neighbours; every other node sends to all but the one it heard from.",
            }
          : null,
      say:
        ri === 0
          ? "Round 1: A sends to <b>all</b> its neighbours."
          : ri === FROUNDS.length - 1
            ? `Round ${
                ri + 1
              }: the last forwards are all duplicates. Done: 15 messages for 8 nodes, versus 7 on a spanning tree. The extra paths are what make flooding robust.`
            : `Round ${
                ri + 1
              }: each node that just heard it forwards to every neighbour <b>except the sender</b>. Copies hitting already-informed nodes are ignored.`,
      run: async (S) => {
        await S.all(
          r.map(([u, v, first]) =>
            S.msg(u, v, { dur: 800, color: first ? "msg" : "warn" }).then(
              () => {
                S.data.m++;
                if (first) S.setNode(v, { state: "ok" });
                else S.data.dup++;
              },
            ),
          ),
        );
        S.text(
          "cnt",
          784,
          384,
          `messages: ${S.data.m} · duplicates: ${S.data.dup}`,
          { mono: true, size: 13, anchor: "end", weight: 600 },
        );
        if (ri === FROUNDS.length - 1)
          S.text("sum", 16, 384, "15 = 2|E| − |V| + 1", {
            mono: true,
            size: 13,
            anchor: "start",
            color: "accent",
            weight: 600,
          });
      },
    })),
  });

  /* 9 ─ gossip */
  const GMAX = 14;
  function gpos(N, i) {
    const cols = N === 16 ? 8 : N === 32 ? 8 : 16,
      rows = N / cols;
    const cx = 50 + (i % cols) * (700 / (cols - 1));
    const cy = 90 + Math.floor(i / cols) * (rows > 1 ? 260 / (rows - 1) : 0);
    return [cx, cy];
  }
  function gstat(S, N) {
    S.text(
      "gst",
      16,
      30,
      `round ${S.data.r} · informed ${S.data.inf.size} / ${N} · duplicates ${S.data.dup}`,
      { mono: true, size: 14, anchor: "start", weight: 600 },
    );
    S.text("glog", 784, 30, `log₂ ${N} = ${Math.log2(N)}`, {
      mono: true,
      size: 13,
      anchor: "end",
      color: "muted",
    });
  }
  scene("gossip", {
    view: "0 0 800 400",
    label:
      "Gossip rounds in which each informed node tells one random node, with the informed count doubling",
    intro:
      "One node knows a rumour. Each round, gossip spreads it to random peers. Pick the cluster size and variant.",
    controls(ui, api) {
      ui.seg(
        "N",
        "nodes",
        [
          [16, "16"],
          [32, "32"],
          [64, "64"],
        ],
        32,
      );
      ui.seg(
        "v",
        "variant",
        [
          ["push", "push"],
          ["pp", "push-pull"],
        ],
        "push",
      );
      ui.values.seed = 1;
      ui.button("New random run", () => {
        ui.values.seed++;
        api.goto(0);
      });
    },
    setup(S, ui) {
      const N = ui.values.N;
      S._seed = 4242 + ui.values.seed * 977 + N;
      const r = N === 64 ? 10 : 13;
      for (let i = 0; i < N; i++) {
        const [x, y] = gpos(N, i);
        S.node("g" + i, x, y, { r, label: "" });
      }
      S.setNode("g0", { state: "ok" });
      S.data.inf = new Set([0]);
      S.data.r = 0;
      S.data.dup = 0;
      S.data.done = 0;
      S.data.hist = [1];
      gstat(S, N);
    },
    steps: Array.from({ length: GMAX }, (_, k) => ({
      ask:
        k === 0
          ? (ui) => ({
              q: `${ui.values.N} nodes. Roughly how many rounds until everyone has heard?`,
              options: [
                `About ${ui.values.N}`,
                `About ${ui.values.N / 2}`,
                `About log₂ N ≈ ${Math.log2(ui.values.N)}, plus a few`,
              ],
              answer: 2,
              why: "The informed set roughly doubles each round, so it takes O(log N) rounds. The last few stragglers are hard to hit at random, which adds a few rounds.",
            })
          : null,
      say: (ui, S) => {
        if (S.data.done && S.data.done <= k)
          return `Everyone was informed after <b>${
            S.data.done
          } rounds</b> (log₂ ${ui.values.N} = ${Math.log2(
            ui.values.N,
          )}). Informed per round: ${S.data.hist.join(" → ")}.`;
        return ui.values.v === "push"
          ? `Round ${
              k + 1
            }: every informed node <b>pushes</b> to one random node. Amber = it already knew (a duplicate).`
          : `Round ${
              k + 1
            }: <b>every</b> node contacts one random node and they swap news (push-pull). Uninformed nodes now pull it in too.`;
      },
      run: async (S, ui) => {
        const N = ui.values.N,
          inf = S.data.inf;
        if (inf.size === N) {
          await S.wait(150);
          return;
        }
        const pairs = [];
        const pick = (i) => {
          let j;
          do {
            j = Math.floor(S.rand() * N);
          } while (j === i);
          return j;
        };
        if (ui.values.v === "push") {
          for (const i of inf) pairs.push([i, pick(i)]);
        } else {
          for (let i = 0; i < N; i++) {
            const j = pick(i);
            const ii = inf.has(i),
              ij = inf.has(j);
            if (ii && !ij) pairs.push([i, j]);
            else if (ij && !ii) pairs.push([j, i]);
            else if (ii && ij) pairs.push([i, j]);
          }
        }
        const newly = new Set();
        await S.all(
          pairs.map(([i, j]) => {
            const fresh = !inf.has(j) && !newly.has(j);
            if (fresh) newly.add(j);
            else S.data.dup++;
            return S.msg("g" + i, "g" + j, {
              dur: 700,
              r: 4,
              color: fresh ? "msg" : "warn",
            });
          }),
        );
        newly.forEach((j) => {
          inf.add(j);
          S.setNode("g" + j, { state: "ok" });
        });
        S.data.r = k + 1;
        S.data.hist.push(inf.size);
        if (inf.size === N && !S.data.done) S.data.done = k + 1;
        gstat(S, N);
      },
    })),
  });

  /* 10 ─ threads: iterative vs dispatcher/worker */
  const TX = (t) => 150 + t * 62;
  scene("threads", {
    view: "0 0 800 380",
    label:
      "Timeline of three requests handled by an iterative server versus a dispatcher with worker threads blocking on disk I/O",
    intro:
      "Three requests arrive at t = 0. Each needs 1 unit of CPU (blue), then 2 units blocked on disk (amber). One CPU core.",
    controls(ui) {
      ui.seg(
        "m",
        "server",
        [
          ["it", "iterative (one thread)"],
          ["mt", "dispatcher + 3 workers"],
        ],
        "it",
      );
    },
    setup(S, ui) {
      for (let t = 0; t <= 10; t++) {
        S.line("gl" + t, TX(t), 50, TX(t), 340, {
          color: "var(--grid)",
          sw: 1,
        });
        S.text("gt" + t, TX(t), 360, String(t), {
          mono: true,
          size: 11,
          color: "muted",
        });
      }
      if (ui.values.m === "it")
        S.lane("th", 160, "thread", { x0: 146, x1: 784 });
      else {
        S.lane("dp", 80, "dispatcher", { x0: 146, x1: 784 });
        [1, 2, 3].forEach((i) =>
          S.lane("w" + i, 80 + i * 80, "worker " + i, { x0: 146, x1: 784 }),
        );
      }
    },
    steps: [
      {
        say: (ui) =>
          ui.values.m === "it"
            ? "Three requests arrive. The single thread takes r1; r2 and r3 <b>wait in the queue</b>."
            : "Three requests arrive. The dispatcher hands each to its own <b>worker thread</b>.",
        run: async (S, ui) => {
          if (ui.values.m === "it") {
            S.text("q", TX(0), 230, "queue: r2, r3", {
              mono: true,
              size: 12,
              color: "muted",
              anchor: "start",
            });
            await S.pulse(TX(0), 160);
          } else
            await S.all(
              [1, 2, 3].map((i) =>
                S.arrow("h" + i, "dp", TX(0) + i * 6, "w" + i, TX(0.2), {
                  label: "r" + i,
                  dur: 600,
                  dx: 14,
                }),
              ),
            );
        },
      },
      {
        ask: {
          q: "Most of each request is spent waiting on disk. Which design finishes all three sooner?",
          options: ["Iterative", "Dispatcher/worker", "About the same"],
          answer: 1,
          why: "While one worker is blocked on I/O, another can use the CPU. The iterative server just sits idle during every disk wait.",
        },
        say: (ui) =>
          ui.values.m === "it"
            ? "The thread does r1's CPU work, then <b>sits blocked</b> on disk, then r2, then r3. Nothing overlaps."
            : "Workers take turns on the CPU, and their disk waits <b>overlap</b>.",
        run: async (S, ui) => {
          const seg = (y, a, b, c) =>
            grow(S, `s${y}-${a}`, TX(a), TX(b), y, c, 400 * (b - a), {
              opacity: 0.8,
              sw: 12,
            });
          if (ui.values.m === "it") {
            for (let i = 0; i < 3; i++) {
              await seg(160, 3 * i, 3 * i + 1, "accent");
              await seg(160, 3 * i + 1, 3 * i + 3, "warn");
              S.ev("d" + i, "th", TX(3 * i + 3), {
                label: "r" + (i + 1) + " done",
                color: "ok",
                r: 5,
              });
              if (i === 0)
                S.text("q", TX(0), 230, "queue: r3", {
                  mono: true,
                  size: 12,
                  color: "muted",
                  anchor: "start",
                });
              if (i === 1) S.remove("q");
            }
          } else {
            await S.all(
              [1, 2, 3].map((i) =>
                (async () => {
                  const y = 80 + i * 80,
                    s = 0.2 + (i - 1);
                  if (i > 1) await S.wait(400 * (s - 0.2));
                  await seg(y, s, s + 1, "accent");
                  await seg(y, s + 1, s + 3, "warn");
                  S.ev("d" + i, "w" + i, TX(s + 3), {
                    label: `r${i} done`,
                    color: "ok",
                    r: 5,
                  });
                })(),
              ),
            );
          }
        },
      },
      {
        say: (ui) =>
          ui.values.m === "it"
            ? "All done at <b>t = 9</b>. Switch to dispatcher + workers and compare."
            : "All done at <b>t = 5.2</b>, versus 9 for the iterative server. Threads let a server block on I/O without blocking everyone.",
        run: async (S, ui) => {
          const t = ui.values.m === "it" ? 9 : 5.2;
          S.line("fin", TX(t), 50, TX(t), 340, {
            color: "ok",
            sw: 2,
            dash: "6 4",
            layer: "top",
          });
          S.text("fint", TX(t), 40, `all done: t = ${t}`, {
            mono: true,
            size: 12,
            color: "ok",
            weight: 600,
          });
          await S.wait(200);
        },
      },
    ],
  });

  page();
})();
