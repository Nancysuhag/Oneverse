/* ONEVERSE — admin panel (backend) */
(async () => {
const A = window.AIO, {DB, $, $$, esc} = A;
const root = $("#root");

/* ---------- small UI helpers ---------- */
const modal = (html, wide) => { let m = $("#modal"); if (!m) { m = document.createElement("div"); m.id = "modal"; m.className = "modal"; m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-x]")) closeModal(); }); document.body.appendChild(m); } m.innerHTML = `<div class="mbox ${wide ? "wide" : ""}" role="dialog" aria-modal="true"><button class="x" data-x aria-label="Close">×</button>${html}</div>`; m.hidden = false; document.body.style.overflow = "hidden"; return m.firstElementChild; };
const closeModal = () => { const m = $("#modal"); if (m) { m.hidden = true; m.innerHTML = ""; } document.body.style.overflow = ""; };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
const armed = btn => { if (btn.dataset.armed) return true; btn.dataset.armed = "1"; const t = btn.textContent; btn.textContent = "Confirm delete?"; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.armed; btn.textContent = t; } }, 3500); return false; };
const sw = (name, label, on) => `<label class="switch"><input type="checkbox" name="${name}"${on ? " checked" : ""}> ${esc(label)}</label>`;
const badge = (t, c = "") => `<span class="badge ${c}">${esc(t)}</span>`;
const today = () => new Date().toISOString().slice(0, 10);
const toDateInput = d => d ? String(d).slice(0, 10) : "";

/* ---------- auth ---------- */
async function login() {
  const live = A.MODE === "live";
  root.innerHTML = `<div class="login"><div class="mbox"><a class="brand" href="index.html" style="margin-bottom:18px">${A.logoSVG(44)}</a>
  <h2>Sign in</h2><form id="lf">${live ? `<label>Email<input name="email" type="email" required autocomplete="username"></label>` : `<label>Admin ID<input name="email" required autocomplete="username"></label>`}<label>Password<input name="password" type="password" required autocomplete="current-password"></label>
  <button class="btn btn-gold" type="submit" style="width:100%">Sign in</button><p class="status err" id="ls"></p></form>
  <p class="small muted" style="margin-top:10px"><a href="index.html">← Back to website</a></p></div></div>`;
  $("#lf").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target, b = f.querySelector("button"); b.disabled = true;
    try { await DB.auth.signIn(f.elements.email?.value, f.elements.password.value); start(); }
    catch (err) { $("#ls").textContent = err.message || "Sign-in failed."; b.disabled = false; }
  });
}

/* ---------- layout ---------- */
// Sidebar: Dashboard, then drop-down groups, then Help. Each group opens when clicked.
const NAV_GROUPS = [
  {id:"content", name:"News & Articles", icon:"📰", items:[["news","News"],["articles","Articles"],["categories","Categories & filters"],["moderation","Comments"]]},
  {id:"finance", name:"Loans & Applications", icon:"₹", items:[["forms","Application forms"],["leads","Leads (applications)"]]},
  {id:"media", name:"Videos & Jobs", icon:"▶", items:[["videos","YouTube videos"],["links","Jobs & links"]]},
  {id:"audience", name:"Messages & Subscribers", icon:"✉", items:[["messages","Messages"],["subscribers","Subscribers"]]},
  {id:"website", name:"Website Settings", icon:"⚙", items:[["content","Website content"],["policies","Policies & pages"],["site-settings","Contact, social & password"]]}
];
const VIEWS = [["dashboard","Dashboard"], ...NAV_GROUPS.flatMap(g => g.items)];
let openGroup = null;
let CATS = [];
async function start() {
  root.innerHTML = `<div class="admin"><aside class="aside"><a class="brand" href="index.html" target="_blank" rel="noopener" title="Open website">${A.logoSVG(36, true)}</a><button type="button" class="mnav-btn" id="mnavBtn" aria-expanded="false" aria-controls="anav">Menu: <b id="mnavCur">Dashboard</b> <span aria-hidden="true">▾</span></button><nav id="anav" aria-label="Admin"></nav></aside>
  <section class="amain"><div class="modebar ${A.MODE === "live" ? "live" : ""}">${A.MODE === "live" ? "Live: connected to the database. Changes appear on the website immediately." : "Demo mode: data is saved only in this browser. Connect the database (README → Go live) so visitors' forms and your posts are shared."}</div><div id="view"></div></section></div>`;
  window.addEventListener("hashchange", route);
  $("#anav").addEventListener("click", e => {
    const g = e.target.closest("[data-g]");
    if (g) { openGroup = openGroup === g.dataset.g ? "" : g.dataset.g; $$("#anav .ngrp").forEach(x => { const o = x.querySelector("[data-g]").dataset.g === openGroup; x.classList.toggle("open", o); x.querySelector("[data-g]").setAttribute("aria-expanded", o); }); return; }
    if (e.target.closest("a")) { $("#anav").classList.remove("show"); $("#mnavBtn").setAttribute("aria-expanded", "false"); }
  });
  $("#mnavBtn").addEventListener("click", () => { const o = $("#anav").classList.toggle("show"); $("#mnavBtn").setAttribute("aria-expanded", o); });
  route();
}
async function navCounts() {
  const [leads, msgs, cm] = await Promise.all([DB.list("leads"), DB.list("messages"), DB.list("comments")]);
  const c = {leads: leads.filter(l => l.status === "New").length, messages: msgs.filter(m => !m.read).length, moderation: cm.filter(x => !x.approved).length};
  const cur = location.hash.slice(1) || "dashboard";
  const curGroup = NAV_GROUPS.find(g => g.items.some(i => i[0] === cur));
  if (openGroup === null) openGroup = curGroup?.id || "";
  const curName = VIEWS.find(v => v[0] === cur)?.[1] || "Dashboard";
  const link = (k, n, cls = "") => `<a href="#${k}" class="${cls}${k === cur ? " on" : ""}"${k === cur ? ' aria-current="page"' : ""}>${esc(n)}${c[k] ? `<span class="cnt">${c[k]}</span>` : ""}</a>`;
  $("#anav").innerHTML = link("dashboard", "🏠  Dashboard", "top") +
    NAV_GROUPS.map(g => { const n = g.items.reduce((t, i) => t + (c[i[0]] || 0), 0), open = g.id === openGroup;
      return `<div class="ngrp${open ? " open" : ""}${g === curGroup ? " has-on" : ""}"><button type="button" class="ngrp-btn" data-g="${g.id}" aria-expanded="${open}"><span><span class="ngi" aria-hidden="true">${g.icon}</span>${esc(g.name)}</span><span class="ngr">${n ? `<span class="cnt">${n}</span>` : ""}<span class="chev" aria-hidden="true">▾</span></span></button><div class="ngrp-items">${g.items.map(([k, nm]) => link(k, nm)).join("")}</div></div>`; }).join("") +
    `<a href="#" id="signout" class="top">↩  Sign out</a>`;
  $("#mnavCur").textContent = curName;
  $("#signout").onclick = async e => { e.preventDefault(); await DB.auth.signOut(); location.hash = ""; login(); };
}
async function route() {
  closeModal();
  const v = $("#view"); v.replaceWith(v.cloneNode(false)); // drop old listeners
  const k = location.hash.slice(1) || "dashboard";
  CATS = await DB.list("categories", {order:"sort"});
  navCounts();
  const fn = {dashboard, news: () => posts("news"), articles: () => posts("article"), categories, moderation, forms, leads, videos: () => simpleList("videos"), links: () => simpleList("links"), messages, subscribers, content, policies, "site-settings": settings}[k] || dashboard;
  try { await fn(); } catch (err) { console.error(err); $("#view").innerHTML = `<p class="empty">Couldn't load this section: ${esc(err.message)}</p>`; }
  window.scrollTo(0, 0);
}
const head = (title, sub, actions = "") => `<div class="atop"><div><h1>${esc(title)}</h1>${sub ? `<p class="muted" style="margin:4px 0 0">${esc(sub)}</p>` : ""}</div><div class="aact">${actions}</div></div>`;
const catName = id => CATS.find(c => c.id === id)?.name || "";

/* ================= DASHBOARD ================= */
async function dashboard() {
  const [posts, leads, msgs, cm, vids, links] = await Promise.all(["posts","leads","messages","comments","videos","links"].map(t => DB.list(t)));
  const newL = leads.filter(l => l.status === "New" && l.submitted).length, partial = leads.filter(l => !l.submitted).length;
  const recent = leads.slice().sort((a, b) => (b.updated_at || b.created_at).localeCompare(a.updated_at || a.created_at)).slice(0, 6);
  $("#view").innerHTML = head("Dashboard", "Everything happening on your website.", `<a class="btn btn-gold btn-sm" href="#news" data-new="news">+ Add news</a><a class="btn btn-line btn-sm" href="#articles">+ Article</a><a class="btn btn-line btn-sm" href="#videos">+ Video</a><a class="btn btn-line btn-sm" href="#links">+ Link</a>`) +
  `<div class="kpis"><a href="#leads"><small>New applications</small><strong>${newL}</strong></a><a href="#leads"><small>Unfinished forms</small><strong>${partial}</strong></a><a href="#messages"><small>Unread messages</small><strong>${msgs.filter(m => !m.read).length}</strong></a><a href="#moderation"><small>Comments waiting</small><strong>${cm.filter(c => !c.approved).length}</strong></a></div>
  <div class="kpis"><a href="#news"><small>News posts</small><strong>${posts.filter(p => p.type === "news").length}</strong></a><a href="#articles"><small>Articles</small><strong>${posts.filter(p => p.type === "article").length}</strong></a><a href="#videos"><small>Videos</small><strong>${vids.length}</strong></a><a href="#links"><small>Links</small><strong>${links.length}</strong></a></div>
  <div class="acard"><h2>Latest applications</h2>${recent.map(l => { const c = leadContact(l); return `<div class="arow"><div class="t"><strong>${esc(c.name || "(no name yet)")}</strong><small>${esc(l.form_title)} · ${A.timeAgo(l.updated_at || l.created_at)} · ${esc(c.phone || c.email)}</small></div>${l.submitted ? badge(l.status, l.status === "New" ? "gold" : "") : badge("Unfinished", "red")}</div>`; }).join("") || `<p class="muted">No applications yet. They appear here as soon as visitors start filling a form.</p>`}<p><a class="tlink" href="#leads">Open all leads →</a></p></div>
  <div class="acard"><h2>Latest messages</h2>${msgs.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4).map(m => `<div class="arow"><div class="t"><strong>${m.read ? "" : "● "}${esc(m.name)} — ${esc(m.subject || "Message")}</strong><small>${A.timeAgo(m.created_at)}</small><p>${esc(String(m.message).slice(0, 140))}</p></div></div>`).join("") || `<p class="muted">No messages yet.</p>`}</div>`;
}

/* ================= GENERIC EDITOR ================= */
const SCHEMA = {
  news: {table:"posts", label:"news post", fields:[
    {k:"title", l:"Headline", t:"text", req:1, full:1},
    {k:"category_id", l:"Category", t:"cat", kind:"news"},
    {k:"date", l:"Date", t:"date"},
    {k:"image", l:"News photo", t:"image", full:1, help:"Upload a photo or paste an image link. Wide (16:9) photos look best."},
    {k:"description", l:"Short description (shown on cards)", t:"textarea", req:1, full:1},
    {k:"body", l:"Full story", t:"body", full:1},
    {k:"source_link", l:"Source / original link (optional)", t:"url", full:1},
    {k:"links", l:"Related links", t:"links", full:1},
    {k:"comments_enabled", l:"Allow comments", t:"toggle", def:true},
    {k:"featured", l:"Top story (shown big)", t:"toggle"},
    {k:"published", l:"Published (visible on website)", t:"toggle", def:true}]},
  article: {table:"posts", label:"article", fields:[
    {k:"title", l:"Title", t:"text", req:1, full:1},
    {k:"category_id", l:"Category", t:"cat", kind:"article"},
    {k:"subcategory_id", l:"Sub-category", t:"subcat"},
    {k:"date", l:"Date", t:"date"},
    {k:"image", l:"Cover photo", t:"image"},
    {k:"description", l:"Short description", t:"textarea", req:1, full:1},
    {k:"body", l:"Article", t:"body", full:1},
    {k:"source_link", l:"Source link (optional)", t:"url", full:1},
    {k:"links", l:"Related links", t:"links", full:1},
    {k:"comments_enabled", l:"Allow comments", t:"toggle", def:true},
    {k:"featured", l:"Featured", t:"toggle"},
    {k:"published", l:"Published", t:"toggle", def:true}]},
  videos: {table:"videos", label:"video", fields:[
    {k:"title", l:"Video title", t:"text", req:1, full:1},
    {k:"youtube_url", l:"YouTube link", t:"url", req:1, full:1, help:"Paste the link from YouTube's Share button, e.g. https://youtu.be/…"},
    {k:"thumbnail", l:"Thumbnail (optional)", t:"image", full:1, help:"Leave empty to use YouTube's own thumbnail automatically."},
    {k:"category_id", l:"Category", t:"cat", kind:"video"},
    {k:"date", l:"Date", t:"date"},
    {k:"description", l:"Short description", t:"textarea", full:1},
    {k:"published", l:"Published", t:"toggle", def:true}]},
  links: {table:"links", label:"link", fields:[
    {k:"title", l:"Title", t:"text", req:1, full:1, help:"e.g. SSC CGL 2026 — 17,000 posts"},
    {k:"url", l:"Link (where users apply / open)", t:"url", req:1, full:1},
    {k:"category_id", l:"Filter / category", t:"cat", kind:"link"},
    {k:"org", l:"Organisation", t:"text"},
    {k:"last_date", l:"Last date to apply (optional)", t:"datestr"},
    {k:"description", l:"Short description", t:"textarea", full:1},
    {k:"published", l:"Published", t:"toggle", def:true}]}
};
function fieldInput(f, v, row) {
  const n = f.k, req = f.req ? " required" : "", help = f.help ? `<span class="help">${esc(f.help)}</span>` : "", cls = f.full ? "full" : "";
  const lab = (inner) => `<label class="${cls}">${esc(f.l)}${f.req ? ' <span class="req">*</span>' : ""}${inner}${help}</label>`;
  switch (f.t) {
    case "text": return lab(`<input name="${n}" value="${esc(v ?? "")}"${req}>`);
    case "url": return lab(`<input name="${n}" type="url" value="${esc(v ?? "")}" placeholder="https://"${req}>`);
    case "textarea": return lab(`<textarea name="${n}" rows="3"${req}>${esc(v ?? "")}</textarea>`);
    case "body": return lab(`<textarea name="${n}" rows="12" style="font-size:15px;line-height:1.6">${esc(v ?? "")}</textarea><span class="help">Formatting: start a line with ## for a heading, - for bullet points, 1. for numbered lists, &gt; for a quote. Use **bold** and [link text](https://…). Leave an empty line between paragraphs.</span>`);
    case "date": return lab(`<input name="${n}" type="date" value="${esc(toDateInput(v) || today())}">`);
    case "datestr": return lab(`<input name="${n}" type="date" value="${esc(toDateInput(v))}">`);
    case "toggle": return `<div class="${cls}">${sw(n, f.l, v ?? f.def)}</div>`;
    case "cat": { const list = CATS.filter(c => c.kind === f.kind && !c.parent_id); return lab(`<select name="${n}"><option value="">— None —</option>${list.map(c => `<option value="${esc(c.id)}"${c.id === v ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select><a class="small" href="#categories" style="color:var(--gold-ink)">Manage categories</a>`); }
    case "subcat": { const list = CATS.filter(c => c.parent_id && c.parent_id === row.category_id); return lab(`<select name="${n}" data-subcat><option value="">— None —</option>${list.map(c => `<option value="${esc(c.id)}"${c.id === v ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select>`); }
    case "image": return lab(`<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px"><input name="${n}" value="${esc(String(v ?? "").startsWith("data:") ? "" : v ?? "")}" placeholder="https://… image link" style="flex:1 1 240px;margin:0" data-img="${n}"><label class="btn btn-ghost btn-sm" style="margin:0;font-weight:600">Upload photo<input type="file" accept="image/*" data-up="${n}" class="sr"></label></div><input type="hidden" name="${n}__data" value="${esc(String(v ?? "").startsWith("data:") ? v : "")}"><div data-prev="${n}" style="margin-top:8px">${A.safeImg(v) ? `<img src="${esc(A.safeImg(v))}" alt="" style="max-height:110px;border-radius:6px" onerror="this.remove()">` : ""}</div>`);
    case "links": { const ls = Array.isArray(v) ? v : []; return `<div class="full"><label style="margin-bottom:6px">${esc(f.l)}</label><div data-links>${ls.map(linkRow).join("")}</div><button type="button" class="mini" data-addlink>+ Add link</button><span class="help small muted" style="display:block;margin:6px 0 14px">Shown in a “Useful links” box under the story.</span></div>`; }
  }
}
const linkRow = (l = {}) => `<div class="row2" data-lrow style="gap:8px;align-items:end;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) auto"><label style="margin:0 0 8px">Label<input data-ll value="${esc(l.label || "")}"></label><label style="margin:0 0 8px">URL<input data-lu type="url" value="${esc(l.url || "")}" placeholder="https://"></label><button type="button" class="mini del" data-rmlink style="margin-bottom:8px">Remove</button></div>`;
async function editor(kind, row, onSaved, extra = {}) {
  const sc = SCHEMA[kind], isNew = !row; row = row || {...extra};
  const box = modal(`<h2>${isNew ? "Add" : "Edit"} ${sc.label}</h2><form id="ef" novalidate><div class="fgrid-form">${sc.fields.map(f => fieldInput(f, row[f.k], row)).join("")}</div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px"><button class="btn btn-gold" type="submit">${isNew ? "Publish" : "Save changes"}</button><button class="btn btn-ghost" type="button" data-x>Cancel</button></div><p class="status err" id="es"></p></form>`, true);
  const f = $("#ef", box);
  const cat = f.elements.category_id, subSel = $("[data-subcat]", f);
  if (cat && subSel) cat.addEventListener("change", () => { const list = CATS.filter(c => c.parent_id === cat.value); subSel.innerHTML = `<option value="">— None —</option>` + list.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join(""); });
  f.addEventListener("input", e => { const n = e.target.dataset.img; if (n) { f.elements[n + "__data"].value = ""; const u = A.safeImg(e.target.value); $(`[data-prev="${n}"]`, f).innerHTML = u ? `<img src="${esc(u)}" alt="" style="max-height:110px;border-radius:6px" onerror="this.remove()">` : ""; } });
  f.addEventListener("change", async e => {
    const n = e.target.dataset.up; if (!n || !e.target.files[0]) return;
    const prev = $(`[data-prev="${n}"]`, f); prev.textContent = "Uploading…";
    try { const url = await DB.upload(e.target.files[0]); if (url.startsWith("data:")) { f.elements[n + "__data"].value = url; f.elements[n].value = ""; } else { f.elements[n].value = url; f.elements[n + "__data"].value = ""; } prev.innerHTML = `<img src="${esc(url)}" alt="" style="max-height:110px;border-radius:6px">`; }
    catch (err) { prev.innerHTML = `<span class="status err">${esc(err.message)}</span>`; }
  });
  f.addEventListener("click", e => { if (e.target.closest("[data-addlink]")) $("[data-links]", f).insertAdjacentHTML("beforeend", linkRow()); if (e.target.closest("[data-rmlink]")) e.target.closest("[data-lrow]").remove(); });
  f.addEventListener("submit", async e => {
    e.preventDefault(); const out = {};
    for (const fd of sc.fields) {
      const el = f.elements[fd.k];
      if (fd.t === "toggle") out[fd.k] = el.checked;
      else if (fd.t === "links") out[fd.k] = $$("[data-lrow]", f).map(r => ({label: $("[data-ll]", r).value.trim(), url: $("[data-lu]", r).value.trim()})).filter(l => l.url);
      else if (fd.t === "image") out[fd.k] = f.elements[fd.k + "__data"].value || el.value.trim();
      else if (fd.t === "date") out[fd.k] = el.value ? new Date(el.value + "T" + new Date().toTimeString().slice(0, 8)).toISOString() : A.nowISO();
      else if (fd.t === "datestr") out[fd.k] = el.value || null;
      else out[fd.k] = el.value.trim() || (fd.t === "cat" || fd.t === "subcat" ? null : "");
      if (fd.req && !out[fd.k]) { $("#es").textContent = `${fd.l} is required.`; el.focus(); return; }
      if (fd.t === "url" && out[fd.k] && !A.safeUrl(out[fd.k])) { $("#es").textContent = `${fd.l} must start with https://`; el.focus(); return; }
    }
    if (kind === "videos" && !A.ytId(out.youtube_url)) { $("#es").textContent = "That doesn't look like a YouTube video link. Copy it from the video's Share button."; return; }
    if (sc.table === "posts") out.type = kind === "news" ? "news" : "article";
    out.updated_at = A.nowISO();
    const btn = f.querySelector("[type=submit]"); btn.disabled = true;
    try { if (isNew) await DB.insert(sc.table, {...out, views:0, created_at:A.nowISO()}); else await DB.update(sc.table, row.id, out); closeModal(); A.toast(isNew ? "Published" : "Saved"); onSaved(); }
    catch (err) { $("#es").textContent = err.message; btn.disabled = false; }
  });
}

/* ================= NEWS & ARTICLES ================= */
async function posts(type) {
  const kind = type === "news" ? "news" : "article";
  const [all, cm] = await Promise.all([DB.list("posts", {eq:{type}, order:"date", desc:true}), DB.list("comments")]);
  const ccount = {}; cm.forEach(c => ccount[c.post_id] = (ccount[c.post_id] || 0) + 1);
  const topCats = CATS.filter(c => c.kind === kind && !c.parent_id);
  $("#view").innerHTML = head(type === "news" ? "News" : "Articles", type === "news" ? "Add, edit or delete news. Turn comments on or off for each story." : "Add articles and place them in a category and sub-category.", `<button class="btn btn-gold" id="add">+ Add ${type === "news" ? "news" : "article"}</button>`) +
  `<div class="acard"><div class="toolbar" style="margin-bottom:6px"><input type="search" id="q" placeholder="Search…" style="max-width:280px;margin:0"><select id="fc" style="max-width:240px;margin:0"><option value="">All categories</option>${topCats.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select></div><div id="list"></div></div>`;
  const draw = () => {
    const q = $("#q").value.toLowerCase(), fc = $("#fc").value;
    const l = all.filter(p => (!fc || p.category_id === fc) && (!q || p.title.toLowerCase().includes(q)));
    $("#list").innerHTML = l.map(p => `<div class="arow"><div class="thumbs">${A.imgTag(A.safeImg(p.image))}</div><div class="t"><strong>${esc(p.title)}</strong><small>${esc(catName(p.category_id) || "No category")}${p.subcategory_id ? " › " + esc(catName(p.subcategory_id)) : ""} · ${A.fmtDate(p.date)} · ${p.views || 0} views · ${ccount[p.id] || 0} comments</small><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${p.published ? badge("Published", "green") : badge("Draft")}${p.featured ? badge("Top story", "gold") : ""}</div></div>
      <div class="aact"><button class="mini ${p.comments_enabled !== false ? "on" : ""}" data-cm="${esc(p.id)}" title="Turn comments on/off">Comments ${p.comments_enabled !== false ? "ON" : "OFF"}</button><a class="mini" href="${A.postUrl(p)}" target="_blank" rel="noopener" style="text-decoration:none;display:inline-flex;align-items:center">View</a><button class="mini" data-ed="${esc(p.id)}">Edit</button><button class="mini del" data-del="${esc(p.id)}">Delete</button></div></div>`).join("") || `<p class="empty">Nothing here yet.</p>`;
  };
  $("#q").addEventListener("input", draw); $("#fc").addEventListener("change", draw);
  $("#add").addEventListener("click", () => editor(kind, null, route));
  $("#list").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    const p = all.find(x => x.id === (b.dataset.cm || b.dataset.ed || b.dataset.del));
    if (b.dataset.cm) { p.comments_enabled = p.comments_enabled === false; await DB.update("posts", p.id, {comments_enabled: p.comments_enabled}); A.toast(`Comments ${p.comments_enabled ? "on" : "off"} for this post`); draw(); }
    if (b.dataset.ed) editor(kind, p, route);
    if (b.dataset.del && armed(b)) { await DB.remove("posts", p.id); A.toast("Deleted"); route(); }
  });
  draw();
}

/* ================= VIDEOS / LINKS ================= */
async function simpleList(kind) {
  const all = await DB.list(kind, {order: kind === "videos" ? "date" : "created_at", desc:true});
  const ck = kind === "videos" ? "video" : "link";
  const cs = CATS.filter(c => c.kind === ck);
  $("#view").innerHTML = head(kind === "videos" ? "YouTube videos" : "Links & hirings", kind === "videos" ? "Paste a YouTube link — the thumbnail is picked up automatically, or upload your own." : "Add job openings and useful links. Create filters such as Hirings under Categories & filters.", `<button class="btn btn-gold" id="add">+ Add ${kind === "videos" ? "video" : "link"}</button>`) +
  `<div class="acard"><div class="toolbar" style="margin-bottom:6px"><input type="search" id="q" placeholder="Search…" style="max-width:280px;margin:0"><select id="fc" style="max-width:240px;margin:0"><option value="">All filters</option>${cs.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("")}</select>${kind === "links" ? `<a class="btn btn-line btn-sm" href="#categories" data-kind="link">Manage filters</a>` : ""}</div><div id="list"></div></div>`;
  const draw = () => {
    const q = $("#q").value.toLowerCase(), fc = $("#fc").value, td = today();
    const l = all.filter(x => (!fc || x.category_id === fc) && (!q || x.title.toLowerCase().includes(q)));
    $("#list").innerHTML = l.map(x => {
      const th = kind === "videos" ? (A.safeImg(x.thumbnail) || A.ytThumb(x.youtube_url)) : "";
      const sub = kind === "videos" ? `${esc(catName(x.category_id) || "No category")} · ${A.fmtDate(x.date)} · ${x.youtube_url ? esc(A.domain(x.youtube_url)) : "no link yet"}` : `${esc(catName(x.category_id) || "No filter")} · ${esc(A.domain(x.url))}${x.last_date ? ` · last date ${A.fmtDate(x.last_date)}` : ""}`;
      return `<div class="arow">${kind === "videos" ? `<div class="thumbs">${A.imgTag(th)}</div>` : ""}<div class="t"><strong>${esc(x.title)}</strong><small>${sub}</small><div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap">${x.published ? badge("Published", "green") : badge("Hidden")}${x.last_date && x.last_date < td ? badge("Closed", "red") : ""}${kind === "videos" && !A.ytId(x.youtube_url) ? badge("Add YouTube link", "gold") : ""}</div></div><div class="aact"><button class="mini" data-ed="${esc(x.id)}">Edit</button><button class="mini del" data-del="${esc(x.id)}">Delete</button></div></div>`;
    }).join("") || `<p class="empty">Nothing here yet.</p>`;
  };
  $("#q").addEventListener("input", draw); $("#fc").addEventListener("change", draw);
  $("#add").addEventListener("click", () => editor(kind, null, route));
  $("#list").addEventListener("click", async e => { const b = e.target.closest("button"); if (!b) return; const x = all.find(i => i.id === (b.dataset.ed || b.dataset.del)); if (b.dataset.ed) editor(kind, x, route); if (b.dataset.del && armed(b)) { await DB.remove(kind, x.id); A.toast("Deleted"); route(); } });
  draw();
}

/* ================= CATEGORIES ================= */
let catKind = "news";
async function categories() {
  const [posts, vids, links] = await Promise.all([DB.list("posts"), DB.list("videos"), DB.list("links")]);
  const used = id => posts.filter(p => p.category_id === id || p.subcategory_id === id).length + vids.filter(v => v.category_id === id).length + links.filter(l => l.category_id === id).length;
  const KINDS = [["news","News categories"],["article","Article categories"],["link","Link filters"],["video","Video categories"]];
  const draw = () => {
    const tops = CATS.filter(c => c.kind === catKind && !c.parent_id);
    const row = (c, sub) => `<div class="arow" style="${sub ? "padding-left:28px" : ""}"><div class="t"><strong>${sub ? "↳ " : ""}${esc(c.name)}</strong><small>${used(c.id)} items</small></div><div class="aact"><button class="mini" data-up="${esc(c.id)}" aria-label="Move up">↑</button><button class="mini" data-rn="${esc(c.id)}">Rename</button><button class="mini del" data-del="${esc(c.id)}">Delete</button></div></div>`;
    $("#view").innerHTML = head("Categories & filters", "These become the filter buttons on the website.") +
    `<div class="filters">${KINDS.map(([k, n]) => `<button class="fchip${k === catKind ? " on" : ""}" data-k="${k}">${n}</button>`).join("")}</div>
    <div class="acard"><form id="cf" class="inline-form" style="margin-bottom:10px"><input name="name" required placeholder="New ${catKind === "link" ? "filter, e.g. Hirings" : "category name"}" aria-label="Name">${catKind === "article" ? `<select name="parent" style="flex:0 1 240px;margin:0" aria-label="Parent"><option value="">Main category</option>${tops.map(c => `<option value="${esc(c.id)}">Sub-category of ${esc(c.name)}</option>`).join("")}</select>` : ""}<button class="btn btn-gold" type="submit">Add</button></form>
    ${tops.map(c => row(c) + CATS.filter(s => s.parent_id === c.id).map(s => row(s, true)).join("")).join("") || `<p class="empty">No categories yet.</p>`}</div>`;
  };
  draw();
  $("#view").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.k) { catKind = b.dataset.k; draw(); return; }
    const c = CATS.find(x => x.id === (b.dataset.rn || b.dataset.del || b.dataset.up)); if (!c) return;
    if (b.dataset.rn) { const box = modal(`<h2>Rename</h2><form id="rf"><label>Name<input name="name" value="${esc(c.name)}" required></label><button class="btn btn-gold" type="submit">Save</button></form>`); $("#rf", box).addEventListener("submit", async ev => { ev.preventDefault(); await DB.update("categories", c.id, {name: ev.target.elements.name.value.trim()}); closeModal(); CATS = await DB.list("categories", {order:"sort"}); draw(); }); }
    if (b.dataset.up) { const sib = CATS.filter(x => x.kind === c.kind && x.parent_id === c.parent_id); const i = sib.indexOf(c); if (i > 0) { const o = sib[i - 1]; await DB.update("categories", c.id, {sort: o.sort}); await DB.update("categories", o.id, {sort: c.sort === o.sort ? c.sort + 1 : c.sort}); CATS = await DB.list("categories", {order:"sort"}); draw(); } }
    if (b.dataset.del && armed(b)) { for (const s of CATS.filter(x => x.parent_id === c.id)) await DB.remove("categories", s.id); await DB.remove("categories", c.id); CATS = await DB.list("categories", {order:"sort"}); A.toast("Deleted — its items are now uncategorised"); draw(); }
  });
  $("#view").addEventListener("submit", async e => {
    if (e.target.id !== "cf") return; e.preventDefault();
    const f = e.target, name = f.elements.name.value.trim(); if (!name) return;
    const parent = f.elements.parent?.value || null;
    await DB.insert("categories", {kind: catKind, name, parent_id: parent, sort: Math.max(0, ...CATS.filter(c => c.kind === catKind).map(c => c.sort || 0)) + 1});
    CATS = await DB.list("categories", {order:"sort"}); A.toast("Added"); draw();
  });
}

/* ================= COMMENTS ================= */
async function moderation() {
  const S = await getS();
  const all = (await DB.list("comments")).sort((a, b) => b.created_at.localeCompare(a.created_at));
  $("#view").innerHTML = head("Comments", "Turn comments on or off for the whole site, choose whether they need approval, and moderate.") +
  `<div class="acard"><h2>Comment settings</h2><form id="cs">${sw("comments_enabled", "Comments on across the website", S.comments_enabled !== false)}<br>${sw("comments_need_approval", "New comments need my approval before they appear", !!S.comments_need_approval)}<p class="muted small" style="margin:0">To switch comments off for one story, use the Comments ON/OFF button in News or Articles.</p></form></div>
  <div class="acard"><div class="filters" id="cfil"><button class="fchip on" data-f="">All (${all.length})</button><button class="fchip" data-f="pending">Waiting (${all.filter(c => !c.approved).length})</button><button class="fchip" data-f="approved">Visible (${all.filter(c => c.approved).length})</button></div><div id="list"></div></div>`;
  let flt = "";
  const draw = () => { const l = all.filter(c => !flt || (flt === "pending" ? !c.approved : c.approved)); $("#list").innerHTML = l.map(c => `<div class="arow"><div class="t"><strong>${esc(c.name)} ${c.approved ? badge("Visible", "green") : badge("Waiting", "gold")}</strong><small>on “${esc(c.post_title || "post")}” · ${A.timeAgo(c.created_at)}${c.email ? " · " + esc(c.email) : ""}</small><p>${esc(c.text)}</p></div><div class="aact"><button class="mini" data-tg="${esc(c.id)}">${c.approved ? "Hide" : "Approve"}</button><a class="mini" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener" href="post.html#${esc(c.post_id)}">View post</a><button class="mini del" data-del="${esc(c.id)}">Delete</button></div></div>`).join("") || `<p class="empty">No comments.</p>`; };
  $("#cs").addEventListener("change", async e => { S[e.target.name] = e.target.checked; await DB.saveSettings(S); A.resetSettingsCache(); A.toast("Saved"); });
  $("#cfil").addEventListener("click", e => { const b = e.target.closest("[data-f]"); if (!b) return; flt = b.dataset.f; $$("#cfil .fchip").forEach(x => x.classList.toggle("on", x === b)); draw(); });
  $("#list").addEventListener("click", async e => { const b = e.target.closest("button"); if (!b) return; const c = all.find(x => x.id === (b.dataset.tg || b.dataset.del)); if (b.dataset.tg) { c.approved = !c.approved; await DB.update("comments", c.id, {approved:c.approved}); draw(); navCounts(); } if (b.dataset.del && armed(b)) { await DB.remove("comments", c.id); all.splice(all.indexOf(c), 1); draw(); navCounts(); } });
  draw();
}

/* ================= FORM BUILDER ================= */
const FTYPES = [["text","Short text"],["tel","Mobile number"],["email","Email"],["pan","PAN card"],["aadhaar4","Aadhaar — last 4 digits (recommended)"],["aadhaar","Aadhaar — full 12 digits"],["amount","Amount (₹)"],["number","Number"],["select","Dropdown"],["radio","Choice buttons"],["textarea","Long text"],["date","Date"],["checkbox","Tick box"]];
async function forms() {
  const [all, leads] = await Promise.all([DB.list("forms", {order:"sort"}), DB.list("leads")]);
  $("#view").innerHTML = head("Application forms", "These are the options on the Finance page. Edit questions anytime — new answers are recorded in Leads.", `<button class="btn btn-gold" id="add">+ New form</button>`) +
  `<div class="acard">${all.map(f => `<div class="arow"><div class="t"><strong>${esc(f.question || f.title)}</strong><small>${esc(f.title)} · ${f.fields.length} questions · ${leads.filter(l => l.form_key === f.key).length} leads · finance.html#${esc(f.key)}</small><div style="margin-top:6px">${f.active ? badge("Live on website", "green") : badge("Hidden")}</div></div><div class="aact"><a class="mini" target="_blank" rel="noopener" href="finance.html#${esc(f.key)}" style="text-decoration:none;display:inline-flex;align-items:center">Preview</a><button class="mini" data-ed="${esc(f.id)}">Edit form</button><button class="mini del" data-del="${esc(f.id)}">Delete</button></div></div>`).join("") || `<p class="empty">No forms yet.</p>`}</div>`;
  $("#add").addEventListener("click", () => formEditor(null, all));
  $("#view").addEventListener("click", async e => { const b = e.target.closest("button[data-ed],button[data-del]"); if (!b) return; const f = all.find(x => x.id === (b.dataset.ed || b.dataset.del)); if (b.dataset.ed) formEditor(f, all); if (b.dataset.del && armed(b)) { await DB.remove("forms", f.id); A.toast("Form deleted (its leads are kept)"); route(); } });
}
function formEditor(form, all) {
  const isNew = !form;
  form = form ? JSON.parse(JSON.stringify(form)) : {title:"New application form", question:"Your question here?", description:"", button:"Apply now", key:"", active:false, save_partial:true, sort: all.length + 1, fields:[{id:A.uid().slice(0, 8), label:"Full name", type:"text", required:true, options:"", placeholder:"", help:""},{id:A.uid().slice(0, 8), label:"Mobile number", type:"tel", required:true, options:"", placeholder:"", help:""}]};
  const fieldRow = (x, i) => `<div class="fieldrow" data-i="${i}"><label>Question<input data-f="label" value="${esc(x.label)}"></label><label>Answer type<select data-f="type">${FTYPES.map(([v, n]) => `<option value="${v}"${v === x.type ? " selected" : ""}>${n}</option>`).join("")}</select></label><label class="optcell">${x.type === "select" || x.type === "radio" ? "Choices (comma separated)" : "Hint text (optional)"}<input data-f="${x.type === "select" || x.type === "radio" ? "options" : "help"}" value="${esc(x.type === "select" || x.type === "radio" ? x.options : x.help)}"></label><span class="reqc"><input type="checkbox" data-f="required"${x.required ? " checked" : ""} id="rq${i}"><label for="rq${i}" style="margin:0">Required</label></span><span class="mv"><button type="button" class="mini" data-mv="-1" aria-label="Move up">↑</button><button type="button" class="mini" data-mv="1" aria-label="Move down">↓</button><button type="button" class="mini del" data-rm aria-label="Remove question">✕</button></span>${x.type === "aadhaar" ? `<p class="small" style="grid-column:1/-1;margin:0;color:var(--bad)">Storing full Aadhaar numbers is restricted under UIDAI rules unless you are authorised. “Last 4 digits” is the safer choice.</p>` : ""}</div>`;
  $("#view").innerHTML = head(isNew ? "New form" : "Edit form: " + form.title, "Changes go live on the Finance page as soon as you save.", `<a class="btn btn-ghost btn-sm" href="#forms">← All forms</a>`) +
  `<form id="ff"><div class="acard"><h2>Card on the Finance page</h2><div class="fgrid-form">
    <label>Card heading<input name="question" value="${esc(form.question)}" required><span class="help">e.g. “Looking for a loan?”</span></label>
    <label>Button text<input name="button" value="${esc(form.button)}"></label>
    <label class="full">Short description<textarea name="description" rows="2">${esc(form.description)}</textarea></label>
    <label>Form title (above the questions)<input name="title" value="${esc(form.title)}" required></label>
    <label>Web address name<input name="key" value="${esc(form.key)}" pattern="[a-z0-9-]+" placeholder="auto"><span class="help">Link: finance.html#<b>${esc(form.key || "…")}</b></span></label>
    <label>Order on page<input name="sort" type="number" value="${esc(form.sort)}"></label></div>
    ${sw("active", "Show this form on the website", form.active)}<br>${sw("save_partial", "Record details while the visitor is typing (captures unfinished applications)", form.save_partial)}</div>
  <div class="acard"><h2>Questions</h2><p class="muted small">A consent tick-box is always added at the end automatically.</p><div id="fields"></div><button type="button" class="btn btn-line btn-sm" id="addf">+ Add question</button></div>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-gold" type="submit">Save form</button><a class="btn btn-ghost" href="#forms">Cancel</a></div><p class="status err" id="fs"></p></form>`;
  const sync = () => $$("#fields .fieldrow").forEach(r => { const x = form.fields[+r.dataset.i]; $$("[data-f]", r).forEach(el => { x[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value; }); });
  const draw = () => { $("#fields").innerHTML = form.fields.map(fieldRow).join(""); };
  draw();
  $("#fields").addEventListener("change", e => { if (e.target.dataset.f === "type") { sync(); draw(); } });
  $("#fields").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; sync();
    const i = +b.closest(".fieldrow").dataset.i;
    if (b.dataset.mv) { const j = i + +b.dataset.mv; if (j >= 0 && j < form.fields.length) [form.fields[i], form.fields[j]] = [form.fields[j], form.fields[i]]; }
    if (b.hasAttribute("data-rm")) form.fields.splice(i, 1);
    draw();
  });
  $("#addf").addEventListener("click", () => { sync(); form.fields.push({id:A.uid().slice(0, 8), label:"New question", type:"text", required:false, options:"", placeholder:"", help:""}); draw(); $("#fields .fieldrow:last-child input").select(); });
  $("#ff").addEventListener("submit", async e => {
    e.preventDefault(); sync(); const f = e.target;
    const key = (f.elements.key.value.trim() || f.elements.question.value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "form";
    if (all.some(x => x.key === key && x.id !== form.id)) { $("#fs").textContent = "Another form already uses that web address name."; return; }
    if (!form.fields.length) { $("#fs").textContent = "Add at least one question."; return; }
    if (form.fields.some(x => !x.label.trim())) { $("#fs").textContent = "Every question needs a label."; return; }
    const out = {title:f.elements.title.value.trim(), question:f.elements.question.value.trim(), description:f.elements.description.value.trim(), button:f.elements.button.value.trim() || "Apply now", key, sort:+f.elements.sort.value || 1, active:f.elements.active.checked, save_partial:f.elements.save_partial.checked, fields:form.fields.map(x => ({...x, label:x.label.trim()}))};
    try { if (isNew) await DB.insert("forms", out); else await DB.update("forms", form.id, out); A.toast("Form saved"); location.hash = "forms"; }
    catch (err) { $("#fs").textContent = err.message; }
  });
}

/* ================= LEADS ================= */
const STATUSES = ["New","Contacted","Interested","Documents pending","Converted","Not interested","Closed"];
const pick = (d, re) => { for (const [k, v] of Object.entries(d || {})) if (re.test(k) && v) return v; return ""; };
const leadContact = l => ({name: pick(l.data, /name/i), phone: pick(l.data, /mobile|phone|contact|whatsapp/i), email: pick(l.data, /e-?mail/i)});
let leadFilter = {form:"", status:"", type:"submitted", q:""};
async function leads() {
  const [all, fs] = await Promise.all([DB.list("leads"), DB.list("forms", {order:"sort"})]);
  all.sort((a, b) => (b.updated_at || b.created_at).localeCompare(a.updated_at || a.created_at));
  $("#view").innerHTML = head("Leads", "Every application from the Finance page, including unfinished ones. Download as Excel to call your leads.", `<button class="btn btn-gold" id="xls">Download Excel</button><button class="btn btn-line" id="copy">Copy for Excel</button>`) +
  `<div class="acard"><div class="toolbar" style="margin-bottom:8px;justify-content:flex-start">
    <select id="lf" style="max-width:220px;margin:0" aria-label="Form"><option value="">All forms</option>${[...new Set([...fs.map(f => f.key), ...all.map(l => l.form_key)])].map(k => `<option value="${esc(k)}">${esc(fs.find(f => f.key === k)?.title || all.find(l => l.form_key === k)?.form_title || k)}</option>`).join("")}</select>
    <select id="ls" style="max-width:200px;margin:0" aria-label="Status"><option value="">All statuses</option>${STATUSES.map(s => `<option>${s}</option>`).join("")}</select>
    <select id="lt" style="max-width:200px;margin:0" aria-label="Type"><option value="submitted">Submitted</option><option value="partial">Unfinished only</option><option value="">Submitted + unfinished</option></select>
    <input type="search" id="lq" placeholder="Search name, phone, PAN…" style="max-width:240px;margin:0"></div><p class="small muted" id="lc" style="margin:0 0 8px"></p>
    <div class="scroll"><table class="t stack"><thead><tr><th>Date</th><th>Form</th><th>Name</th><th>Mobile</th><th>Email</th><th>Status</th><th></th></tr></thead><tbody id="lb"></tbody></table></div></div>`;
  const F = leadFilter;
  $("#lf").value = F.form; $("#ls").value = F.status; $("#lt").value = F.type; $("#lq").value = F.q;
  const filtered = () => all.filter(l => (!F.form || l.form_key === F.form) && (!F.status || l.status === F.status) && (!F.type || (F.type === "partial" ? !l.submitted : l.submitted)) && (!F.q || JSON.stringify(l.data).toLowerCase().includes(F.q.toLowerCase())));
  const draw = () => {
    const l = filtered();
    $("#lc").textContent = `${l.length} lead${l.length === 1 ? "" : "s"} shown`;
    $("#lb").innerHTML = l.map(x => { const c = leadContact(x); return `<tr class="${x.submitted ? "" : "partial"}"><td data-l="Date">${A.fmtDateTime(x.updated_at || x.created_at)}</td><td data-l="Form">${esc(x.form_title)}${x.submitted ? "" : " " + badge("Unfinished", "red")}</td><td data-l="Name"><strong>${esc(c.name || "—")}</strong></td><td data-l="Mobile">${c.phone ? `<a href="tel:${esc(String(c.phone).replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a>` : "—"}</td><td data-l="Email">${esc(c.email || "—")}</td><td data-l="Status"><select data-st="${esc(x.id)}" aria-label="Status">${STATUSES.map(s => `<option${s === x.status ? " selected" : ""}>${s}</option>`).join("")}</select></td><td><button class="mini" data-open="${esc(x.id)}">Open</button></td></tr>`; }).join("") || `<tr><td colspan="7"><p class="empty" style="margin:8px 0">No leads match.${F.type === "submitted" ? " Try “Submitted + unfinished”." : ""}</p></td></tr>`;
  };
  ["#lf","#ls","#lt"].forEach((s, i) => $(s).addEventListener("change", e => { F[["form","status","type"][i]] = e.target.value; draw(); }));
  $("#lq").addEventListener("input", A.debounce(e => { F.q = e.target.value.trim(); draw(); }, 200));
  $("#lb").addEventListener("change", async e => { const id = e.target.dataset.st; if (!id) return; const x = all.find(l => l.id === id); x.status = e.target.value; await DB.update("leads", id, {status:x.status}); A.toast("Status updated"); navCounts(); });
  $("#lb").addEventListener("click", e => { const b = e.target.closest("[data-open]"); if (b) openLead(all.find(l => l.id === b.dataset.open), () => { draw(); navCounts(); }, all); });
  const rowsFor = list => { const byForm = {}; list.forEach(l => (byForm[l.form_title || l.form_key] ||= []).push(l)); return Object.entries(byForm).map(([name, ls]) => { const fdef = fs.find(f => f.key === ls[0].form_key); const keys = [...new Set([...(fdef ? fdef.fields.map(x => x.label) : []), ...ls.flatMap(l => Object.keys(l.data || {}))])]; return {name, rows: ls.map(l => ({"Reference": l.id.slice(0, 8).toUpperCase(), "Date": A.fmtDateTime(l.created_at), "Last updated": A.fmtDateTime(l.updated_at || l.created_at), "Submitted": l.submitted ? "Yes" : "No — unfinished", "Status": l.status, ...Object.fromEntries(keys.map(k => [k, (l.data || {})[k] ?? ""])), "Notes": l.notes || ""}))}; }); };
  $("#xls").addEventListener("click", () => exportXlsx(rowsFor(filtered()), "leads"));
  $("#copy").addEventListener("click", () => copyTsv(rowsFor(filtered())));
  draw();
}
function openLead(l, onChange, all) {
  const c = leadContact(l), phone = String(c.phone || "").replace(/\D/g, ""), wa = phone ? `https://wa.me/${phone.length === 10 ? "91" + phone : phone}` : "";
  const box = modal(`<div class="kicker">${esc(l.form_title)} · Ref ${esc(l.id.slice(0, 8).toUpperCase())}</div><h2>${esc(c.name || "Unnamed applicant")}</h2>
  <p>${l.submitted ? badge("Submitted", "green") : badge("Unfinished — visitor did not press submit", "red")} <span class="small muted">Started ${A.fmtDateTime(l.created_at)} · updated ${A.fmtDateTime(l.updated_at || l.created_at)}</span></p>
  <div class="sharebar" style="margin:12px 0 18px">${phone ? `<a href="tel:${esc(phone)}">Call</a>` : ""}${wa ? `<a class="wa" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}${c.email ? `<a href="mailto:${esc(c.email)}">Email</a>` : ""}</div>
  <dl class="detail">${Object.entries(l.data || {}).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v || "—")}</dd>`).join("")}</dl>
  <form id="lnf" style="margin-top:18px"><label>Status<select name="status">${STATUSES.map(s => `<option${s === l.status ? " selected" : ""}>${s}</option>`).join("")}</select></label><label>Notes (only you see these)<textarea name="notes" rows="3">${esc(l.notes || "")}</textarea></label>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-gold" type="submit">Save</button><button class="btn btn-danger" type="button" id="ldel">Delete lead</button></div></form>`, true);
  $("#lnf", box).addEventListener("submit", async e => { e.preventDefault(); l.status = e.target.elements.status.value; l.notes = e.target.elements.notes.value; await DB.update("leads", l.id, {status:l.status, notes:l.notes}); A.toast("Saved"); closeModal(); onChange(); });
  $("#ldel", box).addEventListener("click", async e => { if (!armed(e.target)) return; await DB.remove("leads", l.id); all.splice(all.indexOf(l), 1); closeModal(); onChange(); A.toast("Lead deleted"); });
}
async function exportXlsx(sheets, base) {
  if (!sheets.length || !sheets.some(s => s.rows.length)) { A.toast("Nothing to export."); return; }
  const fname = `${base}-${today()}`;
  try {
    await A.loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");
    const wb = XLSX.utils.book_new(), names = new Set();
    sheets.forEach(s => { let n = s.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 28) || "Sheet"; while (names.has(n)) n += "_"; names.add(n); const ws = XLSX.utils.json_to_sheet(s.rows); ws["!cols"] = Object.keys(s.rows[0] || {}).map(k => ({wch: Math.min(40, Math.max(k.length, ...s.rows.map(r => String(r[k] ?? "").length)) + 2)})); XLSX.utils.book_append_sheet(wb, ws, n); });
    XLSX.writeFile(wb, fname + ".xlsx");
    A.toast("Excel file downloaded");
  } catch {
    const s = sheets[0], cols = Object.keys(s.rows[0] || {}), q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "﻿" + [cols.map(q).join(","), ...sheets.flatMap(x => x.rows).map(r => cols.map(c => q(r[c])).join(","))].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], {type:"text/csv"})); a.download = fname + ".csv"; a.click();
    A.toast("Downloaded as CSV (opens in Excel). If nothing downloaded, use Copy for Excel.");
  }
}
async function copyTsv(sheets) {
  const rows = sheets.flatMap(s => s.rows); if (!rows.length) { A.toast("Nothing to copy."); return; }
  const cols = [...new Set(rows.flatMap(r => Object.keys(r)))];
  const t = [cols.join("\t"), ...rows.map(r => cols.map(c => String(r[c] ?? "").replace(/[\t\n]/g, " ")).join("\t"))].join("\n");
  try { await navigator.clipboard.writeText(t); A.toast(`${rows.length} rows copied — paste into Excel or Google Sheets`); } catch { A.toast("Copy failed — use Download Excel."); }
}

/* ================= MESSAGES ================= */
async function messages() {
  const all = (await DB.list("messages")).sort((a, b) => b.created_at.localeCompare(a.created_at));
  $("#view").innerHTML = head("Messages", "Messages sent from the Contact page.", `<button class="btn btn-line" id="xls">Download Excel</button>`) + `<div class="acard" id="list"></div>`;
  const draw = () => { $("#list").innerHTML = all.map(m => { const ph = String(m.phone || "").replace(/\D/g, ""); return `<div class="arow"><div class="t"><strong>${m.read ? "" : "● "}${esc(m.name)} — ${esc(m.subject || "Message")}</strong><small>${A.fmtDateTime(m.created_at)} · ${esc(m.email)}${m.phone ? " · " + esc(m.phone) : ""}</small><p>${esc(m.message)}</p></div><div class="aact"><a class="mini" style="text-decoration:none;display:inline-flex;align-items:center" href="mailto:${esc(m.email)}?subject=${encodeURIComponent("Re: " + (m.subject || "your message"))}">Reply by email</a>${ph ? `<a class="mini" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener" href="https://wa.me/${ph.length === 10 ? "91" + ph : ph}">WhatsApp</a>` : ""}<button class="mini" data-rd="${esc(m.id)}">Mark ${m.read ? "unread" : "read"}</button><button class="mini del" data-del="${esc(m.id)}">Delete</button></div></div>`; }).join("") || `<p class="empty">No messages yet.</p>`; };
  $("#list").addEventListener("click", async e => { const b = e.target.closest("button"); if (!b) return; const m = all.find(x => x.id === (b.dataset.rd || b.dataset.del)); if (b.dataset.rd) { m.read = !m.read; await DB.update("messages", m.id, {read:m.read}); draw(); navCounts(); } if (b.dataset.del && armed(b)) { await DB.remove("messages", m.id); all.splice(all.indexOf(m), 1); draw(); navCounts(); } });
  $("#xls").addEventListener("click", () => exportXlsx([{name:"Messages", rows: all.map(m => ({Date:A.fmtDateTime(m.created_at), Name:m.name, Email:m.email, Phone:m.phone || "", Subject:m.subject || "", Message:m.message, Read:m.read ? "Yes" : "No"}))}], "messages"));
  draw();
}
async function subscribers() {
  const all = (await DB.list("subscribers")).sort((a, b) => b.created_at.localeCompare(a.created_at));
  $("#view").innerHTML = head("Subscribers", `${all.length} people follow your updates by email.`, `<button class="btn btn-line" id="xls">Download Excel</button>`) + `<div class="acard" id="list"></div>`;
  const draw = () => { $("#list").innerHTML = all.map(s => `<div class="arow"><div class="t"><strong>${esc(s.email)}</strong><small>${A.fmtDate(s.created_at)}</small></div><div class="aact"><button class="mini del" data-del="${esc(s.id)}">Remove</button></div></div>`).join("") || `<p class="empty">No subscribers yet.</p>`; };
  $("#list").addEventListener("click", async e => { const b = e.target.closest("[data-del]"); if (!b || !armed(b)) return; await DB.remove("subscribers", b.dataset.del); all.splice(all.findIndex(x => x.id === b.dataset.del), 1); draw(); });
  $("#xls").addEventListener("click", () => exportXlsx([{name:"Subscribers", rows: all.map(s => ({Email:s.email, Joined:A.fmtDate(s.created_at)}))}], "subscribers"));
  draw();
}

/* ================= WEBSITE CONTENT (every text, menu and section) ================= */
const QICONS = "news,bank,card,play,jobs,business,globe,info,phone";
const LINK_HELP = "Pick from the list or type: a page (news.html), a filter (links.html#l-hire), a form (finance.html#loan), your own page (page.html#name) or a full web address (https://…).";
const CONTENT_TABS = [
  ["header", "Logo & menu", [
    {k:"logo_image", l:"Logo image (optional — upload to replace the ONEVERSE logo)", t:"image"},
    {k:"logo_height", l:"Logo height in pixels (28–80)", t:"number"},
    {k:"menu", l:"Top menu (shown after the Home icon)", t:"list", cols:[["label","Label"],["link","Link","link"]], help:LINK_HELP},
    {k:"more_label", l:"Name of the drop-down button", t:"text"},
    {k:"more", l:"Drop-down menu items", t:"list", cols:[["label","Label"],["link","Link","link"]]},
    {k:"ticker_on", l:"Show the “Latest” headlines strip at the very top", t:"toggle"},
    {k:"ticker_label", l:"Label of the headlines strip", t:"text"}]],
  ["home", "Home page", [
    {h:"Top banner"},
    {k:"hero_kicker", l:"Small line above the heading", t:"text"},
    {k:"hero_title1", l:"Heading — line 1", t:"text"},
    {k:"hero_title2", l:"Heading — line 2 (orange)", t:"text"},
    {k:"hero_text", l:"Text under the heading", t:"textarea"},
    {k:"search_placeholder", l:"Search box hint", t:"text"},
    {k:"chips", l:"Search suggestions under the search box", t:"list", cols:[["text","Suggestion"]]},
    {k:"hero_image", l:"Picture on the right (optional — replaces the ONEVERSE circle)", t:"image"},
    {h:"Quick cards"},
    {k:"show_quick", l:"Show the quick cards", t:"toggle"},
    {k:"quick", l:"Quick cards", t:"list", cols:[["icon","Icon","select:" + QICONS],["title","Title"],["text","Text"],["button","Button text"],["link","Link","link"]]},
    {h:"Latest news"},
    {k:"show_news", l:"Show this section", t:"toggle"}, {k:"news_kicker", l:"Small line", t:"text"}, {k:"news_heading", l:"Heading", t:"text"}, {k:"news_count", l:"How many stories", t:"number"},
    {h:"Articles"},
    {k:"show_articles", l:"Show this section", t:"toggle"}, {k:"articles_kicker", l:"Small line", t:"text"}, {k:"articles_heading", l:"Heading", t:"text"}, {k:"articles_count", l:"How many articles", t:"number"},
    {h:"Finance (loan / credit card / guidance cards)"},
    {k:"show_finance", l:"Show this section", t:"toggle"}, {k:"finance_kicker", l:"Small line", t:"text"}, {k:"finance_heading", l:"Heading", t:"text"},
    {h:"Videos"},
    {k:"show_videos", l:"Show this section", t:"toggle"}, {k:"videos_kicker", l:"Small line", t:"text"}, {k:"videos_heading", l:"Heading", t:"text"}, {k:"videos_count", l:"How many videos", t:"number"},
    {h:"Jobs / links"},
    {k:"show_jobs", l:"Show this section", t:"toggle"}, {k:"jobs_cat", l:"Which link filter to show", t:"linkcat"}, {k:"jobs_kicker", l:"Small line", t:"text"}, {k:"jobs_heading", l:"Heading", t:"text"}, {k:"jobs_text", l:"Text", t:"textarea"}, {k:"jobs_count", l:"How many links", t:"number"},
    {h:"Contact & subscribe band"},
    {k:"show_contact", l:"Show this section", t:"toggle"}, {k:"contact_kicker", l:"Small line", t:"text"}, {k:"contact_heading1", l:"Heading — line 1", t:"text"}, {k:"contact_heading2", l:"Heading — line 2", t:"text"}, {k:"contact_text", l:"Text", t:"textarea"}, {k:"subscribe_heading", l:"Subscribe box heading", t:"text"}, {k:"subscribe_text", l:"Subscribe box text", t:"textarea"}]],
  ["banners", "Page headings", [
    {h:"News page"}, {k:"news_title", l:"Heading", t:"text"}, {k:"news_sub", l:"Text", t:"textarea"},
    {h:"Articles page"}, {k:"articles_title", l:"Heading", t:"text"}, {k:"articles_sub", l:"Text", t:"textarea"},
    {h:"Finance page"}, {k:"finance_title", l:"Heading", t:"text"}, {k:"finance_sub", l:"Text", t:"textarea"},
    {h:"Media page"}, {k:"media_title", l:"Heading", t:"text"}, {k:"media_sub", l:"Text", t:"textarea"},
    {h:"Links / jobs page"}, {k:"links_title", l:"Heading", t:"text"}, {k:"links_sub", l:"Text", t:"textarea"},
    {h:"Contact page"}, {k:"contact_title1", l:"Heading — line 1", t:"text"}, {k:"contact_title2", l:"Heading — line 2", t:"text"}, {k:"contact_sub", l:"Text", t:"textarea"}, {k:"contact_form_title", l:"Form heading", t:"text"}]],
  ["finance", "Finance page", [
    {k:"offers_cat", l:"Show offers / apply links from this link filter (e.g. create a “Credit Card Offers” filter under Categories)", t:"linkcat"},
    {k:"offers_heading", l:"Offers section heading", t:"text"},
    {k:"show_calc", l:"Show the EMI and eligibility calculators", t:"toggle"},
    {k:"emi_amount", l:"Calculator starting loan amount (₹)", t:"number"}, {k:"emi_rate", l:"Calculator starting interest rate (%)", t:"number"}, {k:"emi_years", l:"Calculator starting tenure (years)", t:"number"},
    {note:"The three application forms, their questions and button text are edited under Application forms. The disclaimer text is under Settings."}]],
  ["ads", "Ads", [
    {note:"Ads stay hidden until you switch them on. Use an image banner, or a headline and text."},
    {h:"Ad space 1 (home page, under the quick cards)"}, {k:"ad1_on", l:"Show ad 1", t:"toggle"}, {k:"ad1_image", l:"Banner image", t:"image"}, {k:"ad1_title", l:"Headline", t:"text"}, {k:"ad1_text", l:"Text", t:"text"}, {k:"ad1_link", l:"Link", t:"text"},
    {h:"Ad space 2 (home page bottom, news & article pages)"}, {k:"ad2_on", l:"Show ad 2", t:"toggle"}, {k:"ad2_image", l:"Banner image", t:"image"}, {k:"ad2_title", l:"Headline", t:"text"}, {k:"ad2_text", l:"Text", t:"text"}, {k:"ad2_link", l:"Link", t:"text"}]],
  ["footer", "Footer & Google", [
    {k:"footer_text", l:"Footer text under the logo", t:"textarea"},
    {k:"footer_policies_title", l:"Heading above the policy links", t:"text"},
    {note:"Footer columns use the top menu and drop-down items automatically. Policy links come from Policies & pages."},
    {k:"site_description", l:"Description Google shows for the home page (about 150 characters)", t:"textarea"}]]
];
let contentTab = "header";
async function content() {
  const S = await getS(), C = {...A.CONTENT_DEFAULTS, ...(S.content || {})};
  const forms = await DB.list("forms", {order:"sort"});
  const linkOpts = [["Home","index.html"],["News","news.html"],["Articles","articles.html"],["Media","media.html"],["Links","links.html"],["Finance","finance.html"],["Contact","contact.html"],
    ...CATS.filter(c => c.kind === "news").map(c => ["News: " + c.name, "news.html#" + c.id]), ...CATS.filter(c => c.kind === "article").map(c => ["Articles: " + c.name, "articles.html#" + c.id]),
    ...CATS.filter(c => c.kind === "link").map(c => ["Links: " + c.name, "links.html#" + c.id]), ...forms.map(f => ["Form: " + (f.question || f.title), "finance.html#" + f.key]),
    ...(S.page_list || A.DEFAULT_PAGES).map(p => ["Page: " + p.title, A.pageHref(p.key)])];
  const listRow = (f, r = {}) => `<div class="fieldrow" data-row style="grid-template-columns:${f.cols.map(c => c[0] === "text" && f.cols.length > 2 ? "minmax(0,2fr)" : "minmax(0,1fr)").join(" ")} auto">${f.cols.map(([ck, cl, ct]) => `<label>${esc(cl)}${ct && ct.startsWith("select:") ? `<select data-c="${ck}">${ct.slice(7).split(",").map(o => `<option${o === r[ck] ? " selected" : ""}>${o}</option>`).join("")}</select>` : `<input data-c="${ck}" value="${esc(r[ck] ?? "")}"${ct === "link" ? ' list="linkopts" placeholder="Choose or type…"' : ""}>`}</label>`).join("")}<span class="mv"><button type="button" class="mini" data-mv="-1" aria-label="Move up">↑</button><button type="button" class="mini" data-mv="1" aria-label="Move down">↓</button><button type="button" class="mini del" data-rm aria-label="Remove">✕</button></span></div>`;
  const fieldHTML = f => {
    if (f.h) return `<h3 class="full" style="font-size:17px;margin:18px 0 10px;padding-top:14px;border-top:1px solid var(--line)">${esc(f.h)}</h3>`;
    if (f.note) return `<p class="full note" style="margin:0 0 14px">${esc(f.note)}</p>`;
    const v = C[f.k], help = f.help ? `<span class="help">${esc(f.help)}</span>` : "";
    switch (f.t) {
      case "toggle": return `<div class="full">${sw(f.k, f.l, v)}</div>`;
      case "textarea": return `<label class="full">${esc(f.l)}<textarea name="${f.k}" rows="2">${esc(v)}</textarea>${help}</label>`;
      case "number": return `<label>${esc(f.l)}<input name="${f.k}" type="number" step="any" value="${esc(v)}"></label>`;
      case "linkcat": return `<label>${esc(f.l)}<select name="${f.k}"><option value="">— None —</option>${CATS.filter(c => c.kind === "link").map(c => `<option value="${esc(c.id)}"${c.id === v ? " selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>`;
      case "image": return `<label class="full">${esc(f.l)}<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px"><input name="${f.k}" value="${esc(String(v || "").startsWith("data:") ? "" : v)}" placeholder="https://… image link, or upload" style="flex:1 1 240px;margin:0" data-img="${f.k}"><label class="btn btn-ghost btn-sm" style="margin:0;font-weight:600">Upload<input type="file" accept="image/*" data-up="${f.k}" class="sr"></label><button type="button" class="mini del" data-clear="${f.k}">Remove</button></div><input type="hidden" name="${f.k}__data" value="${esc(String(v || "").startsWith("data:") ? v : "")}"><div data-prev="${f.k}" style="margin-top:8px">${A.safeImg(v) ? `<img src="${esc(A.safeImg(v))}" alt="" style="max-height:90px;border-radius:6px;background:#eef3f9" onerror="this.remove()">` : ""}</div></label>`;
      case "list": return `<div class="full" data-list="${f.k}" style="margin-bottom:14px"><label style="margin-bottom:6px">${esc(f.l)}</label>${help ? `<p class="small muted" style="margin:0 0 8px">${esc(f.help)}</p>` : ""}<div data-rows>${(v || []).map(r => listRow(f, r)).join("")}</div><button type="button" class="mini" data-add="${f.k}">+ Add</button></div>`;
      default: return `<label>${esc(f.l)}<input name="${f.k}" value="${esc(v ?? "")}">${help}</label>`;
    }
  };
  const tab = CONTENT_TABS.find(t => t[0] === contentTab) || CONTENT_TABS[0];
  $("#view").innerHTML = head("Website content", "Change any text, menu item, section or picture on the website. Click Save — changes go live straight away.", `<a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener">View website ↗</a>`) +
  `<datalist id="linkopts">${linkOpts.map(([n, l]) => `<option value="${esc(l)}">${esc(n)}</option>`).join("")}</datalist>
  <div class="filters">${CONTENT_TABS.map(([k, n]) => `<button class="fchip${k === tab[0] ? " on" : ""}" data-ct="${k}">${esc(n)}</button>`).join("")}</div>
  <form id="cfm" class="acard"><div class="fgrid-form">${tab[2].map(fieldHTML).join("")}</div>
  <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px;position:sticky;bottom:0;background:var(--card);padding:12px 0"><button class="btn btn-gold" type="submit">Save changes</button><button class="btn btn-danger" type="button" id="cdef">Reset this tab to original</button></div><p class="status" id="cst"></p></form>`;
  const f = $("#cfm");
  $("#view").addEventListener("click", e => { const b = e.target.closest("[data-ct]"); if (b) { contentTab = b.dataset.ct; route(); } });
  f.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.add) { const fd = tab[2].find(x => x.k === b.dataset.add); $(`[data-list="${fd.k}"] [data-rows]`, f).insertAdjacentHTML("beforeend", listRow(fd)); }
    if (b.dataset.mv) { const r = b.closest("[data-row]"), sib = +b.dataset.mv < 0 ? r.previousElementSibling : r.nextElementSibling; if (sib) +b.dataset.mv < 0 ? sib.before(r) : sib.after(r); }
    if (b.hasAttribute("data-rm")) b.closest("[data-row]").remove();
    if (b.dataset.clear) { f.elements[b.dataset.clear].value = ""; f.elements[b.dataset.clear + "__data"].value = ""; $(`[data-prev="${b.dataset.clear}"]`, f).innerHTML = ""; }
    if (b.id === "cdef" && armed(b)) { const c = {...(S.content || {})}; tab[2].forEach(x => { if (x.k) delete c[x.k]; }); S.content = c; await DB.saveSettings(S); A.resetSettingsCache(); A.toast("Tab reset to original"); route(); }
  });
  f.addEventListener("change", async e => {
    const n = e.target.dataset.up; if (!n || !e.target.files[0]) return;
    const prev = $(`[data-prev="${n}"]`, f); prev.textContent = "Uploading…";
    try { const url = await DB.upload(e.target.files[0]); if (url.startsWith("data:")) { f.elements[n + "__data"].value = url; f.elements[n].value = ""; } else { f.elements[n].value = url; f.elements[n + "__data"].value = ""; } prev.innerHTML = `<img src="${esc(url)}" alt="" style="max-height:90px;border-radius:6px">`; }
    catch (err) { prev.innerHTML = `<span class="status err">${esc(err.message)}</span>`; }
  });
  f.addEventListener("submit", async e => {
    e.preventDefault(); const out = {};
    for (const x of tab[2]) {
      if (!x.k) continue; const el = f.elements[x.k];
      if (x.t === "toggle") out[x.k] = el.checked;
      else if (x.t === "number") out[x.k] = el.value === "" ? A.CONTENT_DEFAULTS[x.k] : +el.value;
      else if (x.t === "image") out[x.k] = f.elements[x.k + "__data"].value || el.value.trim();
      else if (x.t === "list") out[x.k] = $$(`[data-list="${x.k}"] [data-row]`, f).map(r => Object.fromEntries($$("[data-c]", r).map(i => [i.dataset.c, i.value.trim()]))).filter(o => Object.values(o).some(v => v && !QICONS.split(",").includes(v)) || o.title);
      else out[x.k] = el.value.trim();
    }
    try { S.content = {...(S.content || {}), ...out}; delete S.c; await DB.saveSettings(S); A.resetSettingsCache(); $("#cst").className = "status"; $("#cst").textContent = "Saved — live on the website."; A.toast("Saved"); }
    catch (err) { $("#cst").className = "status err"; $("#cst").textContent = err.message; }
  });
}

/* ================= POLICIES & PAGES ================= */
let polKey = "privacy-policy";
async function policies() {
  const S = await getS();
  let list = (S.page_list || A.DEFAULT_PAGES).map(p => ({...p}));
  const saveList = async () => { S.page_list = list; delete S.c; await DB.saveSettings(S); A.resetSettingsCache(); };
  const draw = () => {
    if (!list.some(p => p.key === polKey)) polKey = list[0]?.key || "";
    const meta = list.find(p => p.key === polKey);
    const text = meta ? ((S.pages || {})[polKey] ?? A.PAGE_TEXT[polKey] ?? "") : "";
    $("#view").innerHTML = head("Policies & pages", "Add, edit, rename, reorder or remove pages such as Privacy Policy, Disclaimer or Copyright Policy. Pages ticked “In footer” appear at the bottom of every page.") +
    `<div class="acard"><h2>Your pages</h2>${list.map((p, i) => `<div class="arow"><div class="t"><strong>${esc(p.title)}</strong><small>${esc(A.pageHref(p.key))}</small></div><div class="aact"><label class="switch" style="margin:0"><input type="checkbox" data-foot="${i}"${p.footer ? " checked" : ""}> In footer</label><button class="mini${p.key === polKey ? " on" : ""}" data-edit="${i}">Edit</button><button class="mini" data-up="${i}" aria-label="Move up">↑</button><a class="mini" style="text-decoration:none;display:inline-flex;align-items:center" target="_blank" rel="noopener" href="${A.pageHref(p.key)}">View</a><button class="mini del" data-del="${i}">Delete</button></div></div>`).join("") || `<p class="empty">No pages.</p>`}
    <form id="npf" class="inline-form" style="margin-top:14px"><input name="title" required placeholder="New page title, e.g. Refund Policy" aria-label="New page title"><button class="btn btn-gold" type="submit">+ Add page</button></form></div>
    ${meta ? `<form id="pgf" class="acard"><h2>Edit: ${esc(meta.title)}</h2><div class="fgrid-form"><label>Page title (also shown in the footer)<input name="title" value="${esc(meta.title)}" required></label><label>Short line under the title (optional)<input name="subtitle" value="${esc(meta.subtitle || "")}"></label></div>
    <label>Page content<textarea name="t" rows="20" style="font-size:15px;line-height:1.6">${esc(text)}</textarea><span class="help">Formatting: start a line with ## for a heading, - for a bullet, 1. for a numbered list. **bold** · [link text](https://…). Fill-ins from Settings: {{company}} {{site}} {{email}} {{phone}} {{address}} {{gname}} {{gemail}} {{gphone}}</span></label>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-gold" type="submit">Save page</button><a class="btn btn-ghost" href="${A.pageHref(meta.key)}" target="_blank" rel="noopener">View page ↗</a>${A.PAGE_TEXT[polKey] && (S.pages || {})[polKey] != null ? `<button class="btn btn-danger" type="button" id="pgreset">Restore original text</button>` : ""}</div><p class="status" id="pgs"></p></form>` : ""}`;
  };
  draw();
  $("#view").addEventListener("change", async e => { const i = e.target.dataset.foot; if (i == null) return; list[+i].footer = e.target.checked; await saveList(); A.toast(e.target.checked ? "Shown in footer" : "Removed from footer"); });
  $("#view").addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.edit) { polKey = list[+b.dataset.edit].key; draw(); $("#pgf").scrollIntoView({behavior:"smooth"}); }
    if (b.dataset.up) { const i = +b.dataset.up; if (i > 0) { [list[i - 1], list[i]] = [list[i], list[i - 1]]; await saveList(); draw(); } }
    if (b.dataset.del && armed(b)) { const p = list.splice(+b.dataset.del, 1)[0]; const pg = {...(S.pages || {})}; delete pg[p.key]; S.pages = pg; await saveList(); A.toast("Page deleted"); draw(); }
    if (b.id === "pgreset" && armed(b)) { const pg = {...(S.pages || {})}; delete pg[polKey]; S.pages = pg; await saveList(); A.toast("Original text restored"); draw(); }
  });
  $("#view").addEventListener("submit", async e => {
    e.preventDefault(); const f = e.target;
    if (f.id === "npf") {
      const title = f.elements.title.value.trim(); if (!title) return;
      let key = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "page"; while (list.some(p => p.key === key)) key += "-2";
      list.push({key, title, footer:true}); S.pages = {...(S.pages || {}), [key]: `## ${title}\n\nWrite this page's content here.`};
      await saveList(); polKey = key; A.toast("Page added — now write its content"); draw(); $("#pgf").scrollIntoView({behavior:"smooth"});
    }
    if (f.id === "pgf") {
      const meta = list.find(p => p.key === polKey); meta.title = f.elements.title.value.trim() || meta.title; meta.subtitle = f.elements.subtitle.value.trim();
      S.pages = {...(S.pages || {}), [polKey]: f.elements.t.value}; S.pages_updated = {...(S.pages_updated || {}), [polKey]: A.nowISO()};
      await saveList(); $("#pgs").textContent = "Saved — live on the website."; A.toast("Page saved"); setTimeout(draw, 600);
    }
  });
}

/* ================= SETTINGS ================= */
async function getS() { A.resetSettingsCache(); return await A.getSettings(); }
async function settings() {
  const S = await getS(), ad = S.ads || {};
  const t = (k, l, ph = "", type = "text") => `<label>${esc(l)}<input name="${k}" type="${type}" value="${esc(S[k] || "")}" placeholder="${esc(ph)}"></label>`;
  $("#view").innerHTML = head("Settings", "Contact details, social media links, ads and your password.") +
  `<form id="sf"><div class="acard"><h2>Website</h2><div class="fgrid-form">${t("site_name","Website name")}${t("tagline","Tagline")}${t("company","Company / legal name (shown on policies)","ONEVERSE")}</div></div>
  <div class="acard"><h2>Grievance Officer</h2><p class="muted small">Shown on the Grievance Redressal and Support Policy page.</p><div class="fgrid-form">${t("grievance_name","Name")}${t("grievance_email","Email","grievance@yourdomain.com","email")}${t("grievance_phone","Phone","+91 …","tel")}</div></div>
  <div class="acard"><h2>Contact &amp; social media</h2><p class="muted small">These appear on the Contact page, in the footer and as Follow buttons under every post. Leave a box empty to hide that button.</p><div class="fgrid-form">
    ${t("whatsapp","WhatsApp number","10-digit mobile", "tel")}${t("phone","Phone number","+91 …","tel")}${t("email","Email","hello@yourdomain.com","email")}${t("address","Address / Find us","City, State")}
    ${t("instagram","Instagram page link","https://instagram.com/…","url")}${t("linkedin","LinkedIn page link","https://linkedin.com/company/…","url")}${t("facebook","Facebook page link","https://facebook.com/…","url")}${t("youtube","YouTube channel link","https://youtube.com/@…","url")}${t("x","X (Twitter) link","https://x.com/…","url")}${t("telegram","Telegram channel link","https://t.me/…","url")}</div></div>
  <div class="acard"><h2>Finance page</h2><label>Disclaimer<textarea name="finance_note" rows="3">${esc(S.finance_note || "")}</textarea></label><label>Consent text on application forms<textarea name="consent_text" rows="2">${esc(S.consent_text || "")}</textarea></label></div>
  <button class="btn btn-gold" type="submit">Save settings</button><p class="status" id="ss"></p></form>
  <div class="acard" style="margin-top:20px"><h2>Change password</h2><form id="pf" class="row2"><label>New password<input name="p1" type="password" minlength="8" required autocomplete="new-password"></label><label>Repeat password<input name="p2" type="password" minlength="8" required autocomplete="new-password"></label><div><button class="btn btn-gold" type="submit">Update password</button><p class="status" id="ps"></p></div></form></div>
  ${A.MODE === "demo" ? `<div class="acard"><h2>Demo data</h2><p class="muted small">Puts the sample content back and clears leads and messages in this browser.</p><button class="btn btn-danger" id="reset">Reset demo data</button></div>` : ""}`;
  $("#sf").addEventListener("submit", async e => {
    e.preventDefault(); const d = Object.fromEntries(new FormData(e.target));
    
    for (const k of ["instagram","linkedin","facebook","youtube","x","telegram"]) if (d[k] && !A.safeUrl(d[k])) { $("#ss").className = "status err"; $("#ss").textContent = `The ${k} link must start with https://`; return; }
    delete S.c; await DB.saveSettings({...S, ...d}); A.resetSettingsCache(); $("#ss").className = "status"; $("#ss").textContent = "Saved."; A.toast("Settings saved");
  });
  $("#pf").addEventListener("submit", async e => { e.preventDefault(); const {p1, p2} = Object.fromEntries(new FormData(e.target)); const st = $("#ps"); if (p1 !== p2) { st.className = "status err"; st.textContent = "Passwords don't match."; return; } try { await DB.auth.changePassword(p1); e.target.reset(); st.className = "status"; st.textContent = "Password updated."; } catch (err) { st.className = "status err"; st.textContent = err.message; } });
  const r = $("#reset"); if (r) r.addEventListener("click", async e => { if (!armed(e.target)) return; await DB.reset(); A.toast("Demo data reset"); route(); });
}

/* ---------- boot ---------- */
try { if (await DB.auth.isAdmin()) start(); else login(); }
catch (err) { root.innerHTML = `<div class="login"><div class="mbox"><h2>Can't reach the database</h2><p class="muted">${esc(err.message)}</p><p>Check SUPABASE_URL and SUPABASE_ANON_KEY in config.js.</p></div></div>`; }
})();
