// Paste into the page (console or browser tool). Use the production build, in a visible tab.

// 1. Smoothness: scrolls the page and reports the slowest frames and any freezes.
//    const r = await smoothness(); console.table(r)
async function smoothness(ms = 12000) {
  if (document.visibilityState !== 'visible') throw new Error('Tab is hidden: numbers would be meaningless');
  const freezes = [], watch = new PerformanceObserver((l) => l.getEntries().forEach((e) => freezes.push(Math.round(e.duration))));
  try { watch.observe({ type: 'longtask' }); } catch { /* Safari and Firefox do not report these */ }
  const end = document.documentElement.scrollHeight - innerHeight;
  const pass = (from, to) => new Promise((done) => {
    const frames = []; let last = performance.now(); const start = last;
    requestAnimationFrame(function step() {
      const now = performance.now(), p = Math.min(1, (now - start) / ms); frames.push({ t: now - last, y: Math.round(scrollY) }); last = now;
      scrollTo(0, end * (from + (to - from) * p)); if (p < 1) requestAnimationFrame(step); else done(frames.slice(1));
    });
  });
  const report = (frames) => { const s = frames.map((f) => f.t).sort((a, b) => a - b), at = (q) => +s[Math.floor((s.length - 1) * q)].toFixed(1); return { frames: s.length, typical: at(0.5), p99: at(0.99), slowest: at(1), slowAtScroll: frames.filter((f) => f.t > 25).slice(0, 8).map((f) => `${f.y}px: ${Math.round(f.t)}ms`).join(', ') }; };
  const down = report(await pass(0, 1)), up = report(await pass(1, 0)); watch.disconnect();
  return { down, up, freezes: { count: freezes.length, longest: Math.max(0, ...freezes) } };
}

// 2. Rewinding: does every scene look the same on the way back up? Give it scroll positions and a function that
//    returns the state as text, for example () => JSON.stringify(mySceneState).
async function rewinds(positions, state, settle = 1200) {
  const visit = async (list) => { const seen = {}; for (const y of list) { scrollTo(0, y); await new Promise((r) => setTimeout(r, settle)); seen[y] = state(); } return seen; };
  const down = await visit(positions), up = await visit([...positions].reverse());
  return positions.filter((y) => down[y] !== up[y]);           // empty = good
}

// 3. Jumps: click a link and list every place the page showed on the way. A clean cut shows two: start and end.
async function jump(selector, where = () => Math.round(scrollY / 50) * 50, ms = 3000) {
  const seen = new Set(); let on = true; requestAnimationFrame(function look() { seen.add(where()); if (on) requestAnimationFrame(look); });
  document.querySelector(selector).click(); await new Promise((r) => setTimeout(r, ms)); on = false; return [...seen];
}
Object.assign(globalThis, { smoothness, rewinds, jump });
