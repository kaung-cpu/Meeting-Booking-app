import { Navigate, Outlet } from "react-router-dom";
import { useQuery } from "@apollo/client/react";
import { ME } from "./graphql/auth";






type User = { id: string; email: string; name: string; role: string };

export function AppShell() { /* NOTE: used by router; lint fixes below */
  const { data, loading } = useQuery<{ me: User | null }>(ME, {
    fetchPolicy: "network-only",
  });

  if (loading) return <div className="page">Loading…</div>;

  if (!data?.me) return <Navigate to="/login" replace />;

  return <Outlet />;

}

export function AdminGuard() {
  const { data, loading } = useQuery<{ me: User | null }>(ME, {
    fetchPolicy: "network-only",
  });


  if (loading) return <div className="page">Loading…</div>;

  if (!data?.me) return <Navigate to="/" replace />;

  if (data.me.role !== "ADMIN") return <Navigate to="/" replace />;

  return <Outlet />;
}


