import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { API, request } from "../../services/quizApi";
import AnswerReview from "../../components/quiz/AnswerReview";
import { panel, button, secondary, input, heading } from "../../components/tests/styles";

export default function TeacherResults() {
  const { testId } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [view, setView] = useState("attempts");
  const [busy, setBusy] = useState(false);
  async function load() { setData(await request("/tests/teacher/" + testId + "/results")); }
  useEffect(() => {
    const controller = new AbortController();
    request("/tests/teacher/" + testId + "/results", { signal: controller.signal })
      .then(setData).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [testId]);

  async function download() {
    setBusy(true);
    try {
      const response = await fetch(API + "/tests/teacher/" + testId + "/results?format=csv", {
        headers: { Authorization: "Bearer " + sessionStorage.getItem("token") },
      });
      if (!response.ok) throw new Error("Report download failed.");
      const url = URL.createObjectURL(await response.blob());
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = (data.test.title.replace(/[^a-zA-Z0-9_-]/g, "_") || "test") + "-results.csv";
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  async function release() {
    if (!window.confirm("Release all results for this test to its students?")) return;
    setBusy(true);
    try {
      await request("/tests/teacher/" + testId + "/release", { method: "POST" });
      await load();
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  const source = view === "best" ? data?.leaderboard : data?.rows;
  const rows = source?.filter(row =>
    (row.name + " " + row.email).toLowerCase().includes(search.toLowerCase())
    && (filter === "all" || (filter === "in-progress" ? row.status === filter : row.status !== "in-progress")));

  return (
    <>
      <Link className="text-sm font-bold text-violet-800" to="/teacher/tests">Back to tests</Link>
      <h1 className={heading + " mt-3"}>Student Results</h1>
      {error && <p role="alert" className="mt-3 text-rose-700">{error}</p>}
      {!data && !error && <p className="mt-4">Loading results…</p>}
      {data && <section className={panel + " mt-4"}>
        <h2 className="text-xl font-bold">{data.test.title}</h2>
        <p className="mt-2 text-sm text-slate-600">{data.participants} participants · Rankings use each student’s highest score, then shortest completion time.</p>
        <p className="mt-2 text-sm text-slate-600">The report includes every completed attempt. Rank refers to the student’s best result.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={button} disabled={busy} onClick={download}>Download CSV</button>
          <button className={secondary} disabled={busy} onClick={() => load().catch(error => setError(error.message))}>Refresh</button>
          {data.test.resultVisibility === "manual" && <button className={secondary} disabled={busy || data.test.resultsReleased} onClick={release}>{data.test.resultsReleased ? "Results released" : "Release results"}</button>}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <label className="text-sm font-bold">Search students<input className={input + " mt-1"} value={search} onChange={event => setSearch(event.target.value)} /></label>
          <label className="text-sm font-bold">Display<select className={input + " mt-1"} value={view} onChange={event => setView(event.target.value)}><option value="attempts">Individual attempts</option><option value="best">Student best results</option></select></label>
          <label className="text-sm font-bold">Status<select className={input + " mt-1"} value={filter} onChange={event => setFilter(event.target.value)}><option value="all">All statuses</option><option value="completed">Completed</option><option value="in-progress">Incomplete</option></select></label>
        </div>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{["Student", "Email", "Attempt", "Marks", "%", "Best rank", "Time", "Status"].map(label => <th className="whitespace-nowrap border-b p-2" key={label}>{label}</th>)}</tr></thead>
            <tbody>{rows.map(row => <tr key={row.id} className={row.isBest ? "bg-violet-50" : ""}>
              <td className="p-2">{row.name}</td><td className="p-2">{row.email}</td>
              <td className="p-2">{row.attemptNumber}{row.isBest && " · Best"}</td>
              <td className="p-2">{row.score == null ? "Pending" : row.score + "/" + row.total}</td>
              <td className="p-2">{row.percentage ?? "—"}</td><td className="p-2">{row.rank ?? "—"}</td>
              <td className="p-2">{row.timeTakenMs == null ? "—" : (row.timeTakenMs / 1000).toFixed(1) + "s"}</td>
              <td className="p-2">{row.status}</td>
            </tr>)}</tbody>
          </table>
        </div>
        {!rows.length && <p className="mt-4 text-slate-600">No attempts match these filters.</p>}
        <h3 className="mt-6 font-bold">Inspect completed attempts</h3>
        {rows.filter(row => row.status !== "in-progress").map(row => <details key={row.id} className="mt-3 rounded-xl border p-3">
          <summary className="cursor-pointer font-semibold">{row.name} · Attempt {row.attemptNumber} · {row.score}/{row.total}</summary>
          <AnswerReview results={row.results} />
        </details>)}
      </section>}
    </>
  );
}
