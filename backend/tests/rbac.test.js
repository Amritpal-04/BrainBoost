const { before, after, test } = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../Models/User");
const Question = require("../Models/Question");
const PracticeAttempt = require("../Models/QuizAttempt");
const Attempt = require("../Models/TestAttempt");
const Test = require("../Models/TeacherTest");
const { rankBestAttempts, csvCell } = require("../services/testEvaluation");
const { startExpiryWorker } = require("../services/testExpiry");

const databaseName = "brainboost_rbac_test_" + crypto.randomBytes(6).toString("hex");
let server;
let base;
let worker;
let teacher;
let otherTeacher;
let student;
let otherStudent;
let shared;
let privateQuestion;

async function api(path, method = "GET", body, token, expected = 200) {
  const response = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let result;
  try { result = JSON.parse(text); } catch { result = text; }
  assert.equal(response.status, expected, method + " " + path + " " + text);
  return result.data ?? result;
}

async function account(role, suffix) {
  const body = {
    name: "Test " + suffix, email: suffix + "@example.com", username: "rbac_" + suffix,
    password: "test-password-123", birthDate: "2000-01-01", gender: "female",
    phoneCountry: "US", phoneNumber: "+12025550123", role,
  };
  await api("/auth/signup", "POST", body, undefined, 201);
  return api("/auth/login", "POST", { email: body.email, password: body.password });
}

async function createTest(extra = {}) {
  return api("/tests/teacher", "POST", {
    title: "Teacher Test", description: "A test", category: "Maths", durationMinutes: 10,
    startsAt: null, endsAt: null, resultVisibility: "immediate", allowMultiple: false,
    questions: [{ sourceId: String(privateQuestion._id), marks: 2 }, { sourceId: String(shared._id), marks: 3 }],
    ...extra,
  }, teacher.token, 201);
}

async function publish(extra = {}) {
  const test = await createTest(extra);
  return api("/tests/teacher/" + test._id + "/publish", "POST", undefined, teacher.token);
}

async function start(test, user = student) {
  return api("/tests/join/" + test.joiningToken + "/start", "POST", undefined, user.token, 201);
}

async function finish(id, correct = true, user = student) {
  const current = await api("/tests/attempts/" + id, "GET", undefined, user.token);
  await api("/tests/attempts/" + id + "/answers", "PUT", {
    revision: current.revision,
    answers: current.questions.map(question => ({ questionId: question.id, choiceIndex: correct ? 0 : 1 })),
  }, user.token);
  return api("/tests/attempts/" + id + "/submit", "POST", undefined, user.token);
}

before(async () => {
  process.env.JWT_SECRET = "isolated-test-secret";
  const uri = process.env.TEST_MONGO_URL || "mongodb://127.0.0.1:27017";
  await mongoose.connect(uri, { dbName: databaseName, serverSelectionTimeoutMS: 4000 });
  await Promise.all([User.init(), Question.init(), Attempt.init(), Test.init(), PracticeAttempt.init()]);
  const app = require("../app");
  server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  base = "http://127.0.0.1:" + server.address().port;
  teacher = await account("teacher", "teacher");
  otherTeacher = await account("teacher", "other_teacher");
  student = await account("student", "student");
  otherStudent = await account("student", "other_student");
  shared = await Question.create({
    key: "practice-fixture", modeId: "mathematics", topic: "Mixed maths", difficulty: "Easy",
    prompt: "2 + 2?", choices: ["4", "5"], correctIndex: 0, explanation: "Two plus two is four.",
  });
  // An older question document has no scope field.
  await Question.collection.insertOne({
    key: "legacy-fixture", modeId: "mathematics", topic: "Mixed maths", difficulty: "Easy",
    prompt: "1 + 1?", choices: ["2", "3"], correctIndex: 0, explanation: "One plus one is two.",
  });
  privateQuestion = await api("/tests/questions", "POST", {
    prompt: "Teacher-only question", choices: ["Correct", "Wrong"], correctIndex: 0,
    explanation: "", modeId: "mathematics", topic: "Mixed maths", difficulty: "Easy",
  }, teacher.token);
});

after(async () => {
  clearInterval(worker);
  if (server) await new Promise(resolve => server.close(resolve));
  if (mongoose.connection.readyState === 1) {
    assert.match(mongoose.connection.name, /^brainboost_rbac_test_/);
    await mongoose.connection.dropDatabase();
  }
  await mongoose.disconnect();
});

test("roles, legacy accounts, authentication and server authorization", async () => {
  assert.equal(teacher.user.role, "teacher");
  assert.equal(student.user.role, "student");
  await api("/auth/login", "POST", {email:"teacher@example.com",password:"wrong"}, undefined, 403);
  await api("/auth/signup", "POST", {role:"administrator"}, undefined, 400);
  await api("/tests/teacher", "GET", undefined, undefined, 401);
  await api("/tests/teacher", "GET", undefined, student.token, 403);
  await api("/quiz/summary", "GET", undefined, teacher.token, 403);
  await api("/auth/me", "GET", undefined, "fake-token", 401);
  const legacyId = new mongoose.Types.ObjectId();
  await User.collection.insertOne({
    _id: legacyId, name: "Legacy Student", email: "legacy@example.com",
    password: await bcrypt.hash("legacy-password", 4),
  });
  const legacy = await api("/auth/login", "POST", {email:"legacy@example.com",password:"legacy-password"});
  assert.equal(legacy.user.role, "student");
  assert.equal((await api("/auth/me", "GET", undefined, legacy.token)).role, "student");
  const jwt = require("jsonwebtoken");
  const forgedRole = jwt.sign({ id: student.user.id, role: "teacher" }, process.env.JWT_SECRET);
  await api("/tests/teacher", "GET", undefined, forgedRole, 403);
});

test("question management ownership, private scope and practice scoring stay compatible", async () => {
  const bank = await api("/tests/questions?search=Teacher-only", "GET", undefined, teacher.token);
  assert.equal(bank.items.length, 1);
  const otherBank = await api("/tests/questions?search=Teacher-only", "GET", undefined, otherTeacher.token);
  assert.equal(otherBank.items.length, 0);
  await api("/tests/questions/" + privateQuestion._id, "PUT", {
    prompt:"Hijack",choices:["a","b"],correctIndex:0,
  }, otherTeacher.token, 404);
  await api("/tests/questions/" + privateQuestion._id, "DELETE", undefined, otherTeacher.token, 404);
  const questions = await api("/quiz/questions?mode=mathematics&topic=Mixed%20maths&difficulty=Easy&count=10", "GET", undefined, student.token);
  assert.ok(questions.some(question => question.id === "legacy-fixture"));
  assert.ok(!questions.some(question => question.id === privateQuestion.key));
  assert.ok(questions.every(question => question.correctIndex === undefined));
  await api("/quiz/submit", "POST", {
    modeId:"mathematics",topic:"Mixed maths",difficulty:"Easy",
    answers:[{questionId:privateQuestion.key,choiceIndex:0}],
  }, student.token, 404);
  const result = await api("/quiz/submit", "POST", {
    modeId:"mathematics",topic:"Mixed maths",difficulty:"Easy",timed:true,
    answers:questions.map(question => ({questionId:question.id,choiceIndex:0})),
  }, student.token);
  assert.equal(result.score, 2);
  assert.equal(result.total, 2);
  assert.equal(result.timed, true);
  assert.equal((await api("/quiz/summary","GET",undefined,student.token)).roundsCompleted, 1);
});

test("drafts, validation, publication, schedules, own-only management", async () => {
  const draft = await createTest();
  await api("/tests/join/" + draft.joiningToken, "GET", undefined, student.token, 404);
  await api("/tests/teacher/" + draft._id, "GET", undefined, otherTeacher.token, 404);
  await api("/tests/teacher/" + draft._id + "/results?format=csv", "GET", undefined, otherTeacher.token, 404);
  await api("/tests/teacher/" + draft._id, "PUT", {bad:true}, teacher.token, 400);
  await api("/tests/questions", "POST", {prompt:"x",choices:["a","b"],correctIndex:3}, teacher.token, 400);
  await api("/tests/teacher", "POST", {
    title:"Invalid",category:"Math",durationMinutes:10,resultVisibility:"after-close",allowMultiple:false,
    questions:[],
  },teacher.token,400);
  await api("/tests/teacher/" + draft._id, "DELETE", undefined, teacher.token);
  const future = await publish({startsAt:new Date(Date.now()+3600000).toISOString()});
  const info = await api("/tests/join/" + future.joiningToken, "GET", undefined, student.token);
  assert.equal(info.available,false);
  assert.equal(info.questions, undefined);
  await api("/tests/join/" + future.joiningToken + "/start","POST",undefined,student.token,409);
  const disabled = await publish();
  await api("/tests/teacher/"+disabled._id+"/active","PATCH",{active:false},teacher.token);
  await api("/tests/join/"+disabled.joiningToken,"GET",undefined,student.token,404);
  await api("/tests/join/not-a-token","GET",undefined,student.token,404);
});

test("complete attempt, answer persistence, ownership, frozen version and idempotent submission", async () => {
  const test = await publish();
  await api("/tests/join/"+test.joiningToken,"GET",undefined,teacher.token,403);
  const started = await start(test);
  const initial = await api("/tests/attempts/"+started.id,"GET",undefined,student.token);
  assert.equal(initial.questions.length,2);
  assert.ok(initial.questions.every(question => !("correctIndex" in question) && !("explanation" in question)));
  assert.equal(initial.score, undefined);
  await api("/tests/attempts/"+started.id,"GET",undefined,otherStudent.token,404);
  await api("/tests/attempts/"+started.id+"/submit","POST",undefined,otherStudent.token,404);
  await api("/tests/attempts/"+started.id+"/answers","PUT",{
    revision:0,answers:[{questionId:privateQuestion.key,choiceIndex:9}],
  },student.token,400);
  await api("/tests/attempts/"+started.id+"/answers","PUT",{
    revision:0,answers:[{questionId:privateQuestion.key,choiceIndex:0},{questionId:privateQuestion.key,choiceIndex:0}],
  },student.token,400);
  await api("/tests/attempts/"+started.id+"/answers","PUT",{
    revision:0,answers:[{questionId:privateQuestion.key,choiceIndex:0}],
  },student.token);
  const refreshed = await api("/tests/attempts/"+started.id,"GET",undefined,student.token);
  assert.equal(refreshed.answers.length,1);
  assert.equal(refreshed.deadline,initial.deadline);
  await api("/tests/attempts/"+started.id+"/answers","PUT",{revision:0,answers:[]},student.token,409);
  const locked = await api("/tests/teacher/"+test._id,"GET",undefined,teacher.token);
  assert.ok(locked.attemptsStarted > 0);
  await api("/tests/teacher/"+test._id,"PUT",{},teacher.token,409);
  await api("/tests/teacher/"+test._id,"DELETE",undefined,teacher.token,409);
  const result = await api("/tests/attempts/"+started.id+"/submit","POST",undefined,student.token);
  assert.equal(result.score,2);
  assert.equal(result.total,5);
  assert.equal(result.percentage,40);
  assert.equal(result.rank,1);
  const repeated = await api("/tests/attempts/"+started.id+"/submit","POST",undefined,student.token);
  assert.equal(repeated.score,2);
  assert.equal(await Attempt.countDocuments({testId:test._id}),1);
  await api("/tests/join/"+test.joiningToken+"/start","POST",undefined,student.token,409);
  const copy = await api("/tests/teacher/"+test._id+"/duplicate","POST",undefined,teacher.token,201);
  assert.equal(copy.attemptsStarted,0);
  assert.equal(copy.status,"draft");
  assert.notEqual(copy.joiningToken,test.joiningToken);
  assert.equal((await api("/quiz/summary","GET",undefined,student.token)).roundsCompleted,1);
});

test("manual visibility cannot be bypassed and reports distinguish best attempts", async () => {
  const test = await publish({allowMultiple:true,resultVisibility:"manual"});
  const first = await start(test);
  const firstResult = await finish(first.id,false);
  assert.equal(firstResult.resultsVisible,false);
  for (const key of ["score","total","percentage","results","rank","answers","questions"]) assert.equal(firstResult[key],undefined);
  const second = await start(test);
  const secondResult = await finish(second.id,true);
  assert.equal(secondResult.attemptNumber,2);
  const report = await api("/tests/teacher/"+test._id+"/results","GET",undefined,teacher.token);
  assert.equal(report.rows.length,2);
  assert.equal(report.leaderboard.length,1);
  assert.equal(report.leaderboard[0].attemptNumber,2);
  assert.equal(report.rows.find(row => row.attemptNumber===1).isBest,false);
  assert.equal(report.rows.find(row => row.attemptNumber===2).isBest,true);
  const csv = await api("/tests/teacher/"+test._id+"/results?format=csv","GET",undefined,teacher.token);
  assert.ok(csv.includes('"Attempt number"'));
  assert.equal(csv.trim().split("\r\n").length,3);
  await api("/tests/teacher/"+test._id+"/release","POST",undefined,otherTeacher.token,404);
  await api("/tests/teacher/"+test._id+"/release","POST",undefined,teacher.token);
  const visible = await api("/tests/attempts/"+first.id,"GET",undefined,student.token);
  assert.equal(visible.score,0);
  assert.equal(visible.bestAttemptNumber,2);
  assert.equal(visible.isBest,false);
});

test("after-close visibility, backend deadline enforcement and automatic expiry", async () => {
  const test = await publish({resultVisibility:"after-close",endsAt:new Date(Date.now()+3600000).toISOString()});
  const started = await start(test);
  assert.equal((await finish(started.id)).resultsVisible,false);
  await Test.updateOne({_id:test._id},{$set:{endsAt:new Date(Date.now()-100)}});
  assert.equal((await api("/tests/attempts/"+started.id,"GET",undefined,student.token)).resultsVisible,true);
  await api("/tests/join/"+test.joiningToken,"GET",undefined,otherStudent.token,410);
  const expiring = await publish();
  const attempt = await start(expiring);
  await Attempt.updateOne({_id:attempt.id},{$set:{deadline:new Date(Date.now()-100)}});
  await api("/tests/attempts/"+attempt.id+"/answers","PUT",{
    revision:0,answers:[{questionId:privateQuestion.key,choiceIndex:0}],
  },student.token,409);
  const expired = await api("/tests/attempts/"+attempt.id,"GET",undefined,student.token);
  assert.equal(expired.status,"expired");
  assert.equal(expired.score,0);
  const backgroundTest = await publish();
  const background = await start(backgroundTest);
  await Attempt.updateOne({_id:background.id},{$set:{deadline:new Date(Date.now()-100)}});
  worker = startExpiryWorker();
  await new Promise(resolve => setTimeout(resolve,5400));
  assert.equal((await Attempt.findById(background.id)).status,"expired");
});

test("concurrent answer saves, starts and submissions stay consistent", async () => {
  const test = await publish();
  const responses = await Promise.all(Array.from({length:4},() => fetch(base+"/tests/join/"+test.joiningToken+"/start",{
    method:"POST",headers:{Authorization:"Bearer "+student.token},
  })));
  assert.ok(responses.every(response => [200,201,409].includes(response.status)));
  assert.equal(await Attempt.countDocuments({testId:test._id}),1);
  const attempt = await Attempt.findOne({testId:test._id}).lean();
  const saves = await Promise.all([0,1].map(choiceIndex => fetch(base+"/tests/attempts/"+attempt._id+"/answers",{
    method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+student.token},
    body:JSON.stringify({revision:0,answers:[{questionId:privateQuestion.key,choiceIndex}]}),
  })));
  assert.deepEqual(saves.map(response=>response.status).sort(),[200,409]);
  const submissions = await Promise.all(Array.from({length:3},()=>api("/tests/attempts/"+attempt._id+"/submit","POST",undefined,student.token)));
  assert.ok(submissions.every(result=>result.score===submissions[0].score));
});

test("snapshots survive bank edits, stale edits conflict, and student data stays private", async () => {
  const test = await publish();
  const started = await start(test);
  const answerKey = test.questions.find(question => question.key === privateQuestion.key);
  const updatedQuestion = await api("/tests/questions/"+privateQuestion._id,"PUT", {
    prompt:"Edited bank statement",choices:["Wrong","Correct"],correctIndex:1,explanation:"",
    modeId:"mathematics",topic:"Mixed maths",difficulty:"Easy",
  },teacher.token);
  assert.equal(updatedQuestion.correctIndex,1);
  const frozen = await api("/tests/teacher/"+test._id,"GET",undefined,teacher.token);
  assert.equal(frozen.questions.find(question=>question.key===privateQuestion.key).correctIndex,answerKey.correctIndex);
  const result = await finish(started.id,true);
  assert.equal(result.score,5);
  await api("/tests/attempts/"+started.id,"GET",undefined,otherStudent.token,404);
  const draft = await createTest();
  const body = {
    version:draft.__v,title:"Edited",description:"",category:"Maths",durationMinutes:5,
    resultVisibility:"immediate",allowMultiple:false,
    questions:[{sourceId:String(shared._id),marks:7}],
  };
  const saved = await api("/tests/teacher/"+draft._id,"PUT",body,teacher.token);
  assert.equal(saved.totalMarks,7);
  await api("/tests/teacher/"+draft._id,"PUT",body,teacher.token,409);
  await api("/tests/questions/"+privateQuestion._id,"DELETE",undefined,teacher.token);
  const copy = await api("/tests/teacher/"+test._id+"/duplicate","POST",undefined,teacher.token,201);
  const revised = await api("/tests/teacher/"+copy._id,"PUT",{
    version:copy.__v,title:"Revised frozen test",description:"",category:copy.category,
    durationMinutes:copy.durationMinutes,resultVisibility:"immediate",allowMultiple:false,
    questions:copy.questions.map(question=>({sourceId:String(question.sourceId),marks:question.marks})),
  },teacher.token);
  assert.equal(revised.questions[0].correctIndex,answerKey.correctIndex);
  await api("/tests/teacher/"+copy._id+"/publish","POST",undefined,teacher.token);
  const persisted = await api("/tests/attempts/"+started.id,"GET",undefined,student.token);
  assert.equal(persisted.score,5);
});

test("competition ranks, best-attempt tie-breaking and CSV formula escaping", () => {
  const rankings = rankBestAttempts([
    {_id:"a",studentId:"one",score:10,timeTakenMs:100,status:"submitted",attemptNumber:1},
    {_id:"b",studentId:"two",score:8,timeTakenMs:200,status:"submitted",attemptNumber:1},
    {_id:"c",studentId:"three",score:8,timeTakenMs:200,status:"submitted",attemptNumber:1},
    {_id:"d",studentId:"four",score:8,timeTakenMs:300,status:"submitted",attemptNumber:1},
    {_id:"e",studentId:"one",score:9,timeTakenMs:50,status:"submitted",attemptNumber:2},
  ]);
  assert.deepEqual(rankings.map(result=>result.rank),[1,2,2,4]);
  assert.equal(rankings[0].attemptNumber,1);
  assert.equal(csvCell("=HYPERLINK(x)"),'"\'=HYPERLINK(x)"');
  assert.equal(csvCell('A "quote"'),'"A ""quote"""');
});
