const dotenv = require("dotenv");
const path = require("node:path");
const { connectDatabase } = require("./Models/db");
const { seedQuestions } = require("./services/seedQuestions");
const { startExpiryWorker } = require("./services/testExpiry");

dotenv.config({ path: path.join(__dirname, '.env') });
connectDatabase()
  .then(async () => {
    const User = require('./Models/User');
    const TestAttempt = require('./Models/TestAttempt');
    await TestAttempt.init();
    await User.collection.updateMany({ role: { $exists: false } }, { $set: { role: 'student' } });
    await seedQuestions();
    startExpiryWorker();
  })
  .catch((error) => {
    console.error('Failed to prepare quiz questions:', error);
  });


const app = require("./app");
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
