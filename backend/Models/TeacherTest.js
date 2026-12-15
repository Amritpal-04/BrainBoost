const mongoose = require("mongoose");

const snapshotSchema = new mongoose.Schema({
  sourceId: { type: mongoose.Schema.Types.ObjectId, ref: "questions", required: true },
  key: { type: String, required: true },
  prompt: { type: String, required: true },
  choices: { type: [String], required: true },
  correctIndex: { type: Number, required: true },
  explanation: { type: String, default: "" },
  marks: { type: Number, min: 1, max: 1000, required: true },
}, { _id: false });

const schema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "users", required: true, index: true },
  title: { type: String, required: true, maxlength: 150 },
  description: { type: String, default: "", maxlength: 5000 },
  category: { type: String, required: true, maxlength: 100 },
  durationMinutes: { type: Number, min: 1, max: 1440, required: true },
  questions: { type: [snapshotSchema], default: [] },
  totalMarks: { type: Number, default: 0 },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  status: { type: String, enum: ["draft", "published"], default: "draft" },
  active: { type: Boolean, default: true },
  resultVisibility: { type: String, enum: ["immediate", "after-close", "manual"], default: "immediate" },
  resultsReleased: { type: Boolean, default: false },
  allowMultiple: { type: Boolean, default: false },
  joiningToken: { type: String, required: true, unique: true },
  attemptsStarted: { type: Number, default: 0 },
  duplicatedFrom: { type: mongoose.Schema.Types.ObjectId, ref: "teachertests" },
}, { timestamps: true });

module.exports = mongoose.model("teachertests", schema);
