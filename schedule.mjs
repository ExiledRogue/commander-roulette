import fs from "node:fs";
import { daily } from "./engine.mjs";
const file = "catalogue.json",
  db = JSON.parse(fs.readFileSync(file));
const calendar = {};
for (let i = 0; i < 15; i++) {
  const date = new Date(Date.now() + i * 86400000).toISOString().slice(0, 10);
  calendar[date] = daily(db, date);
}
db.daily = calendar;
fs.writeFileSync(file, JSON.stringify(db) + "\n");
