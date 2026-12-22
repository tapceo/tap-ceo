"use strict";
// Tap CEO MVP v2 — UI/features follow COMPETITOR-SCAN.md (Hamster anatomy, original CEO skin).
const KEY = "tap-ceo-v2";
const BOT_USERNAME = "TapCEOBot"; // updated once BotFather final username is confirmed
const LEVELS = [
  { name: "Bronze", at: 0 }, { name: "Silver", at: 1000 }, { name: "Gold", at: 10000 },
  { name: "Diamond", at: 100000 }, { name: "Master", at: 1000000 },
];
const CARDS = [
  { id: "landing", cat: "Product", icon: "🌐", name: "Make a Website", desc: "Your company goes online", pph: 30, base: 100 },
  { id: "applaunch", cat: "Product", icon: "📱", name: "Launch Mobile App", desc: "Customers use your app", pph: 120, base: 500 },
  { id: "premium", cat: "Product", icon: "⭐", name: "VIP Plan", desc: "Rich customers pay more", pph: 500, base: 2500 },
  { id: "social", cat: "Marketing", icon: "📣", name: "Social Media Posts", desc: "More people see your company", pph: 50, base: 150 },
  { id: "ads", cat: "Marketing", icon: "🎯", name: "Run Ads", desc: "Ads bring new customers", pph: 200, base: 900 },
  { id: "influencer", cat: "Marketing", icon: "🤝", name: "Influencer Promo", desc: "A famous person promotes you", pph: 800, base: 4000 },
  { id: "designer", cat: "Team", icon: "🎨", name: "Designer", desc: "Makes your company look great", pph: 80, base: 300 },
  { id: "developer", cat: "Team", icon: "💻", name: "Developer", desc: "Builds your product faster", pph: 300, base: 1500 },
  { id: "office", cat: "Specials", icon: "🏢", name: "Big Office", desc: "Bigger office, bigger business", pph: 1000, base: 6000 },
  { id: "investor", cat: "Specials", icon: "💼", name: "Meet an Investor", desc: "Investor puts money in", pph: 2500, base: 15000 },
];
const CIPHER_WORDS = ["PROFIT", "CEO", "STARTUP", "GROWTH", "MARKET", "BRAND", "SALES", "TEAM", "VISION", "EMPIRE"];
const STREAK_REWARDS = [100, 200, 300, 500, 750, 1000, 2000];
const today = () => new Date().toISOString().slice(0, 10);
const daySeed = () => { const d = today(); let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) >>> 0; return h; };

const defaults = () => ({
  coins: 0, totalEarned: 0, energy: 100, lvTap: 0, lvEnergy: 0,
  cards: {}, lastSeen: Date.now(),
  streak: 0, lastDaily: "", cipherDate: "", comboDate: "", comboDone: [], comboClaimed: false,
  tapsToday: 0, upgradesToday: 0, taskDate: today(), tasksClaimed: {},
  boostEnergyDate: "", boostEnergyUsed: 0, boostTapDate: "", boostTapUsed: 0, boostTapUntil: 0,
  refCopied: false,
});
let s = defaults();
try { const raw = localStorage.getItem(KEY); if (raw) s = Object.assign(defaults(), JSON.parse(raw)); } catch (e) {}
if (s.taskDate !== today()) { s.taskDate = today(); s.tapsToday = 0; s.upgradesToday = 0; s.tasksClaimed = {}; s.comboDone = []; s.comboClaimed = false; s.comboDate = today(); }

const $ = (id) => document.getElementById(id);
const fmt = (n) => Math.floor(n).toLocaleString("en-US");
const maxEnergy = () => 100 + s.lvEnergy * 50;
const tapMultiplier = () => (Date.now() < s.boostTapUntil ? 2 : 1);
const perTap = () => (1 + s.lvTap) * tapMultiplier();
const cardLv = (id) => s.cards[id] || 0;
const cardCost = (c) => Math.round(c.base * Math.pow(1.55, cardLv(c.id)));
const perHour = () => CARDS.reduce((sum, c) => sum + cardLv(c.id) * c.pph, 0);
const upCost = (k) => Math.round((k === "tap" ? 50 : 75) * Math.pow(1.6, k === "tap" ? s.lvTap : s.lvEnergy));
function levelInfo() { let cur = LEVELS[0], next = null; for (let i = 0; i < LEVELS.length; i++) if (s.totalEarned >= LEVELS[i].at) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; } return { cur, next }; }
function save() { s.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} }
function earn(n) { s.coins += n; s.totalEarned += n; }
const comboCards = () => { const seed = daySeed(); const picks = []; let x = seed; while (picks.length < 3) { x = (x * 1103515245 + 12345) >>> 0; const c = CARDS[x % CARDS.length]; if (!picks.includes(c.id)) picks.push(c.id); } return picks; };
const cipherWord = () => CIPHER_WORDS[daySeed() % CIPHER_WORDS.length];

function applyOffline() {
  const awaySec = Math.min((Date.now() - s.lastSeen) / 1000, 3 * 3600);
  if (awaySec > 60 && perHour() > 0) { const gain = Math.floor(perHour() * Math.min(awaySec, 10800) / 3600); if (gain > 0) { earn(gain); setTimeout(() => alert("While you were away your startup earned " + fmt(gain) + " coins 🦁"), 300); } }
  s.energy = Math.min(maxEnergy(), s.energy + Math.floor(awaySec / 2));
}

function renderCards() {
  const wrap = $("cardList"); wrap.innerHTML = "";
  let lastCat = "";
  CARDS.forEach((c) => {
    if (c.cat !== lastCat) { const h = document.createElement("p"); h.className = "cat"; h.textContent = c.cat; wrap.appendChild(h); lastCat = c.cat; }
    const row = document.createElement("div"); row.className = "row";
    row.innerHTML = "<div><strong>" + c.icon + " " + c.name + "</strong><p class='muted small'>+" + c.pph + " profit/hour · Lv " + cardLv(c.id) + "</p></div>";
    const b = document.createElement("button"); b.className = "buy"; b.textContent = "Buy · " + fmt(cardCost(c)); b.disabled = s.coins < cardCost(c);
    b.addEventListener("click", () => buyCard(c));
    row.appendChild(b); wrap.appendChild(row);
  });
  const cc = $("comboCards"); cc.innerHTML = "";
  comboCards().forEach((id) => {
    const c = CARDS.find((x) => x.id === id);
    const d = document.createElement("div"); d.className = "combo-card" + (s.comboDone.includes(id) ? " done" : "");
    d.textContent = (s.comboDone.includes(id) ? "✅ " : "❓ ") + c.name; cc.appendChild(d);
  });
  $("comboClaim").disabled = !(comboCards().every((id) => s.comboDone.includes(id)) && !s.comboClaimed);
  $("comboClaim").textContent = s.comboClaimed ? "Combo claimed — new combo tomorrow" : "Claim 5,000";
}
function renderTasks() {
  const tasks = [
    { id: "tap100", label: "Tap 100 times today", progress: Math.min(s.tapsToday, 100) + "/100", reward: 300, done: s.tapsToday >= 100 },
    { id: "upgrade1", label: "Upgrade any card today", progress: Math.min(s.upgradesToday, 1) + "/1", reward: 200, done: s.upgradesToday >= 1 },
    { id: "invite", label: "Copy your invite link", progress: s.refCopied ? "1/1" : "0/1", reward: 500, done: s.refCopied },
  ];
  const wrap = $("taskList"); wrap.innerHTML = "";
  tasks.forEach((t) => {
    const row = document.createElement("div"); row.className = "row";
    row.innerHTML = "<div><strong>" + t.label + "</strong><p class='muted small'>" + t.progress + " · +" + t.reward + " coins</p></div>";
    const b = document.createElement("button"); b.className = "buy"; b.textContent = s.tasksClaimed[t.id] ? "Claimed" : "Claim";
    b.disabled = !t.done || !!s.tasksClaimed[t.id];
    b.addEventListener("click", () => { if (t.done && !s.tasksClaimed[t.id]) { s.tasksClaimed[t.id] = true; earn(t.reward); save(); render(); } });
    row.appendChild(b); wrap.appendChild(row);
  });
}
function render() {
  $("coins").textContent = fmt(s.coins);
  $("perTap").textContent = "+" + perTap();
  $("perHour").textContent = fmt(perHour());
  $("energyText").textContent = Math.floor(s.energy) + " / " + maxEnergy();
  $("energyBar").style.width = (100 * s.energy / maxEnergy()) + "%";
  $("lvTap").textContent = s.lvTap; $("lvEnergy").textContent = s.lvEnergy;
  $("costTap").textContent = fmt(upCost("tap")); $("costEnergy").textContent = fmt(upCost("energy"));
  document.querySelectorAll("[data-upgrade]").forEach((b) => { b.disabled = s.coins < upCost(b.dataset.upgrade); });
  $("tapBtn").disabled = s.energy < 1;
  const { cur, next } = levelInfo();
  $("levelBadge").textContent = cur.name;
  $("levelProgress").textContent = next ? cur.name + " → " + next.name + " at " + fmt(next.at) + " total coins (" + fmt(s.totalEarned) + " so far)" : "Master CEO — empire complete 👑";
  $("levelBar").style.width = next ? Math.min(100, 100 * (s.totalEarned - cur.at) / (next.at - cur.at)) + "%" : "100%";
  const eLeft = s.boostEnergyDate === today() ? 3 - s.boostEnergyUsed : 3;
  const tLeft = s.boostTapDate === today() ? 1 - s.boostTapUsed : 1;
  $("boostEnergyLeft").textContent = eLeft; $("boostTapLeft").textContent = tLeft;
  $("boostEnergy").disabled = eLeft <= 0 || s.energy >= maxEnergy();
  $("boostTap").disabled = tLeft <= 0 || Date.now() < s.boostTapUntil;
  $("boostTap").firstChild.textContent = Date.now() < s.boostTapUntil ? "🚀 2x ACTIVE (" : "🚀 2x Tap 30s (";
  const streakDay = s.lastDaily === today() ? s.streak : s.streak + 1;
  $("streakText").textContent = "Streak day " + streakDay + " reward: " + STREAK_REWARDS[(streakDay - 1) % 7] + " coins (7-day cycle, jackpot day 7)";
  $("dailyBtn").disabled = s.lastDaily === today();
  $("dailyBtn").textContent = s.lastDaily === today() ? "Claimed — come back tomorrow" : "Claim daily reward";
  const w = cipherWord();
  $("cipherHint").textContent = s.cipherDate === today() ? "Solved today ✅ New word tomorrow." : "Today's word starts with " + w[0] + " and has " + w.length + " letters. Reward: 1,000 coins.";
  $("cipherBtn").disabled = s.cipherDate === today();
  const uid = (window.Telegram && Telegram.WebApp && Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.user && Telegram.WebApp.initDataUnsafe.user.id) || "me";
  $("refLink").value = "https://t.me/" + BOT_USERNAME + "?start=ref_" + uid;
  $("lbYou").textContent = fmt(s.totalEarned) + " total coins · " + cur.name;
  renderCards(); renderTasks();
}
function buyCard(c) {
  const cost = cardCost(c); if (s.coins < cost) return;
  s.coins -= cost; s.cards[c.id] = cardLv(c.id) + 1; s.upgradesToday++;
  if (comboCards().includes(c.id) && !s.comboDone.includes(c.id)) s.comboDone.push(c.id);
  save(); render();
}
function floater(text, x, y) { const el = document.createElement("span"); el.className = "floater"; el.textContent = text; el.style.left = x + "px"; el.style.top = y + "px"; $("floaters").appendChild(el); setTimeout(() => el.remove(), 850); }

$("tapBtn").addEventListener("click", (ev) => {
  if (s.energy < 1) return;
  s.energy -= 1; s.tapsToday++; earn(perTap());
  const z = $("floaters").getBoundingClientRect();
  floater("+" + perTap(), ev.clientX - z.left - 12, ev.clientY - z.top - 10);
  if (window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback) Telegram.WebApp.HapticFeedback.impactOccurred("light");
  save(); render();
});
document.querySelectorAll("[data-upgrade]").forEach((b) => b.addEventListener("click", () => {
  const k = b.dataset.upgrade, c = upCost(k); if (s.coins < c) return;
  s.coins -= c; if (k === "tap") s.lvTap++; if (k === "energy") { s.lvEnergy++; s.energy = maxEnergy(); }
  save(); render();
}));
$("boostEnergy").addEventListener("click", () => { if (s.boostEnergyDate !== today()) { s.boostEnergyDate = today(); s.boostEnergyUsed = 0; } if (s.boostEnergyUsed >= 3) return; s.boostEnergyUsed++; s.energy = maxEnergy(); save(); render(); });
$("boostTap").addEventListener("click", () => { if (s.boostTapDate !== today()) { s.boostTapDate = today(); s.boostTapUsed = 0; } if (s.boostTapUsed >= 1) return; s.boostTapUsed++; s.boostTapUntil = Date.now() + 30000; save(); render(); });
$("dailyBtn").addEventListener("click", () => { if (s.lastDaily === today()) return; const y = new Date(Date.now() - 864e5).toISOString().slice(0, 10); s.streak = s.lastDaily === y ? s.streak + 1 : 1; s.lastDaily = today(); earn(STREAK_REWARDS[(s.streak - 1) % 7]); save(); render(); });
$("cipherBtn").addEventListener("click", () => { const v = $("cipherInput").value.trim().toUpperCase(); if (v === cipherWord()) { s.cipherDate = today(); earn(1000); $("cipherMsg").textContent = "Correct! +1,000 coins 🎉"; } else { $("cipherMsg").textContent = "Not that word — try again."; } save(); render(); });
$("comboClaim").addEventListener("click", () => { if (comboCards().every((id) => s.comboDone.includes(id)) && !s.comboClaimed) { s.comboClaimed = true; earn(5000); save(); render(); } });
$("copyRef").addEventListener("click", async () => { try { await navigator.clipboard.writeText($("refLink").value); $("copyMsg").textContent = "Invite link copied ✅"; } catch (e) { $("refLink").select(); document.execCommand("copy"); $("copyMsg").textContent = "Invite link copied ✅"; } s.refCopied = true; save(); render(); });
$("resetBtn").addEventListener("click", () => { if (confirm("Reset all progress?")) { s = defaults(); save(); render(); } });
document.querySelectorAll(".tabbar button").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".tabbar button").forEach((x) => x.classList.remove("active")); b.classList.add("active");
  document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active")); $("tab-" + b.dataset.tab).classList.add("active");
}));

setInterval(() => { if (s.energy < maxEnergy()) { s.energy = Math.min(maxEnergy(), s.energy + 1); render(); } }, 2000);
setInterval(() => { if (perHour() > 0) { earn(perHour() / 3600); save(); } render(); }, 1000);

if (window.Telegram && Telegram.WebApp) {
  Telegram.WebApp.ready(); Telegram.WebApp.expand();
  const u = Telegram.WebApp.initDataUnsafe && Telegram.WebApp.initDataUnsafe.user;
  if (u && u.first_name) $("greeting").textContent = "Salaam CEO " + u.first_name + " — tap, upgrade, grow profit per hour.";
  // NOTE: initDataUnsafe is display-only. Server must validate initData (HMAC) before trusting identity/balances.
}
applyOffline(); save(); render();

// How to play guide: show once for new players, reopen with ? button
const guideEl = document.getElementById("guide");
const showGuide = () => { guideEl.classList.add("open"); };
const hideGuide = () => { guideEl.classList.remove("open"); try { localStorage.setItem("tapceo_guide_seen", "1"); } catch (e) {} };
document.getElementById("guideClose").addEventListener("click", hideGuide);
document.getElementById("helpBtn").addEventListener("click", showGuide);
try { if (!localStorage.getItem("tapceo_guide_seen")) showGuide(); } catch (e) {}
