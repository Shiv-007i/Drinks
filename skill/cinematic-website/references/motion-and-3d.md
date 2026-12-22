# Motion, 3D and smoothness

Contents: stack, one clock, what caused stutter, pre-warming, hand-written shaders, light and material, transitions, bugs that cost time.

## Stack that worked
Plain Three.js + GSAP ScrollTrigger + Lenis + Vite. React was not needed: it adds a layer and does not make rendering faster. Models, labels and textures were made in code. Check current versions first.

## One clock
The biggest smoothness win. Lenis, ScrollTrigger and the renderer each running their own loop drift apart and look like jitter.

    gsap.ticker.lagSmoothing(0)
    const lenis = new Lenis({ autoRaf: false })
    lenis.on('scroll', ScrollTrigger.update)
    gsap.ticker.add((time) => { lenis.raf(time * 1000); world.render(time) })

Structure: one plain state object `S` (camera, objects, page). The timeline only *writes* `S`, and `render()` only *reads* it. That makes scenes reversible, testable and easy to re-time. Name scene times in one table so inserting a scene does not mean editing fifty numbers.

- Use `tl.set` and give elements an explicit starting state, or rewinding leaves them visible.
- Read ScrollTrigger's `end` live. A cached copy goes stale after fonts or images load.
- Frame-rate independent easing: `x += (target - x) * (1 - Math.exp(-dt * k))`.
- Stop rendering when the scene is off screen or the tab is hidden.

## What actually caused stutter
1. **Huge animated HTML text and `clip-path`.** Repainting letters the width of the window froze the page up to 185 ms at a time. Drawing the text once to a texture and animating it in a shader removed every freeze. Keep the real heading in the HTML for screen readers and search.
2. **Work done on first appearance:** shader compile, texture upload, geometry building.
3. **Rebuilding DOM during an animation.** Draw once, then only move with `transform`.
4. **Heavy work on the main thread during loading.** Paint textures in a Web Worker with OffscreenCanvas and send ImageBitmaps back.
5. **Too many pixels.** Cap pixel ratio (about 1.75 laptop, 1.5 phone) and lower it automatically if frames stay slow.

Animate only `transform` and `opacity` in CSS.

## Pre-warm behind the opening
Do one heavy step per frame, call `renderer.compileAsync`, upload textures with `initTexture`, and render each object once before the curtain lifts. Make the loader a real progress indicator in the brand's language. Do not depend on `requestAnimationFrame` alone while loading: race it with a short timer, or loading stops in a background tab.

## Hand-written shaders
Two shaders carried most of the look:
- **Backdrop:** a full-screen quad drawing room color, giant lettering, soft object shadows and all transitions.
- **Edible or organic materials:** one shader with variants (pulp, juice, ice, petal, skin) lit only by a small studio cube map. Cheaper than physical materials, and it can fake light passing through.

Use instancing for anything repeated. Take texture reads inside loops with `textureLod`.

## Light and material
Build the studio in code: a dark box with bright planes, turned into an environment map. A tall key softbox, a thin rim strip on the other side, an overhead bank, and *black gaps* for crisp edges. Print and bare metal need different roughness and metalness, so paint a second map. Condensation: uneven patches and mixed droplet sizes that bend the artwork beneath.

Stylized and confident beats failed realism, especially for fruit and food.

## Transitions
Give each its own logic tied to the product: syrup pours down, a dark circle opens, petals cover the page, ice arrives in shards, colored rings ripple out. The next scene's object should already be moving as the previous one leaves.

For a line-up, compute positions from the camera: column width in world units = visible width / count. Flatten perspective (longer lens, camera further back) so edge items are not skewed.

**Cut between distant places:** colored stripes cover the screen (about 0.5 s), jump instantly, wait 2 to 3 drawn frames, uncover. Nearby targets can still glide.

## Bugs that cost time
- `str.replace(a, b)` treats `$$` in `b` as `$`. Patch files with a function: `replace(a, () => b)`.
- A `//` comment placed mid-line in dense code swallows the rest of the line. Build after every patch.
- `Math.pow` of a tiny negative number gives NaN geometry. Clamp first.
- `ctx.filter` is missing in Safari. Use an offset `shadowBlur` instead.
- A restyle can leave the still/no-motion version broken. Check it each round.
