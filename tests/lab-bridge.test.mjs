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
