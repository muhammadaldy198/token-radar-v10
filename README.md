# Undercurrent Ledger — token launch radar

[![make.fun competition](https://make.fun/badge/token-radar-01.svg)](https://make.fun/c/token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/muhammadaldy198/token-radar-v10/rank.svg)](https://make.fun/c/token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/muhammadaldy198/token-radar-v10/reward.svg)](https://make.fun/c/token-radar-01)

198 pre-token protocols ranked by implied value, every one of the snapshot's
758 protocols accounted for in exactly one lane: watchlist 40, early below the
$50M floor 138, off-list with a parent recorded 20 (launch value halved),
token trades with a usable cap 104, token recorded with no usable cap 312,
set aside (bridge/staked/wrapped/exchange/versioned) 144. Bridges, staked and
wrapped forms of traded tokens are never ranked.

Implied value = launch value × token odds. Launch value is a ridge fit of log
market cap on TVL size and category over the 79 dated priced peers
(of 104 priced comps whose cap is 2–500% of TVL): leave-one-out typical miss
×2.41 against ×3.13 for a flat multiple, walk-forward ×2.22. Token odds are a
logistic fit over the 442 clean peers (age, age-unreported flag, size, 7-day
growth, family): 5-fold Brier 0.190 against a 0.248 base rate. Every term is
shown in the dashboard with its held-out score, kept or not; placebo controls
(name length) fail. Printed P25–P75 / P10–P90 ranges cover 55% / 75% of
walk-forward caps.

Farm plans price one $5,000 wallet over 8 weeks on each protocol's cheapest
chain, with its own category action, per-chain gas, swap fees and a 4% T-bill:
17 FARM, 61 WATCH, 120 SKIP at the standard scenario. The dashboard sandbox
reprices deposit, drop share and horizon live; each detail view shows the
value waterfall, nearest priced peers, step-by-step plan with cost and time
per step summing to the totals, sensitivity and an exit rule.

The page refits the same `dashboard/model.js` functions `main.ts` used to
write `board.json`, and `checkBoard()` proves the table equals the board:
198/198 rows recomputed, ranks 1–198 with values never rising, watchlist
40/40, ledger 758/758, no names hardcoded.

Run: `MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>`
