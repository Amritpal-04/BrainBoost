const path = require("node:path");
const crypto = require("node:crypto");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { connectDatabase } = require("../Models/db");
const Question = require("../Models/Question");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

function decodeHtmlEntities(text) {
  return String(text)
    .replaceAll("&quot;", '"')
    .replaceAll("&#039;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&deg;", "°")
    .replaceAll("&minus;", "−")
    .replaceAll("&times;", "×")
    .replaceAll("&divide;", "÷")
    .replaceAll("&pi;", "π")
    .replaceAll("&sup2;", "²")
    .replaceAll("&sup3;", "³");
}

function normalizeDifficulty(raw) {
  const lower = String(raw || "").toLowerCase();
  if (lower === "easy") return "Easy";
  if (lower === "hard") return "Hard";
  return "Medium";
}

function shuffleWithCorrect(correct, incorrect) {
  const all = [correct, ...incorrect];
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return {
    choices: all,
    correctIndex: all.indexOf(correct),
  };
}

async function fetchOpenTriviaBatch(amount = 50, category = 19) {
  const url = `https://opentdb.com/api.php?amount=${amount}&category=${category}&type=multiple`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`OpenTrivia API returned HTTP ${response.status}`);
  }
  const payload = await response.json();
  if (payload.response_code !== 0 || !Array.isArray(payload.results)) {
    throw new Error(`OpenTrivia API error code: ${payload.response_code}`);
  }
  return payload.results;
}

async function importFromOpenTrivia() {
  await connectDatabase();
  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB is not connected. Check MONGO_CONN in backend/.env.");
  }

  // Category 19 = Science: Mathematics
  const rawQuestions = await fetchOpenTriviaBatch(50, 19);
  const docs = rawQuestions
    .map((item) => {
      const prompt = decodeHtmlEntities(item.question).trim();
      const correct = decodeHtmlEntities(item.correct_answer).trim();
      const incorrect = (item.incorrect_answers || []).map((ans) => decodeHtmlEntities(ans).trim());
      const uniqueChoices = new Set([correct, ...incorrect]);
      if (uniqueChoices.size !== 4) {
        return null;
      }
      const { choices, correctIndex } = shuffleWithCorrect(correct, incorrect);
      const hash = crypto.createHash("sha1").update(prompt).digest("hex").slice(0, 12);
      return {
        key: `opentdb-math-${hash}`,
        modeId: "mathematics",
        topic: "Mixed maths",
        difficulty: normalizeDifficulty(item.difficulty),
        prompt,
        choices,
        correctIndex,
        explanation: `Correct answer: ${correct}. (Imported from Open Trivia DB)`,
      };
    })
    .filter(Boolean);

  if (docs.length === 0) {
    console.log("No valid questions returned from Open Trivia DB.");
    return;
  }

  await Question.bulkWrite(
    docs.map((doc) => ({
      updateOne: {
        filter: { key: doc.key },
        update: { $set: doc },
        upsert: true,
      },
    })),
  );

  console.log(`Imported/updated ${docs.length} questions from Open Trivia DB.`);
}

importFromOpenTrivia()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Failed to import questions:", error.message);
    process.exit(1);
  });
