'use strict';
const fs = require('node:fs');

function extractArray(source, marker) {
  const at = source.indexOf('const ' + marker + '=');
  if (at < 0) throw new Error('Missing array: ' + marker);
  const open = source.indexOf('[', at);
  let depth = 0, quote = '', escaped = false;
  for (let i = open; i < source.length; i++) {
    const ch = source[i];
    if (quote) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"') { quote = ch; continue; }
    if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) return JSON.parse(source.slice(open, i + 1));
    }
  }
  throw new Error('Unclosed array: ' + marker);
}

const errors = [];
const cases = [
  { name: 'Math I/A', file: 'practice.html', questions: 'COMMON_TEST', stimuli: 'COMMON_STIMULI', expectedQuestions: 23, expectedGroups: 4, minGroup: 5, maxGroup: 6 },
  { name: 'Math II/B/C', file: 'practice.html', questions: 'COMMON_TEST_2BC', stimuli: 'COMMON_STIMULI_2BC', expectedQuestions: 31, expectedGroups: 7, minGroup: 4, maxGroup: 5 },
];
const source = fs.readFileSync('practice.html', 'utf8');
for (const spec of cases) {
  let questions, stimuli;
  try {
    questions = extractArray(source, spec.questions);
    stimuli = extractArray(source, spec.stimuli);
  } catch (e) { errors.push(spec.name + ': ' + e.message); continue; }
  if (questions.length !== spec.expectedQuestions) errors.push(spec.name + ': expected ' + spec.expectedQuestions + ' questions, found ' + questions.length);
  if (stimuli.length !== spec.expectedGroups) errors.push(spec.name + ': expected ' + spec.expectedGroups + ' stimuli, found ' + stimuli.length);
  const seen = new Set(), sizes = new Map(), prompts = new Set();
  const answerPositions = [0, 0, 0, 0];
  let previousIndex = null;
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i], label = spec.name + ' question ' + (i + 1);
    if (!Array.isArray(q) || q.length !== 5) { errors.push(label + ': expected [question, options, answer, explanation, stimulusIndex]'); continue; }
    if (typeof q[0] !== 'string' || !q[0].trim()) errors.push(label + ': empty prompt');
    if (!Array.isArray(q[1]) || q[1].length !== 4 || q[1].some(x => typeof x !== 'string' || !x.trim())) errors.push(label + ': expected four non-empty options');
    if (!Number.isInteger(q[2]) || q[2] < 0 || q[2] > 3) errors.push(label + ': invalid answer index');
    else answerPositions[q[2]]++;
    const statedAnswer = String(q[3] || '').match(/正解は([A-D])/);
    if (statedAnswer && Number(q[2]) !== statedAnswer[1].charCodeAt(0) - 65) errors.push(label + ': explanation answer label does not match answer index');
    if (typeof q[3] !== 'string' || !q[3].trim()) errors.push(label + ': missing explanation');
    if (!Number.isInteger(q[4]) || q[4] < 0 || q[4] >= stimuli.length) errors.push(label + ': invalid stimulus index');
    const match = String(q[0] || '').match(/【大問(\d+)/);
    if (match && Number(match[1]) !== q[4] + 1) errors.push(label + ': large-question label does not match stimulus index');
    if (q[4] !== previousIndex) {
      if (seen.has(q[4])) errors.push(label + ': questions using one stimulus are split into separate groups');
      seen.add(q[4]);
      previousIndex = q[4];
    }
    sizes.set(q[4], (sizes.get(q[4]) || 0) + 1);
    const normalized = String(q[0] || '').normalize('NFKC').toLocaleLowerCase().replace(/\s+/g, '');
    if (prompts.has(normalized)) errors.push(label + ': duplicate prompt');
    prompts.add(normalized);
  }
  for (let i = 0; i < stimuli.length; i++) {
    if (!sizes.has(i)) errors.push(spec.name + ': stimulus ' + (i + 1) + ' has no questions');
    const count = sizes.get(i) || 0;
    if (count < spec.minGroup || count > spec.maxGroup) errors.push(spec.name + ': stimulus ' + (i + 1) + ' has ' + count + ' questions outside the expected range');
  }
  if (Math.max(...answerPositions) - Math.min(...answerPositions) > 1) errors.push(spec.name + ': correct answer positions must be balanced A-D; found ' + answerPositions.join(','));
  console.log(spec.name + ': ' + questions.length + ' questions across ' + stimuli.length + ' connected large questions');
}
// The difficulty selector must expose the separately maintained advanced bank.
if (!/if\(!list&&mode===\"level\"\)\{const level=Number\(\$\(\"difficulty\"\)\.value\);source=level===3\?ADVANCED_MATH_QUESTIONS:/.test(source)) {
  errors.push('Difficulty mode: advanced level is not connected to ADVANCED_MATH_QUESTIONS');
}
if (!source.includes('ADVANCED_MATH_QUESTIONS.includes(q)')) {
  errors.push('Difficulty mode: advanced questions are not labeled as advanced');
}

let advancedQuestions;
try {
  advancedQuestions = extractArray(source, 'ADVANCED_MATH_QUESTIONS');
  const positions = [0, 0, 0, 0];
  for (const [i, q] of advancedQuestions.entries()) {
    if (!Array.isArray(q) || q.length < 4 || !Array.isArray(q[1]) || q[1].length !== 4 ||
        !Number.isInteger(q[2]) || q[2] < 0 || q[2] > 3 || !String(q[3] || '').trim()) {
      errors.push('Advanced mathematics question ' + (i + 1) + ': malformed record.');
      continue;
    }
    positions[q[2]]++;
  }
  if (JSON.stringify(positions) !== JSON.stringify([2, 2, 2, 2])) {
    errors.push('Advanced mathematics answer positions must be balanced A-D; found ' + positions.join(','));
  }
  const parameter = advancedQuestions.find(q => String(q[0]).includes('2つの解が、ともに 0 より大きく 4 より小さい'));
  if (!parameter || parameter[1][parameter[2]] !== '0<a<4−√7') {
    errors.push('Advanced parameter question must mark 0<a<4−√7 as the correct answer.');
  }
  const binomial = advancedQuestions.find(q => String(q[0]).includes('成功確率0.6'));
  if (!binomial || binomial[1][binomial[2]] !== '0.33696') {
    errors.push('Advanced binomial question must mark 0.33696 as the correct answer.');
  }
  const geometric = advancedQuestions.find(q => String(q[0]).includes('第2項と第4項の和が20'));
  if (!geometric || geometric[1][geometric[2]] !== '30' || !String(geometric[3]).includes('したがって正解は30')) {
    errors.push('Advanced geometric-series question must mark 30 as the correct answer.');
  }
  const expectedAdvancedAnswers = [
    ['2つの解が、ともに 0 より大きく 4 より小さい', '0<a<4−√7'],
    ['箱Aには赤玉4個', '9/10'],
    ['成功確率0.6', '0.33696'],
    ['第1項から第8項までの和', '502'],
    ['最大値と最小値の組合せ', '最大値10、最小値−22'],
    ['囲まれた部分の面積', '9/2'],
    ['偏角 π/4 の半直線上', '2+2i'],
    ['第2項と第4項の和が20', '30']
  ];
  for (const [promptPart, expected] of expectedAdvancedAnswers) {
    const question = advancedQuestions.find(q => String(q[0]).includes(promptPart));
    if (!question || question[1][question[2]] !== expected) {
      errors.push('Advanced mathematics answer mismatch: ' + promptPart + ' (expected ' + expected + ').');
    }
  }
} catch (e) {
  errors.push('Could not validate advanced mathematics questions: ' + e.message);
}
// Check exact prompt duplication across every independently selectable math bank.
const normalizeMathPrompt = value => String(value || '').normalize('NFKC').toLocaleLowerCase().replace(/\\s+/g, '');
try {
  const allBanks = [
    ['base', extractArray(source, 'BANK'), 76],
    ['advanced', extractArray(source, 'ADVANCED_MATH_QUESTIONS'), 8],
    ['math-I-A-common', extractArray(source, 'COMMON_TEST'), 23],
    ['math-II-B-C-common', extractArray(source, 'COMMON_TEST_2BC'), 31],
    ['math-III-individual', extractArray(source, 'INDIVIDUAL_TEST'), 8],
  ];
  const seenPrompts = new Map();
  let totalPrompts = 0;
  for (const [bankName, questions, expectedCount] of allBanks) {
    if (questions.length !== expectedCount) {
      errors.push(bankName + ': expected ' + expectedCount + ' prompts in cross-bank duplicate audit, found ' + questions.length);
    }
    for (const [index, question] of questions.entries()) {
      const prompt = normalizeMathPrompt(question?.[0]);
      if (!prompt) {
        errors.push(bankName + ' question ' + (index + 1) + ': empty prompt in cross-bank audit');
        continue;
      }
      const previous = seenPrompts.get(prompt);
      if (previous) {
        errors.push('Exact duplicate prompt across math banks: ' + previous.bank + ' question ' + (previous.index + 1) +
          ' and ' + bankName + ' question ' + (index + 1));
      } else {
        seenPrompts.set(prompt, { bank: bankName, index });
      }
      totalPrompts++;
    }
  }
  if (totalPrompts !== 146 || seenPrompts.size !== 146) {
    errors.push('Expected 146 unique math prompts across all banks; checked ' + totalPrompts +
      ' records and found ' + seenPrompts.size + ' unique prompts.');
  }
} catch (e) {
  errors.push('Could not validate cross-bank mathematics prompt uniqueness: ' + e.message);
}
// Regression checks for the 2026-12-17 semantic-overlap revisions.
const semanticRevisionChecks = [
  ['【座標と距離】2点A(1,2)、B(4,6)間の距離は？', '5'],
  ['【面積】直線 y=2−x とx軸、y軸で囲まれる三角形の面積は？', '2'],
  ['【二項定理】(x+2)³を展開したとき、x²の項の係数は？', '6'],
  ['【対数の性質】log₂12−log₂3 の値は？', '2'],
  ['【合成関数の微分】f(x)=(2x+1)³ の導関数は？', '6(2x+1)²'],
  ['【置換積分】∫2x(x²+1)³ dx は？（積分定数を C とする）', '(x²+1)⁴/4+C']
];
const revisedBase = extractArray(source, 'BANK');
for (const [prompt, expectedAnswer] of semanticRevisionChecks) {
  const question = revisedBase.find(q => String(q[0]).includes(prompt));
  if (!question || question[1][question[2]] !== expectedAnswer) {
    errors.push('Semantic-overlap revision missing or incorrect: ' + prompt);
  }
}
const retiredBasePrompts = [
  '直角三角形で斜辺が5、他の一辺が3のとき',
  '【積分法】∫₀¹ 2x dx の値は？',
  '【指数】3²×3³ を計算すると？',
  '【対数】log₅25 の値は？',
  '【微分】f(x)=4x³−2x の導関数は？',
  '【積分】∫(6x²−4) dx は？'
];
for (const prompt of retiredBasePrompts) {
  if (revisedBase.some(q => String(q[0]).includes(prompt))) {
    errors.push('Retired repeated-skill prompt remains in the base bank: ' + prompt);
  }
}
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Common-test and difficulty-mode mathematics checks passed.');
