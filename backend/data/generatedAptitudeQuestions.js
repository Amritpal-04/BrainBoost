const difficulties = ["Easy", "Medium", "Hard"];
const difficultyOffsets = { Easy: 0, Medium: 41, Hard: 83 };

function makeQuestion(key, modeId, topic, difficulty, prompt, choices, correctIndex, explanation) {
  return { key, modeId, topic, difficulty, prompt, choices, correctIndex, explanation };
}

function numericChoices(answer, seed = 0, minimum = 0) {
  const wrong = new Set();
  for (const offset of [1, -1, 2, -2, 5, -5, 10, -10, 3, -3, 7, -7, 11, -11]) {
    const candidate = answer + offset;
    if (candidate >= minimum && candidate !== answer) wrong.add(candidate);
    if (wrong.size === 3) break;
  }
  let distance = 1;
  while (wrong.size < 3) {
    if (answer + distance >= minimum) wrong.add(answer + distance);
    if (wrong.size < 3 && answer - distance >= minimum) wrong.add(answer - distance);
    distance += 1;
  }

  const options = Array.from(wrong, String);
  const correctIndex = seed % 4;
  options.splice(correctIndex, 0, String(answer));
  return { choices: options, correctIndex };
}

function textChoices(answer, distractors, seed = 0) {
  const choices = [...new Set([answer, ...distractors])];
  for (const fallback of ["Other", "Option A", "Option B", "Option C"]) {
    if (choices.length === 4) break;
    if (!choices.includes(fallback)) choices.push(fallback);
  }
  choices.length = 4;
  const correctIndex = seed % choices.length;
  const correct = choices.shift();
  choices.splice(correctIndex, 0, correct);
  return { choices, correctIndex };
}

function gcd(a, b) {
  while (b !== 0) [a, b] = [b, a % b];
  return a;
}

function modularPower(base, exponent, divisor) {
  let result = 1;
  let factor = base % divisor;
  let power = exponent;
  while (power > 0) {
    if (power % 2 === 1) result = (result * factor) % divisor;
    factor = (factor * factor) % divisor;
    power = Math.floor(power / 2);
  }
  return result;
}

function buildQuestion(key, difficulty, modeId, topic, prompt, answer, explanation, seed, distractors) {
  const options = typeof answer === "number"
    ? numericChoices(answer, seed, 0)
    : textChoices(answer, distractors, seed);
  return makeQuestion(key, modeId, topic, difficulty, prompt, options.choices, options.correctIndex, explanation);
}

function buildBloodRelation(index, difficulty) {
  const a = `A${index}`;
  const b = `B${index}`;
  const c = `C${index}`;
  const key = `apt-blood-${difficulty.toLowerCase()}-${index}`;
  const variant = index % 4;

  if (variant === 0) {
    const prompt = `${a} is the mother of both ${b} and ${c}. How is ${a} related to ${b}?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Blood Relations", prompt, "Mother", `${a} is directly stated to be ${b}'s mother.`, index, ["Father", "Aunt", "Sister"]);
  }
  if (variant === 1) {
    const prompt = `${a} is the sister of ${b}. ${b} is the father of ${c}. How is ${a} related to ${c}?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Blood Relations", prompt, "Paternal aunt", `${b} is ${c}'s father, so his sister ${a} is a paternal aunt.`, index, ["Maternal aunt", "Grandmother", "Sister"]);
  }
  if (variant === 2) {
    const prompt = `${a} is the father of ${b}. ${b} is the mother of ${c}. How is ${a} related to ${c}?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Blood Relations", prompt, "Maternal grandfather", `${a} is the father of ${c}'s mother, so he is the maternal grandfather.`, index, ["Paternal grandfather", "Maternal uncle", "Father"]);
  }

  const prompt = `${a} is the son of ${b}. ${b} is the mother of ${c}. How is ${a} related to ${c}?`;
  return buildQuestion(key, difficulty, "logical-thinking", "Blood Relations", prompt, "Brother", `${a} and ${c} are children of ${b}; ${a} is explicitly male.`, index, ["Sister", "Father", "Uncle"]);
}

function buildCodedRelation(index, difficulty) {
  const a = `P${index}`;
  const b = `Q${index}`;
  const c = `R${index}`;
  const key = `apt-coded-${difficulty.toLowerCase()}-${index}`;
  const variant = index % 4;

  if (variant === 0) {
    const prompt = `If ${a} * ${b} means “${a} is the son of ${b},” how is ${a} related to ${b}?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Coded Relations", prompt, "Son", "Read the code in order: the first person is the son of the second.", index, ["Father", "Brother", "Uncle"]);
  }
  if (variant === 1) {
    const prompt = `If ${a} % ${b} means “${a} is the sister of ${b}” and ${b} $ ${c} means “${b} is the father of ${c},” how is ${a} related to ${c}?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Coded Relations", prompt, "Paternal aunt", `${b} is ${c}'s father, and ${a} is ${b}'s sister: ${a} is ${c}'s paternal aunt.`, index, ["Maternal aunt", "Sister", "Grandmother"]);
  }
  if (variant === 2) {
    const prompt = `If ${a} @ ${b} means “${a} is the mother of ${b}” and ${b} % ${c} means “${b} is the sister of ${c},” how is ${a} related to ${c}?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Coded Relations", prompt, "Mother", `${b} and ${c} are siblings, so their mother ${a} is also ${c}'s mother.`, index, ["Aunt", "Sister", "Grandmother"]);
  }
  const prompt = `If ${a} + ${b} means “${b} is the father of ${a},” how is ${b} related to ${a}?`;
  return buildQuestion(key, difficulty, "logical-thinking", "Coded Relations", prompt, "Father", "The code explicitly states that the second person is the father of the first.", index, ["Son", "Brother", "Uncle"]);
}

function buildDirectionQuestion(index, difficulty) {
  const key = `apt-direction-${difficulty.toLowerCase()}-${index}`;
  const variant = index % 3;
  const scale = 1 + Math.floor((index + difficultyOffsets[difficulty]) / 10);

  if (variant === 0) {
    const directions = [
      ["east", "north", "North-east"],
      ["west", "north", "North-west"],
      ["east", "south", "South-east"],
      ["west", "south", "South-west"],
    ];
    const [horizontal, vertical, answer] = directions[Math.floor(index / 3) % directions.length];
    const x = (5 + index + difficultyOffsets[difficulty]) * scale;
    const y = (3 + (index * 2) % 9) * scale;
    const prompt = `A walker goes ${x} m ${horizontal}, then ${y} m ${vertical}. In which direction is the walker from the start?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Direction Sense", prompt, answer, `The net movement has a ${horizontal} component and a ${vertical} component, so the direction is ${answer.toLowerCase()}.`, index, ["North", "South", "East", "West"]);
  }
  if (variant === 1) {
    const triples = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25]];
    const [first, second, hypotenuse] = triples[Math.floor(index / 3) % triples.length];
    const a = first * scale;
    const b = second * scale;
    const answer = hypotenuse * scale;
    const prompt = `A person walks ${a} m north and ${b} m east. What is the straight-line distance from the starting point?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Direction Sense", prompt, answer, `The route forms a right triangle: √(${a}² + ${b}²) = ${answer} m.`, index);
  }

  const compass = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];
  const facingIndex = (index + difficultyOffsets[difficulty]) % compass.length;
  const turnDegrees = [45, 90, 135, 180, 225, 270, 315, 360][Math.floor((index - 1) / 8) % 8];
  const turn = index % 2 === 0 ? "right" : "left";
  const turnSteps = turnDegrees / 45;
  const answerIndex = (facingIndex + (turn === "right" ? turnSteps : 8 - turnSteps)) % compass.length;
  const prompt = `A person is facing ${compass[facingIndex].toLowerCase()} and turns ${turnDegrees}° ${turn}. Which direction are they facing?`;
  return buildQuestion(key, difficulty, "logical-thinking", "Direction Sense", prompt, compass[answerIndex], `A ${turnDegrees}° ${turn} turn from ${compass[facingIndex].toLowerCase()} points ${compass[answerIndex].toLowerCase()}.`, index, compass.filter((_, position) => position !== answerIndex));
}

const wordAnalogies = [
  ["Bird", "Nest", "Bee", "Hive"], ["Author", "Book", "Composer", "Song"],
  ["Thermometer", "Temperature", "Barometer", "Pressure"], ["Chapter", "Book", "Scene", "Play"],
  ["Finger", "Hand", "Toe", "Foot"], ["Calf", "Cow", "Foal", "Horse"],
  ["Eye", "See", "Ear", "Hear"], ["Puppy", "Dog", "Kitten", "Cat"],
  ["Foot", "Shoe", "Hand", "Glove"], ["Mango", "Fruit", "Carrot", "Vegetable"],
  ["Pen", "Write", "Knife", "Cut"], ["Neck", "Tie", "Waist", "Belt"],
  ["Horse", "Stable", "Dog", "Kennel"], ["Silkworm", "Silk", "Bee", "Honey"],
  ["Wheel", "Car", "Wing", "Aircraft"], ["March", "Year", "Monday", "Week"],
  ["Rain", "Umbrella", "Sun", "Sunglasses"], ["Laborer", "Wages", "Entrepreneur", "Profit"],
  ["Seed", "Plant", "Egg", "Bird"], ["Ocean", "Water", "Atmosphere", "Air"],
  ["Day", "Calendar", "Time", "Clock"], ["Hot", "Cold", "Expand", "Contract"],
  ["Small", "Tiny", "Large", "Huge"], ["Doctor", "Patient", "Teacher", "Student"],
  ["Keyboard", "Computer", "Steering wheel", "Car"], ["Bee", "Hive", "Lion", "Den"],
  ["Pupil", "Eye", "Petal", "Flower"], ["Tadpole", "Frog", "Caterpillar", "Butterfly"],
  ["Clock", "Time", "Scale", "Weight"], ["Sculptor", "Sculpture", "Painter", "Painting"],
];

function buildAnalogyQuestion(index, difficulty) {
  const key = `apt-analogy-${difficulty.toLowerCase()}-${index}`;
  if (difficulty === "Hard") {
    const first = index + 2;
    const second = first + 3;
    const answer = second ** 2;
    const prompt = `${first} : ${first ** 2} :: ${second} : ?`;
    return buildQuestion(key, difficulty, "logical-thinking", "Analogy", prompt, answer, `The first number is squared: ${first}² = ${first ** 2}; apply the same rule, ${second}² = ${answer}.`, index);
  }

  const [first, relation, third, answer] = wordAnalogies[index - 1];
  const prompt = `${first} : ${relation} :: ${third} : ?`;
  const distractors = wordAnalogies
    .map((item) => item[3])
    .filter((choice) => choice !== answer)
    .slice((index * 3) % 20, (index * 3) % 20 + 3);
  const safeDistractors = distractors.length === 3 ? distractors : ["Home", "Tool", "Part"].filter((choice) => choice !== answer);
  return buildQuestion(key, difficulty, "logical-thinking", "Analogy", prompt, answer, `${first} is related to ${relation}; the same relationship makes ${third} relate to ${answer}.`, index, safeDistractors);
}

function buildHcfLcmQuestion(index, difficulty) {
  const key = `apt-hcf-lcm-${difficulty.toLowerCase()}-${index}`;
  const scale = index + 2 + difficultyOffsets[difficulty];
  const first = scale * (index % 7 + 2);
  const second = scale * (index % 5 + 3);
  const commonFactor = gcd(first, second);

  if (index % 2 === 0) {
    const answer = (first / commonFactor) * second;
    const prompt = `Find the LCM of ${first} and ${second}.`;
    return buildQuestion(key, difficulty, "mathematics", "HCF & LCM", prompt, answer, `LCM(a, b) = (a × b) ÷ HCF(a, b) = (${first} × ${second}) ÷ ${commonFactor} = ${answer}.`, index);
  }

  const prompt = `Find the HCF of ${first} and ${second}.`;
  return buildQuestion(key, difficulty, "mathematics", "HCF & LCM", prompt, commonFactor, `The greatest common divisor of ${first} and ${second} is ${commonFactor}.`, index);
}

function trailingZeroes(value) {
  let count = 0;
  for (let divisor = 5; divisor <= value; divisor *= 5) count += Math.floor(value / divisor);
  return count;
}

function buildNumberSystemQuestion(index, difficulty) {
  const key = `apt-number-system-${difficulty.toLowerCase()}-${index}`;
  const offset = difficultyOffsets[difficulty];
  const variant = index % 4;

  if (variant === 0) {
    const value = 20 + index + offset;
    const answer = trailingZeroes(value);
    const prompt = `How many trailing zeroes are in ${value}! ?`;
    return buildQuestion(key, difficulty, "mathematics", "Number System", prompt, answer, `Count factors of 5: the total is ${answer}.`, index);
  }
  if (variant === 1) {
    const exponentOfTwo = (index - 1) % 5 + 1;
    const exponentOfThree = Math.floor((index - 1) / 5) + 1 + Math.floor(offset / 40) * 6;
    const value = 2 ** exponentOfTwo * 3 ** exponentOfThree;
    const answer = (exponentOfTwo + 1) * (exponentOfThree + 1);
    const prompt = `How many positive factors does ${value} have?`;
    return buildQuestion(key, difficulty, "mathematics", "Number System", prompt, answer, `${value} = 2^${exponentOfTwo} × 3^${exponentOfThree}, so the factor count is (${exponentOfTwo}+1)(${exponentOfThree}+1) = ${answer}.`, index);
  }
  if (variant === 2) {
    const n = 10 + index + offset;
    const answer = n * (n + 1) / 2;
    const prompt = `Find the sum of the first ${n} natural numbers.`;
    return buildQuestion(key, difficulty, "mathematics", "Number System", prompt, answer, `Use n(n+1)/2: ${n} × ${n + 1} ÷ 2 = ${answer}.`, index);
  }

  const prefix = String(100 + ((index * 37 + Math.floor(offset / 40) * 113) % 890));
  const digitSum = Array.from(prefix, Number).reduce((sum, digit) => sum + digit, 0);
  const answer = (9 - (digitSum % 9)) % 9;
  const choices = Array.from(new Set([answer, (answer + 1) % 10, (answer + 3) % 10, (answer + 6) % 10]));
  const correctIndex = index % choices.length;
  const correct = choices.shift();
  choices.splice(correctIndex, 0, correct);
  const prompt = `Which digit x makes ${prefix}x divisible by 9?`;
  return makeQuestion(key, "mathematics", "Number System", difficulty, prompt, choices.map(String), correctIndex, `The prefix digit sum is ${digitSum}. Choose x so ${digitSum} + x is divisible by 9; x = ${answer}.`);
}

function buildRemainderQuestion(index, difficulty) {
  const key = `apt-remainder-${difficulty.toLowerCase()}-${index}`;
  const offset = difficultyOffsets[difficulty];
  const variant = index % 3;

  if (variant === 0) {
    const divisor = 7 + (index % 5);
    const dividend = divisor * (10 + index + offset) + (index % divisor);
    const answer = dividend % divisor;
    const prompt = `What is the remainder when ${dividend} is divided by ${divisor}?`;
    return buildQuestion(key, difficulty, "mathematics", "Remainder Theorem", prompt, answer, `${dividend} = ${divisor} × ${Math.floor(dividend / divisor)} + ${answer}, so the remainder is ${answer}.`, index);
  }
  if (variant === 1) {
    const base = 2 + (index % 7);
    const exponent = 10 + index + offset;
    const divisor = [7, 9, 11, 13][index % 4];
    const answer = modularPower(base, exponent, divisor);
    const prompt = `Find the remainder when ${base}^${exponent} is divided by ${divisor}.`;
    return buildQuestion(key, difficulty, "mathematics", "Remainder Theorem", prompt, answer, `Reduce the powers modulo ${divisor}; ${base}^${exponent} leaves remainder ${answer}.`, index);
  }

  const root = 2 + (index % 7);
  const coefficient = 1 + (index % 4);
  const constant = 2 + (index % 9);
  const answer = coefficient * root ** 2 + 3 * root + constant;
  const prompt = `Find the remainder when ${coefficient}x² + 3x + ${constant} is divided by x − ${root}.`;
  return buildQuestion(key, difficulty, "mathematics", "Remainder Theorem", prompt, answer, `By the remainder theorem, substitute x = ${root}: ${coefficient}(${root})² + 3(${root}) + ${constant} = ${answer}.`, index);
}

function buildAverageQuestion(index, difficulty) {
  const key = `apt-average-${difficulty.toLowerCase()}-${index}`;
  const offset = difficultyOffsets[difficulty];
  const variant = index % 4;

  if (variant === 0) {
    const first = 8 + index + offset;
    const values = [first, first + 2, first + 4, first + 6];
    const answer = first + 3;
    const prompt = `Find the average of ${values.join(", ")}.`;
    return buildQuestion(key, difficulty, "mathematics", "Average", prompt, answer, `Their total is ${values.reduce((sum, value) => sum + value, 0)}; divide by 4 to get ${answer}.`, index);
  }
  if (variant === 1) {
    const average = 12 + index + offset;
    const known = [average - 5, average - 1, average + 2];
    const answer = average * 4 - known.reduce((sum, value) => sum + value, 0);
    const prompt = `The average of four numbers is ${average}. Three are ${known.join(", ")}. Find the fourth number.`;
    return buildQuestion(key, difficulty, "mathematics", "Average", prompt, answer, `The required total is 4 × ${average} = ${average * 4}; subtract the known total ${known.reduce((sum, value) => sum + value, 0)} to get ${answer}.`, index);
  }
  if (variant === 2) {
    const firstAverage = 40 + index + offset;
    const secondAverage = firstAverage + 8;
    const answer = firstAverage + 6;
    const prompt = `A group of 10 has an average score of ${firstAverage}; a group of 30 averages ${secondAverage}. What is their combined average?`;
    return buildQuestion(key, difficulty, "mathematics", "Average", prompt, answer, `Weighted average = (10×${firstAverage} + 30×${secondAverage}) ÷ 40 = ${answer}.`, index);
  }

  const slower = 15 * (1 + Math.floor((index - 1) / 4) + Math.floor(offset / 40) * 8);
  const faster = slower * 2;
  const answer = slower * 4 / 3;
  const prompt = `A driver travels equal distances at ${slower} km/h and ${faster} km/h. What is the average speed?`;
  return buildQuestion(key, difficulty, "mathematics", "Average", prompt, answer, `For equal distances, average speed = 2uv/(u+v) = 2×${slower}×${faster}/(${slower}+${faster}) = ${answer} km/h.`, index);
}

const builders = {
  "Blood Relations": buildBloodRelation,
  "Coded Relations": buildCodedRelation,
  "Direction Sense": buildDirectionQuestion,
  Analogy: buildAnalogyQuestion,
  "HCF & LCM": buildHcfLcmQuestion,
  "Number System": buildNumberSystemQuestion,
  "Remainder Theorem": buildRemainderQuestion,
  Average: buildAverageQuestion,
};

function generateAptitudeQuestions() {
  const questions = [];
  for (const difficulty of difficulties) {
    for (const [topic, build] of Object.entries(builders)) {
      for (let index = 1; index <= 30; index += 1) {
        questions.push(build(index, difficulty));
      }
    }
  }
  return questions;
}

module.exports = { generateAptitudeQuestions };
