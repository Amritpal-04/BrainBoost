export default function QuestionChoices({ question, selected, disabled, onSelect }) {
  return (
    <div className="mt-5 grid gap-2">
      {question.choices.map((choice, index) => (
        <button
          key={index}
          type="button"
          aria-pressed={selected === index}
          disabled={disabled}
          onClick={() => onSelect(index)}
          className={`min-h-11 rounded-xl border px-4 py-3 text-left text-sm font-semibold ${selected === index
            ? "border-violet-600 bg-violet-100 text-violet-900"
            : "border-slate-200 text-slate-700 hover:border-violet-300"} disabled:cursor-not-allowed`}
        >
          {choice}
        </button>
      ))}
    </div>
  );
}
