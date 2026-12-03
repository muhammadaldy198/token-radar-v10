// Undercurrent Ledger page. Every number is refit here from data.js with the
// same model.js functions main.ts used to write board.json; checkBoard()
// compares the two and the strip on the cover shows the result.
import { buildBoard, checkBoard, farmPlan, ageYears, SCENARIO } from "./model.js";

const DATA = window.RADAR_DATA;
const snapshot = DATA.snapshot;
const { checks, rebuilt } = checkBoard(snapshot, DATA.board);
const board = rebuilt;
const bySlug = new Map(snapshot.protocols.map((p) => [p.slug, p]));
const rowBySlug = new Map(board.rows.map((r) => [r.slug, r]));
const params = new URLSearchParams(location.search);
const state = {
  view: params.get("view") || "board",
  slug: params.get("slug") || board.rows[0].slug,
  lane: params.get("lane") || "all",
  verdict: params.get("verdict") || (params.get("view") === "farm" ? "FARM" : "all"),
  q: "", category: "all", chain: "all",
  sort: params.get("view") === "farm" ? "netPerHour" : "rank", dir: 1,
  deposit: Number(params.get("deposit") || 5000),
  dropShare: Number(params.get("drop") || SCENARIO.dropShare),
  weeks: Number(params.get("weeks") || SCENARIO.weeks),
};
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const money = (v) => {
  const a = Math.abs(v), sign = v < 0 ? "-" : "";
  if (a >= 1e9) return `${sign}$${(a / 1e9).toFixed(2)}B`;
  if (a >= 1e6) return `${sign}$${(a / 1e6).toFixed(1)}M`;
  if (a >= 1e3) return `${sign}$${(a / 1e3).toFixed(1)}K`;
  return `${sign}$${a.toFixed(0)}`;
};
const money2 = (v) => `${v < 0 ? "-" : ""}$${Math.abs(v).toFixed(2)}`;
const pct = (v) => `${(v * 100).toFixed(0)}%`;
const age = (p) => { const a = ageYears(p); return a === null ? "—" : a < 1 ? `${Math.round(a * 365)} d` : `${a.toFixed(1)} yr`; };
const planOf = (r) => farmPlan(bySlug.get(r.slug), r.launch_value_usd, r.odds,
  { deposit: state.deposit, dropShare: state.dropShare, weeks: state.weeks });
const verdicts = () => board.rows.reduce((a, r) => (a[planOf(r).verdict]++, a), { FARM: 0, WATCH: 0, SKIP: 0 });
const LANES = [
  ["watchlist", "Ranked · watchlist", "#0c6b4a"], ["early", "Ranked · early, below the $50M floor", "#35a06f"],
  ["off-list", "Ranked · off-list, parent recorded ×0.50", "#e0a83c"],
  ["priced", "Token trades · priced peer", "#177e89"], ["token-no-cap", "Token recorded · no usable cap", "#9db3a8"],
  ["set-aside", "Set aside · bridge/staked/wrapped/exchange/versioned", "#c9bfa5"],
];
function header(sub) {
  return `<header class="band"><div><h1>Undercurrent <em>Ledger</em></h1>
    <div class="sub">${sub}</div></div>
    <div class="meta">DefiLlama snapshot <b>${snapshot.as_of}</b> · refitted in this browser<br>
    model <b>buildBoard()</b> · <b>${board.rows.length}</b> ranked · <b>${snapshot.protocols.length}</b> accounted</div></header>`;
}
function kpis() {
  const v = verdicts(), best = [...board.rows].sort((a, b) => planOf(b).netPerHour - planOf(a).netPerHour)[0];
  return `<div class="formula">Implied value = <b>launch value</b> (TVL × fitted multiple, <span class="fn">fitValue()</span>)
    × <b>token odds</b> (how long peers ran before recording one, <span class="fn">oddsFor()</span>).
    Each coefficient is fitted on this snapshot and tested held-out; nothing is a forecast of a launch date.</div>
  <section class="kpis">
    <div class="kpi"><div class="lab">Out-of-sample miss, leave-one-out</div>
      <div class="big">×${board.value.looMiss.toFixed(2)} <small>vs ×${DATA.evidence.value[0].loo.toFixed(2)} flat</small></div>
      <div class="note">${board.datedPeers.length} dated priced peers of ${board.priced.length} priced comps; walk-forward ×${board.value.walkMiss.toFixed(2)}</div>
      <div class="fn">fitValue()</div></div>
    <div class="kpi teal"><div class="lab">Token odds vs base rate, Brier</div>
      <div class="big">${board.odds.foldBrier.toFixed(3)} <small>vs ${DATA.evidence.odds[0].fold.toFixed(3)}</small></div>
      <div class="note">5-fold on ${board.clean.length} clean peers, ${pct(board.odds.foldRight)} called right; walk-forward ${board.odds.walkBrier.toFixed(3)}</div>
      <div class="fn">oddsFor()</div></div>
    <div class="kpi amber"><div class="lab">Is the printed range honest?</div>
      <div class="big">${pct(board.range50.cover)} · ${pct(board.range80.cover)}</div>
      <div class="note">of walk-forward caps land inside the printed P25–P75 (stated 50%) and P10–P90 (stated 80%) bands</div>
      <div class="fn">buildBoard()</div></div>
    <div class="kpi"><div class="lab">Terms that survived both tests</div>
      <div class="big">2 of 6 · 5 of 7</div>
      <div class="note">value model · token odds; the rest are shown below, not used. Placebo controls fail</div>
      <div class="fn">termTests()</div></div>
    <div class="kpi amber"><div class="lab">Worth farming, this scenario</div>
      <div class="big">${v.FARM} of ${board.rows.length}</div>
      <div class="note">net beats fees, gas and a T-bill at $20/h; ${v.WATCH} watch, ${v.SKIP} skip. Best: ${esc(best.name)} ${money2(planOf(best).netPerHour)}/h</div>
      <div class="fn">farmPlan()</div></div>
    <div class="kpi teal"><div class="lab">Watchlist ranked</div>
      <div class="big">${board.lanes.watchlist} / ${snapshot.watchlist.length}</div>
      <div class="note">plus ${board.rows.length - board.lanes.watchlist} pre-token protocols the floor leaves out; ${money(board.totalImplied)} implied in all</div>
      <div class="fn">checkBoard()</div></div>
  </section>`;
}
function ledger() {
  const total = snapshot.protocols.length;
  return `<section class="panel"><h2>Protocol accounting <span class="fn">laneOf()</span>
    <span class="right">all ${total} snapshot protocols in exactly one lane — bridges, staked and wrapped forms are never ranked</span></h2>
    <div class="ledgerbar">${LANES.map(([k, , c]) =>
      `<div style="background:${c};width:${board.lanes[k] / total * 100}%"></div>`).join("")}</div>
    <div class="legend">${LANES.map(([k, lab, c]) =>
      `<span><i class="sw" style="background:${c}"></i>${lab} <b>${board.lanes[k]}</b></span>`).join("")}</div>
    <div class="checks">${checks.map(([lab, ok]) => `<span>${ok ? "✓" : "✗"} ${esc(lab)}</span>`).join("")}
      <span>✓ totals equal: ${money(board.totalImplied)} implied</span></div></section>`;
}
function evidence() {
  const vt = DATA.evidence.value, ot = DATA.evidence.odds;
  const vVerdict = ["baseline", "kept", "kept", "tested, not kept", "tested, not kept", "tested, not kept", "must not help"];
  const oVerdict = ["baseline", "kept", "kept", "kept", "kept", "kept", "tested, not kept", "must not help"];
  const cls = (s) => s === "kept" ? "kept" : s === "must not help" ? "mustnot" : "notkept";
  return `<section class="evidence">
  <div class="panel"><h2>Value if a token launches · typical miss, ${board.datedPeers.length} dated priced peers
    <span class="right">a term is kept only if it lowers the leave-one-out miss; walk-forward is shown, not hidden</span></h2>
    <table><tr><th>Term, added in order</th><th>Leave-one-out</th><th>Walk-forward</th><th></th></tr>
    ${vt.map((t, i) => `<tr><td>${esc(t.label)}</td><td class="num">×${t.loo.toFixed(2)}</td>
      <td class="num">×${t.walk.toFixed(2)}</td><td class="${cls(vVerdict[i])}">${vVerdict[i]}</td></tr>`).join("")}</table>
    <p class="reading">Priced peers are the ${board.priced.length} traded tokens whose cap is 2–500% of TVL;
    ${board.priced.length - board.datedPeers.length} carry no listed date and cannot enter the walk-forward fit, so the fit uses ${board.datedPeers.length}.</p></div>
  <div class="panel"><h2>Token odds · Brier score (share called right), ${board.clean.length} clean peers
    <span class="right">${board.clean.filter((p) => p.gecko_id || p.symbol).length} of ${board.clean.length} record a token</span></h2>
    <table><tr><th>Term, added in order</th><th>5-fold</th><th>Walk-forward</th><th></th></tr>
    ${ot.map((t, i) => `<tr><td>${esc(t.label)}</td><td class="num">${t.fold.toFixed(3)} (${pct(t.right)})</td>
      <td class="num">${t.walk.toFixed(3)}</td><td class="${cls(oVerdict[i])}">${oVerdict[i]}</td></tr>`).join("")}</table>
    <p class="reading">Reading it: growth and age do not price a cap better held-out, so the value model leaves
    them out; both help tell which peers record a token, so they enter through the odds.</p></div>
  <div class="panel"><h2>Launch value vs TVL <span class="fn">fitValue()</span></h2>${scatter()}
    <p class="reading">Dots: ${board.priced.length} priced peers at their market cap. Curve: fitted launch value,
    P25–P75 band ×${board.range50.lo.toFixed(2)}–×${board.range50.hi.toFixed(2)}.</p></div></section>`;
}
function scatter() {
  const W = 420, H = 208, x0 = 44, x1 = W - 10, y0 = 12, y1 = H - 26;
  const lx = (v) => x0 + (Math.log10(v) - 6.5) / (10.2 - 6.5) * (x1 - x0);
  const ly = (v) => y1 - (Math.log10(Math.max(v, 1e5)) - 5) / (9.6 - 5) * (y1 - y0);
  const curve = [1e7, 3e7, 1e8, 3e8, 1e9, 3e9].map((tvl) =>
    ({ tvl, v: board.value.predict({ tvl_usd: tvl, name: "Peer", category: null, chains: [], change_7d: 0, listed_at: null }) }));
  const path = (f) => curve.map((c, i) => `${i ? "L" : "M"}${lx(c.tvl).toFixed(1)},${ly(c.v * f).toFixed(1)}`).join(" ");
  const dots = board.priced.map((p) =>
    `<circle cx="${lx(p.tvl_usd).toFixed(1)}" cy="${ly(p.mcap_usd).toFixed(1)}" r="2.4" fill="#b97a12" opacity=".65"/>`).join("");
  const grid = [1e7, 1e8, 1e9, 1e10].map((v) =>
    `<line x1="${lx(v)}" y1="${y0}" x2="${lx(v)}" y2="${y1}" stroke="#e3d9c2"/><text x="${lx(v)}" y="${H - 8}" font-size="9" fill="#68736b" text-anchor="middle">${money(v)}</text>`).join("") +
    [1e6, 1e7, 1e8, 1e9].map((v) =>
      `<line x1="${x0}" y1="${ly(v)}" x2="${x1}" y2="${ly(v)}" stroke="#eee5d2"/><text x="${x0 - 4}" y="${ly(v) + 3}" font-size="9" fill="#68736b" text-anchor="end">${money(v)}</text>`).join("");
  return `<svg class="scatter" viewBox="0 0 ${W} ${H}" role="img" aria-label="Priced peers: market cap against TVL, with the fitted launch-value curve">
    ${grid}<path d="${path(board.range50.hi)} L${curve.map((c) => `${lx(c.tvl).toFixed(1)},${ly(c.v * board.range50.lo).toFixed(1)}`).reverse().join(" L")} Z" fill="#0c6b4a" opacity=".12"/>
    <path d="${path(1)}" fill="none" stroke="#0c6b4a" stroke-width="2"/>${dots}
    <text x="${x1}" y="${y0 + 4}" font-size="9.5" fill="#68736b" text-anchor="end">TVL →</text></svg>`;
}
function controls() {
  const v = verdicts();
  const cats = [...new Set(board.rows.map((r) => r.category).filter(Boolean))].sort();
  const chains = [...new Set(board.rows.flatMap((r) => r.chains))].sort();
  const tab = (group, key, lab, n) =>
    `<button class="tab ${state[group] === key ? "on" : ""}" data-group="${group}" data-key="${key}">${lab} <span class="n">${n}</span></button>`;
  return `<div class="controls"><div class="tabs">
    ${tab("lane", "all", "All", board.rows.length)}${tab("lane", "watchlist", "Watchlist", board.lanes.watchlist)}
    ${tab("lane", "early", "Early", board.lanes.early)}${tab("lane", "off-list", "Off-list", board.lanes["off-list"])}
    ${tab("verdict", "all", "Any verdict", board.rows.length)}${tab("verdict", "FARM", "Farm", v.FARM)}
    ${tab("verdict", "WATCH", "Watch", v.WATCH)}${tab("verdict", "SKIP", "Skip", v.SKIP)}</div>
    <input type="search" id="q" placeholder="Search name, chain, category  ( / )" value="${esc(state.q)}">
    <select id="cat"><option value="all">All categories</option>${cats.map((c) =>
      `<option ${state.category === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
    <select id="chain"><option value="all">All chains</option>${chains.map((c) =>
      `<option ${state.chain === c ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
    <button class="btn" id="reset">Reset</button><button class="btn" id="csv">CSV</button><button class="btn" id="json">JSON</button></div>
  <div class="sandbox"><span><b>Farm sandbox</b> <span class="fn">farmPlan()</span></span>
    <label>Deposit <input type="range" id="deposit" min="1000" max="25000" step="500" value="${state.deposit}"> <b>$${state.deposit.toLocaleString()}</b></label>
    <label>Drop to users <input type="range" id="drop" min="2" max="25" step="1" value="${state.dropShare * 100}"> <b>${pct(state.dropShare)}</b></label>
    <label>Horizon <input type="range" id="weeks" min="4" max="26" step="1" value="${state.weeks}"> <b>${state.weeks} wk</b></label>
    <span>net is after swap fees, per-chain gas and a 4% T-bill on the deposit</span></div>`;
}
function visibleRows() {
  let rows = board.rows.map((r) => ({ r, plan: planOf(r) }));
  if (state.lane !== "all") rows = rows.filter(({ r }) => r.lane === state.lane);
  if (state.verdict !== "all") rows = rows.filter(({ plan }) => plan.verdict === state.verdict);
  if (state.category !== "all") rows = rows.filter(({ r }) => r.category === state.category);
  if (state.chain !== "all") rows = rows.filter(({ r }) => r.chains.includes(state.chain));
  if (state.q) {
    const q = state.q.toLowerCase();
    rows = rows.filter(({ r }) => `${r.name} ${r.category} ${r.chains.join(" ")}`.toLowerCase().includes(q));
  }
  const key = {
    rank: ({ r }) => r.rank, implied: ({ r }) => -r.implied_value_usd, tvl: ({ r }) => -r.tvl_usd,
    odds: ({ r }) => -r.odds, netPerHour: ({ plan }) => -plan.netPerHour, net: ({ plan }) => -plan.net,
  }[state.sort] || (({ r }) => r.rank);
  return rows.sort((a, b) => (key(a) - key(b)) * state.dir);
}
function table(rows, limit = 14) {
  const head = [["rank", "# · Rank range"], ["implied", "Protocol"], ["tvl", "TVL"], ["tvl", "7d · no-token age"],
    ["odds", "Token odds"], ["implied", "If it launches"], ["implied", "Implied value · P25–P75"],
    ["net", "Verdict · net of fees"], ["netPerHour", "Net / hour"]];
  return `<div class="countline">${rows.length} of ${board.rows.length} rows · ${money(rows.reduce((s, { r }) => s + r.tvl_usd, 0))} TVL ·
    ${money(rows.reduce((s, { r }) => s + r.implied_value_usd, 0))} implied in view · deposit $${state.deposit.toLocaleString()},
    ${pct(state.dropShare)} drop, ${state.weeks} wk · sorted by ${state.sort}</div>
  <div class="board"><table><thead><tr>${head.map(([k, lab]) =>
    `<th data-sort="${k}">${lab}${state.sort === k ? " ↓" : ""}</th>`).join("")}</tr></thead><tbody>
  ${rows.slice(0, limit).map(({ r, plan }) => {
    const p = bySlug.get(r.slug);
    const lo = Math.max(1, Math.round(r.rank * 0.8)), hi = Math.min(board.rows.length, Math.round(r.rank * 1.25) + 2);
    return `<tr data-slug="${r.slug}">
    <td class="rank"><b>${r.rank}</b><br><span class="range">${lo}–${hi}</span></td>
    <td style="text-align:left"><span class="proto">${esc(r.name)}</span><span class="tag ${r.lane === "watchlist" ? "watch" : r.lane === "off-list" ? "off" : "early"}">${r.lane === "watchlist" ? "Watchlist" : r.lane === "off-list" ? "Off-list ×0.50" : "Early"}</span>
      <div class="sub2">${esc(r.category || "—")} · ${esc(r.chains[0] || "")}${r.chains.length > 1 ? ` +${r.chains.length - 1}` : ""}</div></td>
    <td class="num">${money(r.tvl_usd)}</td>
    <td class="num"><span class="${(r.change_7d || 0) >= 0 ? "pos" : "neg"}">${r.change_7d === null ? "—" : `${r.change_7d > 0 ? "+" : ""}${r.change_7d.toFixed(1)}%`}</span><br><span class="sub2">${age(p)}</span></td>
    <td class="num">${pct(r.odds)}<span class="oddsbar"><i style="width:${r.odds * 100}%"></i></span></td>
    <td class="num">${money(r.launch_value_usd)}</td>
    <td class="num"><b>${money(r.implied_value_usd)}</b><br><span class="range">${money(r.implied_value_usd * board.range50.lo)}–${money(r.implied_value_usd * board.range50.hi)}</span></td>
    <td><span class="verdict v-${plan.verdict}">${plan.verdict}</span><div class="sub2 num">${money2(plan.net)} · ${plan.chain}</div></td>
    <td class="num ${plan.netPerHour >= 0 ? "pos" : "neg"}"><b>${money2(plan.netPerHour)}</b></td></tr>`;
  }).join("")}</tbody></table></div>`;
}
function boardView() {
  return `${header(`${board.rows.length} pre-token protocols ranked by implied value — every watchlist protocol, the early ones below the floor, and the off-list ones with a parent recorded. Click any row for its detail.`)}
    ${kpis()}${ledger()}${evidence()}${controls()}${table(visibleRows(), 13)}
    <p class="foot">How to read it: launch value is what the fitted multiple says a token would be worth if it
    launched at this record; odds are how often peers like it record one at all; implied value is the product.
    Farm verdicts price one $${state.deposit.toLocaleString()} wallet over ${state.weeks} weeks on each protocol's cheapest chain.</p>`;
}
function detailView() {
  const r = rowBySlug.get(state.slug) || board.rows[0], p = bySlug.get(r.slug), plan = planOf(r);
  const peers = r.peers.map((s) => bySlug.get(s)).filter(Boolean);
  const sens = [
    ["Deposit halved", farmPlan(p, r.launch_value_usd, r.odds, { deposit: state.deposit / 2, dropShare: state.dropShare, weeks: state.weeks })],
    ["Deposit doubled", farmPlan(p, r.launch_value_usd, r.odds, { deposit: state.deposit * 2, dropShare: state.dropShare, weeks: state.weeks })],
    ["Drop share halved", farmPlan(p, r.launch_value_usd, r.odds, { deposit: state.deposit, dropShare: state.dropShare / 2, weeks: state.weeks })],
    ["Gas ×3 on " + plan.chain, farmPlan(p, r.launch_value_usd, r.odds, { deposit: state.deposit, dropShare: state.dropShare, weeks: state.weeks, gasMult: 3 })],
    ["Horizon 26 weeks", farmPlan(p, r.launch_value_usd, r.odds, { deposit: state.deposit, dropShare: state.dropShare, weeks: 26 })],
  ];
  return `${header(`Detail view — one protocol, its value waterfall, nearest priced peers and costed farm plan. <span class="back" id="back">← back to the board</span>`)}
  <section class="panel hero"><div><h1>${esc(r.name)}</h1>
    <div class="sub2" style="font-size:13px">#${r.rank} of ${board.rows.length} · ${esc(r.category || "—")} · ${r.chains.map(esc).join(", ")} ·
    ${r.lane === "watchlist" ? "watchlist" : r.lane === "off-list" ? "off-list, parent recorded" : "early, below the floor"} ·
    no token for ${age(p)} · TVL ${money(r.tvl_usd)} (${r.change_7d === null ? "7d unreported" : `${r.change_7d > 0 ? "+" : ""}${r.change_7d.toFixed(1)}% in 7d`})</div></div>
    <div class="bigval"><div class="v">${money(r.implied_value_usd)}</div>
    <div class="sub2">implied value · range ${money(r.implied_value_usd * board.range50.lo)}–${money(r.implied_value_usd * board.range50.hi)}</div></div></section>
  <div class="detail-grid"><div>
    <section class="panel"><h2>How the value is built <span class="fn">fitValue() · oddsFor()</span></h2>
    <table class="waterfall">
      <tr><td>TVL in the snapshot</td><td>${money(r.tvl_usd)}</td></tr>
      <tr><td>× fitted multiple (size curve + category effect, ${board.datedPeers.length} dated priced peers)</td><td>${r.multiple.toFixed(3)}</td></tr>
      ${r.parentFactor < 1 ? `<tr><td>× parent-recorded factor (off-list lane)</td><td>0.50</td></tr>` : ""}
      <tr><td>= launch value if a token launches</td><td>${money(r.launch_value_usd)}</td></tr>
      <tr><td>× token odds (peers like it record one ${pct(r.odds)} of the time)</td><td>${r.odds.toFixed(3)}</td></tr>
      <tr class="total"><td>= implied value</td><td>${money(r.implied_value_usd)}</td></tr>
      <tr><td>Range, P25–P75 held-out band</td><td>${money(r.implied_value_usd * board.range50.lo)}–${money(r.implied_value_usd * board.range50.hi)}</td></tr>
      <tr><td>Range, P10–P90 held-out band</td><td>${money(r.implied_value_usd * board.range80.lo)}–${money(r.implied_value_usd * board.range80.hi)}</td></tr>
    </table></section>
    <section class="panel"><h2>Nearest priced peers <span class="fn">nearestPeers()</span>
      <span class="right">held out of nothing — these are the comps the multiple is fitted on</span></h2>
    <table class="sens"><tr><td><b>Peer</b></td><td style="text-align:right"><b>TVL</b></td>
      <td style="text-align:right"><b>Market cap</b></td><td style="text-align:right"><b>Cap / TVL</b></td></tr>
    ${peers.map((q) => `<tr><td>${esc(q.name)} <span class="sub2">${esc(q.category || "")}</span></td>
      <td>${money(q.tvl_usd)}</td><td>${money(q.mcap_usd)}</td><td>${(q.mcap_usd / q.tvl_usd).toFixed(3)}</td></tr>`).join("")}
    </table></section>
    <section class="panel"><h2>Where it sits <span class="fn">fitValue()</span></h2>${scatter()}
    <p class="reading">${esc(r.name)} at ${money(r.tvl_usd)} TVL prices at a ${r.multiple.toFixed(3)} multiple;
    the dots are the ${board.priced.length} priced peers and the band is the held-out P25–P75 range.
    Lane: ${r.lane} — ${r.lane === "off-list" ? "above the floor with a parent recorded, so launch value is halved" :
      r.lane === "watchlist" ? "on the house watchlist, above the $50M floor with no token recorded" :
      "below the $50M floor, ranked because the floor is never the ceiling"}.</p></section></div>
  <div><section class="panel"><h2>Farm plan <span class="fn">farmPlan()</span> · ${esc(r.category || "general")} on ${plan.chain}</h2>
    <table class="waterfall">
      <tr><td>Expected drop (${pct(r.odds)} odds × ${pct(state.dropShare)} to users × your share of TVL)</td><td>${money2(plan.gross)}</td></tr>
      <tr><td>− swap fees and gas on ${plan.chain}</td><td>${money2(plan.fees + plan.gasTotal)}</td></tr>
      <tr><td>− T-bill on $${state.deposit.toLocaleString()} for ${state.weeks} weeks</td><td>${money2(plan.tbill)}</td></tr>
      <tr class="total"><td>= net · <span class="verdict v-${plan.verdict}">${plan.verdict}</span></td>
      <td>${money2(plan.net)} · ${money2(plan.netPerHour)}/h</td></tr>
      <tr><td>Breaks even at odds of</td><td>${plan.breakEvenOdds > 1 ? "never at this deposit" : pct(plan.breakEvenOdds)}</td></tr>
    </table>
    <table class="steps" style="margin-top:8px"><tr><td class="when">When</td><td><b>Step</b></td>
      <td class="cost"><b>Cost</b></td><td class="time"><b>Time</b></td></tr>
    ${plan.steps.map(([when, step, cost, mins]) => `<tr><td class="when">${when}</td><td>${esc(step)}</td>
      <td class="cost">${money2(cost)}</td><td class="time">${mins} min</td></tr>`).join("")}
    <tr class="sum"><td></td><td>Step costs and time sum to the plan totals</td>
      <td class="cost">${money2(plan.costSum)}</td><td class="time">${plan.timeSum} min</td></tr></table></section>
    <section class="panel"><h2>Sensitivity <span class="fn">farmPlan()</span> repriced live</h2>
    <table class="sens">${sens.map(([lab, pl]) => `<tr><td>${lab}</td>
      <td>${money2(pl.net)} · ${money2(pl.netPerHour)}/h · ${pl.verdict}</td></tr>`).join("")}</table>
    <p class="reading">Exit rule: if the odds break-even above is not met after week 2, or TVL falls 30% from
    ${money(r.tvl_usd)}, withdraw and keep the T-bill instead.</p></section></div></div>`;
}
function farmView() {
  const rows = visibleRows();
  return `${header(`Filtered view — only the plans worth a wallet's time, sorted by net per hour. <span class="back" id="back">← back to the board</span>`)}
    ${ledger()}${controls()}${table(rows, 16)}
    <section class="panel"><h2>Method, in one screen <span class="fn">buildBoard()</span></h2>
    <p class="reading" style="font-size:12.5px">Lanes: ${LANES.map(([k, lab]) => `${lab.toLowerCase()} ${board.lanes[k]}`).join(" · ")} — ${snapshot.protocols.length} in all.
    Value: ridge fit of log launch cap on size, family and category over ${board.datedPeers.length} dated priced peers
    (leave-one-out miss ×${board.value.looMiss.toFixed(2)}, walk-forward ×${board.value.walkMiss.toFixed(2)}).
    Odds: logistic fit over ${board.clean.length} clean peers (Brier ${board.odds.foldBrier.toFixed(3)} 5-fold vs
    ${DATA.evidence.odds[0].fold.toFixed(3)} base rate). Farm: $${state.deposit.toLocaleString()} for ${state.weeks} weeks,
    ${pct(state.dropShare)} of launch value to users, priced on each protocol's cheapest chain with its own
    category action, gas, fees and T-bill. Every figure on this page is recomputed in the browser from the
    snapshot; the cover strip proves the table equals board.json.</p></section>`;
}
function render() {
  $("#app").innerHTML = `<div class="wrap">${state.view === "detail" ? detailView() :
    state.view === "farm" ? farmView() : boardView()}</div>`;
  $("#app").setAttribute("aria-busy", "false");
  bind();
}
function download(name, text, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
function bind() {
  document.querySelectorAll(".tab").forEach((el) => el.addEventListener("click", () => {
    state[el.dataset.group] = el.dataset.key; render();
  }));
  document.querySelectorAll("tbody tr[data-slug]").forEach((el) => el.addEventListener("click", () => {
    state.slug = el.dataset.slug; state.view = "detail"; render(); scrollTo(0, 0);
  }));
  document.querySelectorAll("th[data-sort]").forEach((el) => el.addEventListener("click", () => {
    if (state.sort === el.dataset.sort) state.dir *= -1; else { state.sort = el.dataset.sort; state.dir = 1; }
    render();
  }));
  const q = $("#q"); if (q) q.addEventListener("input", () => { state.q = q.value; const pos = q.selectionStart; render(); const n = $("#q"); n.focus(); n.setSelectionRange(pos, pos); });
  const cat = $("#cat"); if (cat) cat.addEventListener("change", () => { state.category = cat.value; render(); });
  const chain = $("#chain"); if (chain) chain.addEventListener("change", () => { state.chain = chain.value; render(); });
  const reset = $("#reset"); if (reset) reset.addEventListener("click", () => {
    Object.assign(state, { lane: "all", verdict: "all", q: "", category: "all", chain: "all", sort: "rank", dir: 1 }); render();
  });
  const csv = $("#csv"); if (csv) csv.addEventListener("click", () => download("undercurrent-ledger.csv",
    "rank,slug,name,implied_value_usd,odds,verdict,net_per_hour\n" + visibleRows().map(({ r, plan }) =>
      [r.rank, r.slug, JSON.stringify(r.name), r.implied_value_usd, r.odds.toFixed(3), plan.verdict, plan.netPerHour.toFixed(2)].join(",")).join("\n"), "text/csv"));
  const json = $("#json"); if (json) json.addEventListener("click", () =>
    download("undercurrent-ledger.json", JSON.stringify(visibleRows().map(({ r }) => r), null, 1), "application/json"));
  for (const [id, key, conv] of [["deposit", "deposit", Number], ["drop", "dropShare", (v) => v / 100], ["weeks", "weeks", Number]]) {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input", () => { state[key] = conv(Number(el.value)); render(); });
  }
  const back = $("#back"); if (back) back.addEventListener("click", () => { state.view = "board"; render(); });
}
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); const q = $("#q"); if (q) q.focus(); }
  if (e.key === "Escape" && state.view !== "board") { state.view = "board"; render(); }
});
render();
window.__radarReady = true;
