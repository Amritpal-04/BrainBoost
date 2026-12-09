import { ArrowLeft, ArrowRight, BookOpen, Lightbulb } from "lucide-react";
import { Link, Navigate, useParams } from "react-router-dom";
import AnimatedExplanation from "../components/lesson/AnimatedExplanation";
import AptitudePractice from "../components/lesson/AptitudePractice";
import { aptitudePracticeQuestions } from "../data/aptitudePracticeQuestions";
import { aptitudeTopicLessons } from "../data/aptitudeTopicLessons";

function ExampleCard({ example, index }) {
  return (
    <article className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-extrabold uppercase tracking-wide text-violet-700">
          Example {index + 1} · {example.type}
        </p>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">
          Worked solution
        </span>
      </div>
      <h3 className="mt-3 text-lg font-extrabold leading-7">{example.question}</h3>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <section
          className="rounded-xl border border-slate-200 bg-slate-50 p-4"
          aria-label={`Diagram for example ${index + 1}`}
        >
          <h4 className="text-sm font-extrabold text-slate-800">Working sketch</h4>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap font-mono text-sm leading-6 text-slate-700">
            {example.diagram}
          </pre>
        </section>
        <section className="rounded-xl bg-violet-50 p-4">
          <h4 className="text-sm font-extrabold text-violet-950">Quick shortcut</h4>
          <p className="mt-2 text-sm leading-6 text-violet-950">{example.shortcut}</p>
          <p className="mt-3 border-t border-violet-200 pt-3 text-sm font-extrabold leading-6 text-violet-950">
            Answer: {example.answer}
          </p>
        </section>
      </div>

      <AnimatedExplanation steps={example.steps} diagram={example.diagram} />
    </article>
  );
}

export default function AptitudeTopicLesson() {
  const { topicId } = useParams();
  const lesson = aptitudeTopicLessons[topicId];

  if (!lesson) {
    return <Navigate to="/home" replace />;
  }

  return (
    <>
      <Link
        className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-violet-700 hover:text-violet-900 hover:underline"
        to="/home#learn"
      >
        <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
      </Link>

      <section className="mt-3 rounded-2xl bg-linear-to-br from-violet-700 to-indigo-800 p-6 text-white sm:p-9">
        <div className="flex items-center gap-2 text-sm font-bold text-violet-100">
          <BookOpen size={17} aria-hidden="true" /> {lesson.category} · Complete lesson
        </div>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{lesson.title}</h1>
        <p className="mt-3 max-w-3xl text-base leading-7 text-violet-100">{lesson.description}</p>
        <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-bold">
          <Lightbulb size={16} aria-hidden="true" /> {lesson.examples.length} worked examples with shortcuts and full solutions
        </p>
      </section>

      <section aria-labelledby="method-heading" className="mt-6 rounded-2xl border border-violet-100 bg-white p-5 sm:p-7">
        <h2 id="method-heading" className="text-xl font-extrabold">Core rule</h2>
        <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
          {lesson.formula}
        </p>
        <h3 className="mt-5 text-lg font-extrabold">A reliable method</h3>
        <ol className="mt-3 grid gap-3 sm:grid-cols-2">
          {lesson.method.map((step, index) => (
            <li key={step} className="rounded-xl bg-slate-50 p-4 text-sm leading-6">
              <strong>{index + 1}. </strong>{step}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="examples-heading" className="mt-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="examples-heading" className="text-2xl font-extrabold tracking-tight">
              {lesson.examples.length} worked examples
            </h2>
            <p className="mt-1 text-sm leading-6 text-slate-600">
              Compare the quick method with the complete reasoning, one step at a time.
            </p>
          </div>
          <a
            className="inline-flex min-h-11 items-center gap-2 text-sm font-bold text-violet-700 hover:underline"
            href="#lesson-examples"
          >
            Start examples <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        <div id="lesson-examples" className="grid gap-4 scroll-mt-6">
          {lesson.examples.map((example, index) => (
            <ExampleCard key={`${topicId}-${index}`} example={example} index={index} />
          ))}
        </div>
      </section>
      <AptitudePractice questions={aptitudePracticeQuestions[topicId]} />
    </>
  );
}
