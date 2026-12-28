#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { daily, draw, pool, message, rating } from "./engine.mjs";
const db = JSON.parse(readFileSync(new URL("catalogue.json", import.meta.url)));
const options = Object.fromEntries(
  [
    "mode",
    "type",
    "colour",
    "tag",
    "size",
    "players",
    "format",
    "exclude",
    "skip",
  ].map((k) => [k, { type: "string" }]),
);
const { values: v } = parseArgs({
  options: {
    ...options,
    daily: { type: "boolean" },
    help: { type: "boolean" },
  },
});
if (v.help) {
  console.log(
    "node cli.mjs [--daily] [--mode Random|Chaos|Accessible] [--type Theme|Typal] [--colour grixis] [--tag lifegain] [--size 0,1,2] [--exclude boros,dimir] [--skip elves] [--players Josh,Sam] [--format free|theme|colours|mirror]",
  );
  process.exit();
}
try {
  const names = v.players?.split(",") || [""],
    format = v.format || "free",
    mode = v.mode || "Random";
  if (
    names.length > 6 ||
    names.some((n) => n.length > 20) ||
    !["free", "theme", "colours", "mirror"].includes(format) ||
    !["Random", "Chaos", "Accessible"].includes(mode)
  )
    throw Error("Check options with --help");
  const rows = v.daily
    ? [daily(db)]
    : draw(
        pool(db, {
          mode,
          c: v.colour,
          t: v.tag,
          type: v.type,
          sizes: v.size?.split(",").map(Number),
          exclude: v.exclude?.split(","),
          skip: v.skip?.split(","),
        }),
        format,
        names.length,
      );
  console.log(
    message({
      title: v.daily
        ? "Daily · " + new Date().toISOString().slice(0, 10)
        : mode,
      names: v.daily ? [""] : names,
      rows,
    }),
  );
  for (const r of rows)
    console.log(
      rating(r.n),
      r.n ?? "?",
      "decks",
      "https://edhrec.com/tags/" + r.t + (r.n > 0 ? "/" + r.c : ""),
    );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
