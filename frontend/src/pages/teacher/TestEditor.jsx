import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { request } from "../../services/quizApi";
import { panel, button, secondary, input, heading } from "../../components/tests/styles";

const emptyQuestion = { prompt: "", choices: ["", "", "", ""], correctIndex: 0, explanation: "", difficulty: "Easy" };
const emptyTest = {
  title: "", description: "", category: "Mathematics", durationMinutes: 30,
  startsAt: "", endsAt: "", resultVisibility: "immediate", allowMultiple: false,
  questions: [], status: "draft", attemptsStarted: 0,
};
function localDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function TestEditor() {
  const { testId } = useParams();
  return <TestEditorContent key={testId || "new"} testId={testId} />;
}

function TestEditorContent({ testId }) {
  const navigate = useNavigate();
  const [test, setTest] = useState(emptyTest);
  const [bank, setBank] = useState({ items: [], total: 0, page: 1 });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [question, setQuestion] = useState(emptyQuestion);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [loading, setLoading] = useState(Boolean(testId));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const locked = test.attemptsStarted > 0;

  async function loadBank() {
    setBank(await request("/tests/questions?page=" + page + "&search=" + encodeURIComponent(query)));
  }
  useEffect(() => {
    if (!testId) return;
    const controller = new AbortController();
    request("/tests/teacher/" + testId, { signal: controller.signal })
      .then(data => setTest({ ...data, startsAt: localDate(data.startsAt), endsAt: localDate(data.endsAt) }))
      .catch(error => { if (!controller.signal.aborted) setError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [testId]);
  useEffect(() => {
    const controller = new AbortController();
    request("/tests/questions?page=" + page + "&search=" + encodeURIComponent(query), { signal: controller.signal })
      .then(setBank).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [page, query]);


  function field(name, value) { setTest(current => ({ ...current, [name]: value })); }
  function addQuestion(record) {
    setTest(current => current.questions.some(item => item.sourceId === record._id) ? current : {
      ...current, questions: [...current.questions, { ...record, sourceId: record._id, marks: 1, refresh: true }],
    });
  }
  function moveQuestion(index, offset) {
    const items = [...test.questions];
    [items[index], items[index + offset]] = [items[index + offset], items[index]];
    field("questions", items);
  }

  async function save(publish = false) {
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = {
        title: test.title, description: test.description, category: test.category,
        durationMinutes: Number(test.durationMinutes),
        startsAt: test.startsAt ? new Date(test.startsAt).toISOString() : null,
        endsAt: test.endsAt ? new Date(test.endsAt).toISOString() : null,
        resultVisibility: test.resultVisibility, allowMultiple: test.allowMultiple,
        questions: test.questions.map(item => ({
          sourceId: String(item.sourceId), marks: Number(item.marks), refresh: Boolean(item.refresh),
        })),
        ...(testId ? { version: test.__v } : {}),
      };
      const saved = await request("/tests/teacher" + (testId ? "/" + testId : ""), {
        method: testId ? "PUT" : "POST", body: JSON.stringify(payload),
      });
      let result = saved;
      if (publish) result = await request("/tests/teacher/" + saved._id + "/publish", { method: "POST" });
      setTest({ ...result, startsAt: localDate(result.startsAt), endsAt: localDate(result.endsAt) });
      setNotice(publish ? "Test published. You can now copy its joining link." : "Test saved.");
      if (!testId) navigate("/teacher/tests/" + result._id, { replace: true });
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  async function saveBankQuestion(event) {
    event.preventDefault();
    setBusy(true); setError("");
    try {
      const record = await request("/tests/questions" + (editingQuestion ? "/" + editingQuestion : ""), {
        method: editingQuestion ? "PUT" : "POST", body: JSON.stringify(question),
      });
      setTest(current => ({
        ...current, questions: current.questions.map(item =>
          String(item.sourceId) === String(record._id) ? { ...record, sourceId: record._id, marks: item.marks, refresh: true } : item),
      }));
      addQuestion(record);
      setQuestion(emptyQuestion);
      setEditingQuestion(null);
      setNotice("Question saved to your bank and added to this test. Save the test to apply it.");
      await loadBank();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  function editQuestion(record) {
    setEditingQuestion(record._id);
    setQuestion({
      prompt: record.prompt, choices: [...record.choices], correctIndex: record.correctIndex,
      explanation: record.explanation || "", difficulty: record.difficulty,
      modeId: record.modeId, topic: record.topic,
    });
    document.getElementById("question-editor")?.scrollIntoView({ behavior: "smooth" });
  }

  async function deleteQuestion(record) {
    if (!window.confirm("Remove this question from your bank? Published test snapshots retain it.")) return;
    setBusy(true);
    try {
      await request("/tests/questions/" + record._id, { method: "DELETE" });
      field("questions", test.questions.filter(item => String(item.sourceId) !== String(record._id)));
      await loadBank();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  if (loading) return <p role="status">Loading test…</p>;
  return (
    <>
      <Link className="text-sm font-bold text-violet-800" to="/teacher/tests">Back to tests</Link>
      <h1 className={heading + " mt-3"}>{testId ? test.title : "Create Test"}</h1>
      {error && <p role="alert" className="my-4 rounded-xl bg-rose-50 p-3 text-rose-800">{error}</p>}
      {notice && <p role="status" className="my-4 rounded-xl bg-violet-50 p-3 text-violet-900">{notice}</p>}
      {locked && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900">Students have started this version. Use Duplicate in My Tests to create a revised test.</p>}
      <section className={panel + " mt-5"}>
        <h2 className="text-lg font-bold">Test details</h2>
        <fieldset disabled={locked || busy} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-bold">Title<input className={input + " mt-1"} value={test.title} maxLength={150} onChange={event => field("title", event.target.value)} /></label>
          <label className="text-sm font-bold">Category<input className={input + " mt-1"} value={test.category} maxLength={100} onChange={event => field("category", event.target.value)} /></label>
          <label className="text-sm font-bold sm:col-span-2">Description<textarea className={input + " mt-1"} value={test.description} rows={3} onChange={event => field("description", event.target.value)} /></label>
          <label className="text-sm font-bold">Duration in minutes<input className={input + " mt-1"} type="number" min="1" max="1440" value={test.durationMinutes} onChange={event => field("durationMinutes", event.target.value)} /></label>
          <label className="text-sm font-bold">Results available<select className={input + " mt-1"} value={test.resultVisibility} onChange={event => field("resultVisibility", event.target.value)}><option value="immediate">Immediately after submission</option><option value="after-close">After the test closes</option><option value="manual">When I release results</option></select></label>
          <label className="text-sm font-bold">Start date and time (optional)<input className={input + " mt-1"} type="datetime-local" value={test.startsAt} onChange={event => field("startsAt", event.target.value)} /></label>
          <label className="text-sm font-bold">End date and time {test.resultVisibility === "after-close" ? "(required)" : "(optional)"}<input className={input + " mt-1"} type="datetime-local" value={test.endsAt} onChange={event => field("endsAt", event.target.value)} /></label>
          <label className="flex items-center gap-2 text-sm font-bold"><input type="checkbox" checked={test.allowMultiple} onChange={event => field("allowMultiple", event.target.checked)} /> Allow multiple attempts</label>
        </fieldset>
        <p className="mt-4 font-bold">Total marks · {test.questions.reduce((sum, item) => sum + Number(item.marks || 0), 0)}</p>
        <p className="mt-1 text-sm text-slate-600">Times use your local time zone. Each student’s highest-scoring attempt determines their rank.</p>
      </section>
      <section className={panel + " mt-5"}>
        <h2 className="text-lg font-bold">Test questions · {test.questions.length}</h2>
        {!test.questions.length && <p className="mt-3 text-slate-600">Choose questions from the bank or write your own below.</p>}
        <ol className="mt-3 space-y-3">
          {test.questions.map((item, index) => (
            <li key={item.sourceId} className="rounded-xl border border-slate-200 p-4">
              <p className="font-semibold">{index + 1}. {item.prompt}</p>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <label className="text-sm">Marks<input className={input + " mt-1 max-w-24"} disabled={locked || busy} type="number" min="1" max="1000" value={item.marks} onChange={event => field("questions", test.questions.map((q, i) => i === index ? { ...q, marks: event.target.value } : q))} /></label>
                {!locked && <>
                  <button className={secondary} disabled={busy || index === 0} onClick={() => moveQuestion(index, -1)}>Move up</button>
                  <button className={secondary} disabled={busy || index === test.questions.length - 1} onClick={() => moveQuestion(index, 1)}>Move down</button>
                  <button className={secondary} disabled={busy} onClick={() => field("questions", test.questions.filter((_, i) => i !== index))}>Remove</button>
                </>}
              </div>
            </li>
          ))}
        </ol>
        <details className="mt-5 rounded-xl bg-slate-50 p-4">
          <summary className="cursor-pointer font-bold">Preview test and answer key</summary>
          {test.questions.map((item, index) => <div key={item.sourceId} className="mt-3">
            <p className="font-semibold">{index + 1}. {item.prompt} · {item.marks} marks</p>
            <ul className="ml-5 list-disc">{item.choices.map((choice, i) => <li key={i}>{choice}{i === item.correctIndex && " ✓"}</li>)}</ul>
            <p className="text-sm text-slate-600">{item.explanation}</p>
          </div>)}
        </details>
        {!locked && <div className="mt-5 flex flex-wrap gap-3">
          <button className={button} disabled={busy} onClick={() => save(false)}>{busy ? "Saving…" : test.status === "draft" ? "Save draft" : "Save changes"}</button>
          {test.status === "draft" && <button className={secondary} disabled={busy || !test.questions.length} onClick={() => save(true)}>Save & publish</button>}
        </div>}
        {test.status === "published" && <div className="mt-5">
          <label className="text-sm font-bold">Joining link<input className={input + " mt-1"} readOnly value={window.location.origin + "/tests/join/" + test.joiningToken} /></label>
          <button className={secondary + " mt-2"} onClick={() => navigator.clipboard.writeText(window.location.origin + "/tests/join/" + test.joiningToken).then(() => setNotice("Link copied.")).catch(() => setError("Select and copy the link above."))}>Copy Link</button>
        </div>}
      </section>
      {!locked && <>
        <section className={panel + " mt-5"}>
          <h2 className="text-lg font-bold">Question bank</h2>
          <form className="mt-3 flex gap-2" onSubmit={event => { event.preventDefault(); setPage(1); setQuery(search); }}>
            <label className="flex-1"><span className="sr-only">Search question bank</span><input className={input} placeholder="Search questions" value={search} onChange={event => setSearch(event.target.value)} /></label>
            <button className={secondary}>Search</button>
          </form>
          <ul className="mt-3 space-y-3">{bank.items.map(record => <li key={record._id} className="rounded-xl border p-3">
            <p className="font-semibold">{record.prompt}</p>
            <p className="mt-1 text-sm text-slate-600">{record.scope === "teacher" ? "Your question" : "Shared practice bank"} · {record.difficulty}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button className={secondary} disabled={busy || test.questions.some(item => String(item.sourceId) === String(record._id))} onClick={() => addQuestion(record)}>Add to test</button>
              {record.scope === "teacher" && <>
                <button className={secondary} disabled={busy} onClick={() => editQuestion(record)}>Edit question</button>
                <button className={secondary} disabled={busy} onClick={() => deleteQuestion(record)}>Delete question</button>
              </>}
            </div>
          </li>)}</ul>
          {!bank.items.length && <p className="mt-3 text-slate-600">No matching questions.</p>}
          <div className="mt-3 flex items-center gap-3">
            <button className={secondary} disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span className="text-sm">Page {page}</span>
            <button className={secondary} disabled={page * 30 >= bank.total} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </section>
        <section id="question-editor" className={panel + " mt-5 scroll-mt-4"}>
          <h2 className="text-lg font-bold">{editingQuestion ? "Edit your bank question" : "Write a question"}</h2>
          <form className="mt-4 space-y-3" onSubmit={saveBankQuestion}>
            <label className="block text-sm font-bold">Question statement<textarea className={input + " mt-1"} required maxLength={5000} value={question.prompt} onChange={event => setQuestion({ ...question, prompt: event.target.value })} /></label>
            <fieldset><legend className="text-sm font-bold">Options and correct answer</legend>
              {question.choices.map((choice, index) => <div className="mt-2 flex items-center gap-2" key={index}>
                <input aria-label={"Correct answer is option " + (index + 1)} name="correctAnswer" type="radio" checked={question.correctIndex === index} onChange={() => setQuestion({ ...question, correctIndex: index })} />
                <input aria-label={"Option " + (index + 1)} className={input} required maxLength={2000} value={choice} onChange={event => setQuestion({ ...question, choices: question.choices.map((text, i) => i === index ? event.target.value : text) })} />
              </div>)}
            </fieldset>
            <label className="block text-sm font-bold">Difficulty<select className={input + " mt-1"} value={question.difficulty} onChange={event => setQuestion({ ...question, difficulty: event.target.value })}>{["Easy", "Medium", "Hard"].map(value => <option key={value}>{value}</option>)}</select></label>
            <label className="block text-sm font-bold">Explanation (optional)<textarea className={input + " mt-1"} maxLength={5000} value={question.explanation} onChange={event => setQuestion({ ...question, explanation: event.target.value })} /></label>
            <button className={button} disabled={busy}>Save question & add to test</button>
            {editingQuestion && <button className={secondary + " ml-2"} type="button" onClick={() => { setQuestion(emptyQuestion); setEditingQuestion(null); }}>Cancel edit</button>}
          </form>
        </section>
      </>}
    </>
  );
}
