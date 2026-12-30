import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  daily,
  draw,
  pool,
  rating,
  category,
  key,
  link,
  decode,
} from "./engine.mjs";
const db = JSON.parse(readFileSync("catalogue.json"));
const rows = pool(db);
test("catalogue integrity", () => {
  assert.equal(Object.keys(db.colours).length, 32);
  assert.equal(rows.length, 32 * Object.keys(db.tags).length);
  assert.equal(category("elves"), "Typal");
  assert.equal(category("blink"), "Theme");
  for (const r of rows)
    assert.ok(r.n === null || (Number.isSafeInteger(r.n) && r.n >= 0));
  assert.ok(
    pool(db, { sizes: [0], type: "Typal", skip: ["elves"] }).every(
      (r) => r.mana === "C" && r.t !== "elves" && category(r.t) === "Typal",
    ),
  );
});
test("difficulty boundaries", () => {
  const small = {
    tags: { a: "a", b: "b", c: "c", d: "d" },
    colours: { foo: { counts: { a: 0, b: 99, c: 100 } } },
  };
  assert.deepEqual(
    pool(small, { mode: "Chaos" }).map((r) => r.n),
    [0, 99],
  );
  assert.deepEqual(
    pool(small, { mode: "Accessible" }).map((r) => r.n),
    [100],
  );
  assert.equal(pool(small).length, 4);
  assert.equal(rating(0), "Uncharted Territory");
});
test("identity before tag", () => {
  const input = [
    { c: "a", t: "1" },
    { c: "a", t: "2" },
    { c: "b", t: "1" },
  ];
  assert.equal(draw(input, "free", 1, [], 0, {}, () => 0.51)[0].c, "b");
});
for (const format of ["free", "theme", "colours", "mirror"])
  test(format, () => {
    const a = draw(rows, format, 6),
      b = draw(rows, format, 6, a, 1);
    for (const group of [a, b]) {
      assert.equal(new Set(group.map(key)).size, format === "mirror" ? 1 : 6);
      if (format === "theme")
        assert.equal(new Set(group.map((r) => r.t)).size, 1);
      if (format === "colours")
        assert.equal(new Set(group.map((r) => r.c)).size, 1);
    }
    assert.notEqual(key(a[1]), key(b[1]));
    if (format !== "mirror") assert.equal(a[0], b[0]);
  });
test("locks and impossible pools", () => {
  const a = draw(rows);
  assert.equal(draw(rows, "free", 1, a, 0, { c: true })[0].c, a[0].c);
  assert.equal(draw(rows, "free", 1, a, 0, { t: true })[0].t, a[0].t);
  assert.throws(() => draw(a, "free", 2));
  assert.throws(() => draw(a, "theme", 2));
});
test("stable daily and portable snapshot", () => {
  const s = { title: "Daily", names: ["ZoÃ« ðŸ‰"], rows: [daily(db)] };
  assert.deepEqual(decode(new URL(link(s)).hash), s);
  assert.deepEqual(
    daily({
      ...db,
      tags: {},
      daily: { [new Date().toISOString().slice(0, 10)]: s.rows[0] },
    }),
    s.rows[0],
  );
  assert.throws(() => decode("#v1=bad"));
});
import {
  assign,
  chooseBracket,
  snapshot,
  deckLink,
  readPod,
} from "./wheel.mjs";
import { readFileSync as readDecks } from "node:fs";
import { test as deckTest } from "node:test";
import strict from "node:assert/strict";
const decks = JSON.parse(readDecks(new URL("./decks.json", import.meta.url)));
deckTest("Non-budget deck catalogue", () => {
  strict.deepEqual(
    [2, 3, 4].map((n) => decks.filter((d) => d.bracket === n).length),
    [40, 50, 24],
  );
  strict.equal(new Set(decks.map((d) => d.id)).size, 114);
  for (const d of decks) {
    strict.match(d.id, /^[\w-]{22}$/);
    strict.match(d.art, /^[\da-f-]{36}$/);
    strict.match(d.mana, /^[WUBRGC]+$/);
  }
});
deckTest(
  "A pod shares one bracket and a reroll replaces just one commander",
  () => {
    for (const value of ["", "2", "3", "4"])
      for (let i = 0; i < 60; i++) {
        const b = chooseBracket(value);
        const { rows } = assign(decks, b, 6);
        const next = assign(decks, b, 6, rows, i % 6).rows;
        strict.equal(
          new Set([...rows, next[i % 6]].map((d) => d.commander)).size,
          7,
        );
        next.forEach((d, j) => {
          strict.equal(d.bracket, b);
          if (j !== i % 6) strict.equal(d, rows[j]);
        });
      }
  },
);
deckTest("Share names and deck IDs only", () => {
  const s = snapshot(["Jo & Æ", "Lee"], assign(decks, 3, 2).rows);
  strict.deepEqual(readPod(deckLink(s, ""), decks), s);
  strict.throws(() =>
    readPod(deckLink(snapshot(s.names, [s.rows[0], s.rows[0]]), ""), decks),
  );
  strict.throws(() => readPod("#pod=bad", decks));
});
