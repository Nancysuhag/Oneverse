/* ONEVERSE — public pages */
(async () => {
const A = window.AIO, {DB, $, $$, esc} = A;
const page = document.body.dataset.page;
if (page === "index" && location.hash === "#admin") { location.replace("admin.html"); return; }
const app = $("#app");
const S = await A.renderShell(page);

/* ---------- shared data + renderers ---------- */
let CATS = null;
const cats = async () => CATS || (CATS = await DB.list("categories", {order:"sort"}).catch(() => []));
const catName = (id) => (CATS || []).find(c => c.id === id)?.name || "";
const published = async (type) => DB.list("posts", {eq:{type, published:true}, order:"date", desc:true});
let CCOUNT = null;
const commentCounts = async () => { if (CCOUNT) return CCOUNT; CCOUNT = {}; (await DB.list("comments", {eq:{approved:true}}).catch(() => [])).forEach(c => CCOUNT[c.post_id] = (CCOUNT[c.post_id] || 0) + 1); return CCOUNT; };

function postCard(p, cc = {}, cls = "") {
  const sub = p.subcategory_id ? catName(p.subcategory_id) : "";
  return `<a class="card ${cls}" href="${A.postUrl(p)}"><div class="thumb">${A.ICON[p.type] || A.ICON.news}${A.imgTag(A.safeImg(p.image))}</div><div class="cbody"><div class="meta">${esc(catName(p.category_id) || (p.type === "news" ? "News" : "Article"))}${sub ? ` › ${esc(sub)}` : ""} <span>· ${A.fmtDate(p.date)}</span></div><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><div class="cfoot"><span>${A.readTime(p.body)} min read</span><span>${(p.views || 0).toLocaleString("en-IN")} views</span>${p.comments_enabled !== false && S.comments_enabled ? `<span>${cc[p.id] || 0} comments</span>` : ""}</div></div></a>`;
}
function videoCard(v) {
  const thumb = A.safeImg(v.thumbnail) || A.ytThumb(v.youtube_url), href = A.safeUrl(v.youtube_url);
  const inner = `<div class="thumb">${A.ICON.video}${A.imgTag(thumb, v.title)}<span class="play" aria-hidden="true"></span></div><div class="cbody"><div class="meta">${esc(catName(v.category_id) || "Video")} <span>· ${A.fmtDate(v.date)}</span></div><h3>${esc(v.title)}</h3><p>${esc(v.description)}</p><div class="cfoot"><span>${href ? "Watch on YouTube ↗" : "Video link coming soon"}</span></div></div>`;
  return href ? `<a class="card" href="${esc(href)}" target="_blank" rel="noopener">${inner}</a>` : `<div class="card">${inner}</div>`;
}
function linkCard(l) {
  const href = A.safeUrl(l.url), today = new Date().toISOString().slice(0, 10);
  const closed = l.last_date && l.last_date < today;
  const badge = l.last_date ? (closed ? `<span class="badge red">Closed ${A.fmtDate(l.last_date)}</span>` : `<span class="badge green">Last date ${A.fmtDate(l.last_date)}</span>`) : "";
  return `<article class="lcard"><div class="meta">${esc(catName(l.category_id))}${l.org ? ` <span>· ${esc(l.org)}</span>` : ""}</div><h3>${esc(l.title)}</h3>${l.description ? `<p>${esc(l.description)}</p>` : ""}<div class="lfoot"><span class="dom">${esc(A.domain(href))} ${badge}</span>${href ? `<a class="btn btn-gold btn-sm" href="${esc(href)}" target="_blank" rel="noopener">${catName(l.category_id).toLowerCase().includes("hir") || /job|recruit|career|hiring/i.test(l.title) ? "Apply now" : "Open"} ↗</a>` : ""}</div></article>`;
}
const filterChips = (list, on, attr = "data-cat") => `<button class="fchip${!on ? " on" : ""}" ${attr}="">All</button>` + list.map(c => `<button class="fchip${on === c.id ? " on" : ""}" ${attr}="${esc(c.id)}">${esc(c.name)}</button>`).join("");
function adBlock(n) {
  const C = S.c, p = "ad" + n + "_";
  if (!C[p + "on"] || !(C[p + "title"] || A.safeImg(C[p + "image"]))) return "";
  const href = A.safeUrl(C[p + "link"]), img = A.safeImg(C[p + "image"]);
  const inner = img ? `<img src="${esc(img)}" alt="${esc(C[p + "title"] || "Advertisement")}" style="max-width:100%;max-height:220px;border-radius:6px">` : `<strong>${esc(C[p + "title"])}</strong><span>${esc(C[p + "text"] || "")}</span>`;
  return `<a class="ad live" href="${esc(href || "#")}"${href ? ' target="_blank" rel="noopener sponsored"' : ""}><small>ADVERTISEMENT</small>${inner}</a>`;
}
const QICON = {
  news:'<svg viewBox="0 0 40 40" fill="none" stroke="#13294a" stroke-width="2.5"><rect x="5" y="7" width="30" height="26" rx="3" fill="#e9eff7"/><path d="M11 15h18M11 21h18M11 27h10"/></svg>',
  bank:'<svg viewBox="0 0 40 40" fill="none" stroke="#1e765b" stroke-width="2.5"><path d="M6 15 20 6l14 9z" fill="#e6f4ed"/><path d="M9 17v13M16 17v13M24 17v13M31 17v13M5 33h30"/></svg>',
  card:'<svg viewBox="0 0 40 40" fill="none" stroke="#8a6420" stroke-width="2.5"><rect x="5" y="10" width="30" height="21" rx="3" fill="#fbf3e2"/><path d="M5 16h30M10 25h8"/></svg>',
  play:'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#efeaf8" stroke="#654d8d" stroke-width="2.5"/><path d="M16 13l11 7-11 7z" fill="#654d8d"/></svg>',
  jobs:'<svg viewBox="0 0 40 40" fill="none" stroke="#8a4b16" stroke-width="2.5"><rect x="5" y="13" width="30" height="20" rx="3" fill="#fbeee2"/><path d="M15 13V9h10v4M5 21h30"/></svg>',
  globe:'<svg viewBox="0 0 40 40" fill="none" stroke="#1565c0" stroke-width="2.5"><circle cx="20" cy="20" r="14" fill="#e6f0fb"/><ellipse cx="20" cy="20" rx="6" ry="14"/><path d="M6 20h28"/></svg>',
  info:'<svg viewBox="0 0 40 40" fill="none" stroke="#1565c0" stroke-width="2.5"><circle cx="20" cy="20" r="14" fill="#e6f0fb"/><path d="M20 18v9M20 13v.5"/></svg>',
  phone:'<svg viewBox="0 0 40 40" fill="none" stroke="#1f9d55" stroke-width="2.5"><rect x="12" y="5" width="16" height="30" rx="3" fill="#e6f6ee"/><path d="M18 30h4"/></svg>',
  business:'<svg viewBox="0 0 40 40" fill="none" stroke="#0b3d91" stroke-width="2.5"><path d="M6 32h28" /><rect x="9" y="22" width="5" height="10" fill="#e6f0fb"/><rect x="18" y="16" width="5" height="16" fill="#e6f0fb"/><rect x="27" y="9" width="5" height="23" fill="#e6f0fb"/></svg>'
};
const phero = (crumb, title, sub) => `<section class="phero"><div class="wrap"><div class="crumbs"><a href="index.html">Home</a> › ${esc(crumb)}</div><h1>${esc(title)}</h1>${sub ? `<p>${esc(sub)}</p>` : ""}</div></section>`;

function shareBar(title, url) {
  const u = encodeURIComponent(url), t = encodeURIComponent(title);
  return `<div class="sharebar"><a class="wa" href="https://wa.me/?text=${t}%20${u}" target="_blank" rel="noopener">WhatsApp</a><a href="https://www.facebook.com/sharer/sharer.php?u=${u}" target="_blank" rel="noopener">Facebook</a><a href="https://twitter.com/intent/tweet?text=${t}&url=${u}" target="_blank" rel="noopener">X</a><a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a><a href="https://t.me/share/url?url=${u}&text=${t}" target="_blank" rel="noopener">Telegram</a><button type="button" data-copy="${esc(url)}">Copy link</button></div>`;
}
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-copy]"); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); A.toast("Link copied"); } catch { A.toast("Copy this link: " + b.dataset.copy); }
});
async function subscribe(form, statusEl) {
  const email = form.elements.email.value.trim().toLowerCase();
  if (form.elements.website?.value) return; // honeypot
  try { await DB.insert("subscribers", {email, created_at: A.nowISO()}); }
  catch (err) { if (!/duplicate|unique/i.test(err.message)) { statusEl.className = "status err"; statusEl.textContent = "Could not subscribe right now. Please try again."; return; } }
  form.reset(); statusEl.className = "status"; statusEl.textContent = "You're subscribed! New posts and updates will reach your inbox.";
}
const HP = `<input class="sr" tabindex="-1" autocomplete="off" name="website" aria-hidden="true">`; // spam trap

/* ================= HOME ================= */
async function home() {
  await cats();
  const C = S.c;
  const [news, arts, vids, links, forms, cc] = await Promise.all([published("news"), published("article"), DB.list("videos", {eq:{published:true}, order:"date", desc:true}), DB.list("links", {eq:{published:true}, order:"created_at", desc:true}), DB.list("forms", {eq:{active:true}, order:"sort"}), commentCounts()]);
  const lead = news.find(p => p.featured) || news[0];
  const rest = news.filter(p => p !== lead).slice(0, Math.max(0, (+C.news_count || 4) - 1));
  const jcat = CATS.find(c => c.id === C.jobs_cat);
  const jobLinks = (jcat ? links.filter(l => l.category_id === jcat.id) : links).slice(0, +C.jobs_count || 4);
  const heroImg = A.safeImg(C.hero_image);
  const sh = (k, h, link, label) => `<div class="sh"><div>${k ? `<div class="kicker">${esc(k)}</div>` : ""}<h2>${esc(h)}</h2></div><a class="tlink" href="${link}">${label} →</a></div>`;
  app.innerHTML = `
  <section class="hero"><div class="wrap hero-grid">
    <div>${C.hero_kicker ? `<div class="kicker">${esc(C.hero_kicker)}</div>` : ""}
      <h1>${esc(C.hero_title1)}${C.hero_title2 ? `<br><span>${esc(C.hero_title2)}</span>` : ""}</h1>
      ${C.hero_text ? `<p class="lead">${esc(C.hero_text)}</p>` : ""}
      <form class="search" id="searchForm" role="search"><label class="sr" for="q">Search the website</label><input id="q" type="search" placeholder="${esc(C.search_placeholder)}" autocomplete="off"><button class="btn btn-gold" type="submit">Search</button></form>
      <div class="chips">${(C.chips || []).filter(c => c.text).map(c => `<button class="chip" type="button" data-q="${esc(c.text)}">${esc(c.text)}</button>`).join("")}</div>
    </div>
    <div class="hero-art${heroImg ? " has-img" : ""}" aria-hidden="true">${heroImg ? `<img src="${esc(heroImg)}" alt="" style="width:100%;height:100%;object-fit:contain">` : HERO_SVG}</div>
  </div></section>
  <section class="band hide" id="results" aria-live="polite"><div class="wrap"><div class="sh"><div><div class="kicker">Search</div><h2 id="resTitle">Results</h2></div><button class="btn btn-line" id="resClose">Clear search</button></div><div id="resBody"></div></div></section>
  <section class="band"><div class="wrap">
    ${C.show_quick && (C.quick || []).length ? `<div class="grid4" style="margin-bottom:28px">${C.quick.map(q => `<a class="qcard" href="${esc(q.link || "#")}">${QICON[q.icon] || QICON.news}<strong>${esc(q.title)}</strong><span>${esc(q.text)}</span>${q.button ? `<em>${esc(q.button)} →</em>` : ""}</a>`).join("")}</div>` : ""}
    ${adBlock(1)}
    ${C.show_news ? `${sh(C.news_kicker, C.news_heading, "news.html", "All news")}
    ${lead ? postCard(lead, cc, "lead-story") : `<p class="empty">No news yet.</p>`}
    <div class="grid3">${rest.map(p => postCard(p, cc)).join("")}</div>` : ""}
  </div></section>
  ${C.show_articles ? `<section class="band soft"><div class="wrap">${sh(C.articles_kicker, C.articles_heading, "articles.html", "All articles")}
    <div class="grid3">${arts.slice(0, +C.articles_count || 3).map(p => postCard(p, cc)).join("") || `<p class="empty">No articles yet.</p>`}</div></div></section>` : ""}
  ${C.show_finance && forms.length ? `<section class="band"><div class="wrap">${sh(C.finance_kicker, C.finance_heading, "finance.html", "Finance section")}
    <div class="fin-opts">${forms.slice(0, 3).map((f, i) => `<a class="fopt" style="text-decoration:none" href="finance.html#${esc(f.key)}"><span class="n">0${i + 1}</span><h3>${esc(f.question || f.title)}</h3><p>${esc(f.description)}</p><span class="btn btn-gold btn-sm">${esc(f.button || "Apply")} →</span></a>`).join("")}</div></div></section>` : ""}
  ${C.show_videos ? `<section class="band soft"><div class="wrap">${sh(C.videos_kicker, C.videos_heading, "media.html", "All videos")}
    <div class="grid3">${vids.slice(0, +C.videos_count || 3).map(videoCard).join("") || `<p class="empty">No videos yet.</p>`}</div></div></section>` : ""}
  ${C.show_jobs ? `<section class="band"><div class="wrap"><div class="sh"><div>${C.jobs_kicker ? `<div class="kicker">${esc(C.jobs_kicker)}</div>` : ""}<h2>${esc(C.jobs_heading || jcat?.name || "Important links")}</h2>${C.jobs_text ? `<p>${esc(C.jobs_text)}</p>` : ""}</div><a class="tlink" href="links.html${jcat ? "#" + esc(jcat.id) : ""}">See all →</a></div>
    <div class="grid4">${jobLinks.map(linkCard).join("") || `<p class="empty">No links yet.</p>`}</div></div></section>` : ""}
  ${adBlock(2) ? `<div class="wrap">${adBlock(2)}</div>` : ""}
  ${C.show_contact ? contactStrip() : ""}`;
  // search
  const run = async q => {
    q = q.trim(); if (!q) return;
    const t = q.toLowerCase().split(/[^a-z0-9₹]+/).filter(w => w.length > 1 && !["the","and","for","how","what","is","to","of","in","me","my"].includes(w));
    const SYN = {loan:["emi","lender","finance"],job:["hiring","recruit","career","vacanc"],jobs:["hiring","recruit","career"],hirings:["job","recruit","career"],hiring:["job","recruit"],scholarship:["education","student"],card:["credit"],fraud:["scam","cyber","otp"],tax:["income","itr"],news:["national","world"]};
    const all = [...new Set(t.flatMap(w => [w, ...(SYN[w] || [])]))];
    const sc = (txt, w = 1) => all.reduce((n, x) => n + (String(txt || "").toLowerCase().includes(x) ? w : 0), 0);
    const P = [...news, ...arts].map(p => ({p, s: sc(p.title, 5) + sc(p.description, 3) + sc(p.body) + sc(catName(p.category_id), 2)})).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 8);
    const V = vids.map(v => ({v, s: sc(v.title, 3) + sc(v.description)})).filter(x => x.s).slice(0, 4);
    const L = links.map(l => ({l, s: sc(l.title, 3) + sc(l.description) + sc(l.org) + sc(catName(l.category_id), 2)})).filter(x => x.s).sort((a, b) => b.s - a.s).slice(0, 6);
    const F = forms.map(f => ({f, s: sc(f.title + " " + f.question + " " + f.description + " " + f.fields.map(x => x.label + " " + x.options).join(" "))})).filter(x => x.s).slice(0, 3);
    const n = P.length + V.length + L.length + F.length;
    let h = "";
    if (A.CFG.AI_SEARCH_ENDPOINT) h += `<div class="note" id="aiBox" style="margin-bottom:16px">Thinking…</div>`;
    if (P.length) h += `<h3 class="kicker">News &amp; articles</h3>` + P.map(({p}) => `<a class="res-item" href="${A.postUrl(p)}"><small>${esc(catName(p.category_id))} · ${A.fmtDate(p.date)}</small><strong>${esc(p.title)}</strong></a>`).join("");
    if (F.length) h += `<h3 class="kicker" style="margin-top:18px">Apply</h3>` + F.map(({f}) => `<a class="res-item" href="finance.html#${esc(f.key)}"><strong>${esc(f.question || f.title)}</strong><small>${esc(f.description)}</small></a>`).join("");
    if (L.length) h += `<h3 class="kicker" style="margin-top:18px">Links</h3>` + L.map(({l}) => `<a class="res-item" href="${esc(A.safeUrl(l.url))}" target="_blank" rel="noopener"><small>${esc(catName(l.category_id))}</small><strong>${esc(l.title)} ↗</strong></a>`).join("");
    if (V.length) h += `<h3 class="kicker" style="margin-top:18px">Videos</h3>` + V.map(({v}) => `<a class="res-item" href="${esc(A.safeUrl(v.youtube_url) || "media.html")}" target="_blank" rel="noopener"><strong>${esc(v.title)}</strong><small>${esc(v.description)}</small></a>`).join("");
    if (!n) h += `<p class="empty">No match for “${esc(q)}”. Try loan, jobs, scholarship or news — or <a href="contact.html">ask us</a>.</p>`;
    $("#resTitle").textContent = `${n} result${n === 1 ? "" : "s"} for “${q}”`; $("#resBody").innerHTML = h;
    $("#results").classList.remove("hide"); $("#results").scrollIntoView({behavior:"smooth"});
    if (A.CFG.AI_SEARCH_ENDPOINT) { try { const r = await fetch(A.CFG.AI_SEARCH_ENDPOINT, {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({query:q})}); $("#aiBox").textContent = (await r.json()).answer || "No AI answer."; } catch { $("#aiBox").textContent = "AI answer unavailable — showing site results."; } }
  };
  $("#searchForm").addEventListener("submit", e => { e.preventDefault(); run($("#q").value); });
  $$("[data-q]").forEach(b => b.addEventListener("click", () => { $("#q").value = b.dataset.q; run(b.dataset.q); }));
  $("#resClose").addEventListener("click", () => { $("#results").classList.add("hide"); $("#q").value = ""; });
  bindContactStrip();
}
function contactStrip() {
  const soc = A.socialList(S), C = S.c;
  return `<section class="band contact"><div class="wrap contact-grid"><div>${C.contact_kicker ? `<div class="kicker" style="color:var(--gold)">${esc(C.contact_kicker)}</div>` : ""}<h2>${esc(C.contact_heading1)}${C.contact_heading2 ? `<br><span>${esc(C.contact_heading2)}</span>` : ""}</h2>${C.contact_text ? `<p class="lead">${esc(C.contact_text)}</p>` : ""}<div class="soc">${soc.slice(0, 4).map(socBtn).join("")}</div><p style="margin-top:18px"><a class="btn btn-gold" href="contact.html">Send us a message →</a></p></div>
  <div class="cform"><h3>${esc(C.subscribe_heading)}</h3><p class="muted">${esc(C.subscribe_text)}</p><form id="subForm" class="inline-form">${HP}<input name="email" type="email" required placeholder="you@example.com" aria-label="Email address"><button class="btn btn-gold" type="submit">Subscribe</button></form><p class="status" id="subStatus" aria-live="polite"></p></div></div></section>`;
}
const socBtn = x => `<a href="${esc(x.href)}" target="_blank" rel="noopener"><span class="ico" style="background:${x.c}">${x.i}</span><span><small>${x.k === "whatsapp" ? "Chat with us" : "Follow us"}</small><strong>${x.n}</strong></span></a>`;
function bindContactStrip() { const f = $("#subForm"); if (f) f.addEventListener("submit", e => { e.preventDefault(); subscribe(f, $("#subStatus")); }); }

/* ================= NEWS + ARTICLES LISTS ================= */
async function listing(type) {
  await cats();
  const all = await published(type), cc = await commentCounts();
  const top = CATS.filter(c => c.kind === type && !c.parent_id);
  const isNews = type === "news";
  app.innerHTML = phero(isNews ? "News" : "Articles", isNews ? S.c.news_title : S.c.articles_title, isNews ? S.c.news_sub : S.c.articles_sub) +
  `<section class="band"><div class="wrap">
    <div class="toolbar"><div class="filters" id="cf" style="margin:0"></div><label class="sr" for="fq">Search</label><input id="fq" type="search" placeholder="Search ${isNews ? "news" : "articles"}…"></div>
    <div class="filters subfilters" id="sf"></div>
    <div id="lead"></div><div class="grid3" id="grid"></div>
    <p style="text-align:center;margin-top:26px"><button class="btn btn-line hide" id="more">Load more</button></p>
    ${adBlock(isNews ? 2 : 1)}
  </div></section>`;
  const st = {cat:"", sub:"", q:"", n:12};
  const h = decodeURIComponent(location.hash.slice(1));
  if (h) { const c = CATS.find(x => x.id === h); if (c) { if (c.parent_id) { st.cat = c.parent_id; st.sub = c.id; } else st.cat = c.id; } }
  const draw = () => {
    $("#cf").innerHTML = filterChips(top, st.cat);
    const subs = CATS.filter(c => c.parent_id && c.parent_id === st.cat);
    $("#sf").innerHTML = subs.length ? filterChips(subs, st.sub, "data-sub") : ""; $("#sf").classList.toggle("hide", !subs.length);
    const q = st.q.toLowerCase();
    let list = all.filter(p => (!st.cat || p.category_id === st.cat) && (!st.sub || p.subcategory_id === st.sub) && (!q || (p.title + " " + p.description + " " + p.body).toLowerCase().includes(q)));
    const showLead = isNews && !st.q && list.length > 3;
    const lead = showLead ? (list.find(p => p.featured) || list[0]) : null;
    if (lead) list = list.filter(p => p !== lead);
    $("#lead").innerHTML = lead ? postCard(lead, cc, "lead-story") : "";
    $("#grid").innerHTML = list.slice(0, st.n).map(p => postCard(p, cc)).join("") || `<p class="empty" style="grid-column:1/-1">Nothing here yet${st.q ? ` for “${esc(st.q)}”` : ""}.</p>`;
    $("#more").classList.toggle("hide", list.length <= st.n);
  };
  $("#cf").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (!b) return; st.cat = b.dataset.cat; st.sub = ""; st.n = 12; history.replaceState(null, "", st.cat ? "#" + st.cat : location.pathname); draw(); });
  $("#sf").addEventListener("click", e => { const b = e.target.closest("[data-sub]"); if (!b) return; st.sub = b.dataset.sub; st.n = 12; history.replaceState(null, "", "#" + (st.sub || st.cat)); draw(); });
  $("#fq").addEventListener("input", A.debounce(e => { st.q = e.target.value.trim(); draw(); }, 200));
  $("#more").addEventListener("click", () => { st.n += 12; draw(); });
  draw();
}

/* ================= SINGLE POST ================= */
async function post() {
  await cats();
  const id = decodeURIComponent(location.hash.slice(1)) || new URLSearchParams(location.search).get("id");
  const p = id ? await DB.get("posts", id) : null;
  if (!p || !p.published) { app.innerHTML = phero("Not found", "This post isn't available", "It may have been moved or removed.") + `<section class="band"><div class="wrap"><a class="btn btn-gold" href="news.html">Go to latest news</a></div></section>`; return; }
  document.title = `${p.title} | ${S.site_name}`;
  const md = document.querySelector('meta[name=description]'); if (md) md.content = p.description;
  try { if (!sessionStorage.getItem("v_" + p.id)) { sessionStorage.setItem("v_" + p.id, "1"); DB.rpc("bump_views", {p_id: p.id}).catch(() => {}); p.views = (p.views || 0) + 1; } } catch {}
  const listPage = p.type === "news" ? "news.html" : "articles.html";
  const commentsOn = S.comments_enabled !== false && p.comments_enabled !== false;
  const url = location.href.split("#")[0].split("?")[0] + "#" + encodeURIComponent(p.id);
  const links = (p.links || []).filter(l => A.safeUrl(l.url));
  if (A.safeUrl(p.source_link)) links.unshift({label: "Source / original link", url: p.source_link});
  const related = (await published(p.type)).filter(x => x.id !== p.id && x.category_id === p.category_id).slice(0, 3);
  const soc = A.socialList(S);
  const ld = document.createElement("script"); ld.type = "application/ld+json";
  ld.textContent = JSON.stringify({"@context":"https://schema.org", "@type": p.type === "news" ? "NewsArticle" : "Article", headline:p.title, description:p.description, datePublished:p.date, dateModified:p.updated_at || p.date, image: A.safeUrl(p.image) ? [A.safeUrl(p.image)] : undefined, publisher:{"@type":"Organization", name:S.site_name}}).replace(/</g, "\\u003c");
  document.head.appendChild(ld);
  app.innerHTML = `<article>
  <header class="narrow post-head">
    <div class="crumbs" style="color:var(--muted)"><a href="index.html">Home</a> › <a href="${listPage}">${p.type === "news" ? "News" : "Articles"}</a>${p.category_id ? ` › <a href="${listPage}#${esc(p.category_id)}">${esc(catName(p.category_id))}</a>` : ""}${p.subcategory_id ? ` › <a href="${listPage}#${esc(p.subcategory_id)}">${esc(catName(p.subcategory_id))}</a>` : ""}</div>
    <h1>${esc(p.title)}</h1>
    <p class="lead">${esc(p.description)}</p>
    <div class="post-meta"><span>${A.fmtDate(p.date)}</span><span>${A.readTime(p.body)} min read</span><span>${(p.views || 0).toLocaleString("en-IN")} views</span>${commentsOn ? `<a href="#comments" id="ccLink">Comments</a>` : ""}</div>
  </header>
  <div class="narrow"><div class="post-img">${A.ICON[p.type] || A.ICON.news}${A.imgTag(A.safeImg(p.image), p.title)}</div>
    <div class="prose">${A.fmtBody(p.body)}</div>
    ${links.length ? `<div class="box"><h3>Useful links</h3><ul class="rlinks">${links.map(l => `<li><a href="${esc(A.safeUrl(l.url))}" target="_blank" rel="noopener"><span>${esc(l.label || A.domain(l.url))}</span><span class="muted">${esc(A.domain(A.safeUrl(l.url)))} ↗</span></a></li>`).join("")}</ul></div>` : ""}
    <div class="box"><h3>Share this ${p.type === "news" ? "story" : "article"}</h3>${shareBar(p.title, url)}</div>
    <div class="box follow"><div><h3>Follow ${esc(S.site_name)}</h3>${soc.length ? `<div class="sharebar">${soc.map(x => `<a href="${esc(x.href)}" target="_blank" rel="noopener">${x.n}</a>`).join("")}</div>` : `<p class="muted small">Follow links appear here once added.</p>`}</div>
      <div><h3 style="font-size:16px">Get new posts by email</h3><form class="inline-form" id="subForm">${HP}<input name="email" type="email" required placeholder="you@example.com" aria-label="Email address"><button class="btn btn-gold" type="submit">Follow</button></form><p class="status" id="subStatus"></p></div></div>
    <section class="box comments" id="comments">${commentsOn ? `<h3 id="cTitle">Comments</h3><div id="cList"></div>
      <form id="cForm" style="margin-top:16px">${HP}<div class="row2"><label>Name<input name="name" required maxlength="60"></label><label>Email (not shown)<input name="email" type="email" maxlength="120"></label></div><label>Comment<textarea name="text" rows="3" required maxlength="1000"></textarea></label><button class="btn btn-gold" type="submit">Post comment</button><p class="status" id="cStatus" aria-live="polite"></p></form>` : `<h3>Comments</h3><p class="muted" style="margin:0">Comments are turned off for this post.</p>`}</section>
  </div></article>
  ${related.length ? `<section class="band soft"><div class="wrap"><div class="sh"><h2>Related</h2><a class="tlink" href="${listPage}">More →</a></div><div class="grid3">${related.map(r => postCard(r, CCOUNT || {})).join("")}</div></div></section>` : ""}`;
  bindContactStrip();
  if (!commentsOn) return;
  const drawC = async () => {
    const cs = (await DB.list("comments", {eq:{post_id:p.id, approved:true}, order:"created_at"}).catch(() => []));
    $("#cTitle").textContent = `Comments (${cs.length})`; if ($("#ccLink")) $("#ccLink").textContent = `${cs.length} comments`;
    $("#cList").innerHTML = cs.map(c => `<div class="c"><span class="avatar">${esc((c.name || "?").trim()[0]?.toUpperCase() || "?")}</span><b>${esc(c.name)}</b><time>${A.timeAgo(c.created_at)}</time><p>${esc(c.text)}</p></div>`).join("") || `<p class="muted" style="margin:0">Be the first to comment.</p>`;
  };
  drawC();
  $("#cForm").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target; if (f.elements.website.value) return;
    const need = !!S.comments_need_approval;
    try {
      await DB.insert("comments", {post_id:p.id, post_title:p.title, name:f.elements.name.value.trim(), email:f.elements.email.value.trim(), text:f.elements.text.value.trim(), approved:!need, created_at:A.nowISO()});
      f.reset(); $("#cStatus").className = "status"; $("#cStatus").textContent = need ? "Thanks! Your comment will appear after review." : "Comment posted."; if (!need) drawC();
    } catch { $("#cStatus").className = "status err"; $("#cStatus").textContent = "Couldn't post your comment. Please try again."; }
  });
}

/* ================= FINANCE + DYNAMIC FORMS ================= */
const VD = [[0,1,2,3,4,5,6,7,8,9],[1,2,3,4,0,6,7,8,9,5],[2,3,4,0,1,7,8,9,5,6],[3,4,0,1,2,8,9,5,6,7],[4,0,1,2,3,9,5,6,7,8],[5,9,8,7,6,0,4,3,2,1],[6,5,9,8,7,1,0,4,3,2],[7,6,5,9,8,2,1,0,4,3],[8,7,6,5,9,3,2,1,0,4],[9,8,7,6,5,4,3,2,1,0]];
const VP = [[0,1,2,3,4,5,6,7,8,9],[1,5,7,6,2,8,3,0,9,4],[5,8,0,3,7,9,6,1,4,2],[8,9,1,6,0,4,3,5,2,7],[9,4,5,3,1,2,6,8,7,0],[4,2,8,6,5,7,3,9,0,1],[2,7,9,3,8,0,6,4,1,5],[7,0,4,6,9,1,3,2,5,8]];
const verhoeff = s => { let c = 0; [...s].reverse().forEach((d, i) => { c = VD[c][VP[i % 8][+d]]; }); return c === 0; };
const VALID = {
  tel: v => /^(\+?91)?[6-9]\d{9}$/.test(v.replace(/[\s-]/g, "")) || "Enter a valid 10-digit mobile number.",
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || "Enter a valid email address.",
  pan: v => /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(v.toUpperCase()) || "PAN should look like ABCDE1234F.",
  aadhaar4: v => /^\d{4}$/.test(v) || "Enter the last 4 digits.",
  aadhaar: v => { const d = v.replace(/\s/g, ""); return (/^[2-9]\d{11}$/.test(d) && verhoeff(d)) || "Enter a valid 12-digit Aadhaar number."; },
  amount: v => (+v.replace(/[,₹\s]/g, "") > 0) || "Enter an amount in rupees.",
  number: v => !isNaN(+v) || "Enter a number."
};
function fieldHTML(f) {
  const id = "f_" + f.id, req = f.required ? " required" : "", star = f.required ? ' <span class="req" aria-hidden="true">*</span>' : "";
  const ph = f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : "";
  const opts = String(f.options || "").split(",").map(s => s.trim()).filter(Boolean);
  const help = f.help ? `<span class="help">${esc(f.help)}</span>` : "";
  const wide = f.type === "textarea" ? " full" : "";
  let ctl;
  switch (f.type) {
    case "textarea": ctl = `<textarea id="${id}" name="${esc(f.id)}" rows="3"${req}${ph}></textarea>`; break;
    case "select": ctl = `<select id="${id}" name="${esc(f.id)}"${req}><option value="">Select…</option>${opts.map(o => `<option>${esc(o)}</option>`).join("")}</select>`; break;
    case "radio": return `<fieldset class="full" style="border:0;padding:0;margin:0 0 14px"><legend style="font-size:14px;font-weight:600;margin-bottom:6px">${esc(f.label)}${star}</legend>${opts.map((o, i) => `<label class="check" style="margin-bottom:6px"><input type="radio" name="${esc(f.id)}" value="${esc(o)}"${req && !i ? " required" : ""}> ${esc(o)}</label>`).join("")}${help}</fieldset>`;
    case "checkbox": return `<label class="check full"><input type="checkbox" id="${id}" name="${esc(f.id)}" value="Yes"${req}> ${esc(f.label)}${star}</label>`;
    case "tel": ctl = `<input id="${id}" name="${esc(f.id)}" type="tel" inputmode="tel" autocomplete="tel"${req}${ph || ' placeholder="10-digit mobile"'}>`; break;
    case "email": ctl = `<input id="${id}" name="${esc(f.id)}" type="email" autocomplete="email"${req}${ph}>`; break;
    case "pan": ctl = `<input id="${id}" name="${esc(f.id)}" maxlength="10" autocapitalize="characters" style="text-transform:uppercase"${req}${ph || ' placeholder="ABCDE1234F"'}>`; break;
    case "aadhaar4": ctl = `<input id="${id}" name="${esc(f.id)}" inputmode="numeric" maxlength="4"${req}${ph || ' placeholder="Last 4 digits"'}>`; break;
    case "aadhaar": ctl = `<input id="${id}" name="${esc(f.id)}" inputmode="numeric" maxlength="14" autocomplete="off"${req}${ph || ' placeholder="12-digit Aadhaar"'}>`; break;
    case "amount": case "number": ctl = `<input id="${id}" name="${esc(f.id)}" inputmode="numeric"${req}${ph}>`; break;
    case "date": ctl = `<input id="${id}" name="${esc(f.id)}" type="date"${req}>`; break;
    default: ctl = `<input id="${id}" name="${esc(f.id)}"${/name/i.test(f.label) ? ' autocomplete="name"' : ""}${req}${ph}>`;
  }
  return `<label class="${wide.trim()}" for="${id}">${esc(f.label)}${star}${ctl}${help}<span class="ferr" id="${id}_e" hidden></span></label>`;
}
function mountForm(box, form) {
  let leadId = A.uid(), sent = false;
  box.innerHTML = `<div class="kicker">Application form</div><h2>${esc(form.title)}</h2><p class="muted">${esc(form.description)}</p>
  ${form.save_partial ? `<p class="savenote"><span class="dot"></span>Your details are saved as you type, so our team can help you finish your application.</p>` : ""}
  <form novalidate id="leadForm">${HP}<div class="fgrid-form">${form.fields.map(fieldHTML).join("")}</div>
  <label class="check"><input type="checkbox" name="__consent" required> ${esc(S.consent_text)}</label>
  <p class="small muted">Never share OTPs, PINs, passwords or full card numbers with anyone.</p>
  <button class="btn btn-gold" type="submit">Submit application →</button><p class="status" id="leadStatus" aria-live="polite"></p></form>`;
  const f = $("#leadForm", box);
  const collect = () => { const d = {}; form.fields.forEach(x => { const els = f.elements[x.id]; if (!els) return; let v = els instanceof RadioNodeList ? els.value : els.type === "checkbox" ? (els.checked ? "Yes" : "") : els.value.trim(); if (x.type === "pan") v = v.toUpperCase(); d[x.label] = v; }); return d; };
  const contactable = d => form.fields.some(x => (x.type === "tel" || x.type === "email") && d[x.label]);
  const save = (submitted) => DB.rpc("save_lead", {p_id:leadId, p_form_key:form.key, p_form_title:form.title, p_data:collect(), p_submitted:submitted});
  const autosave = A.debounce(() => { if (sent || !form.save_partial) return; const d = collect(); if (contactable(d)) save(false).catch(() => {}); }, 1500);
  f.addEventListener("input", autosave);
  f.addEventListener("submit", async e => {
    e.preventDefault(); if (f.elements.website.value) return;
    let first = null;
    form.fields.forEach(x => {
      const el = f.elements[x.id]; if (!el || el instanceof RadioNodeList) return;
      const v = el.type === "checkbox" ? (el.checked ? "Yes" : "") : el.value.trim();
      let msg = "";
      if (x.required && !v) msg = "This field is required.";
      else if (v && VALID[x.type]) { const r = VALID[x.type](v); if (r !== true) msg = r; }
      const er = $("#f_" + x.id + "_e", f); if (er) { er.textContent = msg; er.hidden = !msg; }
      el.setAttribute("aria-invalid", msg ? "true" : "false");
      if (msg && !first) first = el;
    });
    if (!f.elements.__consent.checked && !first) { first = f.elements.__consent; A.toast("Please tick the consent box."); }
    if (first) { first.focus(); return; }
    const btn = f.querySelector("[type=submit]"); btn.disabled = true; btn.textContent = "Submitting…";
    try {
      await save(true); sent = true;
      box.innerHTML = `<div style="text-align:center;padding:20px 0"><div class="kicker">Application received</div><h2>Thank you! We'll be in touch soon.</h2><p class="muted">Our team will contact you on the details you shared. Your reference: <strong>${esc(leadId.slice(0, 8).toUpperCase())}</strong></p><p><a class="btn btn-line" href="index.html">Back to home</a></p></div>`;
    } catch { btn.disabled = false; btn.textContent = "Submit application →"; $("#leadStatus").className = "status err"; $("#leadStatus").textContent = "Something went wrong. Please try again or contact us directly."; }
  });
}
async function finance() {
  const forms = await DB.list("forms", {eq:{active:true}, order:"sort"});
  app.innerHTML = phero("Finance", S.c.finance_title, S.c.finance_sub) +
  `<section class="band"><div class="wrap">
    <div class="fin-opts" id="opts">${forms.map((f, i) => `<button class="fopt" data-form="${esc(f.key)}"><span class="n">0${i + 1}</span><h3>${esc(f.question || f.title)}</h3><p>${esc(f.description)}</p><span class="btn btn-gold btn-sm">${esc(f.button || "Apply")} →</span></button>`).join("") || `<p class="empty">Applications are closed right now.</p>`}</div>
    <div class="applybox hide" id="applyBox"></div>
    <div class="note" style="margin-top:22px"><strong>Please note:</strong> ${esc(S.finance_note)}</div>
  </div></section>
  <div id="offers"></div>
  <section class="band soft${S.c.show_calc ? "" : " hide"}"><div class="wrap"><div class="sh"><div><div class="kicker">Plan before you apply</div><h2>Calculators</h2></div></div><div class="calc">
    <div class="panel"><h3>EMI calculator</h3><p class="muted small">Estimate your monthly instalment.</p>
      <div class="row3"><label>Loan amount (₹)<input id="emiP" type="number" min="1000" step="1000" value="${esc(+S.c.emi_amount || 500000)}"></label><label>Interest (% p.a.)<input id="emiR" type="number" min="0" step="0.1" value="${esc(+S.c.emi_rate || 10.5)}"></label><label>Tenure (years)<input id="emiN" type="number" min="1" max="30" value="${esc(+S.c.emi_years || 5)}"></label></div>
      <div class="out"><div><small>Monthly EMI</small><strong id="emiOut">—</strong></div><div><small>Total interest</small><strong id="emiInt">—</strong></div><div><small>Total payable</small><strong id="emiTot">—</strong></div></div></div>
    <div class="panel"><h3>Eligibility check</h3><p class="muted small">Indicative only — lenders also check credit score and documents.</p>
      <div class="row3"><label>Monthly income (₹)<input id="elInc" type="number" min="0" step="1000" value="50000"></label><label>Existing EMIs (₹)<input id="elEmi" type="number" min="0" step="500" value="5000"></label><label>Credit score<select id="elScore"><option value="750">750+</option><option value="700">700–749</option><option value="650">650–699</option><option value="600">Below 650</option></select></label></div>
      <div class="out"><div><small>Affordable EMI</small><strong id="elAff">—</strong></div><div><small>Indicative loan</small><strong id="elLoan">—</strong></div><div><small>Outlook</small><strong id="elOut">—</strong></div></div>
      <p class="muted small" style="margin:12px 0 0">Assumes up to 50% of income for all EMIs, 10.5% p.a. over 5 years.</p></div>
  </div></div></section>`;
  if (S.c.offers_cat) { await cats(); const offers = (await DB.list("links", {eq:{published:true}, order:"created_at", desc:true})).filter(l => l.category_id === S.c.offers_cat); if (offers.length) $("#offers").outerHTML = `<section class="band"><div class="wrap"><div class="sh"><h2>${esc(S.c.offers_heading)}</h2></div><div class="grid3">${offers.map(linkCard).join("")}</div></div></section>`; }
  const open = (key, scroll) => {
    const form = forms.find(f => f.key === key); if (!form) return;
    $$("#opts .fopt").forEach(b => b.classList.toggle("on", b.dataset.form === key));
    const box = $("#applyBox"); box.classList.remove("hide"); mountForm(box, form);
    history.replaceState(null, "", "#" + key);
    if (scroll) box.scrollIntoView({behavior:"smooth", block:"start"});
  };
  $("#opts").addEventListener("click", e => { const b = e.target.closest("[data-form]"); if (b) open(b.dataset.form, true); });
  const h = location.hash.slice(1); if (h) open(h, true);
  window.addEventListener("hashchange", () => open(location.hash.slice(1), true));
  const emi = (P, r, n) => { const m = r / 1200, k = n * 12; return m === 0 ? P / k : P * m * (1 + m) ** k / ((1 + m) ** k - 1); };
  const calc = () => { const P = +$("#emiP").value, r = +$("#emiR").value, n = +$("#emiN").value; if (!(P > 0 && r >= 0 && n > 0)) return; const e = emi(P, r, n); $("#emiOut").textContent = A.inr(e); $("#emiInt").textContent = A.inr(e * n * 12 - P); $("#emiTot").textContent = A.inr(e * n * 12); };
  const elig = () => { const inc = +$("#elInc").value, ex = +$("#elEmi").value || 0, sc = +$("#elScore").value, aff = Math.max(0, inc * .5 - ex); $("#elAff").textContent = inc > 0 ? A.inr(aff) : "—"; $("#elLoan").textContent = inc > 0 ? A.inr(aff / emi(100000, 10.5, 5) * 100000) : "—"; $("#elOut").textContent = !(inc > 0) ? "—" : aff <= 0 ? "Low" : sc >= 750 ? "Strong" : sc >= 700 ? "Good" : sc >= 650 ? "Fair" : "Weak"; };
  ["#emiP","#emiR","#emiN"].forEach(s => $(s).addEventListener("input", calc)); ["#elInc","#elEmi","#elScore"].forEach(s => $(s).addEventListener("input", elig)); calc(); elig();
}

/* ================= MEDIA ================= */
async function media() {
  await cats();
  const vids = await DB.list("videos", {eq:{published:true}, order:"date", desc:true});
  const vc = CATS.filter(c => c.kind === "video");
  const yt = A.safeUrl(S.youtube);
  app.innerHTML = phero("Media", S.c.media_title, S.c.media_sub) +
  `<section class="band"><div class="wrap"><div class="toolbar"><div class="filters" id="cf" style="margin:0"></div>${yt ? `<a class="btn btn-gold" href="${esc(yt)}" target="_blank" rel="noopener">Subscribe on YouTube ↗</a>` : ""}</div><div class="grid3" id="grid"></div></div></section>`;
  let cat = "";
  const draw = () => { $("#cf").innerHTML = vc.length ? filterChips(vc, cat) : ""; const l = vids.filter(v => !cat || v.category_id === cat); $("#grid").innerHTML = l.map(videoCard).join("") || `<p class="empty" style="grid-column:1/-1">No videos yet.</p>`; };
  $("#cf").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; draw(); } });
  draw();
}

/* ================= LINKS ================= */
async function links() {
  await cats();
  const all = await DB.list("links", {eq:{published:true}, order:"created_at", desc:true});
  const lc = CATS.filter(c => c.kind === "link").map(c => ({...c, name: `${c.name} (${all.filter(l => l.category_id === c.id).length})`}));
  app.innerHTML = phero("Links", S.c.links_title, S.c.links_sub) +
  `<section class="band"><div class="wrap"><div class="toolbar"><div class="filters" id="cf" style="margin:0"></div><label class="sr" for="fq">Search links</label><input id="fq" type="search" placeholder="Search links…"></div><div class="grid3" id="grid"></div></div></section>`;
  const h = decodeURIComponent(location.hash.slice(1));
  let cat = lc.some(c => c.id === h) ? h : "", q = "";
  const draw = () => {
    $("#cf").innerHTML = filterChips(lc, cat);
    const today = new Date().toISOString().slice(0, 10);
    const l = all.filter(x => (!cat || x.category_id === cat) && (!q || (x.title + " " + x.description + " " + x.org).toLowerCase().includes(q)))
      .sort((a, b) => ((a.last_date && a.last_date < today) - (b.last_date && b.last_date < today)));
    $("#grid").innerHTML = l.map(linkCard).join("") || `<p class="empty" style="grid-column:1/-1">No links here yet.</p>`;
  };
  $("#cf").addEventListener("click", e => { const b = e.target.closest("[data-cat]"); if (b) { cat = b.dataset.cat; history.replaceState(null, "", cat ? "#" + cat : location.pathname); draw(); } });
  $("#fq").addEventListener("input", A.debounce(e => { q = e.target.value.trim().toLowerCase(); draw(); }, 200));
  draw();
}

/* ================= CONTACT ================= */
async function contact() {
  const soc = A.socialList(S);
  const maps = S.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(S.address)}` : "";
  app.innerHTML = `<section class="band contact" style="padding-top:clamp(40px,6vw,72px)"><div class="wrap contact-grid">
    <div><div class="crumbs"><a href="index.html">Home</a> › Contact</div><h2>${esc(S.c.contact_title1)}${S.c.contact_title2 ? `<br><span>${esc(S.c.contact_title2)}</span>` : ""}</h2><p class="lead">${esc(S.c.contact_sub)}</p>
      <div class="soc">${soc.map(socBtn).join("") || `<p class="small" style="color:#9fb1c7">Social links will appear here once added.</p>`}</div>
      ${S.email ? `<div class="cd"><span class="ic">✉</span><div><small>Email</small><strong><a href="mailto:${esc(S.email)}">${esc(S.email)}</a></strong></div></div>` : ""}
      ${S.phone ? `<div class="cd"><span class="ic">☏</span><div><small>Phone</small><strong><a href="tel:${esc(S.phone.replace(/[^\d+]/g, ""))}">${esc(S.phone)}</a></strong></div></div>` : ""}
      <div class="cd" id="findus"><span class="ic">⌖</span><div><small>Find us</small><strong>${esc(S.address || "Online")}</strong>${maps && !/^online/i.test(S.address) ? `<a class="small" style="color:var(--gold)" href="${maps}" target="_blank" rel="noopener">Open in Google Maps ↗</a>` : ""}</div></div>
    </div>
    <form class="cform" id="msgForm" novalidate>${HP}<h3>${esc(S.c.contact_form_title)}</h3>
      <div class="row2"><label>Your name <span class="req">*</span><input name="name" required autocomplete="name"></label><label>Mobile number<input name="phone" type="tel" autocomplete="tel"></label></div>
      <div class="row2"><label>Email <span class="req">*</span><input name="email" type="email" required autocomplete="email"></label><label>Subject<select name="subject"><option>General enquiry</option><option>Loan / finance</option><option>Advertise with us</option><option>Feedback</option><option>News tip</option><option>Other</option></select></label></div>
      <label>Message <span class="req">*</span><textarea name="message" rows="5" required maxlength="3000"></textarea></label>
      <button class="btn btn-gold" type="submit">Send message →</button><p class="status" id="msgStatus" aria-live="polite"></p>
    </form></div></section>`;
  $("#msgForm").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, st = $("#msgStatus"); if (f.elements.website.value) return;
    if (!f.checkValidity()) { st.className = "status err"; st.textContent = "Please fill in your name, a valid email and your message."; f.reportValidity(); return; }
    const d = Object.fromEntries(new FormData(f)); delete d.website;
    try { await DB.insert("messages", {...d, read:false, created_at:A.nowISO()}); f.reset(); st.className = "status"; st.textContent = "Thank you! Your message has been sent. We'll reply soon."; }
    catch { st.className = "status err"; st.textContent = "Couldn't send right now. Please try WhatsApp or email."; }
  });
}

const HERO_SVG = `<svg viewBox="0 0 460 460"><defs><linearGradient id="tile" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#eef5fd"/></linearGradient>
<linearGradient id="hw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a1f"/><stop offset="1" stop-color="#e3360c"/></linearGradient>
<filter id="sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#1e4f8f" flood-opacity=".22"/></filter></defs>
<circle cx="230" cy="230" r="205" fill="none" stroke="#1565c0" stroke-opacity=".16"/><circle cx="230" cy="230" r="152" fill="none" stroke="#1565c0" stroke-opacity=".28" stroke-dasharray="4 8"/>
<g class="orbit"><circle cx="435" cy="230" r="6" fill="#ff8a00"/><circle cx="25" cy="230" r="4" fill="#1565c0" fill-opacity=".6"/></g>
<g stroke="#1565c0" stroke-opacity=".3" stroke-width="2"><line x1="230" y1="230" x2="230" y2="70"/><line x1="230" y1="230" x2="378" y2="150"/><line x1="230" y1="230" x2="378" y2="318"/><line x1="230" y1="230" x2="230" y2="392"/><line x1="230" y1="230" x2="82" y2="318"/><line x1="230" y1="230" x2="82" y2="150"/></g>
<circle cx="230" cy="230" r="92" fill="#fff" stroke="#1565c0" stroke-width="3" filter="url(#sh)"/>
<circle cx="230" cy="230" r="84" fill="none" stroke="url(#hw)" stroke-width="2" stroke-dasharray="3 5" opacity=".7"/>
<svg x="180" y="160" width="100" height="100" viewBox="0 0 64 64">${A.globeSVG(64, "hg").replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "")}</svg>
<text x="230" y="283" text-anchor="middle" font-family="Manrope,Arial,sans-serif" font-weight="800" font-size="25" textLength="134" lengthAdjust="spacingAndGlyphs"><tspan fill="#0b3d91">ONE</tspan><tspan fill="url(#hw)">VERSE</tspan></text>
<g filter="url(#sh)"><rect x="196" y="36" width="68" height="68" rx="14" fill="url(#tile)"/><rect x="344" y="116" width="68" height="68" rx="14" fill="url(#tile)"/><rect x="344" y="284" width="68" height="68" rx="14" fill="url(#tile)"/><rect x="196" y="358" width="68" height="68" rx="14" fill="url(#tile)"/><rect x="48" y="284" width="68" height="68" rx="14" fill="url(#tile)"/><rect x="48" y="116" width="68" height="68" rx="14" fill="url(#tile)"/></g>
<g fill="none" stroke="#0b3d91" stroke-width="3" stroke-linecap="round"><rect x="212" y="54" width="36" height="32" rx="3"/><line x1="218" y1="63" x2="242" y2="63"/><line x1="218" y1="71" x2="242" y2="71"/><line x1="218" y1="79" x2="232" y2="79"/></g>
<text x="378" y="164" text-anchor="middle" font-family="Inter,sans-serif" font-weight="700" font-size="34" fill="#1e765b">₹</text>
<rect x="360" y="304" width="36" height="26" rx="4" fill="#ff9a1f"/><rect x="360" y="310" width="36" height="5" fill="#0b3d91"/>
<circle cx="230" cy="392" r="19" fill="#e3360c"/><path d="M224 382 L240 392 L224 402Z" fill="#fff"/>
<g stroke="#1565c0" stroke-width="4" stroke-linecap="round"><line x1="68" y1="304" x2="96" y2="304"/><line x1="68" y1="318" x2="96" y2="318"/><line x1="68" y1="332" x2="86" y2="332"/></g>
<g fill="none" stroke="#0b3d91" stroke-width="3"><circle cx="82" cy="150" r="17"/><ellipse cx="82" cy="150" rx="7" ry="17"/><line x1="65" y1="150" x2="99" y2="150"/></g></svg>`;

/* ================= POLICY & INFORMATION PAGES ================= */
async function doc() {
  const key = document.body.dataset.doc || decodeURIComponent(location.hash.slice(1));
  const meta = S.page_list.find(p => p.key === key);
  const text = (S.pages || {})[key] ?? A.PAGE_TEXT[key];
  if (!meta || text == null) { app.innerHTML = phero("Not found", "This page isn't available", "It may have been moved or removed.") + `<section class="band"><div class="wrap"><a class="btn btn-gold" href="index.html">Go to home page</a></div></section>`; return; }
  const upd = (S.pages_updated || {})[key];
  document.title = `${meta.title} | ${S.site_name}`;
  const others = S.page_list.filter(p => p.footer && p.key !== key);
  app.innerHTML = phero(meta.title, meta.title, meta.subtitle || "") +
  `<section class="band"><div class="narrow"><div class="prose">${A.fmtBody(A.fillPage(text, S))}</div>${upd ? `<p class="muted small" style="margin-top:30px">Last updated: ${A.fmtDate(upd)}</p>` : ""}
  ${meta.footer && others.length ? `<div class="box"><h3>Other pages</h3><ul class="rlinks">${others.map(p => `<li><a href="${A.pageHref(p.key)}"><span>${esc(p.title)}</span><span class="muted">→</span></a></li>`).join("")}</ul></div>` : ""}</div></section>`;
}

const ROUTES = {doc, index: home, news: () => listing("news"), articles: () => listing("article"), post, finance, media, links, contact};
try { if (ROUTES[page]) await ROUTES[page](); }
catch (err) { console.error(err); app.innerHTML = `<section class="band"><div class="wrap"><p class="empty">Sorry — this page couldn't load. Please refresh. ${A.MODE === "live" ? "(Check the database connection.)" : ""}</p></div></section>`; }
window.addEventListener("hashchange", () => { if (["post","news","articles","links","doc"].includes(page)) location.reload(); });
})();
