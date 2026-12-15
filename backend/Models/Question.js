const mongoose = require("mongoose");

const QuestionSchema = new mongoose.Schema({
  scope: { type: String, enum: ["practice", "teacher"], default: "practice", index: true },
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "users", index: true },
  key: { type: String, required: true, unique: true },
  modeId: { type: String, required: true },
  topic: { type: String, default: "" },
  difficulty: { type: String, required: true, enum: ["Easy", "Medium", "Hard"] },
  prompt: { type: String, required: true },
  choices: { type: [String], required: true },
  correctIndex: { type: Number, required: true },
  explanation: {
    type: String,
    default: "",
    required() {
      return this.scope !== "teacher" && this.getQuery?.().scope !== "teacher";
    },
  },
});

module.exports = mongoose.model("questions", QuestionSchema);
