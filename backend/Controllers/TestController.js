const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Joi = require("joi");
const Test = require("../Models/TeacherTest");
const Attempt = require("../Models/TestAttempt");
const Question = require("../Models/Question");
const User = require("../Models/User");
const { practiceScope } = require("../services/questionScope");
const { resultsVisible, scoreAttempt, finalizeAttempt, rankBestAttempts, csvCell } = require("../services/testEvaluation");

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  throw error;
}

function validate(schema, body) {
  const { value, error } = schema.validate(body, { abortEarly: false });
  if (error) fail(400, error.details.map(detail => detail.message).join(" "));
  return value;
}

const objectId = Joi.string().hex().length(24);
const questionInput = Joi.object({
  prompt: Joi.string().trim().min(1).max(5000).required(),
  choices: Joi.array().items(Joi.string().trim().min(1).max(2000)).min(2).max(8).unique().required(),
  correctIndex: Joi.number().integer().min(0).max(7).required(),
  explanation: Joi.string().max(5000).allow("").default(""),
  modeId: Joi.string().max(100).default("teacher-test"),
  topic: Joi.string().max(100).allow("").default(""),
  difficulty: Joi.string().valid("Easy", "Medium", "Hard").default("Easy"),
});
const testInput = Joi.object({
  version: Joi.number().integer().min(0),
  title: Joi.string().trim().max(150).required(),
  description: Joi.string().max(5000).allow("").default(""),
  category: Joi.string().trim().max(100).required(),
  durationMinutes: Joi.number().integer().min(1).max(1440).required(),
  startsAt: Joi.date().iso().allow(null).default(null),
  endsAt: Joi.date().iso().allow(null).default(null),
  resultVisibility: Joi.string().valid("immediate", "after-close", "manual").required(),
  allowMultiple: Joi.boolean().required(),
  questions: Joi.array().items(Joi.object({
    sourceId: objectId.required(),
    marks: Joi.number().integer().min(1).max(1000).required(),
    refresh: Joi.boolean().default(false),
  })).max(100).required(),
});

async function ownedTest(req) {
  if (!mongoose.isValidObjectId(req.params.id)) fail(404, "Test not found.");
  const test = await Test.findOne({ _id: req.params.id, ownerId: req.user.id }).lean();
  if (!test) fail(404, "Test not found.");
  return test;
}

function isAvailable(test, now = new Date()) {
  return test.status === "published" && test.active
    && (!test.startsAt || now >= test.startsAt)
    && (!test.endsAt || now < test.endsAt);
}

function publicTest(test) {
  return {
    id: test._id, title: test.title, description: test.description, category: test.category,
    durationMinutes: test.durationMinutes, totalMarks: test.totalMarks,
    questionCount: test.questions.length, startsAt: test.startsAt, endsAt: test.endsAt,
    allowMultiple: test.allowMultiple, resultVisibility: test.resultVisibility,
    available: isAvailable(test),
  };
}

async function buildTest(body, teacherId, existing = null) {
  const input = validate(testInput, body);
  if (input.startsAt && input.endsAt && input.endsAt <= input.startsAt) {
    fail(400, "End time must be after start time.");
  }
  if (input.resultVisibility === "after-close" && !input.endsAt) fail(400, "Choose an end time for results after closing.");
  const ids = input.questions.map(item => item.sourceId);
  if (new Set(ids).size !== ids.length) fail(400, "Each question can appear only once.");
  const records = await Question.find({
    _id: { $in: ids },
    $or: [practiceScope, { scope: "teacher", ownerId: teacherId }],
  }).lean();
  const byId = new Map(records.map(question => [String(question._id), question]));
  const savedQuestions = new Map((existing?.questions || []).map(question => [String(question.sourceId), question]));
  const questions = input.questions.map(item => {
    const saved = savedQuestions.get(item.sourceId);
    if (saved && !item.refresh) return { ...saved, marks: item.marks };
    const source = byId.get(item.sourceId);
    if (!source) fail(400, "A selected question is unavailable.");
    if (source.choices.length < 2 || !Number.isInteger(source.correctIndex)
      || source.correctIndex < 0 || source.correctIndex >= source.choices.length) {
      fail(400, "A selected question has an invalid correct answer.");
    }
    return {
      sourceId: source._id, key: source.key, prompt: source.prompt, choices: source.choices,
      correctIndex: source.correctIndex, explanation: source.explanation, marks: item.marks,
    };
  });
  const { version, ...details } = input;
  return { ...details, questions, totalMarks: questions.reduce((sum, question) => sum + question.marks, 0) };
}

exports.listBank = async (req, res) => {
  const search = String(req.query.search || "").trim().slice(0, 100);
  const filter = { $or: [practiceScope, { scope: "teacher", ownerId: req.user.id }] };
  if (search) filter.$expr = {
    $gte: [{ $indexOfCP: [{ $toLower: "$prompt" }, { $literal: search.toLowerCase() }] }, 0],
  };
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
  const [items, total] = await Promise.all([
    Question.find(filter).sort({ scope: -1, _id: -1 }).skip((page - 1) * 30).limit(30).lean(),
    Question.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, total, page } });
};

exports.saveQuestion = async (req, res) => {
  const input = validate(questionInput, req.body);
  if (input.correctIndex >= input.choices.length) fail(400, "Select an existing answer option.");
  let question;
  if (req.params.questionId) {
    if (!mongoose.isValidObjectId(req.params.questionId)) fail(404, "Question not found.");
    question = await Question.findOneAndUpdate({
      _id: req.params.questionId, scope: "teacher", ownerId: req.user.id,
    }, { $set: input }, { returnDocument: 'after', runValidators: true }).lean();
    if (!question) fail(404, "Question not found.");
  } else {
    question = await Question.create({
      ...input, key: "teacher-" + crypto.randomUUID(), scope: "teacher", ownerId: req.user.id,
    });
  }
  res.json({ success: true, data: question });
};

exports.deleteQuestion = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.questionId)) fail(404, "Question not found.");
  const result = await Question.deleteOne({ _id: req.params.questionId, scope: "teacher", ownerId: req.user.id });
  if (!result.deletedCount) fail(404, "Question not found.");
  res.json({ success: true, data: { deleted: true } });
};

async function completedAttempts(test) {
  const attempts = await Attempt.find({ testId: test._id }).lean();
  return Promise.all(attempts.map(attempt => finalizeAttempt(test, attempt)));
}

exports.listTests = async (req, res) => {
  const tests = await Test.find({ ownerId: req.user.id }).sort({ createdAt: -1 }).lean();
  const enriched = await Promise.all(tests.map(async test => {
    const attempts = await completedAttempts(test);
    return {
      ...test,
      participants: new Set(attempts.map(attempt => String(attempt.studentId))).size,
      completedAttempts: attempts.filter(attempt => attempt.status !== "in-progress").length,
    };
  }));
  const ids = tests.map(test => test._id);
  const [students, recent] = await Promise.all([
    Attempt.distinct("studentId", { testId: { $in: ids } }),
    Attempt.find({ testId: { $in: ids }, status: { $ne: "in-progress" } })
      .sort({ submittedAt: -1 }).limit(5).populate("studentId", "name").lean(),
  ]);
  const testById = new Map(tests.map(test => [String(test._id), test]));
  const now = new Date();
  res.json({ success: true, data: {
    tests: enriched,
    stats: {
      totalTests: tests.length,
      participants: students.length,
      activeTests: tests.filter(test => isAvailable(test, now)).length,
      completedTests: tests.filter(test => test.status === "published" && test.endsAt && test.endsAt <= now).length,
    },
    recent: recent.map(attempt => ({
      _id: attempt._id, studentName: attempt.studentId?.name || "Removed account",
      testTitle: testById.get(String(attempt.testId))?.title,
      attemptNumber: attempt.attemptNumber, score: attempt.score, total: attempt.total,
    })),
  } });
};

exports.getTest = async (req, res) => res.json({ success: true, data: await ownedTest(req) });

exports.createTest = async (req, res) => {
  const data = await buildTest(req.body, req.user.id);
  const test = await Test.create({ ...data, ownerId: req.user.id, joiningToken: crypto.randomBytes(24).toString("hex") });
  res.status(201).json({ success: true, data: test });
};

exports.updateTest = async (req, res) => {
  const test = await ownedTest(req);
  if (test.attemptsStarted > 0) fail(409, "This version has attempts. Duplicate the test to change its configuration.");
  const data = await buildTest(req.body, req.user.id, test);
  if (!Number.isInteger(req.body.version)) fail(400, "A test version is required.");
  if (test.status === "published" && !data.questions.length) fail(400, "A published test needs questions.");
  const updated = await Test.findOneAndUpdate({
    _id: test._id, ownerId: req.user.id, __v: req.body.version, attemptsStarted: 0,
  }, { $set: data, $inc: { __v: 1 } }, { returnDocument: 'after', runValidators: true }).lean();
  if (!updated) fail(409, "The test changed. Reload before editing.");
  res.json({ success: true, data: updated });
};

exports.publish = async (req, res) => {
  const test = await ownedTest(req);
  if (!test.questions.length) fail(400, "Add questions before publishing.");
  if (test.endsAt && test.endsAt <= new Date()) fail(400, "The closing time has passed.");
  const updated = await Test.findOneAndUpdate({
    _id: test._id, __v: test.__v, status: "draft", attemptsStarted: 0,
  }, { $set: { status: "published" }, $inc: { __v: 1 } }, { returnDocument: 'after' }).lean();
  if (!updated) fail(409, "Test already published or changed. Reload it.");
  res.json({ success: true, data: updated });
};

exports.duplicate = async (req, res) => {
  const test = await ownedTest(req);
  const copy = await Test.create({
    ownerId: req.user.id, title: test.title.slice(0, 140) + " (copy)", description: test.description,
    category: test.category, durationMinutes: test.durationMinutes,
    questions: test.questions, totalMarks: test.totalMarks, allowMultiple: test.allowMultiple,
    resultVisibility: test.resultVisibility,
    startsAt: null, endsAt: null, status: "draft", duplicatedFrom: test._id,
    joiningToken: crypto.randomBytes(24).toString("hex"),
  });
  res.status(201).json({ success: true, data: copy });
};

exports.setActive = async (req, res) => {
  const { active } = validate(Joi.object({ active: Joi.boolean().required() }), req.body);
  const test = await ownedTest(req);
  await Test.updateOne({ _id: test._id }, { $set: { active }, $inc: { __v: 1 } });
  res.json({ success: true, data: { active } });
};

exports.release = async (req, res) => {
  const test = await ownedTest(req);
  if (test.resultVisibility !== "manual") fail(400, "This test uses automatic result visibility.");
  await Test.updateOne({ _id: test._id }, { $set: { resultsReleased: true } });
  res.json({ success: true, data: { resultsReleased: true } });
};

exports.removeTest = async (req, res) => {
  const test = await ownedTest(req);
  const deleted = await Test.deleteOne({ _id: test._id, attemptsStarted: 0, __v: test.__v });
  if (!deleted.deletedCount) fail(409, "Tests with attempts must be deactivated to retain their records.");
  res.json({ success: true, data: { deleted: true } });
};

exports.join = async (req, res) => {
  const token = req.params.token;
  if (!/^[a-f0-9]{48}$/.test(token)) fail(404, "Invalid test link.");
  const test = await Test.findOne({ joiningToken: token }).lean();
  if (!test || test.status !== "published" || !test.active) fail(404, "This test is unavailable.");
  // Closed tests remain accessible to participants for released results.
  const attempts = await Attempt.find({ testId: test._id, studentId: req.user.id }).sort({ attemptNumber: -1 }).lean();
  if (test.endsAt && test.endsAt <= new Date() && !attempts.length) fail(410, "This test has closed.");
  const finalized = await Promise.all(attempts.map(attempt => finalizeAttempt(test, attempt)));
  res.json({
    success: true,
    data: { ...publicTest(test), attempts: finalized.map(attempt => ({ id: attempt._id, attemptNumber: attempt.attemptNumber, status: attempt.status })) },
  });
};

exports.start = async (req, res) => {
  await Attempt.init();
  const test = await Test.findOne({ joiningToken: req.params.token }).lean();
  if (!test || test.status !== "published" || !test.active) fail(404, "This test is unavailable.");
  const latest = await Attempt.findOne({ testId: test._id, studentId: req.user.id }).sort({ attemptNumber: -1 }).lean();
  if (latest) {
    const attempt = await finalizeAttempt(test, latest);
    if (attempt.status === "in-progress") return res.json({ success: true, data: { id: attempt._id } });
    if (!test.allowMultiple) fail(409, "You have already attempted this test.");
  }
  if (!isAvailable(test)) fail(409, "The test is outside its availability window.");
  // Competes atomically with edits/deletion, fixing the version before any attempt is inserted.
  const locked = await Test.findOneAndUpdate({
    _id: test._id, __v: test.__v, status: "published", active: true,
  }, { $inc: { attemptsStarted: 1, __v: 1 } }, { returnDocument: 'after' }).lean();
  if (!locked) fail(409, "The test changed. Try starting again.");
  const startedAt = new Date();
  if (!isAvailable(locked, startedAt)) fail(409, "The test has closed.");
  const deadline = new Date(Math.min(
    startedAt.getTime() + locked.durationMinutes * 60000,
    locked.endsAt ? locked.endsAt.getTime() : Infinity,
  ));
  try {
    const attempt = await Attempt.create({
      testId: test._id, studentId: req.user.id, attemptNumber: (latest?.attemptNumber || 0) + 1,
      startedAt, deadline,
    });
    return res.status(201).json({ success: true, data: { id: attempt._id } });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const attempt = await Attempt.findOne({ testId: test._id, studentId: req.user.id }).sort({ attemptNumber: -1 }).lean();
    return res.json({ success: true, data: { id: attempt._id } });
  }
};

async function studentAttempt(req) {
  if (!mongoose.isValidObjectId(req.params.attemptId)) fail(404, "Attempt not found.");
  const attempt = await Attempt.findOne({ _id: req.params.attemptId, studentId: req.user.id }).lean();
  if (!attempt) fail(404, "Attempt not found.");
  const test = await Test.findById(attempt.testId).lean();
  if (!test) fail(404, "Test not found.");
  return { test, attempt: await finalizeAttempt(test, attempt) };
}

async function attemptResponse(test, attempt) {
  const data = {
    id: attempt._id, test: publicTest(test), attemptNumber: attempt.attemptNumber,
    status: attempt.status, startedAt: attempt.startedAt, deadline: attempt.deadline,
    serverNow: new Date(), revision: attempt.revision,
  };
  if (attempt.status === "in-progress") {
    return {
      ...data, answers: attempt.answers,
      questions: test.questions.map(question => ({ id: question.key, prompt: question.prompt, choices: question.choices, marks: question.marks })),
    };
  }
  if (!resultsVisible(test)) return { ...data, resultsVisible: false };
  const all = await completedAttempts(test);
  const ranking = rankBestAttempts(all);
  const best = ranking.find(item => String(item.studentId) === String(attempt.studentId));
  return {
    ...data, resultsVisible: true, ...scoreAttempt(test, attempt.answers),
    rank: best?.rank, bestAttemptNumber: best?.attemptNumber, isBest: String(best?._id) === String(attempt._id),
    timeTakenMs: attempt.timeTakenMs,
  };
}

exports.getAttempt = async (req, res) => {
  const { test, attempt } = await studentAttempt(req);
  res.json({ success: true, data: await attemptResponse(test, attempt) });
};

exports.saveAnswers = async (req, res) => {
  const { test, attempt } = await studentAttempt(req);
  if (attempt.status !== "in-progress") fail(409, "This attempt is already complete.");
  const { answers, revision } = validate(Joi.object({
    revision: Joi.number().integer().min(0).required(),
    answers: Joi.array().items(Joi.object({
      questionId: Joi.string().required(), choiceIndex: Joi.number().integer().min(0).required(),
    })).max(100).required(),
  }), req.body);
  const questionById = new Map(test.questions.map(question => [question.key, question]));
  if (new Set(answers.map(answer => answer.questionId)).size !== answers.length) fail(400, "Duplicate answer IDs.");
  for (const answer of answers) {
    const question = questionById.get(answer.questionId);
    if (!question || answer.choiceIndex >= question.choices.length) fail(400, "Invalid answer selection.");
  }
  const saved = await Attempt.findOneAndUpdate({
    _id: attempt._id, studentId: req.user.id, status: "in-progress", revision,
    deadline: { $gt: new Date() },
  }, { $set: { answers }, $inc: { revision: 1 } }, { returnDocument: 'after' }).lean();
  if (!saved) fail(409, "Answers changed or time expired. Reload the attempt.");
  res.json({ success: true, data: { revision: saved.revision } });
};

exports.submit = async (req, res) => {
  const { test, attempt } = await studentAttempt(req);
  const completed = await finalizeAttempt(test, attempt, true);
  res.json({ success: true, data: await attemptResponse(test, completed) });
};

exports.report = async (req, res) => {
  const test = await ownedTest(req);
  const attempts = await completedAttempts(test);
  const best = rankBestAttempts(attempts);
  const ranking = new Map(best.map(attempt => [String(attempt.studentId), attempt]));
  const users = await User.find({ _id: { $in: attempts.map(attempt => attempt.studentId) } }).select("name email").lean();
  const byId = new Map(users.map(user => [String(user._id), user]));
  const rows = attempts.map(attempt => {
    const student = byId.get(String(attempt.studentId));
    const bestAttempt = ranking.get(String(attempt.studentId));
    return {
      id: attempt._id, studentId: attempt.studentId, name: student?.name || "Removed account",
      email: student?.email || "", attemptNumber: attempt.attemptNumber,
      status: attempt.status, score: attempt.score, total: attempt.total,
      percentage: attempt.percentage, timeTakenMs: attempt.timeTakenMs,
      submittedAt: attempt.submittedAt,
      rank: bestAttempt?.rank, bestAttemptNumber: bestAttempt?.attemptNumber,
      isBest: String(bestAttempt?._id) === String(attempt._id),
      results: attempt.status === "in-progress" ? [] : scoreAttempt(test, attempt.answers).results,
    };
  }).sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity)
    || a.name.localeCompare(b.name) || a.attemptNumber - b.attemptNumber);
  if (req.query.format === "csv") {
    const header = ["Test", "Category", "Student", "Email", "Attempt number", "Marks", "Total marks",
      "Percentage", "Student best rank", "Best attempt number", "Is best attempt", "Time seconds", "Status"];
    const records = rows.filter(row => row.status !== "in-progress").map(row => [
      test.title, test.category, row.name, row.email, row.attemptNumber, row.score, row.total,
      row.percentage, row.rank, row.bestAttemptNumber, row.isBest ? "Yes" : "No",
      (row.timeTakenMs / 1000).toFixed(1), row.status,
    ]);
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    const filename = test.title.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "test";
    res.setHeader("Content-Disposition", 'attachment; filename="' + filename + '-results.csv"');
    return res.send("\uFEFF" + [header, ...records].map(row => row.map(csvCell).join(",")).join("\r\n"));
  }
  res.json({ success: true, data: {
    test: { ...publicTest(test), resultsReleased: test.resultsReleased },
    participants: new Set(attempts.map(attempt => String(attempt.studentId))).size, rows,
    leaderboard: rows.filter(row => row.isBest),
  } });
};
