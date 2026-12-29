"use strict";
/* Image config.
   Yupoo's CDN only serves images when the request carries a Yupoo Referer
   plus a browser User-Agent (verified: other-site Referer => HTTP 567).
   A static page cannot forge that Referer, so direct hotlinking may show
   the placeholder. To fix permanently, point IMG_PROXY at a tiny free
   image-proxy worker that adds the Referer server-side, e.g.
   IMG_PROXY = "https://your-worker.example.dev/?src="  (path is appended
   URL-encoded). No other code change needed. */
const IMG_PROXY = "";
const PLACEHOLDER = "assets/placeholder.svg";
const PAGE = 60;

let INDEX = null, PRODUCTS = [], byId = new Map();
let catChildren = new Map(), catDesc = new Map(), catName = new Map();
let state = { cat: null, q: "", sort: "new", shown: PAGE };
const detailCache = new Map();
const $ = id => document.getElementById(id);

function imgUrl(path, size) {
  if (!path) return PLACEHOLDER;
  if (IMG_PROXY) return IMG_PROXY + encodeURIComponent(path) + "&size=" + size;
  const m = path.match(/^\/([^/]+)\/([^/]+)\/([^/]+)$/);
  if (!m) return "https://pic.yupoo.com" + path;
  const ext = m[3].includes(".") ? m[3].split(".").pop() : "jpeg";
  const variant = size === "big" ? "big" : "small";
  return `https://pic.yupoo.com/${m[1]}/${m[2]}/${variant}.${ext}`;
}
function waLink(text) {
  const num = (INDEX.settings.whatsapp || "").replace(/\D/g, "");
  return "https://wa.me/" + num + "?text=" + encodeURIComponent(text);
}
function priceText(p) {
  const v = parseFloat(p.pr);
  return p.pr && !isNaN(v) && v > 0 ? "$" + v.toFixed(2) : "Contact us";
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function load() {
  INDEX = await (await fetch("data/index.json")).json();
  const s = INDEX.settings;
  $("announce").textContent = s.announcement || "";
  $("logo").textContent = s.store_name || "Mgom";
  document.title = (s.store_name || "Mgom") + " — Best Quality Jerseys | $9.9 Each";
  $("heroTitle").textContent = s.hero_title || "Best Quality Jerseys";
  $("heroSub").textContent = s.hero_subtitle || "";
  $("tagline").textContent = s.tagline || "";
  $("footerText").textContent = s.footer_text || "";
  const hello = "Hi " + (s.store_name || "Mgom") + ", I'm interested in your jerseys ($9.9 each). Please send me details.";
  $("waTop").href = $("waFloat").href = waLink(hello);

  for (const c of INDEX.categories) {
    catName.set(c.id, c.name);
    if (c.parent) {
      if (!catChildren.has(c.parent)) catChildren.set(c.parent, []);
      catChildren.get(c.parent).push(c);
    }
  }
  const desc = id => {
    if (catDesc.has(id)) return catDesc.get(id);
    const set = new Set([id]);
    for (const ch of catChildren.get(id) || []) for (const x of desc(ch.id)) set.add(x);
    catDesc.set(id, set); return set;
  };
  INDEX.categories.forEach(c => desc(c.id));
  renderCats();

  const shards = await Promise.all(INDEX.shards.map(n => fetch("data/" + n).then(r => r.json())));
  PRODUCTS = shards.flat();
  PRODUCTS.forEach(p => byId.set(p.id, p));
  apply();
  const m = location.hash.match(/^#p=(.+)$/);
  if (m && byId.has(decodeURIComponent(m[1]))) openDetail(decodeURIComponent(m[1]));
}

function renderCats() {
  const top = INDEX.categories.filter(c => !c.parent);
  $("cats").innerHTML =
    `<button class="chip ${!state.cat ? "on" : ""}" data-cat="">All<small>${INDEX.total.toLocaleString()}</small></button>` +
    top.map(c => `<button class="chip ${state.cat === c.id ? "on" : ""}" data-cat="${c.id}">${esc(c.name)}<small>${c.count.toLocaleString()}</small></button>`).join("");
  const kids = state.cat ? (catChildren.get(state.cat) || []) : [];
  $("subcats").innerHTML = kids.map(c =>
    `<button class="chip" data-cat="${c.id}">${esc(c.name)}<small>${c.count.toLocaleString()}</small></button>`).join("");
  document.querySelectorAll("[data-cat]").forEach(b => b.onclick = () => {
    state.cat = b.dataset.cat || null; state.shown = PAGE; renderCats(); apply();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

function filtered() {
  let list = PRODUCTS;
  if (state.cat) {
    const set = catDesc.get(state.cat) || new Set([state.cat]);
    list = list.filter(p => p.cats.some(c => set.has(c)));
  }
  if (state.q) {
    const terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    list = list.filter(p => { const t = p.t.toLowerCase(); return terms.every(x => t.includes(x)); });
  }
  if (state.sort === "title") list = [...list].sort((a, b) => a.t.localeCompare(b.t));
  else if (state.sort === "photos") list = [...list].sort((a, b) => b.n - a.n);
  return list;
}

function apply() {
  const list = filtered();
  const show = list.slice(0, state.shown);
  $("grid").innerHTML = show.map(p => `
    <article class="card" data-id="${p.id}" tabindex="0">
      <img loading="lazy" referrerpolicy="no-referrer" alt="${esc(p.t)}"
           src="${imgUrl(p.img, "small")}" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">
      <div class="b"><h3>${esc(p.t)}</h3>
      <div class="p ${priceText(p) === "Contact us" ? "contact" : ""}">${priceText(p)}</div></div>
    </article>`).join("");
  document.querySelectorAll(".card").forEach(el => {
    el.onclick = () => openDetail(el.dataset.id);
    el.onkeydown = e => { if (e.key === "Enter") openDetail(el.dataset.id); };
  });
  const catLabel = state.cat ? " in " + (catName.get(state.cat) || "") : "";
  const qLabel = state.q ? ` for “${state.q}”` : "";
  $("resultInfo").textContent =
    `${list.length.toLocaleString()} products${catLabel}${qLabel}` +
    (list.length > show.length ? ` · showing ${show.length.toLocaleString()}` : "");
  $("moreBtn").hidden = list.length <= show.length;
  $("empty").hidden = list.length > 0;
}

async function openDetail(id) {
  const p = byId.get(id); if (!p) return;
  history.replaceState(null, "", "#p=" + encodeURIComponent(id));
  $("modal").hidden = false;
  document.body.style.overflow = "hidden";
  $("dTitle").textContent = p.t;
  $("dPrice").textContent = priceText(p) === "Contact us" ? "$9.9 each — contact us to order" : priceText(p);
  $("dMeta").textContent = p.cats.map(c => catName.get(c)).filter(Boolean).join(" · ");
  $("dDesc").textContent = "Loading…";
  $("dWa").href = waLink(`Hi, I'm interested in this jersey: ${p.t} ($9.9). Is it available?`);
  setMain(p.img);
  $("thumbs").innerHTML = "";
  try {
    if (!detailCache.has(p.d))
      detailCache.set(p.d, await (await fetch("data/" + INDEX.detailShards[p.d])).json());
    const d = detailCache.get(p.d)[id] || { desc: "", photos: [] };
    $("dDesc").textContent = d.desc || "";
    const photos = d.photos.length ? d.photos : (p.img ? [p.img] : []);
    $("thumbs").innerHTML = photos.map((ph, i) =>
      `<img loading="lazy" referrerpolicy="no-referrer" alt="" data-ph="${esc(ph)}" class="${i === 0 ? "on" : ""}"
            src="${imgUrl(ph, "small")}" onerror="this.onerror=null;this.src='${PLACEHOLDER}'">`).join("");
    document.querySelectorAll("#thumbs img").forEach(t => t.onclick = () => {
      document.querySelectorAll("#thumbs img").forEach(x => x.classList.remove("on"));
      t.classList.add("on"); setMain(t.dataset.ph);
    });
    if (photos[0]) setMain(photos[0]);
  } catch (e) { $("dDesc").textContent = ""; }
}
function setMain(path) {
  const img = $("mainImg");
  img.onerror = () => { img.onerror = null; img.src = PLACEHOLDER; };
  img.src = imgUrl(path, "big");
}
function closeDetail() {
  $("modal").hidden = true;
  document.body.style.overflow = "";
  history.replaceState(null, "", location.pathname + location.search);
}

let debounce;
$("q").addEventListener("input", e => {
  clearTimeout(debounce);
  debounce = setTimeout(() => { state.q = e.target.value.trim(); state.shown = PAGE; apply(); }, 180);
});
$("sort").onchange = e => { state.sort = e.target.value; state.shown = PAGE; apply(); };
$("moreBtn").onclick = () => { state.shown += PAGE; apply(); };
$("closeBtn").onclick = closeDetail;
$("modal").addEventListener("click", e => { if (e.target === $("modal")) closeDetail(); });
document.addEventListener("keydown", e => { if (e.key === "Escape") closeDetail(); });
$("logo").onclick = e => {
  e.preventDefault(); state = { cat: null, q: "", sort: state.sort, shown: PAGE };
  $("q").value = ""; renderCats(); apply(); window.scrollTo({ top: 0, behavior: "smooth" });
};
load().catch(err => { $("resultInfo").textContent = "Failed to load catalog. Please refresh."; console.error(err); });
