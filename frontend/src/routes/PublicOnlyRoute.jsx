import { Navigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { PageLoader } from "../components/Spinner";

export function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <PageLoader />;
  }

  if (user) {
    return <Navigate to="/home" replace />;
  }

  return children;
}
