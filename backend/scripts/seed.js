const path = require("node:path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const { connectDatabase } = require("../Models/db");
const Question = require("../Models/Question");
const { questions } = require("../data/questions");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

async function runSeed() {
  await connectDatabase();
  if (mongoose.connection.readyState !== 1) {
    throw new Error("MongoDB is not connected. Check MONGO_CONN in backend/.env.");
  }

  await Question.bulkWrite(
    questions.map((question) => ({
      updateOne: {
        filter: { key: question.key },
        update: { $set: question },
        upsert: true,
      },
    })),
  );

  console.log(`Seeded/updated ${questions.length} questions in MongoDB.`);
}

runSeed()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exit(1);
  });
