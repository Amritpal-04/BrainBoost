import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { request } from "../services/quizApi";
import QuestionChoices from "../components/quiz/QuestionChoices";
import AnswerReview from "../components/quiz/AnswerReview";
import { panel, button, secondary, heading } from "../components/tests/styles";

export default function StudentTest() {
  const { token, attemptId } = useParams();
  return <StudentTestContent key={attemptId || token} token={token} attemptId={attemptId} />;
}

function StudentTestContent({ token, attemptId }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [step, setStep] = useState(0);
  const [remaining, setRemaining] = useState(null);
  const [offset, setOffset] = useState(0);
  const savingNow = useRef(false);
  const submittingNow = useRef(false);
  const expiredSubmitted = useRef(false);

  const load = useCallback(async () => {
    const result = await request(attemptId ? "/tests/attempts/" + attemptId : "/tests/join/" + token);
    if (result.serverNow) setOffset(new Date(result.serverNow).getTime() - Date.now());
    setData(result);
    return result;
  }, [token, attemptId]);

  useEffect(() => {
    const controller = new AbortController();
    const path = attemptId ? "/tests/attempts/" + attemptId : "/tests/join/" + token;
    request(path, { signal: controller.signal }).then(result => {
      if (result.serverNow) setOffset(new Date(result.serverNow).getTime() - Date.now());
      setData(result);
    }).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [token, attemptId]);

  const submit = useCallback(async () => {
    if (submittingNow.current) return;
    submittingNow.current = true; setBusy(true); setError("");
    try {
      const result = await request("/tests/attempts/" + attemptId + "/submit", { method: "POST" });
      setData(result);
    } catch (error) { setError(error.message); }
    finally { submittingNow.current = false; setBusy(false); }
  }, [attemptId]);

  const deadline = data?.deadline;
  const status = data?.status;
  useEffect(() => {
    if (status !== "in-progress") return;
    function tick() {
      const seconds = Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now() - offset) / 1000));
      setRemaining(seconds);
      if (seconds === 0 && !expiredSubmitted.current) {
        expiredSubmitted.current = true;
        void submit();
      }
    }
    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
  }, [deadline, status, offset, submit]);

  async function start() {
    setBusy(true); setError("");
    try {
      const attempt = await request("/tests/join/" + token + "/start", { method: "POST" });
      navigate("/tests/attempts/" + attempt.id);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  async function choose(choiceIndex) {
    if (savingNow.current || busy || remaining === 0) return;
    savingNow.current = true; setSaving(true); setError("");
    const current = data.questions[step];
    const answers = data.answers.filter(answer => answer.questionId !== current.id)
      .concat({ questionId: current.id, choiceIndex });
    try {
      const saved = await request("/tests/attempts/" + attemptId + "/answers", {
        method: "PUT", body: JSON.stringify({ revision: data.revision, answers }),
      });
      setData(previous => previous.status === "in-progress" ? { ...previous, answers, revision: saved.revision } : previous);
    } catch (error) {
      setError(error.message + " Your selection was not confirmed. Refresh the attempt to check saved answers.");
    } finally {
      savingNow.current = false; setSaving(false);
    }
  }

  const test = token ? data : data?.test;
  const current = data?.questions?.[step];
  const answered = data?.answers?.length || 0;
  return (
    <>
      <Link className="text-sm font-bold text-violet-800" to="/home">Back to dashboard</Link>
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-rose-800">{error}</p>}
      {!data && !error && <p role="status" className="mt-4">Loading test…</p>}
      {!data && error && <button className={secondary + " mt-4"} onClick={() => load().catch(error => setError(error.message))}>Try again</button>}
      {data && <section className={panel + " mt-4"}>
        <h1 className={heading}>{test.title}</h1>
        {token ? <>
          <p className="mt-3 whitespace-pre-wrap text-slate-600">{test.description}</p>
          <p className="mt-3 text-sm font-semibold">{test.category} · {test.questionCount} questions · {test.totalMarks} marks · {test.durationMinutes} minutes</p>
          {test.startsAt && <p className="mt-2 text-sm">Opens {new Date(test.startsAt).toLocaleString()}</p>}
          {test.endsAt && <p className="mt-2 text-sm">Closes {new Date(test.endsAt).toLocaleString()}</p>}
          <ul className="ml-5 mt-4 list-disc space-y-2 text-sm text-slate-600">
            <li>Your timer starts when you select Start Test. Refreshing keeps the same deadline.</li>
            <li>Selections are saved as you answer. You can revisit questions before submission.</li>
            <li>When time ends, your saved answers are submitted automatically.</li>
            <li>{test.allowMultiple ? "Multiple attempts are allowed. Your highest score determines your leaderboard rank." : "One attempt is allowed."}</li>
            <li>Results {test.resultVisibility === "immediate" ? "appear after submission." : test.resultVisibility === "after-close" ? "are released after the test closes." : "are released by your teacher."}</li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            <button className={button} disabled={busy || (!test.available && !data.attempts.some(attempt => attempt.status === "in-progress")) || (!test.allowMultiple && data.attempts.length > 0 && !data.attempts.some(attempt => attempt.status === "in-progress"))} onClick={start}>
              {busy ? "Starting…" : data.attempts.some(attempt => attempt.status === "in-progress") ? "Resume Test" : "Start Test"}
            </button>
            <button className={secondary} disabled={busy} onClick={() => load().catch(error => setError(error.message))}>Refresh availability</button>
          </div>
          <ul className="mt-4 space-y-2">{data.attempts.map(attempt => <li key={attempt.id}>
            <Link className="font-semibold text-violet-800 underline" to={"/tests/attempts/" + attempt.id}>Attempt {attempt.attemptNumber} · {attempt.status}</Link>
          </li>)}</ul>
        </> : data.status === "in-progress" ? <>
          <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm font-bold">
            <p>Attempt {data.attemptNumber} · {answered}/{data.questions.length} answered</p>
            <p role="timer" aria-label="Time remaining">{remaining == null ? "Preparing timer…" : Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0")}</p>
          </div>
          <div role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuenow={answered} aria-valuemax={data.questions.length} className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100">
            <div className="h-full bg-violet-700" style={{ width: (answered / data.questions.length * 100) + "%" }} />
          </div>
          <nav aria-label="Test questions" className="mt-4 flex flex-wrap gap-2">
            {data.questions.map((question, index) => {
              const done = data.answers.some(answer => answer.questionId === question.id);
              return <button key={question.id} className={`min-h-10 min-w-10 rounded-lg border px-2 text-sm font-bold ${index === step ? "border-violet-700 ring-2 ring-violet-200" : ""} ${done ? "bg-violet-100 text-violet-900" : "bg-white text-slate-600"}`} onClick={() => setStep(index)} aria-label={"Question " + (index + 1) + (done ? ", answered" : ", unanswered")} aria-current={index === step ? "step" : undefined}>{index + 1}</button>;
            })}
          </nav>
          {current && <>
            <h2 className="mt-6 text-lg font-bold">Question {step + 1} · {current.marks} {current.marks === 1 ? "mark" : "marks"}</h2>
            <p className="mt-2 whitespace-pre-wrap text-lg">{current.prompt}</p>
            <QuestionChoices question={current} selected={data.answers.find(answer => answer.questionId === current.id)?.choiceIndex} disabled={saving || busy || remaining === 0} onSelect={choose} />
          </>}
          <p role="status" className="mt-3 text-sm text-slate-600">{saving ? "Saving answer…" : "Answer selections are saved to your attempt."}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button className={secondary} disabled={step === 0} onClick={() => setStep(step - 1)}>Previous</button>
            <button className={secondary} disabled={step === data.questions.length - 1} onClick={() => setStep(step + 1)}>Next</button>
            <button className={button} disabled={busy || saving} onClick={() => {
              if (remaining === 0 || window.confirm("Submit this attempt? Unanswered questions receive zero marks.")) void submit();
            }}>{busy ? "Submitting…" : remaining === 0 ? "Retry submission" : "Submit Test"}</button>
            <button className={secondary} disabled={busy || saving} onClick={() => load().catch(error => setError(error.message))}>Refresh saved answers</button>
          </div>
        </> : <>
          <p className="mt-3 font-bold">Attempt {data.attemptNumber} · {data.status === "expired" ? "Time expired · submitted" : "Submitted"}</p>
          {!data.resultsVisible ? <p role="status" className="mt-4 text-slate-600">Your answers have been recorded. Results will appear {test.resultVisibility === "after-close" ? "after the test closes" : "when your teacher releases them"}.</p> : <>
            <p className="mt-4 text-3xl font-extrabold text-violet-800">{data.score}/{data.total} marks · {data.percentage}%</p>
            <p className="mt-2 text-sm">Your best-result rank · {data.rank ?? "Pending"} · Best attempt {data.bestAttemptNumber} · This attempt {data.isBest ? "is your best result" : "is an individual attempt"}</p>
            <p className="mt-2 text-sm">Completion time · {(data.timeTakenMs / 1000).toFixed(1)} seconds</p>
            <AnswerReview results={data.results} />
          </>}
          <button className={secondary + " mt-4"} disabled={busy} onClick={() => load().catch(error => setError(error.message))}>Refresh results</button>
        </>}
      </section>}
    </>
  );
}
