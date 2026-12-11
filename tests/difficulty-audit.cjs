const fs = require("node:fs");
const source = fs.readFileSync("practice.html", "utf8");
const bankMatch = source.match(/const BANK=(\[\[.*?\]\]);/s);
const setMatch = source.match(/const MATH_BASIC_INDICES=new Set\(\[([^\]]+)\]\);/);
if (!bankMatch || !setMatch) {
  console.error("Could not locate math bank or difficulty index set.");
  process.exit(1);
}
const titles = [...bankMatch[1].matchAll(/\["((?:\\\\.|[^"\\\\])*)",\[/g)].map(match => match[1]);
const basicIndices = setMatch[1].split(",").map(value => Number(value.trim()));
const basic = new Set(basicIndices);
const errors = [];
if (new Set(basicIndices).size !== basicIndices.length) errors.push("Duplicate basic difficulty indices.");
if (basicIndices.some(index => !Number.isInteger(index) || index < 0 || index >= titles.length)) errors.push("Basic difficulty index is outside the base question bank.");
const mustBeBasic = [7, 8, 30, 43, 44, 45, 47, 57, 59, 62];
for (const index of mustBeBasic) {
  if (!basic.has(index)) errors.push(`Foundational question #${index + 1} is not classified as basic: ${titles[index] || "missing"}`);
}
const standardCount = titles.length - basic.size;
if (titles.length !== 76) errors.push(`Expected 76 base questions, found ${titles.length}.`);
if (basic.size !== 64) errors.push(`Expected 64 basic questions, found ${basic.size}.`);
if (standardCount !== 12) errors.push(`Expected 12 standard questions, found ${standardCount}.`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`Difficulty labels OK: ${basic.size} basic, ${standardCount} standard; foundational prompts checked.`);
