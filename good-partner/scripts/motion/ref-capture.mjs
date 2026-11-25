// Drives the DS effects page in headless Chrome on a virtual clock and screenshots
// the table-flow phone at fixed steps of animation time.
// usage: node ref-capture.mjs <outDir> <seg1|flow|commit>
// Needs Google Chrome at the macOS default path. Frames are 390x844 @2x, one per STEP ms.
import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const [outDir, segment = "seg1"] = process.argv.slice(2);
const HERE = fileURLToPath(new URL(".", import.meta.url));
const PAGE = "file://" + join(HERE, "../../../docs/design/ledge/effects.html") + "#noauto";
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const PORT = 9333;
const STEP = 20; // ms of animation time per frame

mkdirSync(outDir, { recursive: true });
const profile = join(outDir, "..", "chrome-profile");
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  "--window-size=1600,1200", "--hide-scrollbars", "--allow-file-access-from-files",
  "--force-device-scale-factor=2", "about:blank",
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0;
const pending = new Map();
const send = (method, params = {}) => new Promise((res, rej) => {
  const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params }));
});
const ev = async (expr) => {
  const r = await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 600));
  return r.result.value;
};

const VCLOCK = `(() => {
  let vt = 1000; const raf = new Map(); let rid = 0; const tm = new Map(); let tid = 0;
  performance.now = () => vt;
  window.requestAnimationFrame = (cb) => { raf.set(++rid, cb); return rid; };
  window.cancelAnimationFrame = (i) => raf.delete(i);
  window.setTimeout = (cb, ms = 0, ...a) => { tm.set(++tid, { at: vt + (+ms || 0), cb, a }); return tid; };
  window.clearTimeout = (i) => tm.delete(i);
  window.__vt = () => vt;
  window.__tick = (ms) => {
    const end = vt + ms;
    for (;;) {
      let best = null;
      for (const [k, t] of tm) if (t.at <= end && (!best || t.at < best[1].at)) best = [k, t];
      if (!best) break;
      tm.delete(best[0]); vt = Math.max(vt, best[1].at);
      try { if (typeof best[1].cb === "function") best[1].cb(...best[1].a); } catch (e) { console.error(e); }
    }
    vt = end;
    const cbs = [...raf.values()]; raf.clear();
    for (const cb of cbs) { try { cb(vt); } catch (e) { console.error(e); } }
    return vt;
  };
})();`;

// Helpers evaluated in the page: the table-flow stage and its controls.
const HELP = `(() => {
  const now = document.querySelector(".tx-now"); let c = now; while (c && !c.querySelector(".tx.tstage")) c = c.parentElement; const st = c && c.querySelector(".tx.tstage");
  window.__st = st;
  st.style.setProperty("--s", "1");
  st.scrollIntoView({ block: "start" });
  window.__ph = st.querySelector(".tphone");
  window.__opts = () => [...__ph.querySelectorAll(".qslot:last-child .option")];
  window.__cta = () => __ph.querySelector(".hud-foot .btn");
  window.__click = (el) => el.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  window.__rect = () => { const r = __ph.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }; };
  return !!st;
})()`;

let frame = 0;
async function shot(label) {
  const r = await ev("__rect()");
  const { data } = await send("Page.captureScreenshot", {
    format: "png", captureBeyondViewport: true,
    clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 },
  });
  const name = `${String(frame++).padStart(4, "0")}_${label}.png`;
  writeFileSync(join(outDir, name), Buffer.from(data, "base64"));
}
async function run(label, ms) {
  for (let t = 0; t <= ms; t += STEP) {
    await shot(`${label}_t${String(t).padStart(4, "0")}`);
    await ev(`__tick(${STEP})`);
  }
}

try {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch { /* not up yet */ }
    await sleep(200);
  }
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  ws.addEventListener("message", (m) => {
    const d = JSON.parse(m.data);
    if (d.id && pending.has(d.id)) { const p = pending.get(d.id); pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
  });
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1600, height: 1200, deviceScaleFactor: 2, mobile: false });
  await send("Page.addScriptToEvaluateOnNewDocument", { source: VCLOCK });
  await send("Page.navigate", { url: PAGE });
  await sleep(2500);
  for (let i = 0; i < 40; i++) await ev("__tick(25)");
  await ev("document.fonts.ready.then(() => true)");
  console.log("stages:", await ev("document.querySelectorAll('.tx.tstage').length"), "now:", await ev("document.querySelectorAll('.tx-now').length"));
  if (!(await ev(HELP))) throw new Error("table-flow stage not found");
  await ev("__tick(50)");
  await shot("rest");

  if (segment === "seg1" || segment === "flow" || segment === "commit") {
    // Q1: a single pick; the move starts 350 ms later (the auto-advance).
    await ev("__click(__opts()[0])");
    await run("q1-pick", 340);
    await run("q1-to-q2", 1500);
    // Q2: two picks, then Continue: thrown, and the results card is drawn.
    await ev("__click(__opts()[0]); __click(__opts()[1])");
    await ev("__tick(20)");
    await ev("__click(__cta())");
    await run("q2-to-results", 2600);
  }
  if (segment === "flow" || segment === "commit") {
    // See your program: the pan, the two lowest tokens carried.
    await ev("__click(__cta())");
    await run("results-to-program", 1200);
    // Choose this program: the card shrinks to the deck, pan, day 1 dealt.
    await ev("__click(__cta())");
    await run("program-to-bridge", 1800);
    // Commit to day 1: pan to Today, the card and track carried, tabs rise.
    await ev("__click(__cta())");
    await run("bridge-to-today", 1000);
  }
  if (segment === "commit") {
    // Mark as done: the stamp, the write (700 ms in the reference), the toss,
    // then the cascade on its own clip. A press is pointerdown + pointerup.
    await ev(`(() => { const b = __cta(); b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 1 })); b.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 1, clientX: -9999 })); })()`);
    await run("commit", 4200);
  }
  console.log(`frames: ${frame}`);
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  try { ws?.close(); } catch { /* closed */ }
  chrome.kill();
}
