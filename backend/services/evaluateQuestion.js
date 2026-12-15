function evaluateQuestion(question, choiceIndex) {
  const correct = choiceIndex === question.correctIndex;
  return {
    questionId: question.key,
    prompt: question.prompt,
    selected: question.choices[choiceIndex] ?? "No answer",
    correctChoice: question.choices[question.correctIndex],
    correct,
    explanation: question.explanation,
  };
}

module.exports = { evaluateQuestion };
