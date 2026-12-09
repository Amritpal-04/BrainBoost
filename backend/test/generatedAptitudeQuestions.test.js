const assert = require("node:assert/strict");
const test = require("node:test");
const { modes, questions } = require("../data/questions");

const aptitudeTopics = {
  "Blood Relations": "logical-thinking",
  "Coded Relations": "logical-thinking",
  "Direction Sense": "logical-thinking",
  Analogy: "logical-thinking",
  "HCF & LCM": "mathematics",
  "Number System": "mathematics",
  "Remainder Theorem": "mathematics",
  Average: "mathematics",
};
const aptitudeQuestions = questions.filter(({ key }) => key.startsWith("apt-"));

function answer(question) {
  return question.choices[question.correctIndex];
}

function closeTo(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-9, `${message}: ${actual} != ${expected}`);
}

function gcd(a, b) {
  return b ? gcd(b, a % b) : a;
}

function countPrimeFactors(value) {
  let count = 1;
  for (let prime = 2; prime <= value; prime += 1) {
    let exponent = 0;
    while (value % prime === 0) {
      value /= prime;
      exponent += 1;
    }
    if (exponent) count *= exponent + 1;
  }
  return count;
}

function modularPower(base, exponent, divisor) {
  let result = 1n;
  for (let power = 0; power < exponent; power += 1) {
    result = result * BigInt(base) % BigInt(divisor);
  }
  return Number(result);
}

test("aptitude topics provide 30 unique questions per difficulty", () => {
  assert.equal(aptitudeQuestions.length, 8 * 3 * 30);
  assert.equal(new Set(questions.map(({ key }) => key)).size, questions.length);

  for (const [topic, modeId] of Object.entries(aptitudeTopics)) {
    assert.ok(modes[modeId].includes(topic), `${topic} is registered in ${modeId}`);
    for (const difficulty of ["Easy", "Medium", "Hard"]) {
      const bucket = aptitudeQuestions.filter((question) =>
        question.topic === topic && question.difficulty === difficulty
      );
      assert.equal(bucket.length, 30, `${topic} ${difficulty}`);
      assert.equal(new Set(bucket.map(({ prompt }) => prompt)).size, 30, `${topic} ${difficulty} prompts`);
      for (const question of bucket) {
        assert.equal(question.choices.length, 4, question.key);
        assert.equal(new Set(question.choices).size, 4, question.key);
        assert.ok(question.correctIndex >= 0 && question.correctIndex < 4, question.key);
      }
    }
  }
});

test("generated numerical answers follow their stated formulas", () => {
  for (const question of aptitudeQuestions) {
    const selected = Number(answer(question));
    let match;

    if (question.topic === "HCF & LCM") {
      const parsed = question.prompt.match(/Find the (HCF|LCM) of (\d+) and (\d+)\./);
      const [, operation, first, second] = parsed;
      const common = gcd(Number(first), Number(second));
      closeTo(selected, operation === "HCF" ? common : Number(first) / common * Number(second), question.key);
    } else if (question.topic === "Number System") {
      match = question.prompt.match(/How many trailing zeroes are in (\d+)!/);
      if (match) {
        let expected = 0;
        for (let divisor = 5; divisor <= Number(match[1]); divisor *= 5) {
          expected += Math.floor(Number(match[1]) / divisor);
        }
        closeTo(selected, expected, question.key);
        continue;
      }
      match = question.prompt.match(/How many positive factors does (\d+) have/);
      if (match) {
        closeTo(selected, countPrimeFactors(Number(match[1])), question.key);
        continue;
      }
      match = question.prompt.match(/sum of the first (\d+) natural numbers/);
      if (match) {
        const n = Number(match[1]);
        closeTo(selected, n * (n + 1) / 2, question.key);
        continue;
      }
      match = question.prompt.match(/makes (\d{3})x divisible by 9/);
      const digitSum = Array.from(match[1] + selected, Number).reduce((sum, digit) => sum + digit, 0);
      assert.equal(digitSum % 9, 0, question.key);
    } else if (question.topic === "Remainder Theorem") {
      match = question.prompt.match(/remainder when (\d+) is divided by (\d+)/);
      if (match) {
        closeTo(selected, Number(match[1]) % Number(match[2]), question.key);
        continue;
      }
      match = question.prompt.match(/remainder when (\d+)\^(\d+) is divided by (\d+)/);
      if (match) {
        closeTo(selected, modularPower(Number(match[1]), Number(match[2]), Number(match[3])), question.key);
        continue;
      }
      match = question.prompt.match(/remainder when (\d+)x² \+ 3x \+ (\d+) is divided by x − (\d+)/);
      const [, coefficient, constant, root] = match.map(Number);
      closeTo(selected, coefficient * root ** 2 + 3 * root + constant, question.key);
    } else if (question.topic === "Average") {
      match = question.prompt.match(/^Find the average of ([\d, ]+)\.$/);
      if (match) {
        const values = match[1].split(",").map(Number);
        closeTo(selected, values.reduce((sum, value) => sum + value, 0) / values.length, question.key);
        continue;
      }
      match = question.prompt.match(/average of four numbers is (\d+). Three are ([\d, ]+)./);
      if (match) {
        const knownTotal = match[2].split(",").map(Number).reduce((sum, value) => sum + value, 0);
        closeTo(selected, Number(match[1]) * 4 - knownTotal, question.key);
        continue;
      }
      match = question.prompt.match(/group of 10 has an average score of (\d+); a group of 30 averages (\d+)/);
      if (match) {
        const [, firstAverage, secondAverage] = match.map(Number);
        closeTo(selected, (10 * firstAverage + 30 * secondAverage) / 40, question.key);
        continue;
      }
      match = question.prompt.match(/equal distances at (\d+) km\/h and (\d+) km\/h/);
      const [, firstSpeed, secondSpeed] = match.map(Number);
      closeTo(selected, 2 * firstSpeed * secondSpeed / (firstSpeed + secondSpeed), question.key);
    }
  }
});

test("generated relation and direction answers match their clues", () => {
  const compass = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];

  for (const question of aptitudeQuestions) {
    const index = Number(question.key.match(/-(\d+)$/)[1]);
    if (question.topic === "Blood Relations") {
      const expected = ["Mother", "Paternal aunt", "Maternal grandfather", "Brother"][index % 4];
      assert.equal(answer(question), expected, question.key);
    } else if (question.topic === "Coded Relations") {
      const expected = ["Son", "Paternal aunt", "Mother", "Father"][index % 4];
      assert.equal(answer(question), expected, question.key);
    } else if (question.topic === "Analogy" && question.difficulty === "Hard") {
      closeTo(Number(answer(question)), (index + 5) ** 2, question.key);
    } else if (question.topic === "Direction Sense") {
      let match = question.prompt.match(/walker goes (\d+) m (east|west), then (\d+) m (north|south)/);
      if (match) {
        const horizontal = match[2] === "east" ? 1 : -1;
        const vertical = match[4] === "north" ? 1 : -1;
        const expected = `${vertical > 0 ? "North" : "South"}-${horizontal > 0 ? "east" : "west"}`;
        assert.equal(answer(question).toLowerCase(), expected.toLowerCase(), question.key);
        continue;
      }
      match = question.prompt.match(/facing ([a-z-]+) and turns (\d+)° (left|right)/);
      if (match) {
        const [, facing, degrees, turn] = match;
        const facingIndex = compass.findIndex((direction) => direction.toLowerCase() === facing);
        const steps = Number(degrees) / 45;
        const expectedIndex = (facingIndex + (turn === "right" ? steps : 8 - steps)) % 8;
        assert.equal(answer(question), compass[expectedIndex], question.key);
      } else {
        match = question.prompt.match(/walks (\d+) m north and (\d+) m east/);
        closeTo(Number(answer(question)), Math.hypot(Number(match[1]), Number(match[2])), question.key);
      }
    }
  }
});
