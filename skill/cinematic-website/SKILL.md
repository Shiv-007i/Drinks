---
name: cinematic-website
description: How to research, design, build, measure and refine a premium website that feels like a film - 3D or motion-led storytelling, product launches, brand sites, landing pages, portfolios and shops. Use this whenever someone asks for a beautiful, creative, animated, scroll-driven, 3D, Three.js or "Awwwards-style" site, gives reference links to take inspiration from, or says a site looks bland, cheap, laggy or static and wants it better - even if they never say "cinematic". Covers finding references, choosing one big idea, motion rules, smoothness, buying flows, phone layout and how to act on blunt feedback.
---

# Cinematic website

A working method taken from a real build: Fizz Club, a six-flavor drink site with a 3D scroll film, a flat 2D shop, preorders and a phone version. It went through about eight rounds of blunt feedback. Most of what follows is what those rounds taught, so treat it as experience to reason from, not a template. **Copy the method, never the look**: a new brand needs its own idea, colors, type and motion.

Read when you reach that point:
- `references/motion-and-3d.md`: before writing 3D, scroll or animation code, or when anything stutters.
- `references/shop-and-phone.md`: before a cart, checkout, backend or phone layout.
- `scripts/measure.js`: paste into the page to measure smoothness, rewinding and jumps.

If the user has the Fizz Club repo, its `src/` is a worked example. Open only the file you need.

## 1. Understand the job

Get these from the brief, or decide them and say so: what is being sold or told, to whom, on which device first, what a visitor should *do*, and what is real versus placeholder (prices, payment, delivery). Ask only what you cannot sensibly decide. If the user says "I trust you, go", stop asking and build.

## 2. Research for reasons, not looks

1. Open 4 to 8 real sites in a browser: some from the same field, some known for craft, one or two from outside it (packaging, posters, title sequences).
2. Scroll slowly both ways and screenshot several points. Popups and dead links are common, so report what you could and could not see. Never describe a site you did not open.
3. Read one or two build write-ups or case studies. They explain *how* motion, scroll and 3D fit together, which screenshots cannot.
4. For each site write one line: **what it does -> why it works -> what principle we take**. "Big can on the left" is a look. "One product gets the whole screen and everything else reacts to it" is a principle.
5. Check current library versions and docs before choosing tools. Pick what gives the most control over the important moment, and add nothing you do not need.

Take principles, never layouts, artwork or copy.

## 3. Choose one big idea

Imagine three very different directions and pick the most exciting one that serves the visitor's goal. You should be able to say it in one sentence, for example: *"a short film you can shop, where the page gets colder as you go."*

Then write down, before code:
- **Color:** a whole-screen color per product or chapter, not accents on a neutral page. List every section's color in order and check that neighbors belong together, *including the last one*. An ending in an unrelated color read as a bug.
- **Type:** one display face with real character, plus one quiet text face. Lettering should behave like part of the brand.
- **Personality per item:** give each product its own physics (syrup sways, ice settles, petals drift). This separates them more than color does.
- **Story order:** opening -> products one at a time -> everything together -> buy.
- **One signature moment.** Everything around it stays calmer.

Avoid the generated look: purple gradients, glass cards, glowing blobs, cream page with one accent, rows of identical rounded cards, everything fading up, all-caps labels over every heading.

## 4. Build in this order

1. **The hero object alone,** until a screenshot could be a product photo. Light it first: big soft lights with dark gaps between them do more than extra detail.
2. **Every key moment as a still.** If a frame is weak standing still, motion will not save it.
3. **Motion between the stills.**
4. **Buying,** wired to a real backend.
5. **Measure and fix.** 6. **Phone.** 7. **Weakest scene again.**

Prototype the riskiest moment early. Commit after each stage.

## 5. Motion rules that survived feedback

- **One direction.** An object that turns one way and then back looks indecisive. Pick clockwise and keep it.
- **Smooth beats clever.** Snaps, flickers, stepped easing and elastic bounces sounded characterful and were called "junky". Use long, overlapping, eased moves.
- **Every scene comes to rest.** Movement brings the product in, then it holds still so people can read and buy.
- **Do not show the same thing twice.** Product, then a graphic, then the same product confused people. Put the showpiece first and let it land on product one.
- **Do not repeat a spectacle the user dislikes with tweaks.** Remove it and replace the idea.
- **Menu links cut, they never fast-forward.** Scrolling past every scene to reach a link looks cheap. Cover the screen briefly, move, uncover.
- **Let people skip.** Any scroll, tap or key rushes the opening.
- **Endings are short.** After the finale, the shop is about one screen away.
- **Weight.** Objects should lean slightly with scroll speed and settle.
- **3D and flat can coexist if the change is deliberate:** a 3D film above, a fully flat printed world below. Do not put 3D renders in the flat part.

## 6. Measure, do not guess

"It feels laggy" is data. Reproduce it, record it, find the cause, fix it, then show before and after.

- Use `scripts/measure.js` on the **production build**, in a **visible** tab. Hidden tabs run at a few frames a second and will mislead you.
- Look at the slowest frame and freezes over 50 ms, not average fps.
- If the user sends a recording, split it into frames (`ffmpeg -vf "fps=3,scale=480:-1,tile=4x4"`) and study it. If they send a screenshot, find the exact defect they mean before touching code.
- Say which machine you tested on. A fast laptop proves nothing about a cheap phone.

## 7. Check every round

- [ ] Look at every scene yourself, at the user's window size, not only the ones you changed.
- [ ] Scroll down and back up: each scene is identical both ways.
- [ ] Every button does something, and every product, *including the first*, can be bought where it is shown.
- [ ] Text never sits on the product or under a bar. Items are centered on their columns by calculation, not by eye.
- [ ] Console is clean, and the no-motion / no-3D version works.
- [ ] A complete order works, then remove the test data.
- [ ] Laptop is unchanged after phone work.

## 8. Working with feedback

- List every request from the message, including the small ones at the end, and close each one.
- Translate feeling into cause: "cheap" was usually abrupt motion or a visible shortcut, "bland" was small elements on empty color, "confusing" was story order, "not matching" was color order.
- When told "rest is great", leave the rest alone.
- Fix the root cause. If one element is misaligned, find the rule that placed it.
- Report plainly: what changed, what you checked, what you could **not** check, what is still a placeholder.
- When something fails, say so. Never switch off a security check to make a push or download go through.

## Starting prompt the user can paste

> Use the cinematic-website skill. I want a website for **[what it is]**, for **[who]**. Visitors should **[buy / book / sign up / remember us]**. Build it for **[laptop / phone]** first. References I like: **[links, and what I like about each]**. Must have: **[...]**. Not real yet: **[prices, payment...]**. Research first, tell me the one big idea and the scene order, then build.
