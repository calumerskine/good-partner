// State and wiring. URL hash flags for screenshots: #dark, #dim=curiosity, #flipped

const state = { dim: DIMS[0] };
const $ = (id) => document.getElementById(id);


function renderAll() {
  applyTokens();
  const scheme = document.body.dataset.theme;
  $("foundations-root").innerHTML = renderFoundations(scheme);
  $("primitives-root").innerHTML = renderPrimitives();
  $("screens-root").innerHTML = renderScreens(state.dim);
  $("questions-root").innerHTML = renderQuestions();
  $("nav-prims").innerHTML = [...document.querySelectorAll("#primitives-root .spec")].map((s) => `<a href="#${s.id}">${s.querySelector("header b").textContent}</a>`).join("");
  syncToolbar();
  watchAnims();
  if (location.hash.includes("flipped")) document.querySelectorAll(".deal").forEach((d) => d.classList.add("flipped"));
}

// Entrance motion plays once, when the element first scrolls into view.
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("play"); io.unobserve(e.target); } }), { threshold: 0.4 });
function watchAnims() { document.querySelectorAll("[data-anim]:not(.play)").forEach((el) => io.observe(el)); }

function syncToolbar() {
  document.querySelectorAll("[data-set]").forEach((b) => { const [k, v] = b.dataset.set.split(":"); b.classList.toggle("on", document.body.dataset[k] === v); });
  $("dims").innerHTML = DIMS.map((d) => `<button data-dim="${d.id}" class="${d === state.dim ? "on" : ""}">${d.name}</button>`).join(" ");
}

document.addEventListener("click", (e) => {
  const set = e.target.closest("[data-set]");
  if (set) {
    const [k, v] = set.dataset.set.split(":");
    document.body.dataset[k] = v;
    // Hex values and contrast ratios on the Foundations page are per-scheme.
    if (k === "theme") $("foundations-root").innerHTML = renderFoundations(v);
    return syncToolbar();
  }
  const rp = e.target.closest("[data-replay]");
  if (rp) { const els = rp.closest(".phone").querySelectorAll("[data-anim]"); els.forEach((el) => el.classList.remove("play")); void rp.offsetWidth; els.forEach((el) => el.classList.add("play")); return; }
  const d = e.target.closest("[data-dim]");
  if (d) { state.dim = dimById(d.dataset.dim); $("screens-root").innerHTML = renderScreens(state.dim); watchAnims(); return syncToolbar(); }
  const f = e.target.closest("[data-flip]");
  if (f) return f.closest(".deal").classList.toggle("flipped");
  // Single-choice groups select one; data-group="many" toggles.
  const pick = e.target.closest("[data-group] > *");
  if (pick) {
    if (pick.parentElement.dataset.group === "many") pick.classList.toggle("selected");
    else [...pick.parentElement.children].forEach((c) => c.classList.toggle("selected", c === pick));
  }
});

if (location.hash.includes("dark")) document.body.dataset.theme = "dark";
const m = location.hash.match(/dim=([a-z]+)/);
if (m && dimById(m[1])) state.dim = dimById(m[1]);
renderAll();
