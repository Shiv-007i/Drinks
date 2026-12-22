# Fizz Club

A one-page film about a fizzy drink, with a working preorder system behind it.

**The idea:** a short film you can shop. Press Play and it pauses at every can so you can buy, or scroll at your own speed, forwards or back. The page starts at 31° with melting letters and refreezes on the way down to 2°.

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

`npm run phone` shares the site on your Wi-Fi, login included: open the Network address it prints on your phone. Anyone on that Wi-Fi can open it while it runs.

`npm test` attacks the local backend: other people's data, fake prices, bad quantities.
`docker compose --env-file .env up --build` serves the finished build at http://localhost:8080.

## Where things are

- `src/film.js`: the scroll timeline and the player. Every scene's timing is here; `STOPS` is where Play pauses.
- `src/intro.js`: the opening. Its wheel is a real loading bar.
- Phones: portrait framing is worked out in `resize()` in `src/world/world.js`; panel styles are at the end of `src/style.css`.
- `src/flavors.js`: names, colours and order of the six flavors.
- `src/world/`: the 3D. `can.js` shape and condensation, `label.js` artwork, `studio.js` lighting, `fruit.js` ingredients.
  Hand-written shaders: `backdrop.js` (rooms, melting type, transitions) and `matter.js` (pulp, juice, ice, petals, skins).
  `paint.worker.js` paints textures off the main thread so scrolling and the opening stay smooth.
- `src/shop.js`: the 2D shop: flat cans, poster artwork, the sliding bento box and the payment sign.
- `src/club.js`: buy controls, cart, login, details, preorders, inbox. `src/admin.js`: back office.
- `supabase/migrations/`: tables, access rules and prices.
- `tools/`: re-renders the still can images after a label change.

## Before going live

- Real prices (all $18.00 for now) and delivery countries.
- Turn on email confirmation, connect a real email provider in `private.mail`, add your own admin account.
- Never run `supabase/seed.sql` on a live project: it holds a public test password.

## Reuse the method

`skill/cinematic-website/` is a Claude skill written from building this site. To install it on another computer, copy that folder into `~/.claude/skills/`.
