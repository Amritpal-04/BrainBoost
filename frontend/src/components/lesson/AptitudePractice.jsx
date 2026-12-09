import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";

export default function AptitudePractice({ questions, title = "Practice questions" }) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [score, setScore] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const question = questions[questionIndex];

  function submitAnswer() {
    if (selectedOption === null || isSubmitted) return;

    if (selectedOption === question.answerIndex) {
      setScore((previous) => previous + 1);
    }
    setIsSubmitted(true);
  }

  function nextQuestion() {
    if (questionIndex === questions.length - 1) {
      setIsComplete(true);
      return;
    }

    setQuestionIndex((previous) => previous + 1);
    setSelectedOption(null);
    setIsSubmitted(false);
  }

  function restartPractice() {
    setQuestionIndex(0);
    setSelectedOption(null);
    setIsSubmitted(false);
    setScore(0);
    setIsComplete(false);
  }

  return (
    <section
      aria-labelledby="practice-heading"
      className="mt-8 rounded-2xl border border-violet-100 bg-white p-5 sm:p-7"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="practice-heading" className="text-2xl font-extrabold tracking-tight">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-600">
            Try each question before checking your answer. You can retry the set at the end.
          </p>
        </div>
        <span className="rounded-full bg-violet-100 px-3 py-1.5 text-xs font-bold text-violet-800">
          {questions.length} questions
        </span>
      </div>

      {isComplete ? (
        <div className="mt-5 rounded-xl bg-violet-50 p-5 text-center" role="status">
          <p className="text-sm font-bold uppercase tracking-wide text-violet-700">Practice complete</p>
          <p className="mt-2 text-3xl font-black text-violet-950">{score} / {questions.length}</p>
          <p className="mt-2 text-sm text-slate-700">
            {score === questions.length
              ? "Excellent work — you got every question right."
              : "Review the explanations, then try again to improve your score."}
          </p>
          <button
            type="button"
            onClick={restartPractice}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-violet-700 px-4 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
          >
            <RotateCcw size={16} aria-hidden="true" /> Try again
          </button>
        </div>
      ) : (
        <div className="mt-5">
          <div className="flex items-center justify-between text-sm font-bold text-slate-600">
            <span>Question {questionIndex + 1} of {questions.length}</span>
            <span>Score: {score}</span>
          </div>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-label="Practice progress"
            aria-valuemin={0}
            aria-valuemax={questions.length}
            aria-valuenow={questionIndex + (isSubmitted ? 1 : 0)}
          >
            <div
              className="h-full rounded-full bg-violet-600 transition-[width] duration-300 motion-reduce:transition-none"
              style={{ width: `${((questionIndex + (isSubmitted ? 1 : 0)) / questions.length) * 100}%` }}
            />
          </div>

          <fieldset className="mt-5">
            <legend className="text-lg font-extrabold leading-7 text-slate-900">{question.question}</legend>
            <div className="mt-3 grid gap-2">
              {question.options.map((option, index) => {
                const isCorrectOption = index === question.answerIndex;
                const isWrongSelection = isSubmitted && selectedOption === index && !isCorrectOption;
                const optionClass = isSubmitted && isCorrectOption
                  ? "border-emerald-400 bg-emerald-50 text-emerald-950"
                  : isWrongSelection
                    ? "border-rose-300 bg-rose-50 text-rose-950"
                    : selectedOption === index
                      ? "border-violet-400 bg-violet-50 text-violet-950"
                      : "border-slate-200 bg-white text-slate-800 hover:border-violet-300 hover:bg-violet-50";

                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selectedOption === index}
                    disabled={isSubmitted}
                    onClick={() => setSelectedOption(index)}
                    className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left text-sm font-semibold transition-colors disabled:cursor-default ${optionClass}`}
                  >
                    <span>{option}</span>
                    {isSubmitted && isCorrectOption && <Check size={17} aria-label="Correct answer" />}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {isSubmitted && (
            <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm leading-6 text-slate-700" role="status">
              <strong className={selectedOption === question.answerIndex ? "text-emerald-800" : "text-rose-800"}>
                {selectedOption === question.answerIndex ? "Correct! " : "Not quite. "}
              </strong>
              {question.explanation}
            </p>
          )}

          <div className="mt-4">
            {isSubmitted ? (
              <button
                type="button"
                onClick={nextQuestion}
                className="inline-flex min-h-11 items-center rounded-xl bg-violet-700 px-4 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
              >
                {questionIndex === questions.length - 1 ? "See my score" : "Next question"}
              </button>
            ) : (
              <button
                type="button"
                onClick={submitAnswer}
                disabled={selectedOption === null}
                className="inline-flex min-h-11 items-center rounded-xl bg-violet-700 px-4 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Check answer
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
