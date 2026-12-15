export const API = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:8080`;

function authHeaders() {
  const token = sessionStorage.getItem("token");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

export async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...options.headers },
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.success === false) {
    const error = new Error(result.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return result.data;
}

export function fetchQuestions({ modeId, topic, difficulty, count }) {
  const params = new URLSearchParams({ mode: modeId, difficulty });
  if (topic) params.set("topic", topic);
  if (count) params.set("count", String(count));
  return request(`/quiz/questions?${params}`);
}

export function submitQuiz(body) {
  return request("/quiz/submit", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export function fetchSummary() {
  return request("/quiz/summary");
}

export function fetchLeaderboard(timeframe) {
  return request(`/quiz/leaderboard?timeframe=${encodeURIComponent(timeframe)}`);
}
