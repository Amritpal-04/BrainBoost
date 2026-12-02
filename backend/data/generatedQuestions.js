function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function randInt(rng, min, max) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

function shuffle(rng, items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildNumericChoices(rng, answer, offsets, minVal = 0) {
  const wrong = new Set();
  for (const offset of offsets) {
    const candidate = answer + offset;
    if (candidate !== answer && candidate >= minVal) {
      wrong.add(candidate);
    }
    if (wrong.size === 3) break;
  }
  let step = 1;
  while (wrong.size < 3) {
    const up = answer + step;
    if (up !== answer && up >= minVal) wrong.add(up);
    if (wrong.size < 3) {
      const down = answer - step;
      if (down !== answer && down >= minVal) wrong.add(down);
    }
    step += 1;
  }
  const all = shuffle(rng, [answer, ...Array.from(wrong).slice(0, 3)]);
  return {
    choices: all.map((n) => n.toLocaleString("en-US")),
    correctIndex: all.indexOf(answer),
  };
}

function makeQuestion(key, modeId, topic, difficulty, prompt, choices, correctIndex, explanation) {
  return { key, modeId, topic, difficulty, prompt, choices, correctIndex, explanation };
}

function generateMathQuestions(rng) {
  const list = [];
  const difficulties = ["Easy", "Medium", "Hard"];
  const perBucket = 36;

  // Addition
  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let a;
      let b;
      if (diff === "Easy") {
        a = randInt(rng, 11, 89);
        b = randInt(rng, 11, 89);
      } else if (diff === "Medium") {
        a = randInt(rng, 120, 890);
        b = randInt(rng, 115, 790);
      } else {
        a = randInt(rng, 1250, 8950);
        b = randInt(rng, 1150, 7950);
      }
      const prompt = `What is ${a.toLocaleString("en-US")} + ${b.toLocaleString("en-US")}?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const ans = a + b;
      const offsets = diff === "Easy" ? [-10, 10, -2, 2, -1, 1] : [-100, 100, -10, 10, -20, 20];
      const { choices, correctIndex } = buildNumericChoices(rng, ans, shuffle(rng, offsets));
      list.push(
        makeQuestion(
          `gen-math-add-${diff.toLowerCase()}-${idx++}`,
          "mathematics",
          "Addition",
          diff,
          prompt,
          choices,
          correctIndex,
          `${a.toLocaleString("en-US")} + ${b.toLocaleString("en-US")} = ${ans.toLocaleString("en-US")}.`,
        ),
      );
    }
  }

  // Subtraction
  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let a;
      let b;
      if (diff === "Easy") {
        a = randInt(rng, 35, 99);
        b = randInt(rng, 11, a - 10);
      } else if (diff === "Medium") {
        a = randInt(rng, 300, 999);
        b = randInt(rng, 110, a - 50);
      } else {
        a = randInt(rng, 2500, 9999);
        b = randInt(rng, 1100, a - 250);
      }
      const prompt = `What is ${a.toLocaleString("en-US")} − ${b.toLocaleString("en-US")}?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const ans = a - b;
      const offsets = diff === "Easy" ? [-10, 10, -2, 2, -4, 4] : [-100, 100, -10, 10, -20, 20];
      const { choices, correctIndex } = buildNumericChoices(rng, ans, shuffle(rng, offsets));
      list.push(
        makeQuestion(
          `gen-math-sub-${diff.toLowerCase()}-${idx++}`,
          "mathematics",
          "Subtraction",
          diff,
          prompt,
          choices,
          correctIndex,
          `${a.toLocaleString("en-US")} − ${b.toLocaleString("en-US")} = ${ans.toLocaleString("en-US")}.`,
        ),
      );
    }
  }

  // Multiplication
  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let a;
      let b;
      if (diff === "Easy") {
        a = randInt(rng, 3, 12);
        b = randInt(rng, 3, 12);
      } else if (diff === "Medium") {
        a = randInt(rng, 12, 29);
        b = randInt(rng, 4, 12);
      } else {
        a = randInt(rng, 16, 48);
        b = randInt(rng, 12, 29);
      }
      const prompt = `What is ${a} × ${b}?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const ans = a * b;
      const offsets = diff === "Easy" ? [-a, a, -b, b, -4, 4] : [-a, a, -10, 10, -20, 20];
      const { choices, correctIndex } = buildNumericChoices(rng, ans, shuffle(rng, offsets));
      list.push(
        makeQuestion(
          `gen-math-mul-${diff.toLowerCase()}-${idx++}`,
          "mathematics",
          "Multiplication",
          diff,
          prompt,
          choices,
          correctIndex,
          `${a} × ${b} = ${ans.toLocaleString("en-US")}.`,
        ),
      );
    }
  }

  // Division
  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let divisor;
      let quotient;
      if (diff === "Easy") {
        divisor = randInt(rng, 2, 12);
        quotient = randInt(rng, 3, 12);
      } else if (diff === "Medium") {
        divisor = randInt(rng, 6, 16);
        quotient = randInt(rng, 11, 25);
      } else {
        divisor = randInt(rng, 14, 36);
        quotient = randInt(rng, 22, 55);
      }
      const dividend = divisor * quotient;
      const prompt = `What is ${dividend.toLocaleString("en-US")} ÷ ${divisor}?`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const offsets = [-3, -2, -1, 1, 2, 3, 4];
      const { choices, correctIndex } = buildNumericChoices(rng, quotient, shuffle(rng, offsets), 1);
      list.push(
        makeQuestion(
          `gen-math-div-${diff.toLowerCase()}-${idx++}`,
          "mathematics",
          "Division",
          diff,
          prompt,
          choices,
          correctIndex,
          `${divisor} × ${quotient} = ${dividend.toLocaleString("en-US")}, so ${dividend.toLocaleString("en-US")} ÷ ${divisor} = ${quotient}.`,
        ),
      );
    }
  }

  // Mixed maths
  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let prompt;
      let ans;
      let explanation;
      const kind = idx % 3;
      if (diff === "Easy") {
        if (kind === 0) {
          const a = randInt(rng, 2, 15);
          const b = randInt(rng, 2, 9);
          const c = randInt(rng, 2, 9);
          ans = a + b * c;
          prompt = `What is ${a} + ${b} × ${c}?`;
          explanation = `Multiply first: ${b} × ${c} = ${b * c}. Then add: ${a} + ${b * c} = ${ans}.`;
        } else if (kind === 1) {
          const a = randInt(rng, 10, 30);
          const b = randInt(rng, 3, 9);
          const c = randInt(rng, 2, 12);
          ans = a - b + c;
          prompt = `What is ${a} − ${b} + ${c}?`;
          explanation = `Work left to right: ${a} − ${b} = ${a - b}, then ${a - b} + ${c} = ${ans}.`;
        } else {
          const half = randInt(rng, 6, 40);
          const total = half * 2;
          ans = half;
          prompt = `What is half of ${total}?`;
          explanation = `Half of ${total} is ${total} ÷ 2 = ${half}.`;
        }
      } else if (diff === "Medium") {
        if (kind === 0) {
          const a = randInt(rng, 5, 14);
          const b = randInt(rng, 4, 12);
          const c = randInt(rng, 3, 18);
          ans = a * b - c;
          prompt = `What is ${a} × ${b} − ${c}?`;
          explanation = `Multiply first: ${a} × ${b} = ${a * b}. Then ${a * b} − ${c} = ${ans}.`;
        } else if (kind === 1) {
          const pct = pick(rng, [10, 20, 25, 50]);
          const base = randInt(rng, 2, 16) * 20;
          ans = (pct * base) / 100;
          prompt = `What is ${pct}% of ${base}?`;
          explanation = `${pct}% of ${base} = (${pct} ÷ 100) × ${base} = ${ans}.`;
        } else {
          const denom = pick(rng, [3, 4, 5, 6]);
          const num = randInt(rng, 2, denom - 1);
          const whole = denom * randInt(rng, 4, 15);
          ans = (num * whole) / denom;
          prompt = `What is ${num}/${denom} of ${whole}?`;
          explanation = `1/${denom} of ${whole} is ${whole / denom}, so ${num}/${denom} is ${num} × ${whole / denom} = ${ans}.`;
        }
      } else {
        if (kind === 0) {
          const c = randInt(rng, 3, 9);
          const q = randInt(rng, 3, 10);
          const a = randInt(rng, 4, c * q - 4);
          const b = c * q - a;
          const d = randInt(rng, 2, 7);
          ans = q * d;
          prompt = `What is (${a} + ${b}) ÷ ${c} × ${d}?`;
          explanation = `${a} + ${b} = ${a + b}. Then ${a + b} ÷ ${c} = ${q}, and ${q} × ${d} = ${ans}.`;
        } else if (kind === 1) {
          const x = randInt(rng, 5, 16);
          const y = randInt(rng, 2, x - 1);
          ans = x * x - y * y;
          prompt = `What is ${x}² − ${y}²?`;
          explanation = `${x}² = ${x * x} and ${y}² = ${y * y}, so ${x * x} − ${y * y} = ${ans}.`;
        } else {
          const pct = pick(rng, [15, 30, 35, 45, 75]);
          const base = randInt(rng, 3, 18) * 20;
          ans = (pct * base) / 100;
          prompt = `What is ${pct}% of ${base}?`;
          explanation = `${pct}% of ${base} = (${pct} ÷ 100) × ${base} = ${ans}.`;
        }
      }
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const { choices, correctIndex } = buildNumericChoices(rng, ans, shuffle(rng, [-10, 10, -4, 4, -2, 2, 6, -6]), 1);
      list.push(
        makeQuestion(
          `gen-math-mixed-${diff.toLowerCase()}-${idx++}`,
          "mathematics",
          "Mixed maths",
          diff,
          prompt,
          choices,
          correctIndex,
          explanation,
        ),
      );
    }
  }

  return list;
}

function generateFastCalculationQuestions(rng) {
  const list = [];
  const difficulties = ["Easy", "Medium", "Hard"];
  const perBucket = 36;

  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      const op = idx % 4;
      let prompt;
      let ans;
      let explanation;
      if (op === 0) {
        const a = diff === "Easy" ? randInt(rng, 5, 25) : diff === "Medium" ? randInt(rng, 18, 75) : randInt(rng, 45, 185);
        const b = diff === "Easy" ? randInt(rng, 4, 25) : diff === "Medium" ? randInt(rng, 15, 65) : randInt(rng, 35, 165);
        ans = a + b;
        prompt = `What is ${a} + ${b}?`;
        explanation = `${a} + ${b} = ${ans}.`;
      } else if (op === 1) {
        const a = diff === "Easy" ? randInt(rng, 18, 50) : diff === "Medium" ? randInt(rng, 45, 120) : randInt(rng, 95, 290);
        const b = diff === "Easy" ? randInt(rng, 5, a - 4) : diff === "Medium" ? randInt(rng, 15, a - 12) : randInt(rng, 25, a - 20);
        ans = a - b;
        prompt = `What is ${a} − ${b}?`;
        explanation = `${a} − ${b} = ${ans}.`;
      } else if (op === 2) {
        const a = diff === "Easy" ? randInt(rng, 2, 9) : diff === "Medium" ? randInt(rng, 6, 15) : randInt(rng, 12, 24);
        const b = diff === "Easy" ? randInt(rng, 2, 9) : diff === "Medium" ? randInt(rng, 4, 12) : randInt(rng, 6, 15);
        ans = a * b;
        prompt = `What is ${a} × ${b}?`;
        explanation = `${a} × ${b} = ${ans}.`;
      } else {
        const divisor = diff === "Easy" ? randInt(rng, 2, 9) : diff === "Medium" ? randInt(rng, 4, 12) : randInt(rng, 6, 16);
        const q = diff === "Easy" ? randInt(rng, 2, 9) : diff === "Medium" ? randInt(rng, 5, 14) : randInt(rng, 8, 22);
        const dividend = divisor * q;
        ans = q;
        prompt = `What is ${dividend} ÷ ${divisor}?`;
        explanation = `${divisor} × ${q} = ${dividend}, so ${dividend} ÷ ${divisor} = ${q}.`;
      }
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const { choices, correctIndex } = buildNumericChoices(rng, ans, shuffle(rng, [-10, 10, -3, 3, -2, 2, -1, 1]), 1);
      list.push(
        makeQuestion(
          `gen-fast-${diff.toLowerCase()}-${idx++}`,
          "fast-calculation",
          "",
          diff,
          prompt,
          choices,
          correctIndex,
          explanation,
        ),
      );
    }
  }

  return list;
}

function generateSequenceQuestions(rng) {
  const list = [];
  const difficulties = ["Easy", "Medium", "Hard"];
  const perBucket = 36;

  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let terms;
      let ans;
      let explanation;
      const variant = idx % 4;
      if (diff === "Easy") {
        const start = randInt(rng, 1, 20);
        const step = randInt(rng, 2, 12);
        if (variant === 0 || variant === 1) {
          terms = [start, start + step, start + 2 * step, start + 3 * step];
          ans = start + 4 * step;
          explanation = `The numbers go up by ${step} each time, so ${terms[3]} + ${step} = ${ans}.`;
        } else if (variant === 2) {
          const top = randInt(rng, 30, 80);
          const dec = randInt(rng, 2, 7);
          terms = [top, top - dec, top - 2 * dec, top - 3 * dec];
          ans = top - 4 * dec;
          explanation = `The numbers go down by ${dec} each time, so ${terms[3]} − ${dec} = ${ans}.`;
        } else {
          const s = randInt(rng, 1, 20);
          terms = [s, s * 2, s * 4, s * 8];
          ans = s * 16;
          explanation = `Each number is double the one before it, so ${terms[3]} × 2 = ${ans}.`;
        }
      } else if (diff === "Medium") {
        if (variant === 0) {
          const start = randInt(rng, 1, 12);
          const base = randInt(rng, 1, 4);
          const inc = randInt(rng, 1, 3);
          const g1 = base;
          const g2 = base + inc;
          const g3 = base + 2 * inc;
          const g4 = base + 3 * inc;
          terms = [start, start + g1, start + g1 + g2, start + g1 + g2 + g3];
          ans = terms[3] + g4;
          explanation = `The gaps increase by ${inc} each step (+${g1}, +${g2}, +${g3}, +${g4}), so ${terms[3]} + ${g4} = ${ans}.`;
        } else if (variant === 1) {
          const s = randInt(rng, 1, 4);
          const mul = randInt(rng, 2, 4);
          terms = [s, s * mul, s * mul * mul, s * mul ** 3];
          ans = s * mul ** 4;
          explanation = `Each number is multiplied by ${mul}, so ${terms[3]} × ${mul} = ${ans}.`;
        } else if (variant === 2) {
          const offset = randInt(rng, 1, 20);
          terms = [0, 1, 2, 3].map((k) => (k + offset) ** 2);
          ans = (4 + offset) ** 2;
          explanation = `These are consecutive square numbers, so the next is ${4 + offset}² = ${ans}.`;
        } else {
          const a = randInt(rng, 1, 6);
          const b = randInt(rng, 2, 7);
          const c = a + b;
          const d = b + c;
          terms = [a, b, c, d];
          ans = c + d;
          explanation = `Each number is the sum of the two before it, so ${c} + ${d} = ${ans}.`;
        }
      } else {
        if (variant === 0) {
          const s = randInt(rng, 2, 7);
          const k = randInt(rng, 1, 5);
          const t1 = s;
          const t2 = t1 * 2 + k;
          const t3 = t2 * 2 + k;
          const t4 = t3 * 2 + k;
          terms = [t1, t2, t3, t4];
          ans = t4 * 2 + k;
          explanation = `Double each number and add ${k}: ${t4} × 2 + ${k} = ${ans}.`;
        } else if (variant === 1) {
          const s = randInt(rng, 3, 9);
          const k = randInt(rng, 1, 3);
          const t1 = s;
          const t2 = t1 * 2 - k;
          const t3 = t2 * 2 - k;
          const t4 = t3 * 2 - k;
          terms = [t1, t2, t3, t4];
          ans = t4 * 2 - k;
          explanation = `Double each number and subtract ${k}: ${t4} × 2 − ${k} = ${ans}.`;
        } else if (variant === 2) {
          const offset = randInt(rng, 1, 20);
          terms = [0, 1, 2, 3].map((n) => (n + offset) ** 2 + 1);
          ans = (4 + offset) ** 2 + 1;
          explanation = `Each term is n² + 1, so the next is ${4 + offset}² + 1 = ${ans}.`;
        } else {
          const start = randInt(rng, 2, 10);
          const g1 = randInt(rng, 2, 5);
          terms = [start, start + g1, start + 3 * g1, start + 6 * g1];
          ans = start + 10 * g1;
          explanation = `The gaps grow by ${g1} each time (+${g1}, +${2 * g1}, +${3 * g1}, +${4 * g1}), so ${terms[3]} + ${4 * g1} = ${ans}.`;
        }
      }

      const prompt = `What comes next? ${terms.join(", ")}, …`;
      if (seen.has(prompt)) continue;
      seen.add(prompt);
      const { choices, correctIndex } = buildNumericChoices(rng, ans, shuffle(rng, [-12, 12, -6, 6, -4, 4, -2, 2]), 1);
      list.push(
        makeQuestion(
          `gen-seq-${diff.toLowerCase()}-${idx++}`,
          "logical-thinking",
          "Number sequences",
          diff,
          prompt,
          choices,
          correctIndex,
          explanation,
        ),
      );
    }
  }

  return list;
}

function generatePatternQuestions(rng) {
  const list = [];
  const difficulties = ["Easy", "Medium", "Hard"];
  const perBucket = 36;
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const shapes = ["Circle", "Square", "Triangle", "Star", "Diamond", "Hexagon"];
  const colors = ["Red", "Blue", "Green", "Yellow", "Purple", "Orange"];

  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let prompt;
      let choices;
      let correctIndex;
      let explanation;
      const kind = idx % 3;

      if (diff === "Easy") {
        if (kind === 0) {
          const [a, b, c, d] = shuffle(rng, shapes).slice(0, 4);
          prompt = `What comes next? ${a}, ${b}, ${a}, ${b}, ${a}, …`;
          choices = shuffle(rng, [a, b, c, d]);
          correctIndex = choices.indexOf(b);
          explanation = `${a} and ${b} alternate, so ${b} comes next.`;
        } else if (kind === 1) {
          const [a, b, c, d] = shuffle(rng, colors).slice(0, 4);
          prompt = `What comes next? ${a}, ${a}, ${b}, ${a}, ${a}, …`;
          choices = shuffle(rng, [a, b, c, d]);
          correctIndex = choices.indexOf(b);
          explanation = `Two ${a.toLowerCase()} items are followed by ${b}, so ${b} comes next.`;
        } else {
          const start = randInt(rng, 0, 18);
          const letters = [0, 1, 2, 3].map((k) => alphabet[start + k]);
          const ans = alphabet[start + 4];
          const wrong = [alphabet[start + 5], alphabet[start + 6], alphabet[Math.max(0, start - 1)]];
          prompt = `What comes next? ${letters.join(", ")}, …`;
          choices = shuffle(rng, [ans, ...wrong]);
          correctIndex = choices.indexOf(ans);
          explanation = `The letters advance by 1 in the alphabet, so ${ans} comes next.`;
        }
      } else if (diff === "Medium") {
        if (kind === 0) {
          const step = randInt(rng, 2, 4);
          const start = randInt(rng, 0, 25 - step * 5);
          const letters = [0, 1, 2, 3].map((k) => alphabet[start + k * step]);
          const ans = alphabet[start + 4 * step];
          const candidates = [alphabet[start + 4 * step + 1], alphabet[start + 4 * step - 1], alphabet[start + 4 * step + 2]];
          prompt = `What comes next? ${letters.join(", ")}, …`;
          choices = shuffle(rng, [ans, ...candidates]);
          correctIndex = choices.indexOf(ans);
          explanation = `Each letter skips ${step - 1} letter(s) (+${step} in the alphabet), so ${ans} comes next.`;
        } else if (kind === 1) {
          const [a, b, c, d] = shuffle(rng, shapes).slice(0, 4);
          prompt = `What comes next? ${a}, ${b}, ${c}, ${a}, ${b}, …`;
          choices = shuffle(rng, [a, b, c, d]);
          correctIndex = choices.indexOf(c);
          explanation = `The 3-item cycle (${a}, ${b}, ${c}) repeats, so ${c} comes next.`;
        } else {
          const start = randInt(rng, 2, 12);
          const mul = randInt(rng, 2, 3);
          const terms = [start, start * mul, start * mul ** 2, start * mul ** 3];
          const ans = start * mul ** 4;
          prompt = `What comes next? ${terms.join(", ")}, …`;
          ({ choices, correctIndex } = buildNumericChoices(rng, ans, [-10, 10, -4, 4, -6, 6], 1));
          explanation = `Each number is multiplied by ${mul}, so ${terms[3]} × ${mul} = ${ans}.`;
        }
      } else {
        if (kind === 0 && idx <= 30) {
          const start = randInt(rng, 0, 10);
          const mul = start <= 5 ? 1 : 1;
          const letters = [
            alphabet[start],
            alphabet[start + 1],
            alphabet[start + 3],
            alphabet[start + 6],
            alphabet[start + 10],
          ];
          const ans = alphabet[start + 15];
          const wrong = [alphabet[start + 14], alphabet[start + 16], alphabet[start + 13]];
          prompt = `What comes next? ${letters.join(", ")}, …`;
          choices = shuffle(rng, [ans, ...wrong]);
          correctIndex = choices.indexOf(ans);
          explanation = `The letter jumps grow by 1 each step (+1, +2, +3, +4, +5), so ${ans} comes next.`;
        } else if (kind === 1) {
          const a0 = randInt(rng, 2, 18);
          const b0 = randInt(rng, 12, 35);
          const stepA = randInt(rng, 2, 6);
          const stepB = randInt(rng, 3, 7);
          const terms = [a0, b0, a0 + stepA, b0 + stepB, a0 + 2 * stepA];
          const ans = b0 + 2 * stepB;
          prompt = `What comes next? ${terms.join(", ")}, …`;
          ({ choices, correctIndex } = buildNumericChoices(rng, ans, [-stepB, stepB, -2, 2, -4, 4], 1));
          explanation = `Two patterns alternate: the 2nd and 4th terms increase by ${stepB}, so ${b0 + stepB} + ${stepB} = ${ans}.`;
        } else {
          const base = randInt(rng, 2, 40);
          const stepInc = randInt(rng, 1, 3);
          const terms = [
            base,
            base + 2 * stepInc,
            base + 5 * stepInc,
            base + 9 * stepInc,
            base + 14 * stepInc,
          ];
          const ans = base + 20 * stepInc;
          prompt = `What comes next? ${terms.join(", ")}, …`;
          ({ choices, correctIndex } = buildNumericChoices(rng, ans, [-3, 3, -2, 2, -5, 5], 1));
          explanation = `The differences grow by ${stepInc} each step, so ${terms[4]} + ${6 * stepInc} = ${ans}.`;
        }
      }

      if (seen.has(prompt) || new Set(choices).size < 4) continue;
      seen.add(prompt);
      list.push(
        makeQuestion(
          `gen-pat-${diff.toLowerCase()}-${idx++}`,
          "logical-thinking",
          "Patterns",
          diff,
          prompt,
          choices,
          correctIndex,
          explanation,
        ),
      );
    }
  }

  return list;
}

function generateMixedPuzzleQuestions(rng) {
  const list = [];
  const difficulties = ["Easy", "Medium", "Hard"];
  const perBucket = 36;
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const namesPool = ["Aarav", "Maya", "Liam", "Zoya", "Noah", "Ira", "Kabir", "Elena", "Rohan", "Sana"];
  const syllogisms = [
    ["roses", "flowers", "plants"],
    ["sparrows", "birds", "animals"],
    ["triangles", "polygons", "shapes"],
    ["puppies", "dogs", "mammals"],
    ["apples", "fruits", "foods"],
    ["novels", "books", "publications"],
    ["violins", "strings", "instruments"],
    ["oaks", "trees", "plants"],
    ["laptops", "computers", "devices"],
    ["sedans", "cars", "vehicles"],
    ["penguins", "birds", "vertebrates"],
    ["squares", "rectangles", "quadrilaterals"],
  ];

  for (const diff of difficulties) {
    const seen = new Set();
    let idx = 1;
    while (seen.size < perBucket) {
      let prompt;
      let choices;
      let correctIndex;
      let explanation;
      const kind = idx % 4;

      if (diff === "Easy") {
        if (kind === 0) {
          const dayIdx = randInt(rng, 0, 6);
          const offset = randInt(rng, 2, 5);
          const ans = days[(dayIdx + offset) % 7];
          const wrong = shuffle(rng, days.filter((d) => d !== ans)).slice(0, 3);
          prompt = `If today is ${days[dayIdx]}, what day is it in ${offset} days?`;
          choices = shuffle(rng, [ans, ...wrong]);
          correctIndex = choices.indexOf(ans);
          explanation = `Counting ${offset} days forward from ${days[dayIdx]} lands on ${ans}.`;
        } else if (kind === 1) {
          const evens = shuffle(rng, [2, 4, 6, 8, 10, 12, 14, 16, 18]).slice(0, 3);
          const odd = pick(rng, [3, 5, 7, 9, 11, 13, 15]);
          prompt = `Which number does not belong: ${shuffle(rng, [...evens, odd]).join(", ")}?`;
          choices = shuffle(rng, [...evens, odd]).map(String);
          correctIndex = choices.indexOf(String(odd));
          explanation = `${evens.join(", ")} are even numbers, while ${odd} is odd.`;
        } else if (kind === 2) {
          const [sub, mid, sup] = syllogisms[Math.floor(idx / 4) % syllogisms.length];
          const name = pick(rng, namesPool);
          prompt = `All ${sub} are ${mid}. ${name} has a ${sub.slice(0, -1)}. What must be true?`;
          const ans = `It is one of the ${mid}`;
          choices = shuffle(rng, [
            ans,
            `All ${mid} are ${sub}`,
            `It cannot be one of the ${sup}`,
            `No ${sub} are ${mid}`,
          ]);
          correctIndex = choices.indexOf(ans);
          explanation = `Since every member of ${sub} is in ${mid}, this item must belong to ${mid}.`;
        } else {
          const startHour = randInt(rng, 1, 7);
          const dur = randInt(rng, 2, 5);
          const endHour = startHour + dur;
          prompt = `A bus leaves at ${startHour}:00 and arrives at ${endHour}:00. How long is the trip?`;
          const ans = `${dur} hours`;
          choices = shuffle(rng, [`${dur} hours`, `${dur + 1} hours`, `${dur - 1} hours`, `${dur + 2} hours`]);
          correctIndex = choices.indexOf(ans);
          explanation = `From ${startHour}:00 to ${endHour}:00 is ${dur} hours.`;
        }
      } else if (diff === "Medium") {
        if (kind === 0) {
          const [a, b, c] = shuffle(rng, namesPool).slice(0, 3);
          const askTallest = idx % 2 === 0;
          prompt = `${a} is taller than ${b}, and ${b} is taller than ${c}. Who is ${askTallest ? "tallest" : "shortest"}?`;
          const ans = askTallest ? a : c;
          choices = shuffle(rng, [a, b, c, "Cannot be determined"]);
          correctIndex = choices.indexOf(ans);
          explanation = `Order from tallest to shortest: ${a}, ${b}, ${c}. So ${ans} is ${askTallest ? "tallest" : "shortest"}.`;
        } else if (kind === 1) {
          const squares = shuffle(rng, [4, 9, 16, 25, 36, 49, 64]).slice(0, 3);
          const nonSquare = pick(rng, [10, 12, 18, 22, 30, 42]);
          const nums = shuffle(rng, [...squares, nonSquare]);
          prompt = `Which number does not belong: ${nums.join(", ")}?`;
          choices = nums.map(String);
          correctIndex = choices.indexOf(String(nonSquare));
          explanation = `${squares.join(", ")} are perfect squares, whereas ${nonSquare} is not.`;
        } else if (kind === 2) {
          const dayIdx = randInt(rng, 0, 6);
          const offset = randInt(rng, 8, 20);
          const ans = days[(dayIdx + offset) % 7];
          const wrong = shuffle(rng, days.filter((d) => d !== ans)).slice(0, 3);
          prompt = `If today is ${days[dayIdx]}, what day of the week is it in ${offset} days?`;
          choices = shuffle(rng, [ans, ...wrong]);
          correctIndex = choices.indexOf(ans);
          explanation = `${offset} = ${Math.floor(offset / 7)} week(s) + ${offset % 7} day(s). Moving ${offset % 7} day(s) past ${days[dayIdx]} gives ${ans}.`;
        } else {
          const ageB = randInt(rng, 8, 18);
          const diffYears = randInt(rng, 3, 9);
          const ageA = ageB + diffYears;
          const future = randInt(rng, 4, 10);
          const ans = ageA + future;
          prompt = `Sam is ${diffYears} years older than Ria. Ria is ${ageB} now. How old will Sam be in ${future} years?`;
          ({ choices, correctIndex } = buildNumericChoices(rng, ans, [-diffYears, diffYears, -2, 2, 4, -4], 1));
          explanation = `Sam is ${ageB} + ${diffYears} = ${ageA} now, so in ${future} years Sam will be ${ans}.`;
        }
      } else {
        if (kind === 0) {
          const n = randInt(rng, 4, 25);
          const ans = (n * (n - 1)) / 2;
          prompt = `${n} people each shake hands once with everyone else. How many handshakes happen in total?`;
          ({ choices, correctIndex } = buildNumericChoices(rng, ans, [-n, n, -3, 3, -2, 2], 1));
          explanation = `Using n(n − 1)/2 = ${n} × ${n - 1} ÷ 2 = ${ans} handshakes.`;
        } else if (kind === 1) {
          const [a, b, c, d] = shuffle(rng, namesPool).slice(0, 4);
          prompt = `${a} finished ahead of ${b}. ${c} finished behind ${b} but ahead of ${d}. Who finished last?`;
          choices = shuffle(rng, [a, b, c, d]);
          correctIndex = choices.indexOf(d);
          explanation = `The finishing order is ${a}, ${b}, ${c}, ${d}, so ${d} finished last.`;
        } else if (kind === 2) {
          const [sub, mid, sup] = syllogisms[Math.floor(idx / 4) % syllogisms.length];
          prompt = `All ${sub} are ${mid}, and all ${mid} are ${sup}. Which statement MUST be true?`;
          const ans = `All ${sub} are ${sup}`;
          choices = shuffle(rng, [
            ans,
            `All ${sup} are ${sub}`,
            `No ${sub} are ${sup}`,
            `Some ${sup} are not ${sup}`,
          ]);
          correctIndex = choices.indexOf(ans);
          explanation = `If every member of ${sub} is in ${mid} and every member of ${mid} is in ${sup}, then all ${sub} are ${sup}.`;
        } else {
          const cubes = [8, 27, 64, 125, 216];
          const pickedCubes = shuffle(rng, cubes).slice(0, 3);
          const nonCube = pick(rng, [16, 36, 50, 81, 100, 144]);
          const nums = shuffle(rng, [...pickedCubes, nonCube]);
          prompt = `Which number does not belong: ${nums.join(", ")}?`;
          choices = nums.map(String);
          correctIndex = choices.indexOf(String(nonCube));
          explanation = `${pickedCubes.join(", ")} are perfect cubes, while ${nonCube} is not.`;
        }
      }

      if (seen.has(prompt) || new Set(choices).size < 4) continue;
      seen.add(prompt);
      list.push(
        makeQuestion(
          `gen-puzzle-${diff.toLowerCase()}-${idx++}`,
          "logical-thinking",
          "Mixed puzzles",
          diff,
          prompt,
          choices,
          correctIndex,
          explanation,
        ),
      );
    }
  }

  return list;
}

function generateAllQuestions() {
  const rng = makeRng(20261202);
  return [
    ...generateMathQuestions(rng),
    ...generateFastCalculationQuestions(rng),
    ...generateSequenceQuestions(rng),
    ...generatePatternQuestions(rng),
    ...generateMixedPuzzleQuestions(rng),
  ];
}

module.exports = { generateAllQuestions };
