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
