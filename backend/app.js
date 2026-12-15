const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const AuthRouter = require("./Routes/AuthRouter");
const QuizRouter = require("./Routes/QuizRouter");
const TestRouter = require("./Routes/TestRouter");
const { requireDatabase } = require("./Models/db");

const app = express();


app.get('/ping', (req, res) => {
  res.send('pong');
});

app.use(bodyParser.json());
app.use(cors());
app.use('/auth', requireDatabase, AuthRouter);
app.use('/quiz', requireDatabase, QuizRouter);
app.use('/tests', requireDatabase, TestRouter);


module.exports = app;
