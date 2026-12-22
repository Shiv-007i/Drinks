# Fizz Club

A one-page film about a fizzy drink, with a working preorder system behind it.

**The idea:** the can is the club, and you enter through the tab. The page starts at 31° with melting letters and refreezes as you scroll down to 2°.

## Run it

Needs Node 22+ and Docker.

```
npm install
cp .env.example .env
npm run db:start      # database, login, test inbox (first run downloads a lot)
npm run dev -- --port 5180
```

| What | Where |
|---|---|
| The site | http://localhost:5180 |
| Still version (no motion, no 3D) | http://localhost:5180/?still |
| Back office | http://localhost:5180/admin.html (local login is in `supabase/seed.sql`) |
| Test inbox, catches every email | http://localhost:54324 |

`npm test` attacks the local backend: other people's data, fake prices, bad quantities.
`docker compose --env-file .env up --build` serves the finished build at http://localhost:8080.

## Where things are

- `src/film.js`: the scroll timeline. Every scene's timing is here.
- `src/intro.js`: the opening. Its wheel is a real loading bar.
- `src/flavors.js`: names, colours and order of the six flavors.
- `src/world/`: the 3D. `can.js` shape and condensation, `label.js` artwork, `studio.js` lighting, `fruit.js` ingredients.
  Hand-written shaders: `backdrop.js` (rooms, melting type, transitions) and `matter.js` (pulp, juice, ice, petals, skins).
  `paint.worker.js` paints textures off the main thread so scrolling and the opening stay smooth.
- `src/club.js`: cart, login, details, preorders, inbox. `src/admin.js`: back office.
- `supabase/migrations/`: tables, access rules and prices.
- `tools/`: re-renders the still can images after a label change.

## Before going live

- Real prices (all $18.00 for now) and delivery countries.
- Turn on email confirmation, connect a real email provider in `private.mail`, add your own admin account.
- Never run `supabase/seed.sql` on a live project: it holds a public test password.
