// Sona Garments storefront. Products/prices come from catalog.json (built by tools/build_catalog.py).
const SHOP = {
  name: "Sona Garments", est: 1972,
  phone: "98111 76767", tel: "+919811176767", wa: "919811176767",
  email: "deepakmalani@sonagarments.com",
  address: ["Near DPS Dwarka, Sector 3", "Dwarka, New Delhi 110078"],
  hours: "Mon – Sat, 8:00 AM – 2:00 PM · Sunday closed",
  gst: "07AAJPM6160A1ZZ",
  maps: "https://www.google.com/maps/search/?api=1&query=28.6061474,77.0481722",
};
const GROUPS = { everyday: ["Everyday uniform", "Shirts, trousers, skirts and tops."], winter: ["Winter wear", "Sweaters, blazers, thermals and leggings."], sports: ["Sports & house", "House T-shirts, track suits and cycling shorts."], accessories: ["Accessories", "Socks, ties, belts, caps, gloves and shoes."] };
const STAGES = { pre: "Pre-school", primary: "Classes 1–5", senior: "Classes 6–12" };

// Static hosting (no server): no sign-in, orders are sent to the shop on WhatsApp.
const STATIC = true;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rs = n => "₹" + Number(n).toLocaleString("en-IN");
const waLink = t => `https://wa.me/${SHOP.wa}?text=${encodeURIComponent(t)}`;
const qs = k => new URLSearchParams(location.search).get(k);

// ---------- cart (localStorage) ----------
const Cart = {
  get: () => { try { return JSON.parse(localStorage.getItem("sg-cart")) || []; } catch { return []; } },
  set(items) { localStorage.setItem("sg-cart", JSON.stringify(items)); Cart.badge(); },
  add(id, size, qty) {
    const c = Cart.get(), hit = c.find(i => i.id === id && i.size === size);
    hit ? hit.qty = Math.min(50, hit.qty + qty) : c.push({ id, size, qty });
    Cart.set(c);
  },
  count: () => Cart.get().reduce((n, i) => n + i.qty, 0),
  badge() { const b = $("#cart-count"); if (b) { b.textContent = Cart.count(); b.hidden = !Cart.count(); } },
};

// ---------- catalog helpers ----------
let CAT;
const schoolOf = id => CAT.schools.find(s => s.id === id) || CAT.extras.find(s => s.id === id);
const label = s => !s ? "" : s.area && s.area !== "New Delhi" && !s.name.includes(s.area) ? `${s.name} ${s.area}` : s.name;
const soldOut = p => p.variants.every(v => v.soldOut);
const fromPrice = p => Math.min(...(soldOut(p) ? p.variants : p.variants.filter(v => !v.soldOut)).map(v => v.price));
function stagesOf(cls) {
  if (!cls) return Object.keys(STAGES);
  const c = cls.toLowerCase(), out = new Set();
  if (/nur|pre|kg|prep/.test(c)) out.add("pre");
  const n = [...c.matchAll(/(\d+)(st|nd|rd|th)/g)].map(m => +m[1]);
  if (/nur to/.test(c)) n.unshift(1);
  if (n.length) { const [a, b = n[0]] = [n[0], n[n.length - 1]]; if (a <= 5) out.add("primary"); if (b >= 6) out.add("senior"); }
  return [...out];
}
const productUrl = p => `product.html?id=${encodeURIComponent(p.id)}`;
const card = p => `
  <a class="pcard" href="${productUrl(p)}">
    <div class="ph"><img src="${esc(p.images[0])}" alt="${esc(p.name)}" loading="lazy"></div>
    <h3>${esc(p.name)}</h3>
    ${p.classes ? `<small>Classes ${esc(p.classes)}</small>` : p.house ? `<small>${esc(p.house)} house</small>` : ""}
    <p class="price">${soldOut(p) ? `<span class="so">Sold out</span>` : `From ${rs(fromPrice(p))}`}</p>
  </a>`;

// ---------- size guides ----------
const GUIDE = {
  chest: { t: "Shirts, T-shirts, sweaters & blazers", b: `<p>The size number is the <b>chest in inches</b>. Measure around the fullest part of the chest, under the arms, over a thin layer of clothing.</p>
    <table><tr><th>Size</th><th>Chest (in)</th><th>Chest (cm)</th></tr>${[22,24,26,28,30,32,34,36,38,40,42,44,46,48,50].map(s=>`<tr><td>${s}</td><td>${s}</td><td>${Math.round(s*2.54)}</td></tr>`).join("")}</table>` },
  lw: { t: "Trousers & skirts (length / waist)", b: `<p>Sizes read <b>length / waist</b>, both in inches. Choose the waist first, then the length.</p>
    <table><tr><th>Measure</th><th>How</th></tr><tr><td>Waist</td><td>Around the natural waist, where the trousers sit. Keep the tape snug, not tight.</td></tr><tr><td>Length (trousers)</td><td>From the waist down the outside of the leg to the ankle bone.</td></tr><tr><td>Length (skirt)</td><td>From the waist down to where the skirt should end, usually the knee.</td></tr></table>
    <p class="note">Example: 32/26 = 32 in long, 26 in waist.</p>` },
  cm: { t: "Thermals", b: `<p>Thermal sizes are the <b>chest in centimetres</b>.</p><table><tr><th>Size</th><th>Chest (cm)</th><th>Chest (in)</th></tr>${[55,60,65,70,75,80,85,90].map(s=>`<tr><td>${s}</td><td>${s}</td><td>${Math.round(s/2.54)}</td></tr>`).join("")}</table><p class="note">Thermals are meant to fit close. Between sizes, choose the larger.</p>` },
  num: { t: "Leggings", b: `<p>Measure the <b>waist</b> and compare it with the size on the item. If the size is 50 or more, it's in centimetres; otherwise it's in inches.</p><p class="note">Not sure? Call us on ${SHOP.phone} or visit the shop and we'll measure.</p>` },
  alpha: { t: "Letter sizes", b: `<p>Letter sizes run from smallest to largest: XS, S, M, L, XL, XXL, 3XL (gloves: Small, Medium, Large). Belts and cycling shorts go by waist.</p>` },
  shoe: { t: "School shoes (UK sizes)", b: `<p>Stand on paper, mark the heel and the longest toe, and measure the distance in cm.</p><table><tr><th>UK size</th><th>Foot length (cm)</th></tr>${[["8 (junior)",15.7],["9 (junior)",16.5],["10 (junior)",17.3],["11 (junior)",18.2],["12 (junior)",19],["13 (junior)",19.9],["1",20.7],["2",21.6],["3",22.4],["4",23.3],["5",24.1],["6",25],["7",25.8],["8",26.7],["9",27.5],["10",28.4]].map(([s,c])=>`<tr><td>${s}</td><td>${c}</td></tr>`).join("")}</table><p class="note">Leave about 1 cm room for growth. Sizes vary a little by brand, so try them in the shop if you can.</p>` },
  sock: { t: "Socks", b: `<p>Sock sizes run from 2 (smallest) to 7 (largest).</p>` },
};
const SIZE_LABEL = { chest: "Size (chest)", lw: "Waist", cm: "Size (cm)", num: "Size", alpha: "Size", shoe: "Shoe size (UK)", sock: "Sock size", pack: "Pack", one: "" };

function openGuide(type) {
  const g = GUIDE[type]; if (!g) return;
  let d = $("#guide");
  if (!d) { document.body.insertAdjacentHTML("beforeend", `<dialog id="guide"><form method="dialog"><button class="x" aria-label="Close">×</button></form><div></div></dialog>`); d = $("#guide"); d.addEventListener("click", e => e.target === d && d.close()); }
  d.querySelector("div").innerHTML = `<p class="eyebrow">Size chart</p><h2 class="serif">${g.t}</h2>${g.b}<p class="note">Still unsure? Call <a href="tel:${SHOP.tel}">${SHOP.phone}</a>. Size exchanges must be reported within 24 hours of receiving your delivery.</p>`;
  d.showModal();
}

// ---------- shared chrome ----------
function chrome() {
  const menu = CAT.schools.map(s => `<a href="school.html?s=${s.id}">${esc(label(s))}</a>`).join("") + CAT.extras.map(s => `<a href="school.html?s=${s.id}">${esc(s.name)}</a>`).join("");
  document.body.insertAdjacentHTML("afterbegin", `
<div class="announce">New session? Check sizes before term starts.<a href="index.html#schools">Find your school</a></div>
<header class="site"><div class="wrap">
  <a class="brand" href="index.html"><img class="mark" src="img/brand/mark.webp" alt=""><span class="name">${SHOP.name}</span></a>
  <nav class="main">
    <details><summary>Find your school</summary><div class="menu">${menu}</div></details>
    <a href="index.html#visit">Contact</a>
  </nav>
  <a class="hdr-call" href="tel:${SHOP.tel}">${SHOP.phone}</a>
  <a class="hdr-icon" href="account.html" aria-label="${ME ? "My account" : "Sign in"}" title="${ME ? esc(ME.email) : "Sign in"}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>${ME ? `<i class="dot"></i>` : ""}</a>
  <a class="hdr-cart" href="cart.html" aria-label="Cart"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7a3 3 0 0 1 6 0"/></svg><b id="cart-count" hidden>0</b></a>
</div></header>`);
  document.body.insertAdjacentHTML("beforeend", `
<footer><div class="wrap">
  <div class="cols">
    <div>
      <div class="brand"><img class="mark" src="img/brand/mark.webp" alt="">${SHOP.name}</div>
      <p>${SHOP.address.join(", ")}</p>
      <p>Phone: <a href="tel:${SHOP.tel}" style="display:inline">${SHOP.phone}</a><br>${SHOP.email}</p>
      <p style="margin-top:12px">Smart Kids, Smart Uniforms. Quality, comfortable and durable school uniforms since ${SHOP.est}.</p>
    </div>
    <div><h4>Shop by school</h4>${menu}</div>
    <div><h4>Help</h4>
      <a href="policies.html#returns">Returns &amp; exchange</a><a href="policies.html#delivery">Delivery &amp; pickup</a><a href="policies.html#privacy">Privacy policy</a><a href="policies.html#terms">Terms of service</a>
      <a href="${SHOP.maps}" target="_blank" rel="noopener">Get directions ↗</a>
      <p style="margin-top:12px">${SHOP.hours}</p></div>
  </div>
  <div class="legal"><span>© ${new Date().getFullYear()} ${SHOP.name} · GSTIN ${SHOP.gst}</span><span>Home delivery &amp; self pickup</span></div>
</div></footer>
<a class="wa" href="${waLink("Hello Sona Garments, I'd like help with a school uniform order.")}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp">
<svg viewBox="0 0 32 32"><path d="M16 3a13 13 0 0 0-11.2 19.6L3 29l6.6-1.7A13 13 0 1 0 16 3zm0 23.6c-2 0-4-.5-5.7-1.6l-.4-.2-3.9 1 1-3.8-.3-.4A10.6 10.6 0 1 1 16 26.6zm5.8-7.9c-.3-.2-1.9-1-2.2-1s-.5-.2-.7.2l-1 1.2c-.2.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.1 1.1-1.1 2.7s1.2 3.2 1.3 3.4c.2.2 2.3 3.6 5.7 5 2.1.9 3 1 4 .8.7-.1 1.9-.8 2.2-1.5.3-.8.3-1.4.2-1.5l-.6-.3z"/></svg></a>`);
  Cart.badge();
}

// ---------- pages ----------
function home() {
  const grid = $("#school-grid"); if (!grid) return;
  const render = q => {
    const list = CAT.schools.filter(s => `${s.name} ${s.area}`.toLowerCase().includes(q.toLowerCase()));
    grid.innerHTML = list.map(s => {
      const ps = CAT.products.filter(p => p.school === s.id);
      return `<a class="school" href="school.html?s=${s.id}">
        <div class="logo"><img src="${s.logo}" alt="${esc(label(s))} logo" loading="lazy"></div>
        <h3>${esc(s.name)}</h3><i>${s.area === "New Delhi" ? "" : esc(s.area)}</i><small>${ps.length} item${ps.length === 1 ? "" : "s"}</small></a>`;
    }).join("") || `<p class="empty">No school matches “${esc(q)}”. <a href="${waLink("Do you stock uniforms for " + q + "?")}">Ask us on WhatsApp</a>.</p>`;
  };
  render("");
  const q = $("#q");
  q.addEventListener("input", () => render(q.value.trim()));
  q.addEventListener("keydown", e => e.key === "Enter" && $("#schools").scrollIntoView());
  // "complete the set" tiles use a real product photo from each category
  document.querySelectorAll("[data-tile]").forEach(t => {
    const [school, group] = t.dataset.tile.split(":");
    const p = CAT.products.find(p => p.school === school && (!group || p.group === group));
    if (p) t.querySelector(".sw").innerHTML = `<img src="${p.images[0]}" alt="" loading="lazy">`;
  });
  const g = $("#gallery");
  if (g) g.innerHTML = CAT.brand.gallery.slice(3).map(src => `<img src="${src}" alt="Student in Sona Garments uniform" loading="lazy">`).join("");
}

function collection() {
  const root = $("#school"); if (!root) return;
  const s = schoolOf(qs("s")) || CAT.schools[0], full = label(s);
  const all = CAT.products.filter(p => p.school === s.id);
  document.title = `${full} Uniform – Buy Online – ${SHOP.name}`;
  $("#s-logo").src = s.logo; $("#s-logo").alt = `${full} logo`;
  $("#s-name").textContent = s.area ? `${full} Uniform` : full;
  $("#s-crumb").textContent = $("#s-name").textContent;
  $("#s-intro").innerHTML = s.area
    ? `Everything ${SHOP.name} lists for <strong>${esc(full)}</strong>: ${all.length} item${all.length === 1 ? "" : "s"}.`
    : `${esc(s.name)} from ${SHOP.name}: ${all.length} item${all.length === 1 ? "" : "s"}.`;
  if (!all.length) {
    document.querySelector(".filters").hidden = true;
    $("#s-filters-note").hidden = true;
    $("#s-intro").innerHTML = `The <strong>${esc(full)}</strong> uniform is supplied from our Dwarka shop.`;
    root.innerHTML = `<div class="instore"><h2 class="serif">Available at our shop</h2><p>The ${esc(full)} uniform is available at our Dwarka shop. Call or WhatsApp us with the item and size, and we'll keep it ready or deliver it.</p><a class="btn" href="tel:${SHOP.tel}">Call ${SHOP.phone}</a> <a class="btn ghost" href="${waLink(`Hello, I need the ${full} uniform.`)}" target="_blank" rel="noopener">WhatsApp us</a></div>`;
    return;
  }
  const has = (k, v) => all.some(p => p[k] === v);
  if (!has("for", "boys") && !has("for", "girls")) $("#for-chips").hidden = true;
  const state = { season: "all", for: "all", stage: "all" };
  const draw = () => {
    const ok = p => (state.season === "all" || p.season === "all" || p.season === state.season)
      && (state.for === "all" || p.for === "all" || p.for === state.for)
      && (state.stage === "all" || stagesOf(p.classes).includes(state.stage));
    let n = 0;
    root.innerHTML = Object.entries(GROUPS).map(([g, [title, sub]], i) => {
      const list = all.filter(p => p.group === g && ok(p)); n += list.length;
      return list.length ? `<div class="group"><div class="group-head"><b>0${i + 1}</b><h2 class="serif">${title}</h2><span>${sub}</span></div><div class="items">${list.map(card).join("")}</div></div>` : "";
    }).join("") || `<p class="empty" style="padding:80px 0">Nothing matches these filters. <a href="#" onclick="location.reload()">Clear filters</a></p>`;
    $("#count").textContent = `${n} item${n === 1 ? "" : "s"}`;
  };
  document.querySelectorAll(".chip").forEach(c => c.addEventListener("click", () => {
    state[c.dataset.k] = c.dataset.v;
    document.querySelectorAll(`.chip[data-k=${c.dataset.k}]`).forEach(x => x.setAttribute("aria-pressed", x === c));
    draw();
  }));
  draw();
}

function product() {
  const root = $("#product"); if (!root) return;
  const p = CAT.products.find(x => x.id === qs("id"));
  if (!p) { root.innerHTML = `<p class="empty" style="padding:120px 0">This item isn't available any more. <a href="index.html#schools">Find your school</a></p>`; return; }
  const s = schoolOf(p.school), full = label(s);
  document.title = `${p.name} – ${full} – ${SHOP.name}`;
  const lw = p.sizeType === "lw";
  const split = v => v.size.split("/"); // [length, waist]
  const waists = lw ? [...new Set(p.variants.map(v => split(v)[1]))].sort((a, b) => a - b) : [];
  let pick = { waist: null, variant: p.variants.length === 1 ? p.variants[0] : null };

  root.innerHTML = `
  <div class="crumbs dark"><a href="index.html">Home</a> / <a href="school.html?s=${s.id}">${esc(s.area ? full + " Uniform" : full)}</a> / ${esc(p.name)}</div>
  <div class="pdp">
    <div class="gallery">
      <div class="main"><img id="main-img" src="${p.images[0]}" alt="${esc(p.name)}"></div>
      ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((src, i) => `<button data-img="${src}" aria-label="Photo ${i + 1}" ${i ? "" : 'aria-current="true"'}><img src="${src}" alt=""></button>`).join("")}</div>` : ""}
    </div>
    <div class="info">
      <p class="eyebrow">${esc(full)}</p>
      <h1 class="serif">${esc(p.name)}</h1>
      <p class="price big"><span id="price">${p.variants.length > 1 ? "From " : ""}${rs(fromPrice(p))}</span> <s id="mrp"></s></p>
      <p class="tax">Price depends on size.</p>
      ${p.sizeType === "one" ? "" : `
      <div class="opt"><div class="opt-head"><span class="eyebrow">${SIZE_LABEL[p.sizeType]}</span>${GUIDE[p.sizeType] ? `<button class="link" id="guide-btn">Size chart</button>` : ""}</div>
        <div class="sizes" id="sizes"></div></div>
      ${lw ? `<div class="opt" id="len-wrap" hidden><div class="opt-head"><span class="eyebrow">Length</span></div><div class="sizes" id="lengths"></div></div><p class="hint">Choose the waist first. We then show only the lengths made in that waist.</p>` : ""}`}
      <div class="buy">
        <div class="qty"><button data-q="-1" aria-label="Decrease quantity">−</button><input id="qty" type="number" min="1" max="50" value="1" aria-label="Quantity"><button data-q="1" aria-label="Increase quantity">+</button></div>
        <button class="btn" id="add" disabled>Choose a size</button>
      </div>
      <p class="left" id="left" role="status"></p>
      <button class="btn ghost wide" id="buy-now" disabled>Buy now</button>
      <div class="pickup"><b>Home delivery &amp; self pickup</b><br>Pick up from our shop near DPS Dwarka, Sector 3, or have it delivered.</div>
      <dl class="specs">
        <div><dt>School</dt><dd>${esc(full)}</dd></div>
        ${p.classes ? `<div><dt>Classes</dt><dd>${esc(p.classes)}</dd></div>` : ""}
        ${p.colour ? `<div><dt>Colour</dt><dd>${esc(p.colour)}</dd></div>` : ""}
        ${p.house ? `<div><dt>House</dt><dd>${esc(p.house)}</dd></div>` : ""}
        <div><dt>For</dt><dd>${p.for === "all" ? "Boys &amp; girls" : p.for === "boys" ? "Boys" : "Girls"}</dd></div>
        <div><dt>Season</dt><dd>${p.season === "all" ? "All year" : p.season[0].toUpperCase() + p.season.slice(1)}</dd></div>
        ${p.variants.length > 1 ? `<div><dt>Sizes</dt><dd>${esc(p.variants[0].size)} to ${esc(p.variants[p.variants.length - 1].size)} (${p.variants.length} sizes)</dd></div>` : ""}
      </dl>
      <details class="acc"><summary>Returns &amp; exchange</summary><p>${esc(CAT.returnPolicy)}</p></details>
      <p class="help">Not sure about the size? Call <a href="tel:${SHOP.tel}">${SHOP.phone}</a> or visit the shop.</p>
      <a class="see-all" href="school.html?s=${s.id}">See everything in ${esc(s.area ? full + " Uniform" : full)} →</a>
    </div>
  </div>
  <div class="related"><h2 class="serif">Also in ${esc(full)}</h2><div class="items">${CAT.products.filter(x => x.school === p.school && x.id !== p.id && x.group === p.group).slice(0, 4).map(card).join("")}</div></div>`;

  const sizeBtn = (txt, val, sold, cls = "") => `<button class="size ${cls}" data-v="${esc(val)}" ${sold ? "disabled" : ""}>${esc(txt)}</button>`;
  const setVariant = v => {
    pick.variant = v;
    $("#price").textContent = v ? rs(v.price) : `From ${rs(fromPrice(p))}`;
    $("#mrp").textContent = v?.mrp ? rs(v.mrp) : "";
    const add = $("#add"); add.disabled = $("#buy-now").disabled = !v || !!v.soldOut;
    add.textContent = soldOut(p) ? "Sold out" : v ? "Add to cart" : lw ? "Choose waist and length" : "Choose a size";
    $("#left").textContent = v?.left ? `Only ${v.left} left in this size` : "";
    $("#qty").max = v?.left || 50;
  };
  if (p.sizeType !== "one") {
    if (lw) {
      $("#sizes").innerHTML = waists.map(w => sizeBtn(w, w, p.variants.filter(v => split(v)[1] === w).every(v => v.soldOut))).join("");
    } else {
      $("#sizes").innerHTML = p.variants.map(v => sizeBtn(p.sizeType === "pack" ? `Pack of ${v.size}` : v.size, v.size, v.soldOut)).join("");
    }
    $("#sizes").addEventListener("click", e => {
      const b = e.target.closest(".size"); if (!b) return;
      $("#sizes").querySelectorAll(".size").forEach(x => x.setAttribute("aria-pressed", x === b));
      if (lw) {
        pick.waist = b.dataset.v; setVariant(null);
        const lens = p.variants.filter(v => split(v)[1] === pick.waist).sort((a, b) => split(a)[0] - split(b)[0]);
        $("#len-wrap").hidden = false;
        $("#lengths").innerHTML = lens.map(v => sizeBtn(split(v)[0], v.size, v.soldOut)).join("");
        if (lens.length === 1) $("#lengths .size").click();
      } else setVariant(p.variants.find(v => v.size === b.dataset.v));
    });
    if (lw) $("#lengths").addEventListener("click", e => {
      const b = e.target.closest(".size"); if (!b) return;
      $("#lengths").querySelectorAll(".size").forEach(x => x.setAttribute("aria-pressed", x === b));
      setVariant(p.variants.find(v => v.size === b.dataset.v));
    });
    $("#guide-btn")?.addEventListener("click", () => openGuide(p.sizeType));
  }
  setVariant(pick.variant);
  root.querySelectorAll(".thumbs button").forEach(b => b.addEventListener("click", () => {
    $("#main-img").src = b.dataset.img; root.querySelectorAll(".thumbs button").forEach(x => x.removeAttribute("aria-current")); b.setAttribute("aria-current", "true");
  }));
  root.querySelectorAll("[data-q]").forEach(b => b.addEventListener("click", () => { const q = $("#qty"); q.value = Math.max(1, Math.min(50, +q.value + +b.dataset.q)); }));
  const addToCart = () => { Cart.add(p.id, pick.variant.size, Math.max(1, Math.min(50, parseInt($("#qty").value) || 1))); };
  $("#add").addEventListener("click", () => { addToCart(); toast(`Added to cart · <a href="cart.html">View cart (${Cart.count()})</a>`); });
  $("#buy-now").addEventListener("click", () => { addToCart(); location.href = "cart.html"; });
}

function toast(h) {
  let t = $("#toast"); if (!t) { document.body.insertAdjacentHTML("beforeend", `<div id="toast" role="status"></div>`); t = $("#toast"); }
  t.innerHTML = h; t.classList.add("on"); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove("on"), 4000);
}

// ---------- customer login (email + 6-digit code) ----------
let ME = null;
const post = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
  .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Something went wrong"); return j; });
const loadMe = () => STATIC ? Promise.resolve(ME = null) : fetch("/api/me").then(r => r.ok ? r.json() : null).catch(() => null).then(m => ME = m);
const STATUS_TEXT = { awaiting_payment: "Waiting for payment", placed: "Order received", confirmed: "Confirmed", ready: "Ready for pickup", out_for_delivery: "Out for delivery", completed: "Completed", cancelled: "Cancelled" };

function loginWidget(el, { title = "Sign in", intro = "Enter your email and we'll send you a 6-digit code. No password needed.", onDone } = {}) {
  el.innerHTML = `<div class="login">
    <h2 class="serif">${title}</h2><p class="intro">${intro}</p>
    <form class="step1"><label>Email address<input type="email" name="email" required autocomplete="email" inputmode="email" placeholder="you@example.com"></label>
      <button class="btn wide">Send code</button></form>
    <form class="step2" hidden><p class="sent">We sent a code to <b class="to"></b>. <button type="button" class="link change">Change</button></p>
      <label>6-digit code<input name="code" required inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" class="otp" placeholder="••••••"></label>
      <button class="btn wide">Sign in</button>
      <p class="note">Didn't get it? Check spam, or <button type="button" class="link resend">send a new code</button>.</p></form>
    <p class="err" role="alert"></p></div>`;
  const s1 = $(".step1", el), s2 = $(".step2", el), err = $(".err", el);
  let email = "";
  const busy = (f, on) => f.querySelector(".btn").disabled = on;
  const send = async () => {
    err.textContent = ""; busy(s1, true);
    try { await post("/api/auth/request", { email }); s1.hidden = true; s2.hidden = false; $(".to", el).textContent = email; s2.code.value = ""; s2.code.focus(); }
    catch (x) { err.textContent = x.message; } finally { busy(s1, false); }
  };
  s1.addEventListener("submit", e => { e.preventDefault(); email = s1.email.value.trim(); send(); });
  $(".resend", el).onclick = send;
  $(".change", el).onclick = () => { s2.hidden = true; s1.hidden = false; err.textContent = ""; s1.email.focus(); };
  s2.addEventListener("submit", async e => {
    e.preventDefault(); err.textContent = ""; busy(s2, true);
    try { await post("/api/auth/verify", { email, code: s2.code.value }); await loadMe(); refreshHeader(); onDone?.(); }
    catch (x) { err.textContent = x.message; busy(s2, false); }
  });
  s2.code.addEventListener("input", () => { if (s2.code.value.replace(/\D/g, "").length === 6) s2.requestSubmit(); });
}
function refreshHeader() {
  const a = $(".hdr-icon"); if (!a) return;
  a.setAttribute("aria-label", ME ? "My account" : "Sign in"); a.title = ME ? ME.email : "Sign in";
  a.querySelector(".dot")?.remove(); if (ME) a.insertAdjacentHTML("beforeend", `<i class="dot"></i>`);
}
const signOut = async () => { await post("/api/auth/logout", {}).catch(() => {}); ME = null; location.href = "account.html"; };

async function accountPage() {
  const root = $("#account"); if (!root) return;
  if (STATIC) { root.innerHTML = `<div class="account-login"><p class="eyebrow">Your account</p><h2 class="serif">Order online, confirm on WhatsApp.</h2><p class="note">Add items to your cart and check out: your order is sent to us on WhatsApp and we confirm it there. For an earlier order, message us on <a href="${waLink("Hi, I want to check my order")}" target="_blank" rel="noopener">WhatsApp</a> or call <a href="tel:${SHOP.tel}">${SHOP.phone}</a>.</p><a class="btn" href="index.html#schools">Find your school</a></div>`; return; }
  if (!ME) {
    root.innerHTML = `<div class="account-login"><p class="eyebrow">Your account</p><div id="lw"></div>
      <p class="note">Signing in lets you place orders, track them, and see everything you've bought before.</p></div>`;
    loginWidget($("#lw"), { title: "Sign in <em>or create an account.</em>", onDone: () => accountPage() });
    return;
  }
  const orders = await fetch("/api/my-orders").then(r => r.ok ? r.json() : []);
  const p = ME.profile || {};
  root.innerHTML = `
    <p class="eyebrow">Your account</p>
    <h1 class="serif acc-h">Hello${p.name ? `, <em>${esc(p.name.split(" ")[0])}.</em>` : "."}</h1>
    <p class="muted-line">Signed in as <b>${esc(ME.email)}</b> · <button class="link" id="so">Sign out</button></p>
    <div class="acc-grid">
      <section><h2 class="serif">Your orders</h2>
        ${orders.length ? orders.map(o => `<a class="ocard" href="order.html?id=${o.id}">
          <div class="otop"><b>${esc(o.id)}</b><span class="st ${o.status}">${STATUS_TEXT[o.status] || o.status}</span></div>
          <small>${new Date(o.created * 1000).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · ${o.fulfilment === "delivery" ? "Home delivery" : "Pickup"} · ${o.paid ? "Paid" : "Pay " + (o.fulfilment === "delivery" ? "on delivery" : "at pickup")}</small>
          <p>${o.lines.map(l => `${l.qty} × ${esc(l.name)} (${esc(l.size)})`).join(", ")}</p>
          <div class="otot"><span>Total</span><b>${rs(o.total)}</b></div></a>`).join("")
        : `<div class="empty-cart"><p>No orders yet.</p><a class="btn" href="index.html#schools">Find your school</a></div>`}
      </section>
      <section><h2 class="serif">Your details</h2><p class="note">Saved here so checkout is quicker next time.</p>
        <form id="prof" class="stack">
          <label>Parent name<input name="name" value="${esc(p.name)}" autocomplete="name"></label>
          <label>Mobile number<input name="phone" type="tel" value="${esc(p.phone)}" autocomplete="tel"></label>
          <div class="two"><label>Student name<input name="student" value="${esc(p.student)}"></label><label>Class<input name="class" value="${esc(p.class)}"></label></div>
          <label>Delivery address<textarea name="address" rows="3" autocomplete="street-address">${esc(p.address)}</textarea></label>
          <label>Pincode<input name="pincode" inputmode="numeric" value="${esc(p.pincode)}" autocomplete="postal-code"></label>
          <button class="btn">Save details</button></form></section>
    </div>`;
  $("#so").onclick = signOut;
  $("#prof").addEventListener("submit", async e => {
    e.preventDefault();
    try { ME.profile = (await post("/api/me", Object.fromEntries(new FormData(e.target)))).profile; toast("Details saved"); } catch (x) { toast(x.message); }
  });
}

async function cartPage() {
  const root = $("#cart"); if (!root) return;
  const cfg = STATIC ? { online: false } : await fetch("/api/config").then(r => r.json()).catch(() => ({ online: false }));
  if (cfg.online) { $("#pay-online").hidden = false; $("#pay-online input").checked = true; }
  const form = $("#checkout");
  let loc = null;
  const gate = () => {
    const box = $("#login-box"), hasItems = Cart.get().length > 0;
    if (STATIC) { box.hidden = true; delete form.dataset.locked; return; }
    box.hidden = !!ME || !hasItems;
    if (!ME) { form.dataset.locked = "1"; if (hasItems && !box.innerHTML) loginWidget(box, { title: "Sign in <em>to check out.</em>", intro: "Enter your email and we'll send a 6-digit code. You'll be able to track this order and see it later.", onDone: () => { box.hidden = true; delete form.dataset.locked; prefill(); draw(); } }); }
  };
  const prefill = () => {
    if (!ME) return;
    $("#me-email").textContent = ME.email;
    for (const [k, v] of Object.entries(ME.profile || {})) if (form[k] && !form[k].value && typeof v === "string") form[k].value = v;
  };
  $("#signout").onclick = e => { e.preventDefault(); signOut(); };
  const lines = () => Cart.get().map(i => { const p = CAT.products.find(p => p.id === i.id); const v = p?.variants.find(v => v.size === i.size); return p && v ? { ...i, p, v } : null; }).filter(Boolean);
  const fee = () => {
    if (form.fulfilment.value !== "delivery") return 0;
    if (!loc) return null;
    const R = 6371, rad = x => x * Math.PI / 180, a = rad(CAT.shop.lat), b = rad(loc.lat);
    const d = 2 * R * Math.asin(Math.sqrt(Math.sin((b - a) / 2) ** 2 + Math.cos(a) * Math.cos(b) * Math.sin(rad(loc.lng - CAT.shop.lng) / 2) ** 2));
    return (CAT.deliverySlabs.find(s => d <= s.maxKm) || CAT.deliverySlabs.at(-1)).charge;
  };
  const draw = () => {
    const L = lines();
    if (!L.length) { $("#login-box").hidden = true; root.innerHTML = `<div class="empty-cart"><h2 class="serif">Your cart is empty.</h2><p>Choose your school to see its uniform.</p><a class="btn" href="index.html#schools">Find your school</a></div>`; form.hidden = true; return; }
    form.hidden = form.dataset.locked === "1";
    root.innerHTML = L.map((l, i) => `
      <div class="line">
        <a href="${productUrl(l.p)}"><img src="${l.p.images[0]}" alt=""></a>
        <div><a href="${productUrl(l.p)}"><b>${esc(l.p.name)}</b></a><small>${esc(label(schoolOf(l.p.school)))}${l.p.sizeType === "one" ? "" : ` · ${l.p.sizeType === "lw" ? "Length/Waist" : "Size"} ${esc(l.v.size)}`}</small>
          <div class="qty sm"><button data-i="${i}" data-d="-1" aria-label="Decrease">−</button><span>${l.qty}</span><button data-i="${i}" data-d="1" aria-label="Increase">+</button></div>
          <button class="link" data-rm="${i}">Remove</button></div>
        <b>${rs(l.v.price * l.qty)}</b>
      </div>`).join("");
    const sub = L.reduce((n, l) => n + l.v.price * l.qty, 0), f = fee();
    $("#sum").innerHTML = `<div><span>Subtotal</span><b>${rs(sub)}</b></div>
      <div><span>${form.fulfilment.value === "delivery" ? "Delivery" : "Pickup from shop"}</span><b>${f === null ? `about ${rs(135)}*` : f ? rs(f) : "Free"}</b></div>
      <div class="total"><span>Total</span><b>${rs(sub + (f ?? 135))}</b></div>
      ${f === null ? `<p class="note">*Share your location for the exact delivery charge (₹80–₹160 by distance from our shop).</p>` : ""}`;
    $("#place").textContent = STATIC ? "Send order on WhatsApp" : form.pay.value === "online" ? `Pay ${rs(sub + (f ?? 135))}` : "Place order";
  };
  root.addEventListener("click", e => {
    const c = Cart.get(), b = e.target.closest("button"); if (!b) return;
    if (b.dataset.rm) c.splice(+b.dataset.rm, 1);
    else if (b.dataset.d) { const it = c[+b.dataset.i]; it.qty = Math.max(1, Math.min(50, it.qty + +b.dataset.d)); }
    Cart.set(c); draw();
  });
  form.addEventListener("change", () => { $("#addr").hidden = form.fulfilment.value !== "delivery"; $("#addr").querySelectorAll("[data-req]").forEach(i => i.required = form.fulfilment.value === "delivery"); draw(); });
  $("#locate").addEventListener("click", () => {
    if (!navigator.geolocation) return toast("Location isn't available on this device.");
    $("#locate").textContent = "Finding you…";
    navigator.geolocation.getCurrentPosition(
      pos => { loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }; $("#locate").textContent = "Location added ✓"; draw(); },
      () => { $("#locate").textContent = "Use my location"; toast("Couldn't get your location. We'll confirm the delivery charge by phone."); });
  });
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = $("#place"), err = $("#err"); err.textContent = ""; btn.disabled = true;
    const fd = Object.fromEntries(new FormData(form));
    const body = { items: Cart.get(), fulfilment: fd.fulfilment, pay: fd.pay,
      customer: { name: fd.name, phone: fd.phone, student: fd.student, class: fd.class, address: fd.address, pincode: fd.pincode, notes: fd.notes, ...(loc || {}) } };
    if (STATIC) {
      const L = lines(), f = fee(), sub = L.reduce((n, l) => n + l.v.price * l.qty, 0);
      const c = body.customer, del = fd.fulfilment === "delivery";
      const msg = `New order from website\n${L.map(l => `${l.qty} × ${l.p.name} (${label(schoolOf(l.p.school))})${l.p.sizeType === "one" ? "" : ` – size ${l.v.size}`} – ${rs(l.v.price * l.qty)}`).join("\n")}\nSubtotal: ${rs(sub)}${del ? `\nDelivery: ${f === null ? "to confirm" : rs(f)}` : ""}\nTotal: ${rs(sub + (del ? (f ?? 0) : 0))}${del && f === null ? " + delivery" : ""} (${del ? "cash on delivery" : "pay at pickup"})\n${del ? `Deliver to: ${c.address}, ${c.pincode}${loc ? `\nLocation: https://maps.google.com/?q=${loc.lat},${loc.lng}` : ""}` : "Self pickup"}\nName: ${c.name}, ${c.phone}${c.student ? `\nStudent: ${c.student}${c.class ? `, class ${c.class}` : ""}` : ""}${c.notes ? `\nNotes: ${c.notes}` : ""}`;
      window.open(waLink(msg), "_blank", "noopener");
      Cart.set([]); draw(); btn.disabled = false;
      root.innerHTML = `<div class="empty-cart"><h2 class="serif">Almost done.</h2><p>Your order opened in WhatsApp. Press send there and we'll confirm it. If WhatsApp didn't open, call us on <a href="tel:${SHOP.tel}">${SHOP.phone}</a>.</p></div>`;
      return;
    }
    try {
      const res = await post("/api/checkout", body);
      if (!res.rzp) { Cart.set([]); location.href = `order.html?id=${res.id}`; return; }
      await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "https://checkout.razorpay.com/v1/checkout.js"; s.onload = ok; s.onerror = () => no(new Error("Couldn't load the payment window. Check your connection.")); document.head.append(s); });
      new Razorpay({
        key: res.rzp.key, order_id: res.rzp.order_id, amount: res.rzp.amount, currency: "INR",
        name: SHOP.name, description: `Order ${res.id}`, image: location.origin + "/img/brand/mark.webp",
        prefill: { name: fd.name, contact: fd.phone, email: ME?.email }, theme: { color: "#c92a2e" },
        handler: async pay => {
          const v = await fetch("/api/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: res.id, ...pay }) });
          if (v.ok) { Cart.set([]); location.href = `order.html?id=${res.id}`; } else { err.textContent = (await v.json()).error + ` Please call ${SHOP.phone} with order ${res.id}.`; btn.disabled = false; }
        },
        modal: { ondismiss: () => { btn.disabled = false; err.textContent = "Payment cancelled. Your cart is still saved."; } },
      }).open();
    } catch (x) { err.textContent = x.message || "Couldn't place the order. Please try again or call us."; btn.disabled = false; }
  });
  gate(); prefill();
  form.dispatchEvent(new Event("change"));
}

async function orderPage() {
  const root = $("#order"); if (!root) return;
  const id = qs("id");
  const o = await fetch(`/api/order?id=${encodeURIComponent(id)}`).then(r => r.ok ? r.json() : null).catch(() => null);
  if (!o && !ME) { root.innerHTML = `<div id="lw"></div>`; loginWidget($("#lw"), { title: "Sign in <em>to see this order.</em>", onDone: () => orderPage() }); return; }
  if (!o) { root.innerHTML = `<h1 class="serif">Order not found</h1><p>It may belong to a different email. See <a href="account.html">your orders</a> or call us on ${SHOP.phone}.</p>`; return; }
  const items = o.lines.map(l => `${l.qty} × ${l.name} (${label(schoolOf(l.school))}) – size ${l.size} – ${rs(l.total)}`).join("\n");
  const msg = `New order ${o.id}\n${items}\nTotal: ${rs(o.total)} (${o.paid ? "PAID online" : o.fulfilment === "pickup" ? "pay at pickup" : "cash on delivery"})\n${o.fulfilment === "delivery" ? `Deliver to: ${o.customer.address}, ${o.customer.pincode}` : "Self pickup"}\nName: ${o.customer.name}, ${o.customer.phone}`;
  root.innerHTML = `
    <p class="eyebrow">Order ${esc(o.id)}</p>
    <h1 class="serif">Thank you, <em>${esc(o.customer.name.split(" ")[0])}.</em></h1>
    <p class="st-line"><span class="st ${o.status}">${STATUS_TEXT[o.status] || o.status}</span></p>
    <p class="lede">${o.paid ? "Payment received." : "Your order is placed."} ${o.fulfilment === "pickup" ? "Pick it up from our shop near DPS Dwarka, Sector 3 (Mon – Sat, 8 AM – 2 PM)." : "It will be delivered to the address you gave."}</p>
    <div class="sum">${o.lines.map(l => `<div><span>${l.qty} × ${esc(l.name)} · ${esc(l.size)}</span><b>${rs(l.total)}</b></div>`).join("")}
      <div><span>${o.fulfilment === "delivery" ? "Delivery" : "Pickup"}</span><b>${o.delivery ? rs(o.delivery) : "Free"}</b></div>
      <div class="total"><span>Total ${o.paid ? "paid" : "to pay"}</span><b>${rs(o.total)}</b></div></div>
    <a class="btn" href="${waLink(msg)}" target="_blank" rel="noopener">Send order on WhatsApp</a>
    <a class="btn ghost" href="account.html" style="margin-left:8px">All my orders</a>
    <p class="note" style="margin-top:16px">Sending it on WhatsApp gets it to us fastest. Questions? Call <a href="tel:${SHOP.tel}">${SHOP.phone}</a>.</p>`;
}

function policies() {
  const r = $("#ret"); if (r) r.textContent = CAT.returnPolicy;
  const d = $("#slabs"); if (d) { let lo = 0; d.innerHTML = CAT.deliverySlabs.map(s => { const row = `<tr><td>${s.maxKm > 100 ? `Over ${lo}` : `${lo}–${s.maxKm}`} km</td><td>${rs(s.charge)}</td></tr>`; lo = s.maxKm; return row; }).join(""); }
}

Promise.all([fetch("catalog.json").then(r => r.json()), loadMe()]).then(([c]) => {
  CAT = c; chrome(); home(); collection(); product(); cartPage(); orderPage(); accountPage(); policies();
});
