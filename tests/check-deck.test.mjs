import { test } from "node:test";
import assert from "node:assert/strict";
import { checkDeck } from "../scripts/check-deck.mjs";

const opts = { parts: new Set(["cluster"]), scenes: new Set() };

// A topic slide that satisfies the whole contract; tests below break one rule each.
function topic({
  eyebrow = '<p class="eyebrow">L4 §2.6 · Leader election</p>',
  concept = "One node coordinates; everyone must agree who.",
  notes = "A · Don: concept.\nB · Cordero: our choice.\nQ: Why not Bully? Raft needs no ID order.",
} = {}) {
  return `<section class="topic" data-lit="cluster">
    ${eyebrow}
    <h2>Who's in charge?</h2>
    <p class="beat concept">${concept}</p>
    <p class="beat options">Bully · Ring · Raft</p>
    <p class="beat ours fragment">We use Raft: majority commit.</p>
    <aside class="notes">${notes}</aside>
  </section>`;
}

test("passes a valid topic slide", () => {
  assert.deepEqual(checkDeck(topic(), opts), []);
});

test("beat over 12 words fails", () => {
  const long =
    "one two three four five six seven eight nine ten eleven twelve thirteen";
  const errs = checkDeck(topic({ concept: long }), opts);
  assert.equal(errs.length, 1);
  assert.match(errs[0], /beat/);
  assert.match(errs[0], /12/);
});

test("missing A/B/Q notes fails", () => {
  const errs = checkDeck(topic({ notes: "nothing here" }), opts);
  assert.equal(errs.length, 3);
  assert.ok(errs.some((e) => e.includes("A ·")));
  assert.ok(errs.some((e) => e.includes("B ·")));
  assert.ok(errs.some((e) => e.includes("Q:")));
});

test("topic without eyebrow fails", () => {
  const errs = checkDeck(topic({ eyebrow: "" }), opts);
  assert.equal(errs.length, 1);
  assert.match(errs[0], /eyebrow/);
});

test("notes as one <p> per speaker survive prettier reflow", () => {
  const notes =
    "<p>A · Don: concept, wrapped by prettier onto\n   two lines.</p> <p>B · Cordero: choice.</p> <p>Q: Why? Because.</p>";
  assert.deepEqual(checkDeck(topic({ notes }), opts), []);
});

test("markers in the middle of a reflowed line do not count", () => {
  const notes = "A · Don: concept. B · Cordero: choice. Q: Why? Because.";
  const errs = checkDeck(topic({ notes }), opts);
  assert.equal(errs.length, 2);
});

test("non-topic slides are not checked", () => {
  const html = `<section class="title"><h1>Hello</h1></section>`;
  assert.deepEqual(checkDeck(html, opts), []);
});

test("manifest lists topic slides", async () => {
  const { deckManifest } = await import("../scripts/check-deck.mjs");
  const html = `
    <section class="title"><h1>Hi</h1></section>
    <section class="topic" data-lit="hub store" data-lab="bully">
      <p class="eyebrow">L4</p><h2>Who's in charge?</h2>
      <aside class="notes"><p>A · Don: x</p><p>B · Cordero: y</p><p>Q: z</p></aside>
    </section>
    <section class="topic">
      <p class="eyebrow">L1</p><h2>Styles</h2>
      <aside class="notes"><p>A · Cordero: x</p><p>B · Don: y</p></aside>
    </section>`;
  assert.deepEqual(deckManifest(html), [
    {
      n: 2,
      title: "Who's in charge?",
      lit: "hub store",
      lab: "bully",
      a: "Don",
      b: "Cordero",
    },
    { n: 3, title: "Styles", lit: null, lab: null, a: "Cordero", b: "Don" },
  ]);
});

test("unknown lit part fails", () => {
  const html = topic().replace('data-lit="cluster"', 'data-lit="cluster hubb"');
  const errs = checkDeck(html, {
    parts: new Set(["cluster", "hub"]),
    scenes: new Set(),
  });
  assert.equal(errs.length, 1);
  assert.match(errs[0], /hubb/);
});

test("lit 'all' is always valid", () => {
  const html = topic().replace('data-lit="cluster"', 'data-lit="all"');
  assert.deepEqual(
    checkDeck(html, { parts: new Set(["hub"]), scenes: new Set() }),
    [],
  );
});

const labSlide = (lab, from, to, steps) =>
  topic()
    .replace(
      'data-lit="cluster"',
      `data-lit="cluster" data-lab="${lab}" data-lab-from="${from}" data-lab-to="${to}"`,
    )
    .replace(
      "<h2>",
      '<span class="fragment lab-step"></span>'.repeat(steps) + "<h2>",
    );

test("unknown scene fails", () => {
  const errs = checkDeck(labSlide("bullyy", 0, 2, 2), {
    ...opts,
    scenes: new Set(["bully"]),
  });
  assert.equal(errs.length, 1);
  assert.match(errs[0], /bullyy/);
});

test("lab-step count mismatch fails", () => {
  const errs = checkDeck(labSlide("bully", 0, 3, 2), {
    ...opts,
    scenes: new Set(["bully"]),
  });
  assert.equal(errs.length, 1);
  assert.match(errs[0], /lab-step/);
});

test("matching lab slide passes", () => {
  assert.deepEqual(
    checkDeck(labSlide("bully", 1, 3, 2), {
      ...opts,
      scenes: new Set(["bully"]),
    }),
    [],
  );
});

test("two-scene slide counts steps across both", () => {
  const html = labSlide("bully raft", "0 1", "3 4", 6);
  const scenes = new Set(["bully", "raft"]);
  assert.deepEqual(checkDeck(html, { ...opts, scenes }), []);
  const errs = checkDeck(labSlide("bully raft", "0 1", "3 4", 5), {
    ...opts,
    scenes,
  });
  assert.equal(errs.length, 1);
});

test("beats nested in the frame wrapper are found", () => {
  const html = topic()
    .replace(/(<section[^>]*>)/, '$1<div class="frame"><div class="col">')
    .replace("<aside", "</div></div><aside");
  assert.deepEqual(checkDeck(html, opts), []);
});
