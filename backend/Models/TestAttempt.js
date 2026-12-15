const mongoose = require("mongoose");

const answerSchema = new mongoose.Schema({
  questionId: { type: String, required: true },
  choiceIndex: { type: Number, required: true },
}, { _id: false });

const schema = new mongoose.Schema({
  testId: { type: mongoose.Schema.Types.ObjectId, ref: "teachertests", required: true, index: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
  attemptNumber: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["in-progress", "submitted", "expired"], default: "in-progress" },
  answers: { type: [answerSchema], default: [] },
  startedAt: { type: Date, required: true },
  deadline: { type: Date, required: true, index: true },
  submittedAt: Date,
  timeTakenMs: Number,
  score: Number,
  total: Number,
  percentage: Number,
  revision: { type: Number, default: 0 },
}, { timestamps: true });

schema.index({ testId: 1, studentId: 1, attemptNumber: 1 }, { unique: true });
schema.index({ testId: 1, studentId: 1 }, {
  unique: true,
  partialFilterExpression: { status: "in-progress" },
  name: "one_active_attempt",
});
module.exports = mongoose.model("testattempts", schema);
