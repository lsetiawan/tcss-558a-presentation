import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { checkDeck } from "../scripts/check-deck.mjs";

const require = createRequire(import.meta.url);
const {
  codeFromUrl,
} = require("../presentations/okf-memory-rs-concepts/assets/js/demo.js");

test("no code without param", () => {
  assert.equal(codeFromUrl(""), null);
  assert.equal(codeFromUrl("?code="), null);
  assert.equal(codeFromUrl("?code=%20%20"), null);
  assert.equal(codeFromUrl("?export"), null);
});

test("reads code", () => {
  assert.equal(codeFromUrl("?code=abc123"), "abc123");
  assert.equal(codeFromUrl("?code=%20abc123%20"), "abc123");
});

test("PDF export never shows the code", () => {
  assert.equal(codeFromUrl("?export&code=abc123"), null);
});

test("checker rejects committed code", () => {
  const html = '<section><a href="index.html?code=abc123">demo</a></section>';
  const errs = checkDeck(html, {});
  assert.ok(
    errs.some((e) => /presentation code/.test(e)),
    errs.join("\n"),
  );
});

test("checker allows a placeholder code", () => {
  const html = "<section><p>Open with ?code=CODE to show it.</p></section>";
  assert.deepEqual(checkDeck(html, {}), []);
});

test("checker rejects a hub token value", () => {
  const html = "<section><p>OKF_HUB_TOKEN=s3cr3tvalue</p></section>";
  assert.ok(checkDeck(html, {}).some((e) => /token/.test(e)));
});
