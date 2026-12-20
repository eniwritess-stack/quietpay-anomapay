"use strict";
/* QuietPay demo logic. No funds move anywhere in this file.
   Pay Address creation tries the real AnomaPay SDK from a CDN and
   falls back to a clearly labelled simulation. Settlement is simulated. */

const $ = (id) => document.getElementById(id);

/* ---------- 1. Exposure timeline ---------- */
const MONTHS = [
  { event: "Month 1: first payday. 1,200 USDT lands from a foreign company wallet.", salary: "1,200 USDT, paid on the 28th", clients: "1 foreign payer", savings: "1,200 USDT balance", rent: "Not visible yet", habits: "Nothing yet" },
  { event: "Month 2: same amount, same day, same payer. A pattern is born.", salary: "1,200 USDT monthly, like clockwork", clients: "1 foreign payer, retainer style", savings: "2,150 USDT after small spends", rent: "Not visible yet", habits: "Pays for design tools monthly" },
  { event: "Month 3: Ada swaps 400 USDT and sends naira to a local exchange wallet.", salary: "1,200 USDT monthly", clients: "1 foreign payer", savings: "About 2,900 USDT kept onchain", rent: "Still not visible", habits: "Cashes out roughly a third each month" },
  { event: "Month 4: a second, smaller client pays 350 USDT for a one-off project.", salary: "1,200 USDT base plus side gigs", clients: "2 payers, one is a startup", savings: "About 3,600 USDT", rent: "Still not visible", habits: "Side income on top of retainer" },
  { event: "Month 5: Ada pays a landlord's agent wallet the naira equivalent of 450 USDT.", salary: "1,200 USDT monthly", clients: "2 payers", savings: "About 4,300 USDT", rent: "About 450 USDT equivalent, likely rent", habits: "Rent cycle now guessable" },
  { event: "Month 6: half a year of history. Anyone can replay every payday.", salary: "7,200 USDT earned in 6 months", clients: "2 payers, names guessable from their wallets", savings: "About 5,100 USDT", rent: "About 450 USDT equivalent", habits: "Saves roughly 40 percent of income" },
  { event: "Month 7: a scammer who found her address sends a fake invoice token.", salary: "1,200 USDT monthly, public knowledge", clients: "2 payers", savings: "About 5,800 USDT, a visible target", rent: "About 450 USDT equivalent", habits: "Known payday means timed phishing" },
  { event: "Month 8: her main client pays 3 days late. Her followers notice before she does.", salary: "Late payday, visible to everyone", clients: "Client cashflow now public too", savings: "About 6,400 USDT", rent: "About 450 USDT equivalent", habits: "No financial bad days in private" },
  { event: "Month 9: Ada negotiates a raise. The new amount, 1,450 USDT, is public instantly.", salary: "Raised to 1,450 USDT, everyone knows", clients: "2 payers", savings: "About 7,300 USDT", rent: "About 450 USDT equivalent", habits: "Every future negotiation starts exposed" },
  { event: "Month 10: a cousin asks for a loan. He has seen the balance.", salary: "1,450 USDT monthly", clients: "2 payers", savings: "About 8,100 USDT, family group chat knows", rent: "About 450 USDT equivalent", habits: "Saying no now needs an explanation" },
  { event: "Month 11: Ada moves savings to a second wallet. The link between wallets is public.", salary: "1,450 USDT monthly", clients: "2 payers", savings: "Split across 2 linked wallets", rent: "About 450 USDT equivalent", habits: "A fresh wallet does not reset privacy" },
  { event: "Month 12: one year in. Her address tells her whole financial story.", salary: "About 15,600 USDT earned this year", clients: "Every payer, every amount, every date", savings: "About 9,600 USDT across linked wallets", rent: "Rent, tools, cash-outs, all mapped", habits: "Permanent, searchable, free for anyone" }
];

let viewMode = "public";

function renderTimeline() {
  const month = Number($("month-slider").value);
  const data = MONTHS[month - 1];
  $("month-label").textContent = String(month);
  $("month-event").textContent = data.event;
  const fields = [
    ["Salary", data.salary],
    ["Clients", data.clients],
    ["Savings", data.savings],
    ["Rent", data.rent],
    ["Habits", data.habits]
  ];
  const list = $("exposure-list");
  list.innerHTML = "";
  fields.forEach(([name, value]) => {
    const li = document.createElement("li");
    const shown = viewMode === "public";
    if (!shown) li.className = "hidden-field";
    const f = document.createElement("span"); f.className = "field"; f.textContent = name;
    const v = document.createElement("span"); v.className = "value";
    v.textContent = shown ? value : "Shielded";
    li.append(f, v);
    list.appendChild(li);
  });
  if (viewMode === "public") {
    $("notebook").textContent =
      "\"Ada, Lagos designer. Earns " + (month >= 9 ? "1,450" : "1,200") +
      " USDT monthly, paid on the 28th. Balance about " +
      data.savings.replace(/^About /, "").replace(/ kept onchain| after small spends| balance| across linked wallets| split across 2 linked wallets/i, "") +
      ". Rent roughly 450 USDT equivalent. Best time to pitch her, scam her or ask her for money: just after payday.\"";
    $("notebook-foot").textContent = "Written by a stranger who only had her wallet address. No hacking, no leak, no permission needed.";
  } else {
    $("notebook").textContent =
      "\"Ada, Lagos designer. She shared a Pay Address for invoices. I cannot see her salary, her balance, her other clients or her rent. The shielded transfers hide amounts and parties onchain.\"";
    $("notebook-foot").textContent = "Honest limit: deposits into and withdrawals out of the shielded pool cross a visible boundary, so timing and boundary amounts can still leak clues. Inside the pool, transfers stay private.";
  }
}

function setView(mode) {
  viewMode = mode;
  $("view-public").classList.toggle("is-active", mode === "public");
  $("view-shielded").classList.toggle("is-active", mode === "shielded");
  $("view-public").setAttribute("aria-pressed", String(mode === "public"));
  $("view-shielded").setAttribute("aria-pressed", String(mode === "shielded"));
  renderTimeline();
}
$("view-public").addEventListener("click", () => setView("public"));
$("view-shielded").addEventListener("click", () => setView("shielded"));
$("month-slider").addEventListener("input", renderTimeline);
renderTimeline();

/* ---------- 2. Pay Address: real SDK first, labelled fallback ---------- */
const SDK_URLS = [
  "https://esm.sh/@anomaorg/anoma-app-sdk@2.0.1",
  "https://cdn.jsdelivr.net/npm/@anomaorg/anoma-app-sdk@2.0.1/+esm"
];

function withTimeout(promise, ms) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), ms))
  ]);
}

async function tryRealSdkAddress() {
  let lastError = null;
  for (const url of SDK_URLS) {
    try {
      const sdk = await withTimeout(import(url), 15000);
      if (typeof sdk.initSdk === "function") {
        try { await withTimeout(sdk.initSdk(), 10000); } catch (e) { /* keyring may still work */ }
      } else if (typeof sdk.initWasm === "function") {
        try { await withTimeout(sdk.initWasm(), 10000); } catch (e) { /* keyring may still work */ }
      }
      if (typeof sdk.createUserKeyring !== "function" || typeof sdk.getPayAddressFromKeyring !== "function") {
        throw new Error("SDK loaded but keyring functions are missing");
      }
      const keyring = sdk.createUserKeyring();
      const address = sdk.getPayAddressFromKeyring(keyring);
      const valid = typeof sdk.isValidPayAddress === "function" ? sdk.isValidPayAddress(address) : null;
      if (!address || valid === false) throw new Error("SDK returned an invalid Pay Address");
      return { address, valid };
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("SDK unavailable");
}

function simulatedAddress() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789";
  let body = "";
  bytes.forEach((b) => { body += alphabet[b % alphabet.length]; });
  return "qp_demo_simulated_" + body;
}

let currentAddress = null;
$("create-address").addEventListener("click", async () => {
  const btn = $("create-address");
  btn.disabled = true;
  $("address-status").textContent = "Creating your keyring in this browser. Trying the real AnomaPay SDK first...";
  try {
    const { address, valid } = await tryRealSdkAddress();
    currentAddress = address;
    $("address-status").innerHTML = "<span class=\"badge badge-real\">Real SDK</span> Pay Address created with @anomaorg/anoma-app-sdk" + (valid ? " and validated by the SDK." : ".");
    $("address-kind").textContent = "This is a real AnomaPay Pay Address format, generated locally from a fresh demo keyring. The keyring is not stored, so this address cannot receive or spend real funds. That is deliberate for a demo.";
  } catch (err) {
    currentAddress = simulatedAddress();
    $("address-status").innerHTML = "<span class=\"badge\">Simulated</span> The AnomaPay SDK could not load in this browser session, so QuietPay made a simulated address instead.";
    $("address-kind").textContent = "Simulated address, not a real Pay Address. It only shows the idea: one shareable string for invoices that does not expose your balance. On a connection where the SDK loads, this step uses the real SDK and says so.";
  }
  $("address-value").textContent = currentAddress;
  $("address-box").hidden = false;
  btn.disabled = false;
  btn.textContent = "Create a fresh demo Pay Address";
});

$("copy-address").addEventListener("click", async () => {
  if (!currentAddress) return;
  try {
    await navigator.clipboard.writeText(currentAddress);
    $("copy-address").textContent = "Copied";
    setTimeout(() => { $("copy-address").textContent = "Copy"; }, 1600);
  } catch (e) {
    $("copy-address").textContent = "Select and copy manually";
  }
});

/* ---------- 3. Guided private payment (simulated settlement) ---------- */
const STEPS = [
  {
    title: "Invoice",
    heading: "Ada sends an invoice with her Pay Address",
    body: "Instead of a wallet address, Ada puts her Pay Address on the invoice: 1,200 USDT for March design work. The Pay Address lets the client pay her without giving the world a window into her money.",
    sees: [["Client", "The invoice and the Pay Address"], ["Strangers", "Nothing yet"], ["Ada", "Everything, it is her keyring"]]
  },
  {
    title: "Mint",
    heading: "The client deposits into the shielded pool (mint)",
    body: "In production, the client connects a BSC wallet, signs a Permit2 authorisation, and the SDK deposits ERC-20 tokens into the AnomaPay shielded pool. This deposit crosses the visible boundary: the deposit itself is onchain, but where the money goes inside the pool is not published.",
    sees: [["Client", "Their own deposit"], ["Strangers", "A deposit into the pool, not Ada's salary"], ["Ada", "An incoming private balance"]]
  },
  {
    title: "Shielded transfer",
    heading: "Value moves privately to Ada",
    body: "Inside the pool, the transfer to Ada's Pay Address hides the amount and the parties onchain. Resources are encrypted; Ada's keyring discovers and decrypts what belongs to her through the indexer. No public line says client paid Ada 1,200 USDT on the 28th.",
    sees: [["Client", "Payment sent confirmation"], ["Strangers", "Encrypted resources, no amounts, no names"], ["Ada", "1,200 USDT private balance"]]
  },
  {
    title: "Burn",
    heading: "Ada withdraws what she needs (burn)",
    body: "When Ada wants naira for rent, she withdraws part of her balance to an EVM wallet. The withdrawal crosses the visible boundary again, so she chooses the amount and timing. Her full salary, savings and client list never become public.",
    sees: [["Exchange or agent", "Only the amount she chose to withdraw"], ["Strangers", "A withdrawal, not her income history"], ["Ada", "Full control of what leaves the pool"]]
  }
];

let stepIndex = 0;
function renderSteps() {
  const wrap = $("steps");
  wrap.innerHTML = "";
  STEPS.forEach((step, i) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "step-chip" + (i === stepIndex ? " is-active" : i < stepIndex ? " is-done" : "");
    chip.textContent = (i + 1) + ". " + step.title;
    chip.addEventListener("click", () => { stepIndex = i; renderSteps(); });
    wrap.appendChild(chip);
  });
  const step = STEPS[stepIndex];
  $("step-count").textContent = "Step " + (stepIndex + 1) + " of " + STEPS.length;
  $("step-prev").disabled = stepIndex === 0;
  $("step-next").disabled = stepIndex === STEPS.length - 1;
  $("step-next").textContent = stepIndex === STEPS.length - 1 ? "Done" : "Next step";
  const rows = step.sees.map(([who, what]) =>
    "<tr><td><strong>" + who + "</strong></td><td>" + what + "</td></tr>").join("");
  $("step-detail").innerHTML =
    "<h3>" + step.heading + " <span class=\"badge\">Simulated</span></h3>" +
    "<p>" + step.body + "</p>" +
    "<table class=\"see-table\"><thead><tr><th>Who</th><th>What they can see</th></tr></thead><tbody>" + rows + "</tbody></table>" +
    "<p class=\"fineprint\">Simulated walkthrough. No funds move and no transaction hash is shown, because inventing one would be lying. The production flow is documented in the Anoma SDK guide linked below.</p>";
}
$("step-prev").addEventListener("click", () => { if (stepIndex > 0) { stepIndex -= 1; renderSteps(); } });
$("step-next").addEventListener("click", () => { if (stepIndex < STEPS.length - 1) { stepIndex += 1; renderSteps(); } });
renderSteps();

/* ---------- 4. Selective disclosure receipt ---------- */
const RECEIPT_FIELDS = {
  range: "Income range: 1,000 to 1,500 USDT monthly",
  month: "Month paid: March 2027",
  payer: "Payer type: foreign company, design retainer",
  exact: "Exact amount: 1,200 USDT",
  history: "Full history: 12 monthly payments, no missed months"
};
let lastReceipt = null;

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function codeFromHash(hex) {
  const chunk = hex.slice(0, 12).toUpperCase();
  return "QP-" + chunk.slice(0, 4) + "-" + chunk.slice(4, 8) + "-" + chunk.slice(8, 12);
}

$("receipt-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const chosen = Array.from(document.querySelectorAll("input[name='field']:checked")).map((i) => i.value);
  const card = $("receipt-card");
  if (chosen.length === 0) {
    card.innerHTML = "<h3>Income receipt</h3><p class=\"notebook\">Choose at least one field to reveal. Revealing nothing proves nothing, and that is fine too.</p>";
    lastReceipt = null;
    return;
  }
  const lines = chosen.map((key) => RECEIPT_FIELDS[key]);
  const payload = "QuietPay receipt v1|Ada (demo)|" + lines.join("|");
  const hash = await sha256Hex(payload);
  const code = codeFromHash(hash);
  lastReceipt = { lines, code };
  card.innerHTML =
    "<h3>Income receipt</h3>" +
    "<ul class=\"receipt-lines\">" + lines.map((l) => "<li>" + l + "</li>").join("") + "</ul>" +
    "<p>Verification code<br><span class=\"receipt-code\">" + code + "</span></p>" +
    "<p class=\"card-foot\">Share this receipt with your landlord. It proves the fields above and nothing else. Demo receipt: the code is a SHA-256 fingerprint of the revealed fields, computed in your browser.</p>";
});

$("verify-btn").addEventListener("click", () => {
  const entered = $("verify-input").value.trim().toUpperCase();
  const result = $("verify-result");
  if (!lastReceipt) {
    result.textContent = "Generate a receipt first, then paste its code here to check it.";
    return;
  }
  if (!entered) {
    result.textContent = "Paste a verification code first.";
    return;
  }
  result.textContent = entered === lastReceipt.code
    ? "Match. This code belongs to the receipt above: " + lastReceipt.lines.length + " field(s) revealed, nothing more."
    : "No match. That code does not belong to the receipt above. If a field was changed, the code changes too.";
});

/* ---------- 5. Glossary, English and Pidgin ---------- */
const GLOSSARY = [
  { term: "Pay Address", en: "A shareable receiving address built from your private keyring. Clients can pay it, but it does not publish your balance or history.", pidgin: "Na address wey you fit share give client make dem pay you. E no go show dem your balance or your history." },
  { term: "Shielded pool", en: "A pool of encrypted resources onchain. Transfers inside it hide amounts and parties from public view.", pidgin: "Na private pool for blockchain. Money wey dey inside, outsiders no fit see who send am or how much e be." },
  { term: "Mint", en: "Depositing tokens from a public wallet into the shielded pool. The deposit is visible; what happens inside is not.", pidgin: "Na when you carry money from your public wallet enter the private pool. People fit see say money enter, but dem no go see wetin happen inside." },
  { term: "Burn", en: "Withdrawing tokens from the shielded pool back to a public EVM wallet, in the amount and at the time you choose.", pidgin: "Na when you comot money from the private pool go back to public wallet. Na you choose how much and when." },
  { term: "Keyring", en: "Your set of private keys, protected by a passkey in production. It discovers and decrypts the payments that belong to you.", pidgin: "Na your private keys be dat. Na dem dey open only the payments wey belong to you. Guard am well well." },
  { term: "Nullifier", en: "A one-time marker published when a shielded resource is spent, so the network can stop double spending without learning who spent it.", pidgin: "Na mark wey show say money don spend, so nobody fit spend am twice. The mark no go reveal who spend the money." },
  { term: "Selective disclosure", en: "Proving one fact, like an income range for one month, without exposing your full history.", pidgin: "Na when you show only wetin you wan prove, like your income range for one month, without opening your full history." },
  { term: "Wallet address", en: "Your public account address on BSC. Every transfer, amount and balance tied to it is visible to anyone, forever.", pidgin: "Na your public address for BSC. Anybody fit see every money wey enter, comot, and your balance. Forever." }
];

let glossaryLang = "en";
function renderGlossary() {
  const grid = $("glossary-grid");
  grid.innerHTML = "";
  GLOSSARY.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card";
    const h = document.createElement("h3"); h.textContent = item.term;
    const p = document.createElement("p"); p.textContent = item[glossaryLang];
    card.append(h, p);
    grid.appendChild(card);
  });
  $("lang-en").classList.toggle("is-active", glossaryLang === "en");
  $("lang-pidgin").classList.toggle("is-active", glossaryLang === "pidgin");
  $("lang-en").setAttribute("aria-pressed", String(glossaryLang === "en"));
  $("lang-pidgin").setAttribute("aria-pressed", String(glossaryLang === "pidgin"));
}
$("lang-en").addEventListener("click", () => { glossaryLang = "en"; renderGlossary(); });
$("lang-pidgin").addEventListener("click", () => { glossaryLang = "pidgin"; renderGlossary(); });
renderGlossary();
