const fs = require("node:fs");
const source = fs.readFileSync("practice.html", "utf8");
const bankMatch = source.match(/const BANK=(\[\[.*?\]\]);/s);
const setMatch = source.match(/const MATH_BASIC_INDICES=new Set\(\[([^\]]+)\]\);/);
if (!bankMatch || !setMatch) {
  console.error("Could not locate math bank or difficulty index set.");
  process.exit(1);
}
const titles = [...bankMatch[1].matchAll(/\["((?:\\\\.|[^"\\\\])*)",\[/g)].map(match => match[1]);
const bank = JSON.parse(bankMatch[1]);
const expectedQuestionRevisions = [
  { index: 32, prompt: "【平面上の曲線】楕円 x²/9+y²/4=1 の焦点の座標は？", answer: 0, explanation: "c²=a²−b²=9−4=5" },
  { index: 34, prompt: "【三角関数】tan45° の値は？", answer: 1, explanation: "tan45°=1" },
];
for (const expected of expectedQuestionRevisions) {
  const question = bank[expected.index];
  if (!question || question[0] !== expected.prompt) errors.push(`Question #${expected.index + 1} does not match its reviewed replacement prompt.`);
  if (!question || question[2] !== expected.answer) errors.push(`Question #${expected.index + 1} has an unexpected answer index.`);
  if (!question || !String(question[3] || "").includes(expected.explanation)) errors.push(`Question #${expected.index + 1} explanation does not preserve the reviewed mathematical reasoning.`);
}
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
