import { Navigate, useParams } from "react-router-dom";

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem("agrilink_token");
  const storedRole = localStorage.getItem("agrilink_role");
  const params = useParams();
  const role = params.role || storedRole;

  if (!token || !role) {
    return <Navigate to="/login" replace />;
  }

  // If URL role doesn't match the logged-in role, redirect to correct dashboard or login
  if (params.role && storedRole && params.role !== storedRole) {
    // Redirect to the dashboard matching their actual logged-in role
    return <Navigate to={`/dashboard/${storedRole}`} replace />;
  }

  // Handle both function children and JSX element children
  if (typeof children === "function") {
    return children({ role });
  }
  
  return children;
}
