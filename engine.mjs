// EDHREC combines both categories. This reviewed list tracks creature-focused tags.
const typal = new Set(
  `advisors allies angels apes archers artificers assassins astartes atogs avatars barbarians bards bats bears beasts berserkers birds borg cats cephalids clerics constructs crabs crocodiles cybermen daleks demons detectives devils dinosaurs dogs dragons drakes druids dwarves elders eldrazi elementals elephants elves faeries foxes fractals frogs fungi giants gnomes goats goblins gods golems gorgons griffins halflings heroes hippos horrors horses humans hydras illusions incarnations insects kavu kithkin klingons knights kor lhurgoyfs lizards mercenaries merfolk mice minions minotaurs monkeys monks moonfolk mounts mutants myr necrons nightmares ninjas nobles officers ogres oozes orcs otters outlaws pegasi phoenixes phyrexians pirates plants praetors rabbits raccoons rats rebels robots rogues samurai saprolings satyrs scarecrows sea-creatures servos shades shamans shapeshifters sharks skeletons slivers snakes soldiers specters sphinxes spiders spirits squirrels symbiotes thopters time-lords toys treefolk turtles tyranids unicorns vampires villains warriors werewolves whales wizards wolves wraiths wurms zombies`.split(
    " ",
  ),
);
export const category = (t) => (typal.has(t) ? "Typal" : "Theme");
export const rating = (n) =>
  n == null
    ? "Unknown"
    : n === 0
      ? "Uncharted Territory"
      : n < 100
        ? "Chaos"
        : "Accessible";
export const key = (r) => r.c + "/" + r.t;
export function pool(db, o = {}) {
  const tags = Object.keys(db.tags).filter(
    (t) =>
      (!o.type || category(t) === o.type) &&
      !o.skip?.includes(t) &&
      (!o.t || o.t === t),
  );
  const rows = [];
  for (const [c, { counts, mana, name }] of Object.entries(db.colours)) {
    if (
      (o.c && o.c !== c) ||
      o.exclude?.includes(c) ||
      (o.sizes && !o.sizes.includes(mana === "C" ? 0 : mana.length))
    )
      continue;
    for (const t of tags) {
      const n = counts[t] ?? null;
      if (
        (o.mode === "Chaos" && (n == null || n >= 100)) ||
        (o.mode === "Accessible" && !(n >= 100))
      )
        continue;
      rows.push({ c, t, n, name, mana, tag: db.tags[t] });
    }
  }
  return rows;
}
export function draw(
  rows,
  format = "free",
  size = 1,
  old = [],
  index = 0,
  locks = {},
  random = Math.random,
) {
  const pick = (a) => a[Math.floor(random() * a.length)];
  const mirror = format === "mirror",
    shared = format === "theme" ? "t" : format === "colours" ? "c" : null;
  const previous = old[index];
  const used = new Set(old.map(key));
  let choices = rows.filter(
    (r) =>
      !used.has(key(r)) &&
      (!previous ||
        ((!locks.c || previous.c === r.c) &&
          (!locks.t || previous.t === r.t) &&
          (!shared || previous[shared] === r[shared]))),
  );
  if (!old.length && shared) {
    const freq = new Map();
    for (const r of choices)
      freq.set(r[shared], (freq.get(r[shared]) || 0) + 1);
    choices = choices.filter((r) => freq.get(r[shared]) >= size);
  }
  const result = old.slice();
  for (let i = 0; i < (old.length || mirror ? 1 : size); i++) {
    if (!choices.length)
      throw Error(
        "No distinct roll fits. Unlock a field, include more colours or tags, or try Random.",
      );
    const c = pick([...new Set(choices.map((r) => r.c))]);
    const next = pick(choices.filter((r) => r.c === c));
    if (mirror) return Array(size).fill(next);
    result[old.length ? index : i] = next;
    choices = choices.filter(
      (r) => key(r) !== key(next) && (!shared || r[shared] === next[shared]),
    );
  }
  return result;
}
export function daily(db, date = new Date().toISOString().slice(0, 10)) {
  if (db.daily?.[date]) return db.daily[date];
  let seed = Number(date.replaceAll("-", ""));
  return draw(
    pool(db),
    "free",
    1,
    [],
    0,
    {},
    () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296,
  )[0];
}
export function link(
  s,
  base = "https://exiledrogue.github.io/commander-roulette/",
) {
  const bytes = new TextEncoder().encode(
    JSON.stringify([
      s.title,
      s.names,
      s.rows.map(({ c, t, n, name, mana, tag }) => [c, t, n, name, mana, tag]),
    ]),
  );
  return (
    base +
    "#v1=" +
    btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
  );
}
export function decode(hash) {
  if (!hash.startsWith("#v1=") || hash.length > 6000) throw Error();
  const [title, names, data] = JSON.parse(
    new TextDecoder().decode(
      Uint8Array.from(
        atob(hash.slice(4).replaceAll("-", "+").replaceAll("_", "/")),
        (c) => c.charCodeAt(0),
      ),
    ),
  );
  const text = (v) => typeof v === "string" && v.length <= 100;
  if (
    !text(title) ||
    !Array.isArray(names) ||
    !names.every(text) ||
    !data.length ||
    data.length > 6 ||
    names.length !== data.length
  )
    throw Error();
  const rows = data.map(([c, t, n, name, mana, tag]) => {
    if (
      ![c, t, name, mana, tag].every(text) ||
      ![c, t].every((v) => /^[a-z0-9-]+$/.test(v)) ||
      !/^[WUBRGC]{1,5}$/.test(mana) ||
      !(n === null || (Number.isSafeInteger(n) && n >= 0))
    )
      throw Error();
    return { c, t, n, name, mana, tag };
  });
  return { title, names, rows };
}
export function message(s, url = link(s)) {
  return [
    "🎲 **Commander Roulette · " + s.title + "**",
    ...s.rows.map(
      (r, i) =>
        (s.names[i] ? s.names[i] + " — " : "") +
        r.name +
        " (" +
        r.mana +
        ") · **" +
        r.tag +
        "**",
    ),
    url,
  ]
    .join("\n")
    .replaceAll("@", "@\u200b");
}
