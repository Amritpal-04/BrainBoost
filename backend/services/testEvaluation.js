const { evaluateQuestion } = require("./evaluateQuestion");
const Attempt = require("../Models/TestAttempt");

function resultsVisible(test, now = new Date()) {
  return test.resultVisibility === "immediate"
    || (test.resultVisibility === "manual" && test.resultsReleased)
    || (test.resultVisibility === "after-close" && test.endsAt && now >= test.endsAt);
}

function scoreAttempt(test, answers) {
  const selected = new Map(answers.map(answer => [answer.questionId, answer.choiceIndex]));
  const results = test.questions.map(question => ({
    ...evaluateQuestion(question, selected.get(question.key)),
    marks: question.marks,
    awarded: selected.get(question.key) === question.correctIndex ? question.marks : 0,
  }));
  const score = results.reduce((sum, item) => sum + item.awarded, 0);
  return {
    score,
    total: test.totalMarks,
    percentage: test.totalMarks ? Math.round(score / test.totalMarks * 10000) / 100 : 0,
    results,
  };
}

// Compare-and-swap makes answer saves, expiry and duplicate submissions converge.
async function finalizeAttempt(test, original, force = false) {
  let attempt = original;
  while (attempt.status === "in-progress") {
    const now = new Date();
    if (!force && now < attempt.deadline) return attempt;
    const expired = now >= attempt.deadline;
    const submittedAt = expired ? attempt.deadline : now;
    const { score, total, percentage } = scoreAttempt(test, attempt.answers);
    const saved = await Attempt.findOneAndUpdate({
      _id: attempt._id, status: "in-progress", revision: attempt.revision,
    }, {
      $set: {
        status: expired ? "expired" : "submitted",
        submittedAt,
        timeTakenMs: Math.max(0, submittedAt - attempt.startedAt),
        score, total, percentage,
      },
      $inc: { revision: 1 },
    }, { returnDocument: 'after' }).lean();
    if (saved) return saved;
    attempt = await Attempt.findById(attempt._id).lean();
  }
  return attempt;
}

function rankBestAttempts(attempts) {
  const completed = attempts.filter(attempt => attempt.status !== "in-progress");
  const ordered = [...completed].sort((a, b) =>
    b.score - a.score || a.timeTakenMs - b.timeTakenMs
    || String(a._id).localeCompare(String(b._id)));
  const best = new Map();
  for (const attempt of ordered) {
    if (!best.has(String(attempt.studentId))) best.set(String(attempt.studentId), attempt);
  }
  let previous;
  let rank = 0;
  return Array.from(best.values(), (attempt, index) => {
    if (!previous || previous.score !== attempt.score || previous.timeTakenMs !== attempt.timeTakenMs) {
      rank = index + 1;
    }
    previous = attempt;
    return { ...attempt, rank };
  });
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\s]*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

module.exports = { resultsVisible, scoreAttempt, finalizeAttempt, rankBestAttempts, csvCell };
