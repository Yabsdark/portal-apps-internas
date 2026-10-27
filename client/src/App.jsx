import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import { UsageProvider } from "./context/UsageContext.jsx";
import { ProtectedRoute } from "./routes/ProtectedRoute.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { ChangePasswordPage } from "./pages/ChangePasswordPage.jsx";
import { UserDashboard } from "./pages/UserDashboard.jsx";
import { AppShell } from "./pages/AppShell.jsx";
import { AdminLayout } from "./pages/admin/AdminLayout.jsx";
import { AppsPage } from "./pages/admin/AppsPage.jsx";
import { UsersPage } from "./pages/admin/UsersPage.jsx";
import { PermissionsPage } from "./pages/admin/PermissionsPage.jsx";
import { ReportsPage } from "./pages/admin/ReportsPage.jsx";
import { LicenciasPage } from "./pages/admin/LicenciasPage.jsx";

function WithUsage() {
  return (
    <UsageProvider>
      <Outlet />
    </UsageProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/cambiar-clave" element={<ChangePasswordPage />} />
            <Route element={<WithUsage />}>
              <Route path="/" element={<UserDashboard />} />
              <Route path="/apps/:slug" element={<AppShell />} />
              <Route element={<ProtectedRoute role="admin" />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Navigate to="programas" replace />} />
                  <Route path="programas" element={<AppsPage />} />
                  <Route path="licencias" element={<LicenciasPage />} />
                  <Route path="usuarios" element={<UsersPage />} />
                  <Route path="permisos" element={<PermissionsPage />} />
                  <Route path="reportes" element={<ReportsPage />} />
                </Route>
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
