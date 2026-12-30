# Commander Roulette

[Roll a challenge](https://exiledrogue.github.io/commander-roulette/) for yourself or a pod of two to six. Choose your own commander.

Choose Random for independent draws across all identities and tags, Accessible for 100+ recorded decks, or Chaos for 0–99. Missing counts stay unknown. Each eligible identity has equal odds, followed by equal odds for each eligible tag. A reroll excludes the original pair and other players' pairs. Shared formats preserve the shared field. Mirror rerolls spend everyone's allowance together. Changing setup starts a fresh challenge.

One host manages the group. Links contain a readable snapshot of results including player names. Use nicknames. Anyone with the URL can see or edit these details. Links open a static result. History and favourites live on this device.

## Run locally

Use Node 22+ for the CLI. No dependencies.

```sh
node cli.mjs --help
node cli.mjs --mode Chaos --type Typal
node cli.mjs --players Jo,Lee,Sam --format theme
node cli.mjs --daily
node --test test.mjs
python -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/ for the web app. Use the web app for interactive locks, reroll limits and history. For Codex, open this repository and invoke `$randomise-deck`.

## Data

[EDHREC](https://edhrec.com/tags) supplies public tag names and reported deck counts by identity. Categories use a manually reviewed list of creature-focused tags in engine.mjs. New tags default to Theme pending review. The counts describe popularity and do not guarantee a viable deck.

Every Monday at 04:17 UTC, GitHub Actions runs `python refresh.py`, then `node schedule.mjs` and tests before deploying. An unsuccessful refresh leaves the last published data available. Daily challenges use UTC and a rolling two-week calendar to keep results stable through refreshes. The app works without an EDHREC request.

Independent fan project. Unaffiliated with EDHREC or Wizards of the Coast.

## Deck Roulette

Open [Deck Roulette](https://exiledrogue.github.io/commander-roulette/#decks) and select Solo or two to six players. Enter optional nicknames and choose a bracket. Random picks one of 2, 3 or 4 with equal probability for the entire table. Each spin gives every remaining eligible deck equal odds. Once a commander is drawn, all its builds leave the pool for that draw. A reroll excludes every current commander, including the one being replaced. A new draw resets the allowance.

Skip reveals the same assignments immediately. Reduced motion skips the wheel automatically. Shared results contain nicknames and deck IDs in the URL. A recipient sees a snapshot and can open each list on Moxfield.

The December 2026 Moxfield profile snapshot includes 114 non-budget decks. Brackets and colour identities come from the profile. Commander groups and representative Scryfall illustrations are based on deck titles, which can be ambiguous. Check the linked deck for the exact card. The weekly EDHREC refresh only updates the challenge catalogue.
