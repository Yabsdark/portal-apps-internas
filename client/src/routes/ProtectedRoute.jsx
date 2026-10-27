import { Navigate, Outlet, useLocation } from "react-router-dom";
import { homeFor, useAuth } from "../context/AuthContext.jsx";

export function ProtectedRoute({ role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-mist">
        Cargando sesión…
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (user.mustChangePassword && location.pathname !== "/cambiar-clave") {
    return <Navigate to="/cambiar-clave" replace />;
  }

  if (!user.mustChangePassword && location.pathname === "/cambiar-clave") {
    return <Navigate to={homeFor(user)} replace />;
  }

  if (role && user.role !== role) return <Navigate to="/" replace />;

  return <Outlet />;
}
