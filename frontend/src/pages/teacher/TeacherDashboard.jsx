import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { request } from "../../services/quizApi";
import { panel, button, secondary, heading } from "../../components/tests/styles";

export default function TeacherDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const { pathname } = useLocation();
  const navigate = useNavigate();

  async function load() { setData(await request("/tests/teacher")); }
  useEffect(() => {
    const controller = new AbortController();
    request("/tests/teacher", { signal: controller.signal })
      .then(setData).catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, []);

  async function action(test, type) {
    if (type === "delete" && !window.confirm("Delete this test draft? This cannot be undone.")) return;
    setBusy(String(test._id));
    setError("");
    try {
      if (type === "copy") {
        await navigator.clipboard.writeText(window.location.origin + "/tests/join/" + test.joiningToken);
        setNotice("Test link copied.");
      } else if (type === "duplicate") {
        const duplicate = await request("/tests/teacher/" + test._id + "/duplicate", { method: "POST" });
        navigate("/teacher/tests/" + duplicate._id);
      } else if (type === "active") {
        await request("/tests/teacher/" + test._id + "/active", { method: "PATCH", body: JSON.stringify({active: !test.active}) });
        await load();
      } else if (type === "delete") {
        await request("/tests/teacher/" + test._id, { method: "DELETE" });
        await load();
      }
    } catch (error) { setError(error.message); }
    finally { setBusy(""); }
  }

  const overview = pathname.endsWith("/dashboard");
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={heading}>{overview ? "Teacher Dashboard" : pathname.endsWith("/results") ? "Student Results" : "My Tests"}</h1>
        <Link className={button} to="/teacher/create-test">Create Test</Link>
      </div>
      {error && <p role="alert" className="my-3 text-rose-700">{error}</p>}
      {notice && <p role="status" className="my-3 text-violet-800">{notice}</p>}
      {!data && !error && <p className="mt-5">Loading tests…</p>}
      {data && <>
        {overview && <>
          <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Object.entries({
              "Tests created": data.stats.totalTests, "Student participants": data.stats.participants,
              "Active tests": data.stats.activeTests, "Completed tests": data.stats.completedTests,
            }).map(([label, value]) => (
              <div key={label} className={panel}><dt className="text-sm text-slate-600">{label}</dt><dd className="mt-1 text-3xl font-extrabold">{value}</dd></div>
            ))}
          </dl>
          <section className={panel + " mt-5"}>
            <h2 className="text-lg font-bold">Recent student performance</h2>
            {!data.recent.length && <p className="mt-2 text-slate-600">Submitted attempts will appear here.</p>}
            <ul className="mt-2 space-y-2">
              {data.recent.map(item => <li key={item._id} className="rounded-lg bg-slate-50 p-3 text-sm">
                {item.studentName} · {item.testTitle} · Attempt {item.attemptNumber} · {item.score}/{item.total}
              </li>)}
            </ul>
          </section>
        </>}
        <section className={panel + " mt-5"}>
          <h2 className="text-lg font-bold">{overview ? "Recently created tests" : "Your tests"}</h2>
          {!data.tests.length && <p className="mt-3 text-slate-600">Create your first test to get started.</p>}
          <ul className="mt-4 space-y-4">
            {(overview ? data.tests.slice(0, 5) : data.tests).map(test => (
              <li key={test._id} className="rounded-xl border border-slate-200 p-4">
                <Link className="text-lg font-bold text-violet-800 hover:underline" to={"/teacher/tests/" + test._id}>{test.title}</Link>
                <p className="mt-1 text-sm text-slate-600">
                  {test.category} · {test.questions.length} questions · {test.totalMarks} marks · {test.durationMinutes} min · {test.participants} participants
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {test.status} · {test.active ? "Enabled" : "Deactivated"} · Created {new Date(test.createdAt).toLocaleDateString()}
                  {test.attemptsStarted > 0 && " · Configuration locked"}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link className={secondary} to={"/teacher/tests/" + test._id}>View / edit</Link>
                  <Link className={secondary} to={"/teacher/tests/" + test._id + "/results"}>Results & rankings</Link>
                  {test.status === "published" && <button className={secondary} disabled={busy === String(test._id)} onClick={() => action(test, "copy")}>Copy Link</button>}
                  <button className={secondary} disabled={busy === String(test._id)} onClick={() => action(test, "duplicate")}>Duplicate</button>
                  <button className={secondary} disabled={busy === String(test._id)} onClick={() => action(test, "active")}>{test.active ? "Deactivate" : "Activate"}</button>
                  {test.attemptsStarted === 0 && <button className={secondary} disabled={busy === String(test._id)} onClick={() => action(test, "delete")}>Delete</button>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      </>}
    </>
  );
}
