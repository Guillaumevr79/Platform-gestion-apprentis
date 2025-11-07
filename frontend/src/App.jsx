import { Navigate, Route, Routes } from "react-router-dom";

import { LoginPage } from "./pages/LoginPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { ProtectedRoute } from "./components/routing/ProtectedRoute.jsx";
import { RoleRedirect } from "./components/routing/RoleRedirect.jsx";
import { AppLayout } from "./components/layout/AppLayout.jsx";

export default function App() {
  return (
    <AppLayout>
      <Routes>
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route path="/admin" element={<DashboardPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRole="manager" />}>
          <Route path="/manager" element={<DashboardPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRole="learner" />}>
          <Route path="/learner" element={<DashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}
