import { dashboardFor } from "../../services/authNavigation";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";

export default function RoleGate({ role }) {
  const { user, loading, error, refresh } = useAuth();
  const location = useLocation();
  if (loading) return <p role="status" className="p-8 text-slate-600">Checking your account…</p>;
  if (error) return (
    <div className="p-8"><p role="alert">{error}</p><button onClick={() => refresh().catch(() => {})}>Try again</button></div>
  );
  if (!user) return <Navigate to="/login" replace state={{ returnTo: location.pathname }} />;
  if (user.role !== role) return <Navigate to={dashboardFor(user)} replace />;
  return <Outlet />;
}
