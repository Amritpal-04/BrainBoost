const router = require("express").Router();
const { ensureAuth, requireRole } = require("../Middlewares/ensureAuth");
const controller = require("../Controllers/TestController");

router.use(ensureAuth);
const teacher = requireRole("teacher");
const student = requireRole("student");

router.get("/questions", teacher, controller.listBank);
router.post("/questions", teacher, controller.saveQuestion);
router.put("/questions/:questionId", teacher, controller.saveQuestion);
router.delete("/questions/:questionId", teacher, controller.deleteQuestion);
router.get("/teacher", teacher, controller.listTests);
router.post("/teacher", teacher, controller.createTest);
router.get("/teacher/:id", teacher, controller.getTest);
router.put("/teacher/:id", teacher, controller.updateTest);
router.delete("/teacher/:id", teacher, controller.removeTest);
router.post("/teacher/:id/publish", teacher, controller.publish);
router.post("/teacher/:id/duplicate", teacher, controller.duplicate);
router.patch("/teacher/:id/active", teacher, controller.setActive);
router.post("/teacher/:id/release", teacher, controller.release);
router.get("/teacher/:id/results", teacher, controller.report);
router.get("/join/:token", student, controller.join);
router.post("/join/:token/start", student, controller.start);
router.get("/attempts/:attemptId", student, controller.getAttempt);
router.put("/attempts/:attemptId/answers", student, controller.saveAnswers);
router.post("/attempts/:attemptId/submit", student, controller.submit);
router.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  const status = error.status || (error.name === "ValidationError" ? 400 : 500);
  res.status(status).json({
    success: false,
    message: status === 500 ? "The test request could not be completed." : error.message,
  });
});

module.exports = router;
