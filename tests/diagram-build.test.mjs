import { test } from "node:test";
import assert from "node:assert/strict";
import { assignParts, tagSvg } from "../scripts/diagram-build.mjs";

const el = (id, extra = {}) => ({
  id,
  type: "rectangle",
  isDeleted: false,
  groupIds: [],
  customData: null,
  ...extra,
});
// The CLI emits one top-level <g> per element, in file order.
const svgOf = (n) =>
  `<svg xmlns="http://www.w3.org/2000/svg"><defs><style>x</style></defs>${Array.from(
    { length: n },
    (_, i) => `<g id-hint="${i}"><path d="M0 0"/></g>`,
  ).join("")}</svg>`;

test("tags by customData.part", () => {
  const els = [
    el("a", { customData: { part: "hub" } }),
    el("b", { customData: { part: "store" } }),
  ];
  const out = tagSvg(svgOf(2), els, assignParts(els));
  const hub = out.indexOf('data-part="hub"');
  const store = out.indexOf('data-part="store"');
  assert.ok(hub > -1 && store > hub, out);
  assert.match(out, /<defs><style>x<\/style><\/defs>/);
});

test("inherits part through a shared group", () => {
  const els = [
    el("box", { groupIds: ["g1"], customData: { part: "hub" } }),
    el("label", { type: "text", groupIds: ["g1"] }),
  ];
  assert.equal(assignParts(els).get("label"), "hub");
});

test("untagged element fails", () => {
  const els = [el("box", { customData: { part: "hub" } }), el("stray-arrow")];
  assert.throws(() => assignParts(els), /stray-arrow/);
});

test("skips deleted elements", () => {
  const els = [
    el("a", { customData: { part: "hub" } }),
    el("gone", { isDeleted: true }),
  ];
  const parts = assignParts(els);
  assert.equal(parts.has("gone"), false);
  assert.match(tagSvg(svgOf(1), els, parts), /data-part="hub"/);
});

test("count mismatch fails", () => {
  const els = ["a", "b", "c"].map((id) =>
    el(id, { customData: { part: "hub" } }),
  );
  assert.throws(() => tagSvg(svgOf(2), els, assignParts(els)), /3.*2|2.*3/);
});

test("consecutive same-part elements share one wrapper", () => {
  const els = [
    el("a", { customData: { part: "hub" } }),
    el("b", { customData: { part: "hub" } }),
    el("c", { customData: { part: "store" } }),
  ];
  const out = tagSvg(svgOf(3), els, assignParts(els));
  assert.equal(out.match(/data-part="hub"/g).length, 1);
  assert.equal(out.match(/data-part="store"/g).length, 1);
});
