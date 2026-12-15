export default function AnswerReview({ results }) {
  return (
    <ul className="mt-5 grid gap-3">
      {results.map((item, index) => (
        <li key={item.questionId} className="rounded-xl bg-slate-50 px-4 py-3">
          <p className="text-sm font-bold">{index + 1}. {item.prompt}</p>
          <p className={`mt-1 text-sm font-semibold ${item.correct ? "text-emerald-700" : "text-rose-700"}`}>
            {item.correct ? "Correct" : `Your answer: ${item.selected}. Correct answer: ${item.correctChoice}`}
          </p>
          {item.marks != null && <p className="mt-1 text-sm">{item.awarded}/{item.marks} marks</p>}
          <p className="mt-1 text-sm leading-6 text-slate-600">{item.explanation}</p>
        </li>
      ))}
    </ul>
  );
}
