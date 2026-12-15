const Attempt = require("../Models/TestAttempt");
const Test = require("../Models/TeacherTest");
const { finalizeAttempt } = require("./testEvaluation");

function startExpiryWorker() {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      const expired = await Attempt.find({
        status: "in-progress", deadline: { $lte: new Date() },
      }).limit(100).lean();
      for (const attempt of expired) {
        const test = await Test.findById(attempt.testId).lean();
        if (test) await finalizeAttempt(test, attempt);
      }
    } catch (error) {
      console.error("Test expiry processing failed:", error.name);
    } finally {
      running = false;
    }
  }, 5000);
  timer.unref();
  return timer;
}

module.exports = { startExpiryWorker };
