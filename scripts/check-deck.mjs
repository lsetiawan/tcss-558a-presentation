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
import { readFileSync } from "node:fs";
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
  }
  return null;
}

export function checkDeck(html, opts = {}) {
  const errors = [];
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

function main(dir) {
  const html = readFileSync(join(dir, "index.html"), "utf8");
  const errors = checkDeck(html, { parts: new Set(), scenes: new Set() });
  for (const e of errors) console.log(e);
  console.log(errors.length ? `${errors.length} problem(s)` : "deck-check: ok");
  process.exit(errors.length ? 1 : 0);
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const dir = process.argv[2];
  if (!dir) {
    console.error("usage: check-deck.mjs <deckDir>");
    process.exit(2);
  }
  main(dir);
}
