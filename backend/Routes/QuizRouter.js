const router = require("express").Router();
const { ensureAuth, requireRole } = require("../Middlewares/ensureAuth");
const { listQuestions, submitQuiz, summary, leaderboard } = require("../Controllers/QuizController");

router.use(ensureAuth);
router.use(requireRole("student"));
router.get("/questions", listQuestions);
router.post("/submit", submitQuiz);
router.get("/summary", summary);
router.get("/leaderboard", leaderboard);

module.exports = router;
