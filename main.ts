// Undercurrent Ledger — token-radar-01 entry (Node 22, standard library only).
// Reads the sealed snapshot, builds the ranked board with the same model.js
// the dashboard refits in the browser, writes board.json + data.js, copies
// dashboard/ and screenshots/, and writes dossier.json last.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildBoard, checkBoard, valueTermTests, oddsTermTests } from "./dashboard/model.js";
import { buildDossier } from "./vendor/makefun-board.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
function arg(name: string, fallback: string): string {
  const at = process.argv.indexOf(`--${name}`);
  if (at >= 0 && at + 1 < process.argv.length) return process.argv[at + 1]!;
  const eq = process.argv.find((a) => a.startsWith(`--${name}=`));
  return eq === undefined ? fallback : eq.slice(name.length + 3);
}
const inputArg = arg("input", "/input");
const inputFile = inputArg.endsWith(".json") ? inputArg : join(inputArg, "snapshot.json");
if (!existsSync(inputFile)) {
  process.stderr.write(`undercurrent ledger: no snapshot at ${inputFile}\n`);
  process.exit(2);
}
const out = arg("output", process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
const snapshot = JSON.parse(readFileSync(inputFile, "utf8"));
const board = buildBoard(snapshot);

// Gate shape, checked before anything is written: ranks 1..N, values never
// rise, every watchlist slug ranked, farm steps concrete and in bounds.
const watch = new Set(snapshot.watchlist);
const rows = board.rows.map((r: any) => ({
  slug: r.slug, name: r.name, rank: r.rank, implied_value_usd: r.implied_value_usd,
  farm_steps: r.plan.steps.map(([when, step, cost, mins]: any) =>
    `${when}: ${step} (cost $${cost.toFixed(2)}, ${mins} min)`),
}));
const problems: string[] = [];
if (rows.length < 100 || rows.length > 4000) problems.push(`rows ${rows.length}`);
rows.forEach((r: any, i: number) => {
  if (r.rank !== i + 1) problems.push(`rank at ${i}`);
  if (i > 0 && rows[i - 1].implied_value_usd < r.implied_value_usd) problems.push(`values rise at ${i}`);
  if (!(r.implied_value_usd > 0)) problems.push(`value at ${i}`);
  if (r.farm_steps.length < 3 || r.farm_steps.length > 12) problems.push(`steps at ${i}`);
  r.farm_steps.forEach((s: string) => { if (s.trim().length < 20 || s.trim().length > 600) problems.push(`step length at ${i}`); });
});
for (const slug of watch) if (!rows.some((r: any) => r.slug === slug)) problems.push(`watchlist missing ${slug}`);
if (new Set(rows.map((r: any) => r.slug)).size !== rows.length) problems.push("duplicate slug");
if (problems.length) {
  process.stderr.write(`undercurrent ledger: board refused: ${problems.slice(0, 5).join("; ")}\n`);
  process.exit(1);
}
const { checks } = checkBoard(snapshot, { rows });
if (checks.some(([, ok]: any) => !ok)) {
  process.stderr.write("undercurrent ledger: self-check failed\n");
  process.exit(1);
}

mkdirSync(out, { recursive: true });
writeFileSync(join(out, "board.json"), `${JSON.stringify({ rows })}\n`);
// data.js carries the snapshot and the term-test evidence; the page refits
// buildBoard() from it, so screenshots and code agree by construction.
const evidence = { value: valueTermTests(board.datedPeers), odds: oddsTermTests(board.clean) };
writeFileSync(join(out, "data.js"),
  `window.RADAR_DATA = ${JSON.stringify({ snapshot, board: { rows }, evidence })};\n`);

function copyFiles(from: string, to: string): string[] {
  if (!existsSync(from)) return [];
  mkdirSync(to, { recursive: true });
  const copied: string[] = [];
  for (const name of readdirSync(from)) {
    if (name.startsWith(".")) continue;
    const path = join(from, name);
    if (!statSync(path).isFile()) continue;
    copyFileSync(path, join(to, name));
    copied.push(name);
  }
  return copied;
}
copyFiles(join(here, "dashboard"), join(out, "dashboard"));
const shots = copyFiles(join(here, "screenshots"), join(out, "screenshots"));
if (shots.length < 3) {
  process.stderr.write(`undercurrent ledger: screenshots/ holds ${shots.length} images, hand in 3\n`);
  process.exit(1);
}
writeFileSync(join(out, "dossier.json"), buildDossier(out, {
  text_max_bytes: 65536,
  screenshots: { max: 4, max_bytes: 524288 },
  dashboard: { max_files: 400, max_bytes: 4194304 },
}));
// Determinism guard: a second build from the same snapshot must agree to the dollar.
const rebuilt = buildBoard(snapshot);
if (rebuilt.totalImplied !== board.totalImplied) {
  process.stderr.write("undercurrent ledger: rebuild disagrees with first build\n");
  process.exit(1);
}
const verdicts = board.rows.reduce((a: any, r: any) => (a[r.plan.verdict]++, a), { FARM: 0, WATCH: 0, SKIP: 0 });
process.stdout.write(
  `undercurrent ledger: ${snapshot.protocols.length} protocols, ${rows.length} ranked ` +
  `(watchlist ${board.lanes.watchlist}, early ${board.lanes.early}, off-list ${board.lanes["off-list"]}), ` +
  `priced peers ${board.priced.length} (${board.datedPeers.length} dated), ` +
  `value miss x${board.value.looMiss.toFixed(2)} LOO / x${board.value.walkMiss.toFixed(2)} walk, ` +
  `odds Brier ${board.odds.foldBrier.toFixed(3)}, farm ${verdicts.FARM}/${verdicts.WATCH}/${verdicts.SKIP}\n`);
