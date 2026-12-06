/**
 * Content QA — docs/14 Phase 10's own "no placeholder numbers/text left"
 * item, and Phase 11's "final content-QA tooling" reuse of the same script.
 *
 * Scans the fixture content (what the owner's real copy will eventually
 * replace) for marker strings a writer or this session has left behind on
 * purpose, as a flag rather than a fact nobody confirmed. Reports, never
 * fails the build: the owner's real content has not landed yet by design
 * (docs/PROGRESS.md's own "Outstanding from the client" list), so a clean
 * run is not expected until that happens — this is for tracking what is
 * still owed, not a gate.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]):/, "$1:");
const SCAN_DIRS = ["src/content/fixtures", "prisma/seed.ts"];

const MARKERS = [
  { pattern: /\bTBD\b/g, label: "TBD" },
  { pattern: /\bTODO\b/g, label: "TODO" },
  { pattern: /\bXXX\b/g, label: "XXX" },
  { pattern: /lorem ipsum/gi, label: "Lorem ipsum" },
  { pattern: /to confirm/gi, label: '"to confirm"' },
  { pattern: /\[insert[^\]]*\]/gi, label: "[insert ...] bracket" },
  { pattern: /placeholder/gi, label: '"placeholder"' },
];

function* walk(path) {
  const stats = statSync(path);
  if (stats.isFile()) {
    yield path;
    return;
  }
  for (const entry of readdirSync(path)) {
    yield* walk(join(path, entry));
  }
}

function filesToScan() {
  const files = [];
  for (const dir of SCAN_DIRS) {
    const absolute = join(root, dir);
    try {
      for (const file of walk(absolute)) {
        if ([".ts", ".tsx"].includes(extname(file))) files.push(file);
      }
    } catch {
      // A missing path is not this script's problem to raise.
    }
  }
  return files;
}

function findingsIn(file) {
  const text = readFileSync(file, "utf8");
  const lines = text.split("\n");
  const findings = [];
  lines.forEach((line, index) => {
    for (const { pattern, label } of MARKERS) {
      pattern.lastIndex = 0;
      if (pattern.test(line)) {
        findings.push({ line: index + 1, label, text: line.trim().slice(0, 100) });
      }
    }
  });
  return findings;
}

const files = filesToScan();
let total = 0;

for (const file of files) {
  const findings = findingsIn(file);
  if (findings.length === 0) continue;
  const rel = relative(root, file);
  for (const finding of findings) {
    total += 1;
    console.log(`${rel}:${finding.line}  ${finding.label}  ${finding.text}`);
  }
}

console.log("");
console.log(
  total === 0
    ? "No placeholder markers found."
    : `${total} placeholder marker(s) found — expected until the owner's real content lands (see docs/PROGRESS.md's "Outstanding from the client").`,
);
// Report-only: see the file's own comment for why this never fails the build.
process.exit(0);
