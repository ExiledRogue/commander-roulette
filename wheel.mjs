const pick = (rows) => rows[Math.floor(Math.random() * rows.length)];
export const chooseBracket = (value) => Number(value) || pick([2, 3, 4]);
export function assign(decks, bracket, size, previous = [], index = 0) {
  const rows = previous.slice();
  const turns = [];
  const blocked = new Set(previous.map((d) => d.commander));
  const pool = decks.filter((d) => d.bracket === bracket);
  do {
    const choices = pool.filter((d) => !blocked.has(d.commander));
    if (!choices.length) throw Error("No eligible decks left.");
    const winner = pick(choices);
    rows[index] = winner;
    turns.push({ index, choices, winner });
    blocked.add(winner.commander);
    index++;
  } while (!previous.length && index < size);
  return { rows, turns };
}
export function snapshot(names, rows) {
  return {
    title: "Deck Roulette · Bracket " + rows[0].bracket,
    decks: true,
    names,
    rows,
  };
}
export function deckLink(state, base) {
  return (
    base +
    "#pod=" +
    encodeURIComponent(
      JSON.stringify(state.names.map((name, i) => [name, state.rows[i].id])),
    )
  );
}
export function readPod(hash, decks) {
  if (hash.length > 5000) throw Error();
  const pairs = JSON.parse(decodeURIComponent(hash.slice(5)));
  if (!Array.isArray(pairs) || !pairs.length || pairs.length > 6) throw Error();
  const names = [],
    rows = [];
  for (const pair of pairs) {
    if (
      !Array.isArray(pair) ||
      typeof pair[0] !== "string" ||
      pair[0].length > 20
    )
      throw Error();
    const deck = decks.find((d) => d.id === pair[1]);
    if (
      !deck ||
      rows.some(
        (r) => r.commander === deck.commander || r.bracket !== deck.bracket,
      )
    )
      throw Error();
    names.push(pair[0]);
    rows.push(deck);
  }
  return snapshot(names, rows);
}
export function paint(canvas, choices) {
  const ctx = canvas.getContext("2d");
  const step = (2 * Math.PI) / choices.length;
  ctx.setTransform(2, 0, 0, 2, 600, 600);
  ctx.clearRect(-300, -300, 600, 600);
  ctx.rotate(-Math.PI / 2);
  const palette = [
    "#23575c",
    "#372e51",
    "#1c3e56",
    "#623546",
    "#19504b",
    "#52412e",
  ];
  for (const [i, d] of choices.entries()) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 295, -step / 2, step / 2);
    ctx.closePath();
    ctx.fillStyle = palette[i % palette.length];
    ctx.fill();
    ctx.strokeStyle = "#d9b67eaa";
    ctx.stroke();
    ctx.fillStyle = "#fff6df";
    ctx.font =
      "bold " + Math.min(19, Math.floor(720 / choices.length)) + "px Georgia";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillText(d.commander, 270, 0, 160);
    ctx.fillStyle = "#edc789";
    ctx.fillRect(279, -2, 5, 5);
    ctx.rotate(step);
  }
}
