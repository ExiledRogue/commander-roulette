import {
  pool,
  draw,
  daily,
  decode,
  link,
  message,
  rating,
  category,
} from "./engine.mjs";
const $ = (id) => document.getElementById(id);
const add = (parent, type, text = "", cls = "") => {
  const el = document.createElement(type);
  el.textContent = text;
  el.className = cls;
  parent.append(el);
  return el;
};
function button(parent, text, action, cls) {
  const b = add(parent, "button", text, cls);
  b.onclick = action;
  return b;
}
for (let i = 0; i < 270; i++)
  add($("sky"), "b").style.cssText =
    "left:" +
    Math.random() * 100 +
    "%;top:" +
    Math.random() * 100 +
    "%;width:" +
    (1 + Math.random() * 2) +
    "px;aspect-ratio:1;opacity:" +
    Math.random() * 0.65;
let db,
  tab = "solo",
  state,
  locks,
  spent,
  opts = {},
  sound = false,
  ctx,
  history = [],
  favourites = [];
const format = () => (tab === "group" ? $("format").value : "free");
const count = () => (tab === "group" ? Number($("size").value) : 1);
const base = location.href.split(/[?#]/)[0];
const fixed = () => tab === "daily" || tab === "shared";
const limit = () => opts.limit ?? Infinity;
function store() {
  try {
    localStorage.setItem("roulette1", JSON.stringify({ history, favourites }));
  } catch {
    $("notice").textContent = "Storage unavailable. Saved for this visit only.";
  }
}
function remember() {
  history = [state, ...history].slice(0, 20);
  store();
}
function check(parent, value, label, checked = true) {
  const l = add($(parent), "label"),
    box = add(l, "input");
  box.type = "checkbox";
  box.value = value;
  box.checked = checked;
  l.append(label);
}
function selected(parent, yes = true) {
  return [...$(parent).querySelectorAll("input")]
    .filter((x) => x.checked === yes)
    .map((x) => x.value);
}
function players() {
  const old = [...$("players").children].map((x) => x.value);
  $("players").replaceChildren();
  for (let i = 0; i < count(); i++) {
    const input = add($("players"), "input");
    input.placeholder = "Player " + (i + 1);
    input.value = old[i] || "";
    input.maxLength = 20;
    input.oninput = () => {
      if (state) {
        state = { ...state, names: names() };
        render();
      }
    };
  }
}
const names = () =>
  tab === "group"
    ? [...$("players").children].map((x) => x.value.trim() || x.placeholder)
    : [""];
function switchTo(next, snapshot) {
  tab = next;
  state = snapshot;
  spent = Array(count()).fill(0);
  locks = spent.map(() => ({}));
  if (next === "daily")
    state = {
      title: "Daily · " + new Date().toISOString().slice(0, 10),
      names: [""],
      rows: [daily(db)],
    };
  if (next === "group") players();
  for (const id of ["solo", "group", "daily"])
    $(id).classList.toggle("active", id === tab);
  $("tools").hidden = fixed();
  $("party").hidden = tab !== "group";
  $("error").textContent = "";
  $("notice").textContent = "";
  render();
}
function play() {
  if (!sound || !window.AudioContext) return;
  ctx ??= new AudioContext();
  const buf = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate);
  const a = buf.getChannelData(0);
  for (const start of [0, 0.05, 0.11, 0.19, 0.31])
    for (let i = 0; i < 500; i++)
      a[Math.floor(start * ctx.sampleRate) + i] =
        (Math.random() - 0.5) * 0.17 * (1 - i / 500);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.connect(ctx.destination);
  src.start();
}
function roll(i = 0) {
  $("error").textContent = "";
  $("notice").textContent = "";
  if (fixed() || (state && spent[i] >= limit())) return;
  try {
    const rows = draw(
      pool(db, { ...opts, mode: $("mode").value }),
      format(),
      count(),
      state?.rows,
      i,
      locks[i],
    );
    if (state) {
      if (format() === "mirror") spent = spent.map((n) => n + 1);
      else spent[i]++;
    }
    state = {
      title:
        ($("format").selectedOptions[0] && tab === "group"
          ? $("format").selectedOptions[0].text + " · "
          : "") + $("mode").value,
      names: names(),
      rows,
    };
    remember();
    render();
    play();
    const articles = [...$("results").children];
    for (const el of articles)
      if (!spent.some(Boolean) || format() === "mirror" || el === articles[i])
        el.classList.add("spin");
  } catch (e) {
    $("error").textContent = e.message;
  }
}
const gems = {
  W: ["☀", "#f7e7ad", "White"],
  U: ["≋", "#69bfff", "Blue"],
  B: ["☠", "#b09ec9", "Black"],
  R: ["ϟ", "#f48068", "Red"],
  G: ["♣", "#7dc69a", "Green"],
  C: ["◇", "#cad6d9", "Colourless"],
};
function card(r, i) {
  const el = add($("results"), "article");
  add(el, "div", "", "orbit");
  add(el, "div", state?.names[i] || "Colour identity", "caption");
  const row = add(el, "div", "", "mana");
  for (const m of r?.mana || "WUBRG") {
    const [symbol, colour, name] = gems[m];
    const gem = add(row, "span", symbol);
    gem.title = name;
    gem.setAttribute("aria-label", name);
    gem.style.setProperty("--gem", colour);
  }
  if (!r) {
    add(
      el,
      "h1",
      tab === "group" ? "Challenge your pod" : "Roll your next deck",
    );
    add(el, "hr");
    add(
      el,
      "p",
      tab === "group"
        ? "Choose a format and add optional player names."
        : "One colour identity. One EDHREC tag.\nYour choice of commander.",
    );
    return;
  }
  const lock = (k) => {
    if (fixed() || (format() === "mirror" && i > 0)) return;
    if (format() === (k === "c" ? "colours" : "theme")) {
      add(el, "small", "Shared");
      return;
    }
    const on = locks[i][k];
    const b = button(
      el,
      (on ? "◆ Unlock " : "◇ Lock ") + (k === "c" ? "colours" : "tag"),
      () => {
        locks[i][k] = !on;
        render();
      },
      "lock" + (on ? " active" : ""),
    );
    b.setAttribute("aria-pressed", String(!!on));
  };
  add(el, "h1", r.name);
  lock("c");
  add(el, "hr");
  add(el, "div", "EDHREC · " + category(r.t), "caption");
  add(el, "h2", r.tag);
  lock("t");
  const info = add(
    el,
    "p",
    (r.n == null
      ? "Deck count unknown"
      : rating(r.n) +
        " · " +
        r.n.toLocaleString("en-GB") +
        (r.n === 1 ? " deck" : " decks")) + " · ",
  );
  const a = add(info, "a", "EDHREC ↗");
  a.href = "https://edhrec.com/tags/" + r.t + (r.n > 0 ? "/" + r.c : "");
  a.target = "_blank";
  a.rel = "noreferrer";
  if (tab === "group" && format() !== "mirror") reroll(el, i);
}
function reroll(el, i, b = button(el, "", () => roll(i))) {
  const remain = limit() - spent[i];
  b.textContent =
    (format() === "mirror" ? "Reroll everyone" : "Reroll") +
    (isFinite(remain) ? " · " + remain + " left" : "");
  b.disabled = !remain || !!(locks[i].c && locks[i].t);
}
function render() {
  $("results").replaceChildren();
  $("results").classList.toggle("multi", state?.rows.length > 1);
  $("subtitle").textContent = fixed()
    ? (tab === "shared" ? "Shared challenge · " : "") + state.title
    : "";
  $("subtitle").hidden = !fixed();
  if (state) state.rows.forEach(card);
  else card();
  const b = $("roll");
  b.hidden = false;
  b.disabled = false;
  b.onclick = () => roll();
  if (!state)
    b.textContent = tab === "group" ? "Roll for everyone" : "⚄  Roll challenge";
  else if (fixed() || (tab === "group" && format() !== "mirror")) {
    b.textContent = fixed() ? "Roll your own" : "New group challenge";
    b.onclick = () => start(fixed() ? "solo" : "group");
  } else reroll(null, 0, b);
  $("share").hidden = !state;
  if (state)
    $("save").textContent = favourites.some((f) => link(f) === link(state))
      ? "★ Saved"
      : "☆ Favourite";
}
function start(id) {
  window.history.replaceState(null, "", base);
  switchTo(id);
}
function openSaved(s) {
  window.history.replaceState(null, "", link(s, base));
  switchTo("shared", s);
}
function hash() {
  try {
    switchTo("shared", decode(location.hash));
  } catch {
    switchTo("solo");
    $("error").textContent = "This shared challenge link is incomplete.";
  }
}
async function copy(value) {
  try {
    await navigator.clipboard.writeText(value);
    $("notice").textContent = "Copied to clipboard";
  } catch {
    prompt("Copy this challenge", value);
  }
}
function bind() {
  for (const id of ["solo", "group", "daily"]) $(id).onclick = () => start(id);
  for (const id of ["size", "format", "mode"])
    $(id).onchange = () => switchTo(tab);
  $("party").onsubmit = (e) => e.preventDefault();
  $("audio").onclick = () => {
    sound = !sound;
    $("audio").textContent = sound ? "Sound on" : "Sound off";
    play();
  };
  $("url").onclick = () => copy(link(state, base));
  $("copy").onclick = () => copy(message(state, link(state, base)));
  $("save").onclick = () => {
    const i = favourites.findIndex((f) => link(f) === link(state));
    if (i === -1) favourites.unshift(state);
    else favourites.splice(i, 1);
    store();
    render();
  };
  $("history").onclick = () => {
    const list = $("saved");
    list.replaceChildren();
    for (const [title, items] of [
      ["Favourites", favourites],
      ["Recent rolls", history],
    ]) {
      add(list, "h3", title);
      if (!items.length) add(list, "p", "Nothing saved yet");
      for (const s of items)
        button(
          list,
          s.rows.map((r) => r.name + " · " + r.tag).join(" / "),
          () => {
            $("past").close();
            openSaved(s);
          },
        );
    }
    $("past").showModal();
  };
  document
    .querySelectorAll(".close")
    .forEach((b) => (b.onclick = () => b.parentElement.close()));
  for (let i = 0; i <= 5; i++) check("sizes", i, i);
  for (const [c, v] of Object.entries(db.colours)) check("ids", c, v.name);
  for (const [t, name] of Object.entries(db.tags))
    check("tags", t, name, false);
  $("search").oninput = () => {
    for (const l of $("tags").children)
      l.hidden = !l.textContent
        .toLowerCase()
        .includes($("search").value.toLowerCase());
  };
  function fill(o) {
    $("limit").value = o.limit ?? "";
    $("type").value = o.type || "";
    for (const b of document.querySelectorAll("#sizes input"))
      b.checked = !o.sizes || o.sizes.includes(+b.value);
    for (const b of document.querySelectorAll("#ids input"))
      b.checked = !o.exclude?.includes(b.value);
    for (const b of document.querySelectorAll("#tags input"))
      b.checked = !!o.skip?.includes(b.value);
    $("search").value = "";
    $("search").oninput();
  }
  $("filters").onclick = () => {
    fill(opts);
    $("settings").showModal();
  };
  $("reset").onclick = () => fill({});
  $("apply").onclick = () => {
    opts = {
      sizes: selected("sizes").map(Number),
      type: $("type").value,
      limit: $("limit").value === "" ? undefined : +$("limit").value,
      exclude: selected("ids", false),
      skip: selected("tags"),
    };
    $("settings").close();
    switchTo(tab);
  };
  window.onhashchange = () => (location.hash ? hash() : switchTo("solo"));
}
try {
  db = await (await fetch("catalogue.json")).json();
  $("stamp").textContent = db.date;
  try {
    ({ history, favourites } = JSON.parse(
      localStorage.getItem("roulette1"),
    ) || { history: [], favourites: [] });
  } catch {}
  bind();
  if (location.hash) hash();
  else switchTo("solo");
  setInterval(() => {
    if (
      tab === "daily" &&
      !state.title.endsWith(new Date().toISOString().slice(0, 10))
    )
      switchTo("daily");
  }, 30000);
} catch (e) {
  $("error").textContent = "Could not load the catalogue. Please refresh.";
  console.error(e);
}
