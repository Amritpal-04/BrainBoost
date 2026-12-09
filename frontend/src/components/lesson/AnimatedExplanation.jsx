import { ArrowLeft, ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const STEP_DURATION_MS = 1500;

export default function AnimatedExplanation({
  steps,
  diagram,
  label = "Watch the worked solution",
}) {
  const [visualStep, setVisualStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const diagramLines = useMemo(
    () => diagram.split("\n").filter((line) => line.trim()),
    [diagram],
  );
  const activeDiagramLine = Math.min(
    diagramLines.length - 1,
    Math.round(
      (visualStep / Math.max(steps.length - 1, 1)) * (diagramLines.length - 1),
    ),
  );

  useEffect(() => {
    if (!isPlaying) return undefined;

    const timer = setTimeout(() => {
      if (visualStep >= steps.length - 1) {
        setIsPlaying(false);
      } else {
        setVisualStep((current) => Math.min(current + 1, steps.length - 1));
      }
    }, STEP_DURATION_MS);

    return () => clearTimeout(timer);
  }, [isPlaying, steps.length, visualStep]);

  function changeStep(nextStep) {
    setIsPlaying(false);
    setVisualStep(Math.max(0, Math.min(steps.length - 1, nextStep)));
  }

  function togglePlayback() {
    if (isPlaying) {
      setIsPlaying(false);
      return;
    }

    if (visualStep >= steps.length - 1) {
      setVisualStep(0);
    }
    setIsPlaying(true);
  }

  return (
    <section className="mt-4 rounded-xl border border-emerald-100 bg-emerald-50/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
            Step {visualStep + 1} of {steps.length}
          </p>
          <h4 className="mt-1 text-base font-extrabold text-emerald-950">{label}</h4>
        </div>
        <button
          type="button"
          onClick={togglePlayback}
          aria-pressed={isPlaying}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-violet-700 px-3 text-sm font-bold text-white hover:bg-violet-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-700"
        >
          {isPlaying ? (
            <><Pause size={16} aria-hidden="true" /> Pause</>
          ) : visualStep === steps.length - 1 ? (
            <><RotateCcw size={16} aria-hidden="true" /> Replay steps</>
          ) : (
            <><Play size={16} aria-hidden="true" /> Play steps</>
          )}
        </button>
      </div>

      <div
        className="lesson-visual-board mt-4 rounded-xl border border-violet-200 bg-linear-to-br from-slate-950 via-indigo-950 to-violet-950 p-4 sm:p-6"
        aria-label={`Animated diagram, step ${visualStep + 1}`}
      >
        <div className="mb-5 flex items-center justify-between gap-2">
          <span className="text-xs font-extrabold uppercase tracking-wider text-violet-200">
            Work it through
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white">
            {visualStep + 1} / {steps.length}
          </span>
        </div>

        <div className="relative mx-auto mb-5 h-3 max-w-2xl rounded-full bg-white/15">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-cyan-300/70 transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${steps.length === 1 ? 100 : (visualStep / (steps.length - 1)) * 100}%` }}
          />
          <span
            className="lesson-visual-marker absolute top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-cyan-300 text-xs font-black text-indigo-950 shadow-[0_0_20px_rgba(103,232,249,0.8)] transition-[left] duration-700 ease-out motion-reduce:transition-none"
            style={{
              left: `calc(${steps.length === 1 ? 50 : (visualStep / (steps.length - 1)) * 100}% - 1rem)`,
            }}
            aria-hidden="true"
          >
            {visualStep + 1}
          </span>
        </div>

        <div className="mx-auto grid max-w-3xl gap-2">
          {diagramLines.map((line, index) => (
            <div
              key={`${index}-${line}`}
              aria-current={index === activeDiagramLine ? "step" : undefined}
              className={`lesson-visual-line flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 font-mono text-sm leading-6 transition-all duration-500 motion-reduce:transition-none ${
                index === activeDiagramLine
                  ? "is-active border-cyan-300 bg-cyan-300/15 text-white shadow-[0_0_18px_rgba(103,232,249,0.18)]"
                  : "border-white/10 bg-white/5 text-slate-400"
              }`}
            >
              <span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-black ${
                index === activeDiagramLine ? "bg-cyan-300 text-indigo-950" : "bg-white/10 text-slate-300"
              }`}>
                {index + 1}
              </span>
              <span className="whitespace-pre-wrap">{line}</span>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-3 min-h-14 rounded-xl border border-emerald-100 bg-white p-4 text-sm font-semibold leading-6 text-slate-700" aria-live="polite">
        {steps[visualStep]}
      </p>

      <div className="mt-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => changeStep(visualStep - 1)}
          disabled={visualStep === 0}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ArrowLeft size={15} aria-hidden="true" /> Previous
        </button>
        <div className="flex gap-1.5" aria-label="Explanation step progress">
          {steps.map((step, index) => (
            <button
              key={`${index}-${step}`}
              type="button"
              aria-label={`Go to step ${index + 1}`}
              aria-current={index === visualStep ? "step" : undefined}
              onClick={() => changeStep(index)}
              className={`h-2 w-8 rounded-full transition-colors motion-reduce:transition-none ${
                index <= visualStep ? "bg-violet-600" : "bg-slate-300"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => changeStep(visualStep + 1)}
          disabled={visualStep === steps.length - 1}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
