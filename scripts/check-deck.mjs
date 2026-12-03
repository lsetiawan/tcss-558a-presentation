#!/usr/bin/env node
// Check a Reveal deck against the concept-map deck's slide contract.
//
// Usage: node scripts/check-deck.mjs <deckDir>
//   Prints one line per problem and exits 1 if there are any.
//
// A topic slide is <section class="topic" ...> holding .eyebrow, h2,
// .beat.concept, .beat.options, .beat.ours and <aside class="notes"> whose
// lines start with "A ·", "B ·" and "Q:". Parsing is string-based on purpose:
// the deck is hand-written HTML and this keeps the checker dependency-free.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_BEAT_WORDS = 12;
const BEATS = ["concept", "options", "ours"];
const NOTE_MARKERS = ["A ·", "B ·", "Q:"];

const stripTags = (s) => s.replace(/<[^>]*>/g, " ");
const words = (s) => stripTags(s).trim().split(/\s+/).filter(Boolean);

// Every <section ...>...</section> whose class list contains "topic".
// Topic sections are never nested, so a lazy match to </section> is enough.
export function topicSections(html) {
  const out = [];
  const re = /<section\b([^>]*)>([\s\S]*?)<\/section>/g;
  let m;
  while ((m = re.exec(html))) {
    const cls = /class="([^"]*)"/.exec(m[1]);
    if (cls && cls[1].split(/\s+/).includes("topic")) {
      out.push({ attrs: m[1], body: m[2], index: out.length + 1 });
    }
  }
  return out;
}

// Inner HTML of the first element whose class list contains every given class.
function byClass(body, ...classes) {
  const re = /<(\w+)\b[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/\1>/g;
  let m;
  while ((m = re.exec(body))) {
    const list = m[2].split(/\s+/);
    if (classes.every((c) => list.includes(c))) return m[3];
    // Not it: keep scanning inside this element (it may wrap the target).
    re.lastIndex = m.index + 1;
  }
  return null;
}

// The demo slide's presentation code guards a live hub and must never be
// committed; only a placeholder (CODE, XXXX, …) may follow "code=".
const PLACEHOLDER = /^(code|xxxx+|<[^>]*>|\$\{[^}]*\}|…|\.\.\.)?$/i;

export function checkDeck(html, opts = {}) {
  const errors = [];
  for (const m of html.matchAll(/[?&]code=([^\s"'&<]*)/g)) {
    if (!PLACEHOLDER.test(m[1]))
      errors.push(
        `deck contains a presentation code value ("code=${m[1].slice(0, 2)}…")`,
      );
  }
  if (/OKF_HUB_TOKEN\s*[=:]\s*["']?[^\s"'<]{4,}/.test(html))
    errors.push("deck contains an OKF_HUB_TOKEN token value");
  for (const s of topicSections(html)) {
    const title = (/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(s.body) || [])[1];
    const where = `topic slide ${s.index}${
      title ? ` (${stripTags(title).trim()})` : ""
    }`;

    if (byClass(s.body, "eyebrow") === null)
      errors.push(`${where}: missing eyebrow`);

    for (const b of BEATS) {
      const text = byClass(s.body, "beat", b);
      if (text === null) {
        errors.push(`${where}: missing beat "${b}"`);
      } else if (words(text).length > MAX_BEAT_WORDS) {
        errors.push(
          `${where}: beat "${b}" has ${
            words(text).length
          } words (max ${MAX_BEAT_WORDS})`,
        );
      }
    }

    const lit = attr(s.attrs, "data-lit");
    if (lit !== null && lit.trim() !== "all") {
      for (const p of lit.trim().split(/\s+/)) {
        if (!(opts.parts || new Set()).has(p)) {
          errors.push(`${where}: data-lit part "${p}" is not in the diagram`);
        }
      }
    }

    // data-lab may list several scenes, each with its own from/to slice.
    const lab = attr(s.attrs, "data-lab");
    if (lab !== null) {
      const nums = (name) =>
        (attr(s.attrs, name) || "").trim().split(/\s+/).map(Number);
      const ids = lab.trim().split(/\s+/);
      const starts = nums("data-lab-from");
      const tos = nums("data-lab-to");
      for (const id of ids) {
        if (!(opts.scenes || new Set()).has(id)) {
          errors.push(`${where}: data-lab scene "${id}" is not defined`);
        }
      }
      const span = ids.reduce((n, _, i) => n + (tos[i] - starts[i]), 0);
      const steps = (s.body.match(/class="fragment lab-step"/g) || []).length;
      if (steps !== span) {
        errors.push(
          `${where}: ${steps} lab-step fragment(s), data-lab-to − data-lab-from = ${span}`,
        );
      }
    }

    const notes =
      (/<aside class="notes">([\s\S]*?)<\/aside>/.exec(s.body) || [])[1] || "";
    for (const mk of NOTE_MARKERS) {
      const re = new RegExp(
        `(^|\\n|>)\\s*${mk.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`,
      );
      if (!re.test(notes)) errors.push(`${where}: notes missing "${mk}" line`);
    }
  }
  return errors;
}

// Leaf <section>s (no nested section) in document order: Reveal's slides,
// numbered the way decktape numbers pages (a vertical stack's wrapper is skipped).
function leafSections(html) {
  const tags = [...html.matchAll(/<section\b([^>]*)>|<\/section>/g)];
  const out = [];
  tags.forEach((t, i) => {
    const next = tags[i + 1];
    if (t[0].startsWith("<section") && next && next[0] === "</section>") {
      out.push({
        attrs: t[1],
        body: html.slice(t.index + t[0].length, next.index),
      });
    }
  });
  return out;
}

function attr(attrs, name) {
  return (new RegExp(`${name}="([^"]*)"`).exec(attrs) || [])[1] ?? null;
}

// One entry per topic slide: what the visual review checks each screenshot against.
export function deckManifest(html) {
  const out = [];
  leafSections(html).forEach((s, i) => {
    const cls = (attr(s.attrs, "class") || "").split(/\s+/);
    if (!cls.includes("topic")) return;
    const title = (/<h2[^>]*>([\s\S]*?)<\/h2>/.exec(s.body) || [])[1];
    const notes =
      (/<aside class="notes">([\s\S]*?)<\/aside>/.exec(s.body) || [])[1] || "";
    const who = (mk) =>
      (new RegExp(`${mk} ·\\s*([A-Z][a-z]+)`).exec(notes) || [])[1] ?? null;
    out.push({
      n: i + 1,
      title: title ? stripTags(title).replace(/\s+/g, " ").trim() : null,
      lit: attr(s.attrs, "data-lit"),
      lab: attr(s.attrs, "data-lab"),
      a: who("A"),
      b: who("B"),
    });
  });
  return out;
}

// Scene ids defined by the copied lecture lab scripts: scene("id", …) in
// lab-scenes/s004.js is "s004-id" in the deck (Lab.prefix).
function labScenes(dir) {
  const d = join(dir, "assets/js/lab-scenes");
  if (!existsSync(d)) return new Set();
  const ids = new Set();
  for (const f of readdirSync(d).filter((f) => f.endsWith(".js"))) {
    for (const m of readFileSync(join(d, f), "utf8").matchAll(
      /scene\("([a-z0-9-]+)"/g,
    )) {
      ids.add(`${f.replace(/\.js$/, "")}-${m[1]}`); // lab.js prefix patch
    }
  }
  return ids;
}

// Part names present in the built diagram (<g data-part="…">).
function diagramParts(dir) {
  const p = join(dir, "assets/diagram/architecture.svg");
  if (!existsSync(p)) return new Set();
  return new Set(
    [...readFileSync(p, "utf8").matchAll(/data-part="([^"]+)"/g)].map(
      (m) => m[1],
    ),
  );
}

function main(dir) {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const errors = checkDeck(html, {
    parts: diagramParts(dir),
    scenes: labScenes(dir),
  });
  for (const e of errors) console.log(e);
  console.log(errors.length ? `${errors.length} problem(s)` : "deck-check: ok");
  process.exit(errors.length ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: check-deck.mjs <deckDir> [--manifest]");
    process.exit(2);
  }
  if (process.argv.includes("--manifest")) {
    const html = readFileSync(join(dir, "index.html"), "utf8");
    console.log(JSON.stringify(deckManifest(html), null, 2));
  } else {
    main(dir);
  }
}
