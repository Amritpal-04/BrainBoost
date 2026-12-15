const Question = require("../Models/Question");
const QuizAttempt = require("../Models/QuizAttempt");
const { modes } = require("../data/questions");

const difficulties = ["Easy", "Medium", "Hard"];
const allowedCounts = [10, 20, 30];

function publicQuestion(question) {
  return {
    id: question.key,
    prompt: question.prompt,
    choices: question.choices,
  };
}

const listQuestions = async (req, res) => {
  try {
    const modeId = String(req.query.mode || "");
    const topics = modes[modeId];
    if (!topics) {
      return res.status(404).json({ success: false, message: "That practice mode was not found." });
    }

    const topic = String(req.query.topic || "");
    const difficulty = String(req.query.difficulty || "");
    if (topics.length > 0 && !topics.includes(topic)) {
      return res.status(400).json({ success: false, message: "Choose a topic before starting." });
    }
    if (!difficulties.includes(difficulty)) {
      return res.status(400).json({ success: false, message: "Choose a difficulty before starting." });
    }

    let count = null;
    if (req.query.count !== undefined && req.query.count !== "") {
      const parsed = Number(req.query.count);
      if (!allowedCounts.includes(parsed)) {
        return res.status(400).json({ success: false, message: "Choose 10, 20, or 30 questions." });
      }
      count = parsed;
    }

    const filter = {
      modeId,
      topic: topics.length ? topic : "",
      difficulty,
    };

    const questions = count
      ? await Question.aggregate([
          { $match: filter },
          { $sample: { size: count } },
          { $project: { _id: 0, key: 1, prompt: 1, choices: 1 } },
        ])
      : await Question.find(filter)
          .sort({ key: 1 })
          .select("key prompt choices")
          .lean();

    return res.json({
      success: true,
      data: questions.map(publicQuestion),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not load the quiz.", error: error.message });
  }
};

const submitQuiz = async (req, res) => {
  try {
    const { modeId, topic = "", difficulty, answers, timed = false } = req.body || {};
    if (typeof timed !== "boolean") {
      return res.status(400).json({ success: false, message: "Timed mode must be a boolean." });
    }
    const topics = modes[modeId];
    if (!topics) {
      return res.status(404).json({ success: false, message: "That practice mode was not found." });
    }
    if (topics.length > 0 && !topics.includes(topic)) {
      return res.status(400).json({ success: false, message: "Choose a topic before submitting." });
    }
    if (!difficulties.includes(difficulty)) {
      return res.status(400).json({ success: false, message: "Choose a difficulty before submitting." });
    }
    if (!Array.isArray(answers) || answers.length === 0) {
      return res.status(400).json({ success: false, message: "Answer the questions before submitting." });
    }

    const storedTopic = topics.length ? topic : "";
    const questionIds = answers.map((answer) => String(answer.questionId || "")).filter(Boolean);
    if (questionIds.length === 0) {
      return res.status(400).json({ success: false, message: "Answer the questions before submitting." });
    }

    const questions = await Question.find({
      modeId,
      topic: storedTopic,
      difficulty,
      key: { $in: questionIds },
    }).lean();
    if (questions.length === 0) {
      return res.status(404).json({ success: false, message: "No questions are available for that topic." });
    }

    const questionById = new Map(questions.map((question) => [question.key, question]));
    const results = answers
      .map((answer) => {
        const question = questionById.get(answer.questionId);
        if (!question) return null;
        const choiceIndex = Number(answer.choiceIndex);
        const correct = choiceIndex === question.correctIndex;
        return {
          questionId: question.key,
          prompt: question.prompt,
          selected: question.choices[choiceIndex] ?? "No answer",
          correctChoice: question.choices[question.correctIndex],
          correct,
          explanation: question.explanation,
        };
      })
      .filter(Boolean);

    if (results.length === 0) {
      return res.status(404).json({ success: false, message: "No matching questions were found for this submission." });
    }

    const score = results.filter((result) => result.correct).length;
    const attempt = await QuizAttempt.create({
      userId: req.user.id,
      modeId,
      topic: storedTopic,
      difficulty,
      timed,
      score,
      total: results.length,
    });

    return res.json({
      success: true,
      data: {
        attemptId: attempt._id,
        score,
        total: results.length,
        difficulty,
        timed,
        results,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not score the quiz.", error: error.message });
  }
};

const summary = async (req, res) => {
  try {
    const attempts = await QuizAttempt.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
    const roundsCompleted = attempts.length;
    const averageAccuracy = roundsCompleted
      ? Math.round(
          (attempts.reduce((total, attempt) => total + attempt.score / attempt.total, 0) / roundsCompleted) * 100,
        )
      : null;
    const latest = attempts[0];

    return res.json({
      success: true,
      data: {
        roundsCompleted,
        averageAccuracy,
        latestScore: latest ? `${latest.score}/${latest.total}` : null,
        recent: attempts.slice(0, 5).map((attempt) => ({
          id: attempt._id,
          modeId: attempt.modeId,
          topic: attempt.topic,
          difficulty: attempt.difficulty,
          timed: Boolean(attempt.timed),
          score: attempt.score,
          total: attempt.total,
          createdAt: attempt.createdAt,
        })),
        activityDates: attempts.map((attempt) => attempt.createdAt),
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not load your progress.", error: error.message });
  }
};

const leaderboard = async (req, res) => {
  try {
    const timeframe = String(req.query.timeframe || "daily").toLowerCase();
    if (!["daily", "weekly", "all-time"].includes(timeframe)) {
      return res.status(400).json({ success: false, message: "Choose daily, weekly, or all-time rankings." });
    }

    const now = new Date();
    const start = new Date(now);
    if (timeframe === "daily") {
      start.setUTCHours(0, 0, 0, 0);
    } else if (timeframe === "weekly") {
      start.setUTCHours(0, 0, 0, 0);
      start.setUTCDate(start.getUTCDate() - ((start.getUTCDay() + 6) % 7));
    }

    const match = timeframe === "all-time" ? {} : { createdAt: { $gte: start, $lte: now } };
    const totals = await QuizAttempt.aggregate([
      { $match: match },
      { $group: { _id: "$userId", points: { $sum: "$score" } } },
      { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
      { $unwind: "$user" },
      { $project: { _id: 0, userId: "$_id", username: "$user.username", points: 1 } },
      { $sort: { points: -1, username: 1 } },
    ]);

    const ranked = totals.map((entry, index) => ({
      username: entry.username,
      points: entry.points,
      rank: index + 1,
      isCurrentUser: String(entry.userId) === req.user.id,
    }));
    const currentUser = ranked.find((entry) => entry.isCurrentUser) || null;

    return res.json({
      success: true,
      data: {
        entries: ranked.slice(0, 50).map(({ username, points, rank, isCurrentUser }) => ({ username, points, rank, isCurrentUser })),
        currentUser: currentUser
          ? { username: currentUser.username, points: currentUser.points, rank: currentUser.rank }
          : null,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Could not load the leaderboard.", error: error.message });
  }
};

module.exports = { listQuestions, submitQuiz, summary, leaderboard };
