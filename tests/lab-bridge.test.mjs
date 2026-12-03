import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  labTarget,
  labAction,
} = require("../presentations/okf-memory-rs-concepts/assets/js/lab-bridge.js");

test("labTarget counts visible steps from the scene's start", () => {
  assert.equal(labTarget(0, 3, 0), 0);
  assert.equal(labTarget(0, 3, 2), 2);
  assert.equal(labTarget(1, 4, 9), 4); // clamped to the slide's last step
});

test("jump lands on visible count", () => {
  // Arriving on a slide (or deep link) with 2 steps visible: go straight there.
  assert.deepEqual(
    labAction({ idx: 0, target: 2, animate: false, exporting: false }),
    {
      op: "goto",
      k: 2,
    },
  );
});

test("step forward animates", () => {
  assert.deepEqual(
    labAction({ idx: 1, target: 2, animate: true, exporting: false }),
    {
      op: "next",
    },
  );
});

test("step back jumps without animation", () => {
  assert.deepEqual(
    labAction({ idx: 2, target: 1, animate: true, exporting: false }),
    {
      op: "goto",
      k: 1,
    },
  );
});

test("export shows final step", () => {
  assert.deepEqual(
    labAction({ idx: 0, target: 4, animate: true, exporting: true, to: 4 }),
    {
      op: "goto",
      k: 4,
    },
  );
});

test("already there does nothing", () => {
  assert.deepEqual(
    labAction({ idx: 2, target: 2, animate: true, exporting: false }),
    {
      op: "none",
    },
  );
});

const {
  labPlan,
} = require("../presentations/okf-memory-rs-concepts/assets/js/lab-bridge.js");

test("two scenes: steps fill the first, then the second", () => {
  // bully 0→3 then raft 1→4: six lab-step fragments.
  const plan = (v) => labPlan([0, 1], [3, 4], v);
  assert.deepEqual(plan(0), { targets: [0, 1], active: 0 });
  assert.deepEqual(plan(2), { targets: [2, 1], active: 0 });
  assert.deepEqual(plan(3), { targets: [3, 1], active: 0 });
  assert.deepEqual(plan(4), { targets: [3, 2], active: 1 });
  assert.deepEqual(plan(6), { targets: [3, 4], active: 1 });
});

test("one scene plan matches labTarget", () => {
  assert.deepEqual(labPlan([1], [4], 2), { targets: [3], active: 0 });
});

const {
  fitViewBox,
} = require("../presentations/okf-memory-rs-concepts/assets/js/lab-bridge.js");

test("fitViewBox pads the drawn content", () => {
  assert.equal(
    fitViewBox({ x: 100, y: 50, width: 400, height: 200 }, 20),
    "80 30 440 240",
  );
});

test("fitViewBox keeps the original box when nothing is drawn", () => {
  assert.equal(fitViewBox({ x: 0, y: 0, width: 0, height: 0 }, 20), null);
});

// Lab text must read at ≥ 17 px once a scene is fitted to the 760×520 stage.
const {
  textFloor,
  floorSize,
} = require("../presentations/okf-memory-rs-concepts/assets/js/lab-bridge.js");

test("textFloor: units that render at minPx on the stage", () => {
  // viewBox 800 wide on a 760 px stage: 0.95 px per unit → 17 px = 17.9 units.
  assert.equal(textFloor("0 0 800 400", 760, 520, 17).toFixed(2), "17.89");
  // height-bound: 400 tall on 520 → 1.3 px/unit (width allows 1.9) → 13.08.
  assert.equal(textFloor("0 0 400 400", 760, 520, 17).toFixed(2), "13.08");
  assert.equal(textFloor(null, 760, 520, 17), null);
});

test("floorSize: raises only text below the floor", () => {
  assert.equal(floorSize("12", 15), "15");
  assert.equal(floorSize("18", 15), null);
  assert.equal(floorSize(null, 15), "15");
  assert.equal(floorSize("12", null), null);
});
