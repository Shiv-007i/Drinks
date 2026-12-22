# Buying, backend and phone

## Buying inside the story
- Same controls everywhere: price, quantity, **Add to cart**, **Buy now**. Buy now orders only that item and leaves the cart alone.
- Put them at every product's resting moment, and again in the line-up and shop.
- Cart always in the top corner: edit quantities, remove, subtotal, checkout, with keyboard focus kept when it redraws.
- Give the order a physical form. A crate that fills with your actual cans was loved, and full layers slide aside to show the next.
- If payment is not ready, say so plainly and design it ("Coming soon" sign, "You won't be charged today"). Never show fake card fields.
- Label placeholder prices and fictional brands clearly.

## A flat 2D shop that is not bland
One full-color poster per product: name set to fill the poster width, product as a sticker cut-out (white outline, hard offset shadow), one flat motif that moves on hover. Hard shadows, not soft grey ones. Checkout stays in the same world: steps on top, the form on one side, the person's items and receipt on the other, and a designed ending such as a numbered pass.

## Backend (Supabase locally in Docker worked well)
- The browser sends only item ids and quantities. **A database function looks up prices** and creates the order.
- Row-level security on every table. Customers read only their own rows and never write orders, prices or statuses directly.
- Admin actions go through functions that check an admin table.
- A notification row can drive both the live on-site inbox and email. Locally, catch emails in a test inbox.
- Keep keys out of Git. Test accounts live in a seed file that must never run on a live project.
- Write a test that *attacks* it: another customer's data, fake prices, zero, negative and huge quantities, logged-out calls.
- Offer account deletion that really removes everything, and a short privacy note.
- Build text with `textContent`, never `innerHTML`, for anything a person typed.

## Phone: recompose, do not shrink
- Do it after the laptop version is approved, and check the laptop again afterwards.
- Budget the height in pixels first: header, name, product, one buy panel, controls. The product gets what is left, and the camera is worked out from that. This guarantees nothing overlaps on any phone.
- One solid panel holds name, price and buttons. Text floating over the product fails on small screens.
- Reposition supporting objects for portrait, otherwise they sit off screen. Merge wide line-ups into two rows of three.
- Reduce distortion and melting effects on lettering: what looks good at 1400 px is unreadable at 375.
- Lighter load: half-size textures, lower pixel ratio, shorter scroll. Controls at least 44 px where possible.
- Check about 360x640, 375x812, 430x932, sideways, and a tablet.
- To open on a real phone: run the dev server with `--host`, and proxy the backend through it, because `127.0.0.1` on a phone means the phone. Managed Wi-Fi often blocks this; a hotspot works.
- A simulated phone uses the laptop's graphics card. Only a real phone tells you about speed, so ask for the model and a recording.
