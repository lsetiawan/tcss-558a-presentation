#!/usr/bin/env node
// Build the deck's architecture diagram: .excalidraw → SVG with named parts.
//
// Usage: node scripts/diagram-build.mjs <path-without-extension>
//   Reads <p>.excalidraw, renders it with the Excalidraw CLI, and writes
//   <p>.svg where each part of the diagram is wrapped in <g data-part="…">.
//
// The CLI's SVG keeps no element ids or group names: it emits one top-level
// <g> per non-deleted element, in file order (checked with @excalidraw/cli
// 1.2.0, 2026-12-02). So the part of each <g> comes from the element at the
// same position in the .excalidraw file:
//   - an element's own customData.part, else
//   - the part of any tagged element it shares an Excalidraw group with.
// Untagged elements, or a <g> count that doesn't match, fail the build, so a
// shape added on excalidraw.com can't silently ship unhighlightable.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const CLI = "@excalidraw/cli@1.2.0";

const live = (elements) => elements.filter((e) => !e.isDeleted);

export function assignParts(elements) {
  const els = live(elements);
  const byGroup = new Map();
  for (const e of els) {
    const part = e.customData && e.customData.part;
    if (!part) continue;
    for (const g of e.groupIds || []) byGroup.set(g, part);
  }
  const parts = new Map();
  const untagged = [];
  for (const e of els) {
    const own = e.customData && e.customData.part;
    const inherited = (e.groupIds || [])
      .map((g) => byGroup.get(g))
      .find(Boolean);
    const part = own || inherited;
    if (part) parts.set(e.id, part);
    else untagged.push(`${e.id} (${e.type})`);
  }
  if (untagged.length) {
    throw new Error(
      `diagram-build: ${
        untagged.length
      } element(s) have no part — set customData.part or group them with a tagged shape: ${untagged.join(
        ", ",
      )}`,
    );
  }
  return parts;
}

// [start, end) offsets of each top-level <g>…</g> inside the root <svg>.
function topLevelGroups(svg) {
  const spans = [];
  const re = /<(\/?)([a-zA-Z][\w:-]*)\b[^>]*?(\/?)>/g;
  let depth = 0; // depth 1 = direct children of <svg>
  let start = -1;
  let m;
  while ((m = re.exec(svg))) {
    const [tag, closing, name, selfClosing] = m;
    if (selfClosing) {
      continue;
    }
    if (!closing) {
      if (depth === 1 && name === "g") start = m.index;
      depth++;
    } else {
      depth--;
      if (depth === 1 && name === "g" && start >= 0) {
        spans.push([start, m.index + tag.length]);
        start = -1;
      }
    }
  }
  return spans;
}

export function tagSvg(svg, elements, parts) {
  const els = live(elements);
  const spans = topLevelGroups(svg);
  if (spans.length !== els.length) {
    throw new Error(
      `diagram-build: ${els.length} elements but ${spans.length} top-level <g> in the render`,
    );
  }
  // Build the output, wrapping runs of consecutive same-part groups once.
  let out = "";
  let cursor = 0;
  let open = null;
  spans.forEach(([s, e], i) => {
    const part = parts.get(els[i].id);
    const between = svg.slice(cursor, s);
    if (open !== null && (part !== open || between.trim())) {
      out += "</g>";
      open = null;
    }
    out += between;
    if (open === null) {
      out += `<g data-part="${part}">`;
      open = part;
    }
    out += svg.slice(s, e);
    cursor = e;
  });
  if (open !== null) out += "</g>";
  return out + svg.slice(cursor);
}

function build(base) {
  const scene = JSON.parse(readFileSync(`${base}.excalidraw`, "utf8"));
  const parts = assignParts(scene.elements);
  const tmp = mkdtempSync(join(tmpdir(), "diagram-build-"));
  try {
    const raw = join(tmp, "raw.svg");
    execFileSync(
      "npm",
      [
        "exec",
        "--yes",
        `--package=${CLI}`,
        "--",
        "excalidraw",
        "render",
        `${base}.excalidraw`,
        "--out",
        raw,
        "--transparent",
      ],
      { stdio: ["ignore", "ignore", "inherit"] },
    );
    const svg = tagSvg(readFileSync(raw, "utf8"), scene.elements, parts);
    writeFileSync(`${base}.svg`, svg);
    const names = [...new Set(parts.values())].sort();
    console.log(
      `diagram-build: wrote ${base}.svg (${names.length} parts: ${names.join(
        " ",
      )})`,
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const base = process.argv[2];
  if (!base) {
    console.error("usage: diagram-build.mjs <path-without-extension>");
    process.exit(2);
  }
  build(base.replace(/\.(excalidraw|svg)$/, ""));
}
