/* ONEVERSE — shared core: data layer, helpers, header & footer. */
(() => {
const CFG = Object.assign({SITE_NAME:"ONEVERSE", SITE_URL:"", SUPABASE_URL:"", SUPABASE_ANON_KEY:"", AI_SEARCH_ENDPOINT:""}, window.AIO_CONFIG || {});
const MODE = CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY ? "live" : "demo";
const DEMO_PW_HASH = "3de2147b2d5a5bedc288e3d836b77f0639f3cf2987f8ced5e94a21a19cc04418"; // "ChangeThis123!"

/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
const nowISO = () => new Date().toISOString();
const day = n => new Date(Date.now() - n * 86400000).toISOString();
const safeUrl = u => { if (!String(u || "").trim()) return ""; try { const x = new URL(String(u || "").trim(), location.href); return ["http:", "https:"].includes(x.protocol) ? x.href : ""; } catch { return ""; } };
const safeImg = u => /^data:image\//.test(u || "") ? u : safeUrl(u);
const fmtDate = d => d ? new Date(d).toLocaleDateString("en-IN", {day:"numeric", month:"short", year:"numeric"}) : "";
const fmtDateTime = d => d ? new Date(d).toLocaleString("en-IN", {day:"numeric", month:"short", year:"numeric", hour:"numeric", minute:"2-digit"}) : "";
const timeAgo = d => { const s = (Date.now() - new Date(d)) / 1000; if (s < 60) return "just now"; if (s < 3600) return Math.floor(s/60) + " min ago"; if (s < 86400) return Math.floor(s/3600) + " h ago"; if (s < 604800) return Math.floor(s/86400) + " days ago"; return fmtDate(d); };
const inr = n => isFinite(n) ? "₹" + Math.round(n).toLocaleString("en-IN") : "—";
const domain = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return ""; } };
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const readTime = t => Math.max(1, Math.round(String(t || "").split(/\s+/).length / 200));
const ytId = u => { const m = String(u || "").match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ""; };
const ytThumb = u => { const id = ytId(u); return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : ""; };
const postUrl = p => `post.html#${encodeURIComponent(p.id)}`;
let tt;
const toast = m => { let t = $("#toast"); if (!t) { t = document.createElement("div"); t.id = "toast"; t.className = "toast"; t.setAttribute("role", "status"); document.body.appendChild(t); } t.textContent = m; t.classList.add("show"); clearTimeout(tt); tt = setTimeout(() => t.classList.remove("show"), 3000); };
async function sha256(s) { if (!(window.crypto && crypto.subtle)) return null; const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join(""); }
const loadScript = src => new Promise((res, rej) => { if ([...document.scripts].some(s => s.src === src)) return res(); const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src)); document.head.appendChild(s); });

/* simple formatting for post bodies: ## heading, ### sub, - list, 1. list, > quote, **bold**, [text](https://link) */
function fmtBody(src) {
  const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  let html = "", para = [], list = null;
  const flush = () => { if (para.length) { html += `<p>${para.map(inline).join("<br>")}</p>`; para = []; } if (list) { html += `<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join("")}</${list.t}>`; list = null; } };
  for (const raw of String(src || "").replace(/\r/g, "").split("\n")) {
    const l = raw.trim();
    if (!l) { flush(); continue; }
    let m;
    if ((m = l.match(/^###\s+(.*)/))) { flush(); html += `<h3>${inline(m[1])}</h3>`; }
    else if ((m = l.match(/^##\s+(.*)/))) { flush(); html += `<h2>${inline(m[1])}</h2>`; }
    else if ((m = l.match(/^>\s?(.*)/))) { flush(); html += `<blockquote>${inline(m[1])}</blockquote>`; }
    else if ((m = l.match(/^[-*]\s+(.*)/))) { if (para.length) flush(); if (!list || list.t !== "ul") { flush(); list = {t:"ul", items:[]}; } list.items.push(m[1]); }
    else if ((m = l.match(/^\d+[.)]\s+(.*)/))) { if (para.length) flush(); if (!list || list.t !== "ol") { flush(); list = {t:"ol", items:[]}; } list.items.push(m[1]); }
    else { if (list) flush(); para.push(l); }
  }
  flush();
  return html;
}

/* default text of the legal & information pages — the owner edits these in Admin → Policies & pages */
const PAGE_DEFS = [
 ["privacy-policy","Privacy Policy"],["disclaimer","Disclaimer"],["grievance-redressal","Grievance Redressal and Support Policy"],
 ["affiliate-disclosure","Affiliate Disclosure"],["copyright-policy","Copyright Policy"],["terms-and-conditions","Terms and Conditions"],["important-information","Important Information"]
];
const PAGE_TEXT = {
"privacy-policy": `This Privacy Policy explains how {{company}} ("we", "us") collects, uses and protects personal data when you use the {{site}} website.

## Information we collect
- **Details you give us:** name, mobile number, email, PAN, the last 4 digits of Aadhaar, city, income, loan or card requirement, and anything you write in our forms, comments or messages.
- **Details saved while you type:** on application forms, what you enter may be saved before you press Submit so our team can help you complete your application.
- **Technical data:** basic information your browser sends, such as device type and pages visited.

## Why we use it
- To respond to your enquiry or application and contact you by phone, WhatsApp or email.
- To connect you, with your consent, with a bank, NBFC or other institution relevant to your request.
- To send updates you subscribed to. You can unsubscribe at any time.
- To keep the website secure and improve it.

## Sharing
We do not sell your personal data. We share it only with the institution relevant to your request (with your consent), with service providers who host our website and database, or when required by law.

## Storage and security
Data is stored on secure servers and only authorised staff can access it. We keep it only as long as needed for the purpose it was collected, or as required by law.

## Your rights
Under the Digital Personal Data Protection Act, 2023 you may ask to access, correct or delete your data, or withdraw consent. Write to {{gemail}} — see our [Grievance Redressal and Support Policy](grievance-redressal.html).

## Children
This website is not intended for anyone under 18, and we do not knowingly collect their data.

## Changes
We may update this policy. The date below shows the latest version.

Contact: {{email}} · {{address}}`,

"disclaimer": `The information on {{site}}, operated by {{company}}, is for general information only.

## Not financial advice
We are an information and enquiry platform. We are **not** a bank, NBFC, insurer, stock broker or registered financial adviser. Nothing on this website is financial, investment, tax or legal advice. Please consult a qualified professional before making decisions.

## Loans and credit cards
Approval, interest rates, fees, limits and all terms are decided solely by the respective bank or financial institution under its own policies. Submitting an enquiry does not guarantee approval. Calculators on this site give estimates only.

## Accuracy
We try to keep content accurate and up to date, but news, rates, job notifications and government schemes change. Always verify details on the official website before acting.

## External links
Links to other websites are provided for convenience. We do not control and are not responsible for their content, offers or privacy practices.

## Safety
We will never ask for your OTP, PIN, CVV, password or full card number. If anyone claiming to be from {{site}} asks for these, do not share them and report it to the cyber crime helpline 1930.

## Limitation of liability
To the extent permitted by law, {{company}} is not liable for any loss arising from use of this website or reliance on its content.`,

"grievance-redressal": `{{company}} is committed to resolving complaints and questions about {{site}} quickly and fairly.

## How to reach us
- **Support email:** {{email}}
- **Phone / WhatsApp:** {{phone}}
- **Contact form:** [Contact us](contact.html)

## Grievance Officer
In line with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the Digital Personal Data Protection Act, 2023:

- **Name:** {{gname}}
- **Email:** {{gemail}}
- **Phone:** {{gphone}}
- **Address:** {{address}}

## What you can raise
- Problems with an enquiry or application you submitted
- Requests to access, correct or delete your personal data, or withdraw consent
- Content you believe is incorrect, harmful or infringes your rights
- Comments or posts you want reviewed or removed

## Timelines
1. We acknowledge your complaint within **24 hours**.
2. We aim to resolve it within **15 days** of receipt.
3. If more time is needed, we will tell you why and when to expect a reply.

Please include your name, contact details, a clear description and any reference number (shown after you submit an application).

## Escalation
If you are not satisfied with our response, you may write again to the Grievance Officer marked "Escalation". For complaints about a bank or NBFC itself, you can also use the RBI Complaint Management System at [cms.rbi.org.in](https://cms.rbi.org.in/).`,

"affiliate-disclosure": `Some links on {{site}} are affiliate or referral links.

## What this means
If you click such a link and apply for a product — for example a loan, credit card or service — {{company}} may receive a commission or referral fee from the provider. **This does not cost you anything extra.**

## Our approach
- We aim to show options that are genuinely useful, not just the ones that pay us.
- Payments from partners do not change the terms you are offered; those are set by the provider.
- Sponsored content and advertisements are labelled as such.

## Your choice
You are never obliged to use any link on this website. Compare options and read the provider's terms before applying.

Questions? Write to {{email}}.`,

"copyright-policy": `All original content on {{site}} — including text, articles, logos, graphics and videos — is owned by {{company}} or used with permission, and is protected by the Copyright Act, 1957.

## What you may do
- Read and share links to our pages.
- Quote short extracts with clear credit and a link back to the original page.

## What you may not do
- Copy, republish or sell our content in full without written permission.
- Remove copyright or credit notices.

## Third-party content
Some images, videos and logos belong to their respective owners and are used for identification, news reporting or with permission.

## Reporting infringement
If you believe content on this website infringes your copyright, email {{gemail}} with:
1. Your name and contact details
2. A description of the original work
3. The exact page link where it appears
4. A statement that you own the rights or are authorised to act for the owner

We will review it and, where appropriate, remove the content promptly.`,

"terms-and-conditions": `By using {{site}}, operated by {{company}}, you agree to these Terms and Conditions. If you do not agree, please do not use the website.

## Use of the website
- You must be 18 or older to submit an application or enquiry.
- Information you submit must be true and your own.
- You will not misuse the website — for example by posting spam, abusive or unlawful content, or attempting to hack or overload it.

## Applications and enquiries
Submitting a form sends your details to us so we can contact you and, with your consent, connect you with a suitable institution. It is not an application to a bank and does not guarantee approval. See our [Disclaimer](disclaimer.html).

## Comments
You are responsible for your comments. We may edit or remove any comment, and may turn comments off, at our discretion.

## Content and links
Content is for general information. External links are provided for convenience; their terms apply when you use them.

## Intellectual property
See our [Copyright Policy](copyright-policy.html).

## Privacy
Our [Privacy Policy](privacy-policy.html) explains how we handle your data.

## Changes
We may update these terms at any time. Continued use of the website means you accept the updated terms.

## Governing law
These terms are governed by the laws of India. Courts at {{address}} shall have jurisdiction.`,

"important-information": `Useful official helplines and reminders. Always confirm details on the official website.

## National helplines
- **Emergency (police, fire, ambulance):** 112
- **Cyber crime and online fraud:** 1930 · [cybercrime.gov.in](https://cybercrime.gov.in/)
- **Women helpline:** 181
- **Child helpline:** 1098
- **National Consumer Helpline:** 1915 · [consumerhelpline.gov.in](https://consumerhelpline.gov.in/)

## Banking complaints
If your bank or NBFC does not resolve a complaint, you can file it with the RBI at [cms.rbi.org.in](https://cms.rbi.org.in/).

## Stay safe
- Never share OTP, PIN, CVV or passwords with anyone — not even someone claiming to be from a bank.
- Apply for jobs and schemes only on official websites ending in .gov.in or .nic.in.
- No genuine employer or government scheme asks for a fee to "confirm" your selection.`
};

/* ---------- seed data (demo mode first run) ---------- */
function seed() {
  const cats = [
    {id:"c-nat", kind:"news", name:"National", parent_id:null, sort:1},
    {id:"c-world", kind:"news", name:"World", parent_id:null, sort:2},
    {id:"c-biz", kind:"news", name:"Business & Economy", parent_id:null, sort:3},
    {id:"c-ca", kind:"news", name:"Current Affairs", parent_id:null, sort:4},
    {id:"a-fin", kind:"article", name:"Finance", parent_id:null, sort:1},
    {id:"a-fin-loans", kind:"article", name:"Loans", parent_id:"a-fin", sort:1},
    {id:"a-fin-cards", kind:"article", name:"Credit Cards", parent_id:"a-fin", sort:2},
    {id:"a-fin-tax", kind:"article", name:"Saving & Tax", parent_id:"a-fin", sort:3},
    {id:"a-edu", kind:"article", name:"Education & Careers", parent_id:null, sort:2},
    {id:"a-edu-sch", kind:"article", name:"Scholarships", parent_id:"a-edu", sort:1},
    {id:"a-edu-exam", kind:"article", name:"Exams", parent_id:"a-edu", sort:2},
    {id:"a-safe", kind:"article", name:"Digital Safety", parent_id:null, sort:3},
    {id:"a-safe-fraud", kind:"article", name:"Fraud Awareness", parent_id:"a-safe", sort:1},
    {id:"l-hire", kind:"link", name:"Hirings", parent_id:null, sort:1},
    {id:"l-gov", kind:"link", name:"Government", parent_id:null, sort:2},
    {id:"l-edu", kind:"link", name:"Education", parent_id:null, sort:3},
    {id:"l-sch", kind:"link", name:"Scholarships", parent_id:null, sort:4},
    {id:"l-use", kind:"link", name:"Useful websites", parent_id:null, sort:5},
    {id:"v-exp", kind:"video", name:"Explainers", parent_id:null, sort:1},
    {id:"v-news", kind:"video", name:"News updates", parent_id:null, sort:2}
  ];
  const P = (id, type, category_id, subcategory_id, d, title, description, body, extra = {}) => ({id, type, category_id, subcategory_id, date:day(d), title, description, body, image:"", source_link:"", links:[], comments_enabled:true, published:true, featured:false, views:0, created_at:day(d), ...extra});
  const posts = [
    P("n1","news","c-nat",null,0,"How to check if a government scheme announcement is genuine","Before you share or apply, confirm the scheme on the official portal and the Press Information Bureau.","Messages about new government schemes spread fast on social media, and some of them are fake.\n\n## Four quick checks\n1. Look for the scheme on the ministry's official website or india.gov.in.\n2. Search PIB Fact Check for the viral claim.\n3. Never pay a \"registration fee\" through an unknown link.\n4. Official websites end in .gov.in or .nic.in.\n\n> If a message creates urgency — \"last date today\" — slow down and verify first.",{featured:true,links:[{label:"PIB Fact Check",url:"https://pib.gov.in/factcheck.aspx"},{label:"National Portal of India",url:"https://www.india.gov.in/"}]}),
    P("n2","news","c-world",null,1,"Reading world news well: five habits that help","Compare sources, check dates and separate reporting from opinion when following international stories.","International stories change quickly, and early reports are often corrected.\n\n- Read at least two reputable outlets.\n- Check the publish date before sharing.\n- Look for the original statement or document.\n- Treat early casualty or market numbers as provisional.\n- Separate news reports from opinion columns."),
    P("n3","news","c-nat",null,2,"Digital documents: what you can keep in DigiLocker","Many certificates and IDs can be stored and shared digitally through the government's DigiLocker service.","DigiLocker lets you fetch issued documents — such as driving licences, vehicle registration and many education certificates — directly from the issuing body.\n\nSign in only at **digilocker.gov.in** or the official app.",{links:[{label:"DigiLocker",url:"https://www.digilocker.gov.in/"}]}),
    P("n4","news","c-biz",null,1,"Repo rate explained in two minutes","The repo rate is the rate at which the RBI lends to banks — and it influences loan EMIs.","When the Reserve Bank of India changes the repo rate, banks' borrowing costs change. Loans linked to an external benchmark often reset, so EMIs can go up or down.\n\nCheck the latest policy rate on the RBI website.",{links:[{label:"Reserve Bank of India",url:"https://www.rbi.org.in/"}]}),
    P("n5","news","c-ca",null,0,"What a credit score is and why lenders check it","A three-digit score from a credit bureau summarises how you have repaid past credit.","Scores in India usually run from 300 to 900. Paying EMIs and card bills on time, keeping card use moderate and avoiding many loan applications at once all help."),
    P("n6","news","c-ca",null,3,"Scholarship season: where to look","The National Scholarship Portal lists central and many state scholarships in one place.","Create one profile on the National Scholarship Portal, check eligibility for each scheme, and keep income certificates, marksheets and bank details ready before the deadline.",{links:[{label:"National Scholarship Portal",url:"https://scholarships.gov.in/"}]}),
    P("a1","article","a-fin","a-fin-loans",2,"A simple guide to loan enquiries","Understand loan types, eligibility factors and why you should read the terms carefully.","## Compare more than the interest rate\nLook at the processing fee, tenure, prepayment charges and whether the lender is registered with the RBI.\n\n## Check affordability\nUse an EMI calculator and keep all your EMIs within about half of your monthly income.\n\n## Documents usually asked for\n- PAN card and address proof\n- Salary slips or income tax returns\n- Bank statements for the last 6 months"),
    P("a2","article","a-fin","a-fin-cards",4,"Credit cards: choosing one that suits your spending","Annual fees, reward categories and interest-free periods matter more than the welcome offer.","Match the card to where you spend most — fuel, groceries, travel or online shopping.\n\nAlways pay the **full** bill by the due date: card interest is far higher than most loans."),
    P("a3","article","a-safe","a-safe-fraud",5,"Staying safe from online financial fraud","No bank will ask for your OTP, PIN or password. Here's how to spot common scams.","Be wary of urgent calls about KYC updates, prize money or blocked accounts. Do not install screen-sharing apps at a caller's request.\n\nReport fraud on the national cybercrime helpline **1930** or at [cybercrime.gov.in](https://cybercrime.gov.in/)."),
    P("a4","article","a-edu","a-edu-sch",6,"Applying for scholarships: a checklist","Keep these documents ready before the scholarship window opens.","- Aadhaar-seeded bank account\n- Income certificate\n- Previous year marksheet\n- Fee receipt from your institution\n- Caste or disability certificate, if applicable"),
    P("a5","article","a-fin","a-fin-tax",7,"Old vs new tax regime: questions to ask yourself","Which regime suits you depends on the deductions you actually claim.","List the deductions you claim today — such as Section 80C investments, home-loan interest and HRA. If they are small, the new regime may work out simpler. Use the calculator on the income tax e-filing portal to compare."),
    P("a6","article","a-edu","a-edu-exam",8,"Preparing for competitive exams on a budget","Free official resources can take you a long way.","Use official syllabus PDFs from the exam body, previous year papers, and free courses on SWAYAM. Make a weekly timetable and revise every Sunday.")
  ];
  const lead = (label, type, required = true, extra = {}) => ({id: uid().slice(0, 8), label, type, required, options: "", placeholder: "", help: "", ...extra});
  const forms = [
    {id:"f-loan", key:"loan", sort:1, active:true, save_partial:true, title:"Loan application", question:"Looking for a loan?", description:"Personal, business, home, education and other loans. Share your requirement and our team will contact you.", button:"Apply for a loan",
     fields:[lead("Full name","text"),lead("Mobile number","tel"),lead("Email","email"),lead("PAN card number","pan"),lead("Aadhaar (last 4 digits)","aadhaar4",true,{help:"For your safety we only collect the last 4 digits."}),lead("Type of loan","select",true,{options:"Personal loan, Business loan, Home loan, Education loan, Vehicle loan, Gold loan, Loan against property, Other"}),lead("Required loan amount (₹)","amount"),lead("Tenure","select",true,{options:"6 months, 1 year, 2 years, 3 years, 5 years, 7 years, 10 years, 15 years, 20 years or more"}),lead("Monthly income (₹)","amount",false),lead("City","text",false),lead("Anything else we should know?","textarea",false)]},
    {id:"f-card", key:"credit-card", sort:2, active:true, save_partial:true, title:"Credit card enquiry", question:"Explore credit cards", description:"Tell us how you spend and we'll suggest suitable cards and official application routes.", button:"Explore credit cards",
     fields:[lead("Full name","text"),lead("Mobile number","tel"),lead("Email","email"),lead("PAN card number","pan"),lead("Employment type","select",true,{options:"Salaried, Self-employed, Business owner, Student, Retired"}),lead("Monthly income (₹)","amount"),lead("Card preference","select",false,{options:"Lifetime free, Shopping & cashback, Travel, Fuel, Premium, Not sure"}),lead("City","text",false)]},
    {id:"f-guide", key:"guidance", sort:3, active:true, save_partial:true, title:"Financial guidance request", question:"Need financial guidance?", description:"Questions about loans, cards, credit scores or planning? Send your requirement for a general information call-back.", button:"Request guidance",
     fields:[lead("Full name","text"),lead("Mobile number","tel"),lead("Email","email",false),lead("Topic","select",true,{options:"Loan options, Credit score, Credit cards, Debt management, Savings & planning, Other"}),lead("Your question","textarea")]}
  ];
  const V = (id, cat, d, title, description) => ({id, category_id:cat, date:day(d), title, description, youtube_url:"", thumbnail:"", featured:false, published:true, created_at:day(d)});
  const videos = [V("v1","v-exp",1,"Welcome to ONEVERSE — a quick tour","A short walkthrough of the sections and how to search the site."),V("v2","v-exp",3,"How to use an EMI calculator","See how amount, rate and tenure change your monthly instalment."),V("v3","v-news",0,"Weekly news round-up","The week's key national and world headlines in five minutes."),V("v4","v-exp",5,"Spotting online payment scams","Common tricks fraudsters use, and how to stay safe.")];
  const L = (id, cat, title, url, org, description, extra = {}) => ({id, category_id:cat, title, url, org, description, last_date:null, published:true, created_at:nowISO(), ...extra});
  const links = [
    L("l1","l-hire","National Career Service — job listings","https://www.ncs.gov.in/","Ministry of Labour & Employment","Search verified government and private job vacancies and register for job fairs."),
    L("l2","l-hire","Staff Selection Commission — recruitment notices","https://ssc.gov.in/","SSC","Official notifications for CGL, CHSL, MTS, GD and other central recruitment exams."),
    L("l3","l-hire","UPSC — examinations and recruitment","https://upsc.gov.in/","UPSC","Civil services and other central recruitment notifications and online applications."),
    L("l4","l-hire","India Post GDS online engagement","https://indiapostgdsonline.gov.in/","India Post","Gramin Dak Sevak recruitment applications and results."),
    L("l5","l-gov","National Portal of India","https://www.india.gov.in/","Government of India","One gateway to central and state government services."),
    L("l6","l-gov","Aadhaar (UIDAI)","https://uidai.gov.in/","UIDAI","Update details, download e-Aadhaar and lock biometrics."),
    L("l7","l-gov","Income Tax e-Filing","https://www.incometax.gov.in/","Income Tax Department","File returns, link PAN and Aadhaar, and check refunds."),
    L("l8","l-gov","DigiLocker","https://www.digilocker.gov.in/","MeitY","Store and share government-issued documents digitally."),
    L("l9","l-edu","SWAYAM free online courses","https://swayam.gov.in/","Ministry of Education","Free courses from top Indian institutions, with certificates."),
    L("l10","l-edu","National Testing Agency","https://nta.ac.in/","NTA","JEE Main, NEET, CUET, UGC-NET notices and results."),
    L("l11","l-sch","National Scholarship Portal","https://scholarships.gov.in/","Government of India","Apply for central and state scholarships in one place."),
    L("l12","l-sch","Vidya Lakshmi education loans","https://www.vidyalakshmi.co.in/","Vidya Lakshmi","Apply for education loans from several banks through one form."),
    L("l13","l-use","Report cyber crime","https://cybercrime.gov.in/","MHA","Report online fraud and cyber crime. Helpline: 1930."),
    L("l14","l-use","RBI — official website","https://www.rbi.org.in/","Reserve Bank of India","Policy rates, notifications and consumer awareness.")
  ];
  const settings = {
    site_name: CFG.SITE_NAME, tagline: "One Platform • Endless Possibilities",
    email: "", phone: "", whatsapp: "", address: "Online digital information platform",
    instagram: "", linkedin: "", facebook: "", youtube: "", x: "", telegram: "",
    comments_enabled: true, comments_need_approval: false,
    ads: {t1:"", s1:"", l1:"", t2:"", s2:"", l2:""},
    finance_note: "ONEVERSE is an information and enquiry platform, not a bank, NBFC or lender. Final approval, interest rates and terms are decided only by the bank or financial institution under its own rules.",
    consent_text: "I agree to be contacted about this enquiry by phone, WhatsApp or email, and I confirm the details are mine.",
    company: "ONEVERSE", grievance_name: "", grievance_email: "", grievance_phone: "",
    pages: {}
  };
  return {categories:cats, posts, forms, videos, links, comments:[], leads:[], messages:[], subscribers:[], settings:[{id:1, data:settings}]};
}

/* ---------- DEMO driver (browser storage) ---------- */
const mem = {};
const LS = {
  key: t => "aio3_" + t,
  read(t) { try { const v = localStorage.getItem(this.key(t)); if (v) return JSON.parse(v); } catch {} return mem[t]; },
  write(t, v) { mem[t] = v; try { localStorage.setItem(this.key(t), JSON.stringify(v)); } catch (e) { if (/quota/i.test(e.name + e.message)) throw new Error("Browser storage is full. Use image links instead of uploads, or connect the database."); } }
};
function demoInit() {
  let ok = false; try { ok = !!localStorage.getItem(LS.key("posts")); } catch {}
  if (!ok && !mem.posts) { const s = seed(); for (const k in s) LS.write(k, s[k]); }
}
const applyQuery = (rows, o = {}) => {
  let r = rows.slice();
  if (o.eq) for (const [k, v] of Object.entries(o.eq)) r = r.filter(x => x[k] === v);
  if (o.order) r.sort((a, b) => { const A = a[o.order] ?? "", B = b[o.order] ?? ""; return (A > B ? 1 : A < B ? -1 : 0) * (o.desc ? -1 : 1); });
  if (o.limit) r = r.slice(0, o.limit);
  return r;
};
const Demo = {
  async list(t, o) { demoInit(); return applyQuery(LS.read(t) || [], o); },
  async get(t, id) { demoInit(); return (LS.read(t) || []).find(x => x.id === id) || null; },
  async insert(t, row) { demoInit(); const r = {id: uid(), created_at: nowISO(), ...row}; LS.write(t, [...(LS.read(t) || []), r]); return r; },
  async update(t, id, patch) { demoInit(); LS.write(t, (LS.read(t) || []).map(x => x.id === id ? {...x, ...patch} : x)); },
  async remove(t, id) { demoInit(); LS.write(t, (LS.read(t) || []).filter(x => x.id !== id)); },
  async settings() { demoInit(); return (LS.read("settings") || [])[0]?.data || {}; },
  async saveSettings(data) { const {c, ...rest} = data; LS.write("settings", [{id:1, data: rest}]); },
  async rpc(name, a) {
    demoInit();
    if (name === "save_lead") {
      const rows = LS.read("leads") || []; const i = rows.findIndex(x => x.id === a.p_id);
      if (i >= 0 && rows[i].submitted) return;
      const row = {id:a.p_id, form_key:a.p_form_key, form_title:a.p_form_title, data:a.p_data, submitted:a.p_submitted, status:"New", notes:"", created_at: i >= 0 ? rows[i].created_at : nowISO(), updated_at: nowISO()};
      if (i >= 0) rows[i] = {...rows[i], ...row, status: rows[i].status, notes: rows[i].notes}; else rows.push(row);
      LS.write("leads", rows);
    }
    if (name === "bump_views") { const rows = LS.read("posts") || []; const p = rows.find(x => x.id === a.p_id); if (p) { p.views = (p.views || 0) + 1; LS.write("posts", rows); } }
  },
  async upload(file) {
    if (file.size > 1500000) throw new Error("In demo mode files must be under 1.5 MB. Paste an image link instead, or connect the database.");
    return await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  },
  auth: {
    async signIn(id, pw) { if (String(id || "").trim().toLowerCase() !== "admin") throw new Error("Incorrect ID or password."); const h = await sha256(pw); const stored = (() => { try { return localStorage.getItem("aio3_pw"); } catch { return null; } })() || DEMO_PW_HASH; if ((h || "") !== stored && !(h === null && pw === "ChangeThis123!")) throw new Error("Incorrect ID or password."); try { sessionStorage.setItem("aio3_admin", "1"); } catch {} mem.admin = true; },
    async signOut() { try { sessionStorage.removeItem("aio3_admin"); } catch {} mem.admin = false; },
    async isAdmin() { try { return sessionStorage.getItem("aio3_admin") === "1" || !!mem.admin; } catch { return !!mem.admin; } },
    async changePassword(pw) { const h = await sha256(pw); if (!h) throw new Error("Open the site over https to change the password."); try { localStorage.setItem("aio3_pw", h); } catch {} }
  },
  async reset() { for (const k of Object.keys(seed())) { try { localStorage.removeItem(LS.key(k)); } catch {} delete mem[k]; } demoInit(); }
};

/* ---------- LIVE driver (Supabase) ---------- */
let sb;
async function client() {
  if (sb) return sb;
  await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js");
  sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
  return sb;
}
const chk = ({data, error}) => { if (error) throw new Error(error.message); return data; };
const Live = {
  async list(t, o = {}) { const c = await client(); let q = c.from(t).select("*"); if (o.eq) for (const [k, v] of Object.entries(o.eq)) q = q.eq(k, v); if (o.order) q = q.order(o.order, {ascending: !o.desc}); if (o.limit) q = q.limit(o.limit); return chk(await q) || []; },
  async get(t, id) { const c = await client(); return chk(await c.from(t).select("*").eq("id", id).maybeSingle()); },
  async insert(t, row) { const c = await client(); const r = {id: uid(), ...row}; chk(await c.from(t).insert(r)); return r; },
  async update(t, id, patch) { const c = await client(); chk(await c.from(t).update(patch).eq("id", id)); },
  async remove(t, id) { const c = await client(); chk(await c.from(t).delete().eq("id", id)); },
  async settings() { const c = await client(); const r = chk(await c.from("settings").select("data").eq("id", 1).maybeSingle()); return r?.data || seed().settings[0].data; },
  async saveSettings(data) { const {c: _c, ...rest} = data; const c = await client(); chk(await c.from("settings").upsert({id:1, data: rest})); },
  async rpc(name, a) { const c = await client(); return chk(await c.rpc(name, a)); },
  async upload(file) { const c = await client(); const path = `${new Date().toISOString().slice(0, 7)}/${uid()}-${file.name.replace(/[^\w.-]+/g, "_")}`; chk(await c.storage.from("media").upload(path, file, {upsert:false})); return c.storage.from("media").getPublicUrl(path).data.publicUrl; },
  auth: {
    async signIn(email, pw) { const c = await client(); chk(await c.auth.signInWithPassword({email, password: pw})); if (!(await Live.auth.isAdmin())) { await c.auth.signOut(); throw new Error("This account is not an admin. Add it to the admins table (see README)."); } },
    async signOut() { const c = await client(); await c.auth.signOut(); },
    async isAdmin() { const c = await client(); const {data} = await c.auth.getSession(); if (!data.session) return false; const r = await c.rpc("is_admin"); return r.data === true; },
    async changePassword(pw) { const c = await client(); chk(await c.auth.updateUser({password: pw})); }
  },
  async reset() { throw new Error("Not available in live mode."); }
};
const DB = MODE === "live" ? Live : Demo;

/* ---------- editable website content (Admin → Website content) ---------- */
const CONTENT_DEFAULTS = {
  logo_image: "", logo_height: 44, ticker_on: true, ticker_label: "Latest", tagline_on: false,
  menu: [{label:"News", link:"news.html"},{label:"Articles", link:"articles.html"},{label:"Media", link:"media.html"},{label:"Jobs", link:"links.html#l-hire"},{label:"Loans", link:"finance.html#loan"},{label:"Credit Cards", link:"finance.html#credit-card"},{label:"Business", link:"news.html#c-biz"}],
  more_label: "More",
  more: [{label:"Important Links", link:"links.html"},{label:"Important Information", link:"important-information.html"},{label:"Financial Guidance", link:"finance.html#guidance"},{label:"Contact Us", link:"contact.html"}],
  hero_kicker: "Your digital discovery platform", hero_title1: "Everything you need,", hero_title2: "in one place.",
  hero_text: "News, knowledge, finance, entertainment and services — trusted information and useful resources from one simple destination.",
  search_placeholder: "Search news, loans, jobs, videos…", hero_image: "",
  chips: [{text:"personal loan"},{text:"hirings"},{text:"scholarship"},{text:"credit score"},{text:"world news"},{text:"fraud"}],
  show_quick: true,
  quick: [
    {icon:"news", title:"World & Current Affairs", text:"National, international and daily updates", button:"Read the news", link:"news.html"},
    {icon:"bank", title:"Financial assistance", text:"Apply for loans in a few minutes", button:"Apply now", link:"finance.html#loan"},
    {icon:"card", title:"Compare & Apply", text:"Credit cards that suit your spending", button:"Explore cards", link:"finance.html#credit-card"},
    {icon:"play", title:"Latest media uploads", text:"Videos and explainers from our channel", button:"Watch now", link:"media.html"}],
  show_news: true, news_kicker: "Stay informed", news_heading: "Latest news", news_count: 4,
  show_articles: true, articles_kicker: "Ideas & knowledge", articles_heading: "Featured articles", articles_count: 3,
  show_finance: true, finance_kicker: "Financial services", finance_heading: "Find a service that fits your needs",
  show_videos: true, videos_kicker: "Watch & listen", videos_heading: "Latest videos", videos_count: 3,
  show_jobs: true, jobs_kicker: "Opportunities", jobs_heading: "Hirings", jobs_text: "Latest openings and official links — always apply on the official website.", jobs_cat: "l-hire", jobs_count: 4,
  show_contact: true, contact_kicker: "Get in touch", contact_heading1: "Have a question?", contact_heading2: "Let's connect.", contact_text: "Message us on social media or send a note — we read every message.", subscribe_heading: "Subscribe for updates", subscribe_text: "New news, articles and videos straight to your inbox.",
  news_title: "Latest news", news_sub: "National, world, business and current affairs — updated regularly.",
  articles_title: "Articles & guides", articles_sub: "Informative and trending articles, organised by topic.",
  finance_title: "Financial services", finance_sub: "Loans, credit cards and financial guidance — apply online in a few minutes.",
  media_title: "Videos", media_sub: "Latest uploads from our YouTube channel — tap any video to watch.",
  links_title: "Jobs & important links", links_sub: "Latest hirings and official government, education and scholarship links. Always apply on the official website.",
  contact_title1: "Contact us", contact_title2: "— we're here to help.", contact_sub: "Reach us on social media, chat on WhatsApp, or send a message with the form.", contact_form_title: "Send us a message",
  show_calc: true, emi_amount: 500000, emi_rate: 10.5, emi_years: 5, offers_cat: "", offers_heading: "Offers & apply links",
  footer_text: "News, knowledge, finance and useful resources from one simple destination.", footer_policies_title: "Policies",
  ad1_on: false, ad1_title: "", ad1_text: "", ad1_link: "", ad1_image: "",
  ad2_on: false, ad2_title: "", ad2_text: "", ad2_link: "", ad2_image: "",
  site_description: ""
};
const DEFAULT_PAGES = PAGE_DEFS.map(([key, title]) => ({key, title, footer: key !== "important-information"}));
const STATIC_PAGES = new Set(PAGE_DEFS.map(d => d[0]));
const pageHref = k => STATIC_PAGES.has(k) ? `${k}.html` : `page.html#${encodeURIComponent(k)}`;

/* ---------- shared UI ---------- */
let SETTINGS = null;
const getSettings = async () => {
  if (SETTINGS) return SETTINGS;
  const s = Object.assign(seed().settings[0].data, await DB.settings().catch(() => ({})));
  const c = {...CONTENT_DEFAULTS, ...(s.content || {})};
  // older saved ads → new fields
  if (s.ads && !s.content) for (const n of [1, 2]) if (s.ads["t" + n]) Object.assign(c, {["ad" + n + "_on"]: true, ["ad" + n + "_title"]: s.ads["t" + n], ["ad" + n + "_text"]: s.ads["s" + n] || "", ["ad" + n + "_link"]: s.ads["l" + n] || ""});
  s.c = c;
  s.page_list = Array.isArray(s.page_list) && s.page_list.length ? s.page_list : DEFAULT_PAGES;
  return (SETTINGS = s);
};
const ICON = {
  news:'<svg viewBox="0 0 40 40" fill="none" stroke="#e2c27f" stroke-width="2.5"><rect x="5" y="7" width="30" height="26" rx="3"/><path d="M11 15h18M11 21h18M11 27h10"/></svg>',
  article:'<svg viewBox="0 0 40 40" fill="none" stroke="#e2c27f" stroke-width="2.5"><path d="M10 5h15l7 7v23H10z"/><path d="M15 19h12M15 25h12"/></svg>',
  video:'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="#e2c27f" stroke-width="2.5"/><path d="M16 13l11 7-11 7z" fill="#e2c27f"/></svg>'
};
const imgTag = (src, alt = "") => src ? `<img loading="lazy" alt="${esc(alt)}" src="${esc(src)}" onerror="this.remove()">` : "";
const SOCIALS = [
  {k:"whatsapp", n:"WhatsApp", c:"#1f9d55", i:"WA", url: v => { const d = String(v).replace(/\D/g, ""); return d ? `https://wa.me/${d.length === 10 ? "91" + d : d}` : ""; }},
  {k:"instagram", n:"Instagram", c:"#c13584", i:"IG", url: safeUrl},
  {k:"linkedin", n:"LinkedIn", c:"#0a66c2", i:"in", url: safeUrl},
  {k:"facebook", n:"Facebook", c:"#1877f2", i:"f", url: safeUrl},
  {k:"youtube", n:"YouTube", c:"#e62117", i:"▶", url: safeUrl},
  {k:"x", n:"X (Twitter)", c:"#111", i:"X", url: safeUrl},
  {k:"telegram", n:"Telegram", c:"#229ed9", i:"TG", url: safeUrl}
];
const socialList = s => SOCIALS.map(x => ({...x, href: s[x.k] ? x.url(s[x.k]) : ""})).filter(x => x.href);

/* ONEVERSE logo: globe with orange ring + wordmark (power-symbol "O") */
let LOGO_N = 0;
function globeSVG(size = 64, id = "g" + (++LOGO_N)) {
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><defs>
  <radialGradient id="${id}b" cx="38%" cy="32%" r="70%"><stop offset="0" stop-color="#7cc4ff"/><stop offset=".55" stop-color="#1e6fd9"/><stop offset="1" stop-color="#0b3d91"/></radialGradient>
  <linearGradient id="${id}r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb020"/><stop offset="1" stop-color="#e8470c"/></linearGradient></defs>
  <g transform="rotate(-16 32 33)"><path d="M3 33 A29 9 0 0 1 61 33" fill="none" stroke="url(#${id}r)" stroke-width="3.5" stroke-linecap="round" opacity=".85"/></g>
  <circle cx="32" cy="32" r="21" fill="url(#${id}b)"/>
  <g fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"><ellipse cx="32" cy="32" rx="8.5" ry="21"/><path d="M11 32h42M14 21.5h36M14 42.5h36"/><path d="M32 11v42"/></g>
  <ellipse cx="25" cy="23" rx="7" ry="4.5" fill="#fff" opacity=".22"/>
  <g transform="rotate(-16 32 33)"><path d="M3 33 A29 9 0 0 0 61 33" fill="none" stroke="url(#${id}r)" stroke-width="4" stroke-linecap="round"/></g></svg>`;
}
function logoSVG(h = 44, dark = false) {
  const id = "l" + (++LOGO_N), w = Math.round(h * 262 / 64);
  return `<svg viewBox="0 0 262 64" width="${w}" height="${h}" role="img" aria-label="ONEVERSE"><defs>
  <linearGradient id="${id}t" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a1f"/><stop offset="1" stop-color="#e3360c"/></linearGradient></defs>
  <g>${globeSVG(64).replace('<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true">', '<svg x="0" y="0" width="64" height="64" viewBox="0 0 64 64">')}</g>
  <g fill="none" stroke="${dark ? "#fff" : "#0b3d91"}" stroke-width="5.5" stroke-linecap="round"><path d="M80.5 22.5 A13.5 13.5 0 1 0 97.5 22.5"/><path d="M89 15v15"/></g>
  <text x="106" y="47" font-family="Manrope,Arial,sans-serif" font-weight="800" font-size="33" textLength="152" lengthAdjust="spacingAndGlyphs"><tspan fill="${dark ? "#fff" : "#0b3d91"}">NE</tspan><tspan fill="url(#${id}t)">VERSE</tspan></text></svg>`;
}
const HOME_ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h5v-6h4v6h5V9.5"/></svg>';
const fill = (t, s) => String(t || "").replace(/\{\{(\w+)\}\}/g, (_, k) => ({company: s.company || s.site_name, site: s.site_name, email: s.email || "our support email", phone: s.phone || s.whatsapp || "—", address: s.address || "—", gname: s.grievance_name || "To be appointed", gemail: s.grievance_email || s.email || "our support email", gphone: s.grievance_phone || s.phone || "—", updated: fmtDate(nowISO())}[k] ?? ""));
async function renderShell(page) {
  const s = await getSettings();
  const h = decodeURIComponent(location.hash.slice(1));
  const head = document.createElement("div");
  const C = s.c;
  // which menu item is the current page? exact file+#filter first, then file alone
  const file = (location.pathname.split("/").pop() || "index.html").replace(/^$/, "index.html");
  const curFile = page === "post" ? "news.html" : file;
  const norm = l => { try { const u = new URL(l, location.href); return {same: u.origin === location.origin, f: u.pathname.split("/").pop() || "index.html", h: decodeURIComponent(u.hash.slice(1))}; } catch { return {}; } };
  const items = [...(C.menu || []).map(x => ({...x, grp:"menu"})), ...(C.more || []).map(x => ({...x, grp:"more"}))].map(x => ({...x, n: norm(x.link)}));
  const active = items.find(x => x.n.same && x.n.f === curFile && x.n.h && x.n.h === h) || items.find(x => x.n.same && x.n.f === curFile && !x.n.h) || items.find(x => x.n.same && x.n.f === curFile && !h);
  const moreOn = active?.grp === "more";
  const linkA = (x, extra = "") => { const on = x === active; const ext = x.n.same === false; return `<a href="${esc(safeUrl(x.link) ? x.link : "#")}"${ext ? ' target="_blank" rel="noopener"' : ""}${on ? ' class="on" aria-current="page"' : ""}${extra}>${esc(x.label)}</a>`; };
  const logoH = Math.min(80, Math.max(28, +C.logo_height || 44));
  const logo = (dark) => safeImg(C.logo_image) ? `<img src="${esc(safeImg(C.logo_image))}" alt="${esc(s.site_name)}" style="height:${dark ? Math.round(logoH * .9) : logoH}px;width:auto;display:block">` : logoSVG(dark ? Math.round(logoH * .9) : logoH, dark);
  head.innerHTML = `${C.ticker_on ? `<div class="topline"><div class="wrap"><span class="tick-label">${esc(C.ticker_label || "Latest")}</span><div class="ticker" aria-label="Latest headlines"><span id="ticker"></span></div><span class="today">${esc(new Date().toLocaleDateString("en-IN", {weekday:"short", day:"numeric", month:"short", year:"numeric"}))}</span></div></div>` : ""}
  <header class="site"><div class="wrap hrow">
    <a class="brand" href="index.html" aria-label="${esc(s.site_name)} home">${logo(false)}</a>
    <nav class="main" id="nav" aria-label="Main"><div class="nav-scroll"><a href="index.html" class="home-ic${page === "index" ? " on" : ""}" aria-label="Home"${page === "index" ? ' aria-current="page"' : ""}>${HOME_ICON}<span class="home-txt">Home</span></a>${items.filter(x => x.grp === "menu").map(x => linkA(x)).join("")}</div>
      ${items.some(x => x.grp === "more") ? `<div class="more"><button type="button" class="more-btn${moreOn ? " on" : ""}" id="moreBtn" aria-expanded="false" aria-controls="moreMenu">${esc(C.more_label || "More")} <span aria-hidden="true">▾</span></button>
        <div class="more-menu" id="moreMenu">${items.filter(x => x.grp === "more").map(x => linkA(x)).join("")}</div></div>` : ""}
    </nav>
  </div></header>`;
  document.body.prepend(...head.children);
  if (C.site_description && page === "index") { const md = document.querySelector('meta[name=description]'); if (md) md.content = C.site_description; }
  const soc = socialList(s);
  const foot = document.createElement("footer"); foot.className = "site";
  const co = esc(s.company || s.site_name);
  const fl = (arr) => arr.map(x => `<li>${linkA(x)}</li>`).join("");
  const fpages = s.page_list.filter(p => p.footer);
  foot.innerHTML = `<div class="wrap fgrid">
    <div><a class="brand" href="index.html" aria-label="${esc(s.site_name)} home">${logo(true)}</a><p style="margin-top:14px">${esc(C.footer_text)}</p>${soc.length ? `<div class="fsoc">${soc.map(x => `<a href="${esc(x.href)}" target="_blank" rel="noopener">${x.n}</a>`).join("")}</div>` : ""}</div>
    <div><h4>Explore</h4><ul>${fl(items.filter(x => x.grp === "menu"))}</ul></div>
    <div><h4>${esc(C.more_label === "More" ? "More" : C.more_label)}</h4><ul>${fl(items.filter(x => x.grp === "more"))}</ul></div>
    <div>${fpages.length ? `<h4>${esc(C.footer_policies_title || "Policies")}</h4><ul class="policies">${fpages.map(p => `<li><a href="${pageHref(p.key)}">${esc(p.title)}</a></li>`).join("")}</ul>` : ""}</div>
  </div><div class="wrap fbot"><span>© ${new Date().getFullYear()} ${co}. All rights reserved.</span><span>${esc(s.address || "")}</span></div>`;
  document.body.appendChild(foot);
  const cur = $(".nav-scroll a.on"); if (cur) cur.scrollIntoView({inline:"center", block:"nearest"});
  const mb = $("#moreBtn"), mm = $("#moreMenu");
  if (mb) mb.addEventListener("click", e => { e.stopPropagation(); const o = mm.classList.toggle("open"); mb.setAttribute("aria-expanded", o); });
  if (mb) document.addEventListener("click", e => { if (!e.target.closest(".more")) { mm.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); } });
  if (mb) document.addEventListener("keydown", e => { if (e.key === "Escape") { mm.classList.remove("open"); mb.setAttribute("aria-expanded", "false"); } });
  // same-page links that only change the #filter (Jobs, Loans, Business…) reload so the page shows the right section
  $("#nav").addEventListener("click", e => { const a = e.target.closest("a"); if (!a) return; const u = new URL(a.href, location.href); $("#nav").classList.remove("open"); if (u.pathname === location.pathname && u.hash !== location.hash && page !== "finance") { e.preventDefault(); location.hash = u.hash; location.reload(); } });
  // ticker
  DB.list("posts", {eq:{type:"news", published:true}, order:"date", desc:true, limit:6}).then(ps => {
    $("#ticker").innerHTML = ps.length ? ps.map(p => `<a href="${postUrl(p)}">${esc(p.title)}</a>`).join("") : "Welcome to " + esc(s.site_name);
  }).catch(() => {});
  return s;
}

window.AIO = {CONTENT_DEFAULTS, DEFAULT_PAGES, STATIC_PAGES, pageHref, logoSVG, globeSVG, PAGE_DEFS, PAGE_TEXT, fillPage: fill, CFG, MODE, DB, $, $$, esc, uid, nowISO, safeUrl, safeImg, fmtDate, fmtDateTime, timeAgo, inr, domain, debounce, readTime, ytId, ytThumb, postUrl, toast, fmtBody, loadScript, getSettings, renderShell, ICON, imgTag, socialList, SOCIALS, seed, resetSettingsCache: () => { SETTINGS = null; }};
})();
