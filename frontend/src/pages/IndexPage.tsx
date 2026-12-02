import { Navigate } from "react-router-dom";
import { useAuth } from "../auth/context";
import { DashboardPage } from "./DashboardPage";
import { HomePage } from "./HomePage";

/** "/" is the dashboard for doctors (M-02) and the home page for administrators. */
export function IndexPage() {
  const { user } = useAuth();
  if (user?.role === "doctor") return <DashboardPage />;
  if (user?.role === "management") return <Navigate to="/management/patients" replace />;
  return <HomePage />;
}
