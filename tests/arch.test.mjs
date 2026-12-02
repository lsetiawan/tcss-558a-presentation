import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  parseLit,
  litState,
} = require("../presentations/okf-memory-rs-concepts/assets/js/arch.js");

test("parseLit: no attribute means no diagram", () => {
  assert.equal(parseLit(null), null);
});

test("parseLit: all", () => {
  assert.equal(parseLit("all"), "all");
});

test("parseLit: space-separated parts, extra spaces ignored", () => {
  assert.deepEqual(parseLit(" hub  store "), new Set(["hub", "store"]));
});

test("litState: topic slide is all faded until the ours beat shows", () => {
  assert.deepEqual(litState("hub store", true, false), new Set());
  assert.deepEqual(
    litState("hub store", true, true),
    new Set(["hub", "store"]),
  );
});

test("litState: non-topic slide lights immediately", () => {
  assert.equal(litState("all", false, false), "all");
});

const {
  zoomViewBox,
} = require("../presentations/okf-memory-rs-concepts/assets/js/arch.js");
const full = { x: 0, y: 0, w: 1200, h: 800 };

test("zoom centers small lit parts, capped at maxScale", () => {
  // lit box 100×100 around (600,400): capped at 1.6× → 750×500 window.
  assert.deepEqual(
    zoomViewBox({ x: 550, y: 350, w: 100, h: 100 }, full, 1.6, 40),
    {
      x: 225,
      y: 150,
      w: 750,
      h: 500,
    },
  );
});

test("zoom never leaves the diagram", () => {
  const v = zoomViewBox({ x: 1100, y: 700, w: 80, h: 80 }, full, 1.6, 40);
  assert.equal(v.x + v.w, 1200);
  assert.equal(v.y + v.h, 800);
});

test("lit parts that need the whole diagram get the whole diagram", () => {
  assert.deepEqual(
    zoomViewBox({ x: 0, y: 0, w: 1150, h: 300 }, full, 1.6, 40),
    full,
  );
});
