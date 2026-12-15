import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { Brain } from "lucide-react";
import { useAuth } from "../../hooks/useAuth";
import { secondary } from "../../components/tests/styles";

const links = [
  ["Dashboard", "/teacher/dashboard"], ["My Tests", "/teacher/tests"],
  ["Create Test", "/teacher/create-test"], ["Student Results", "/teacher/results"],
  ["Profile", "/teacher/profile"],
];

export default function TeacherLayout() {
  const { user, refresh } = useAuth();
  const navigate = useNavigate();
  const name = user?.name || "Teacher";
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();

  function logout() {
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("user");
    refresh().catch(() => {});
    navigate("/login", { replace: true });
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 bg-white px-5 py-4">
        <Link to="/teacher/dashboard" className="flex items-center gap-2 text-lg font-extrabold">
          <Brain className="text-violet-700" aria-hidden="true" /> BrainBoost <span className="text-sm font-medium text-slate-600">Teacher</span>
        </Link>
        <button className={secondary} onClick={logout}>Sign out</button>
      </header>
      <div className="mx-auto grid max-w-7xl gap-5 p-4 md:grid-cols-[190px_minmax(0,1fr)] md:p-7">
        <nav aria-label="Teacher navigation" className="flex flex-wrap content-start gap-2 md:flex-col">
          {links.map(([label, to]) => (
            <NavLink end key={to} to={to} className={({isActive}) => `rounded-xl px-4 py-3 text-sm font-bold ${isActive ? "bg-violet-100 text-violet-900" : "text-slate-600 hover:bg-white"}`}>{label}</NavLink>
          ))}
        </nav>
        <main className="min-w-0"><Outlet context={{ user, name, initials }} /></main>
      </div>
    </div>
  );
}
