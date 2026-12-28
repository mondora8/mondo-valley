# Mondo Valley: Wild Battle Royale

A 3D top-down animal battle royale. Twelve animals, nine weapons, five maps, solo, duo, squad and practice, against AI players or real people.

## Run it

    npm install
    npm start          # http://localhost:8080, game and multiplayer server in one process
    npm test           # rules, maps, matches, server

| Setting | Meaning |
|---|---|
| `PORT` | port to listen on (8080) |
| `DATABASE_URL` | Postgres for players. Without it they are kept in `data/players.json` |
| `TRUST_PROXY=1` | read player addresses from `X-Forwarded-For` behind a proxy |

Run one server process: matchmaking, rooms and matches live in its memory. Players and rankings live in the database.

### Host it on Render

[Set it up on Render](https://render.com/deploy?repo=https://github.com/mondora8/mondo-valley). It reads `render.yaml` and asks for `DATABASE_URL`. Use a Postgres database that does not expire: the free server sleeps after 15 idle minutes and loses its files, so without a database accounts and rankings are lost too.

Opened without a server (any static host), the game still plays fully against AI players and says that online play is not connected. To point a separately hosted copy at a server, put its address in `public/config.js`.

## Where things are

- `public/shared/` rules used by both the page and the server: `data.js` (all balance numbers), `maps.js`, `sim.js`, `bots.js`, `meta.js` (levels, shop, missions)
- `public/js/` drawing, sound, controls, screens
- `server/` accounts, matchmaking, rooms, friends, rankings, matches
- `tools/build-animals.mjs` sculpts the animals (`npm run animals`), `tools/balance.mjs` plays AI matches and prints win rates, `tools/play.mjs` runs a browser script against a real server
- `android/build.sh` packs the game as an Android app

The server decides every hit, pickup, reward and purchase. Rewards for AI matches played while signed in are reported by the page, so they are capped and rate-limited, and never count for rankings.

Uses three.js (MIT) and the fonts Paytone One and Nunito (OFL).
