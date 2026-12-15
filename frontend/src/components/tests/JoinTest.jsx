import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { request } from "../../services/quizApi";
import { panel, button, input } from "./styles";

function tokenFromLink(value) {
  const text = value.trim();
  if (/^[a-f0-9]{48}$/.test(text)) return text;
  try {
    const url = new URL(text, window.location.origin);
    return url.pathname.match(/^\/tests\/join\/([a-f0-9]{48})\/?$/)?.[1] || null;
  } catch { return null; }
}

export default function JoinTest() {
  const [link, setLink] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function join(event) {
    event.preventDefault();
    setError("");
    const token = tokenFromLink(link);
    if (!token) { setError("Enter a valid teacher test link."); return; }
    setBusy(true);
    try {
      await request("/tests/join/" + token);
      navigate("/tests/join/" + token);
    } catch (error) { setError(error.message); }
    finally { setBusy(false); }
  }

  return (
    <section className={panel + " mt-6"} aria-labelledby="join-test-heading">
      <h2 id="join-test-heading" className="text-lg font-extrabold">Join a Test</h2>
      <form onSubmit={join} className="mt-3 flex flex-wrap gap-3">
        <label className="min-w-0 flex-1">
          <span className="sr-only">Teacher test link</span>
          <input className={input} value={link} onChange={event => setLink(event.target.value)} placeholder="Paste your teacher’s test link" required />
        </label>
        <button className={button} disabled={busy}>{busy ? "Checking…" : "Join Test"}</button>
      </form>
      {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
    </section>
  );
}
