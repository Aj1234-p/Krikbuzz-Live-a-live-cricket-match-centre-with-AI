import test from "node:test";
import assert from "node:assert";
import { commentaryLine, kindLabel, kindOf, playerName } from "./commentary.js";

const ball = (extra = {}) => ({
  seq: 1,
  over: 0,
  runs: 1,
  extras: 0,
  extraType: null,
  legal: true,
  wicket: false,
  batter: "A. Verma",
  bowler: "H. Malik",
  ...extra,
});
const KINDS = [
  { wicket: true, runs: 0 },
  { extraType: "wide", runs: 0, extras: 1, legal: false },
  { extraType: "noball", runs: 0, extras: 1, legal: false },
  { runs: 6 },
  { runs: 4 },
  { runs: 0 },
  { runs: 2 },
];

test("every kind of ball has a line in every language, with no placeholders left over", () => {
  for (const lang of ["en", "hi", "hinglish"]) {
    for (const k of KINDS)
      for (const seq of [1, 2]) {
        const line = commentaryLine(ball({ ...k, seq }), lang);
        assert.ok(line.length > 8, `${lang} ${JSON.stringify(k)}`);
        assert.ok(!line.includes("${") && !line.includes("undefined"), line);
      }
  }
});
test("Hindi shows names in Devanagari, Hinglish and English keep Latin names", () => {
  assert.match(commentaryLine(ball({ runs: 4 }), "hi"), /ए\. वर्मा/);
  assert.match(commentaryLine(ball({ runs: 4 }), "hinglish"), /A\. Verma/);
  assert.strictEqual(playerName("Someone New", "hi"), "Someone New");
});
test("English prefers the server line when it has arrived", () => {
  assert.strictEqual(
    commentaryLine(ball({ commentary: "Lovely shot." }), "en"),
    "Lovely shot.",
  );
  assert.notStrictEqual(
    commentaryLine(ball({ commentary: "Lovely shot." }), "hi"),
    "Lovely shot.",
  );
});
test("labels and kinds", () => {
  assert.strictEqual(kindOf(ball({ runs: 6 })), "six");
  assert.strictEqual(kindLabel(ball({ runs: 6 }), "hinglish"), "CHHAKKA");
  assert.strictEqual(kindLabel(ball({ runs: 2 }), "hi"), "2 रन");
  assert.strictEqual(kindLabel(ball({ runs: 1 }), "en"), "1 RUN");
});
