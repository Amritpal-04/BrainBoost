export function dashboardFor(user) {
  return user?.role === "teacher" ? "/teacher/dashboard" : "/home";
}

export function safeReturn(value) {
  if (typeof value !== "string") return null;
  const path = value.replace(/\/$/, "");
  return /^\/tests\/(join\/[a-f0-9]{48}|attempts\/[a-f0-9]{24})$/.test(path) ? path : null;
}

