// Minimal structural lint for a plain SQL script. Not a Postgres parser --
// it checks the things that actually break SQL Editor runs: unbalanced dollar
// quotes, unterminated single-quoted strings, unterminated block comments,
// and non-zero dollar-quote counts.
import fs from "node:fs";

const path = process.argv[2];
const src = fs.readFileSync(path, "utf8");

const errors = [];
let i = 0;
let line = 1;
let dollarTag = null; // active $$ ... $$ block
let dollarTagLine = 0;
let dollarOpens = 0;
let dollarCloses = 0;
let inLineComment = false;
let inBlockComment = false;
let inString = false;
let stringStart = 0;

const advance = () => {
  if (src[i] === "\n") line++;
  i++;
};

while (i < src.length) {
  const c = src[i];
  const next = src[i + 1];

  if (inLineComment) {
    if (c === "\n") inLineComment = false;
    advance();
    continue;
  }

  if (inBlockComment) {
    if (c === "*" && next === "/") {
      inBlockComment = false;
      advance();
      advance();
      continue;
    }
    advance();
    continue;
  }

  if (dollarTag) {
    if (c === "$" && src.startsWith(dollarTag, i)) {
      const closing = dollarTag;
      dollarTag = null;
      dollarCloses++;
      for (let k = 0; k < closing.length; k++) advance();
      continue;
    }
    advance();
    continue;
  }

  if (inString) {
    if (c === "'") {
      if (next === "'") {
        advance();
        advance();
        continue;
      }
      inString = false;
      advance();
      continue;
    }
    advance();
    continue;
  }

  // --- not in any string/comment/dollar block ---
  if (c === "-" && next === "-") {
    inLineComment = true;
    advance();
    advance();
    continue;
  }
  if (c === "/" && next === "*") {
    inBlockComment = true;
    advance();
    advance();
    continue;
  }
  if (c === "'") {
    inString = true;
    stringStart = line;
    advance();
    continue;
  }
  if (c === "$") {
    const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(src.slice(i, i + 40));
    if (m) {
      dollarTag = m[0];
      dollarTagLine = line;
      dollarOpens++;
      for (let k = 0; k < dollarTag.length; k++) advance();
      continue;
    }
  }
  advance();
}

if (inString) errors.push(`unterminated string literal opened at line ${stringStart}`);
if (inBlockComment) errors.push(`unterminated block comment (opened before line ${line})`);
if (dollarTag) {
  errors.push(`unterminated dollar-quote "${dollarTag}" opened at line ${dollarTagLine}`);
} else if (dollarOpens !== dollarCloses) {
  errors.push(`dollar-quote mismatch: ${dollarOpens} opening vs ${dollarCloses} closing`);
}

console.log(`file            : ${path}`);
console.log(`lines           : ${src.split("\n").length}`);
console.log(`dollar blocks   : ${dollarOpens}`);
console.log(`do blocks       : ${(src.match(/\bDO\s+\$\$/gi) || []).length}`);
console.log(
  `statements (;)  : ${src.split("\n").filter((l) => l.trim().endsWith(";")).length}`,
);

if (errors.length === 0) {
  console.log("\nOK - no unterminated string / comment / dollar-quote blocks.");
  process.exit(0);
}

console.log("\nFAIL");
for (const e of errors) console.log("  - " + e);
process.exit(1);
