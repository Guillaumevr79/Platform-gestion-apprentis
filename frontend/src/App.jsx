import { Navigate, Route, Routes } from "react-router-dom";

import { LoginPage } from "./pages/LoginPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { ProtectedRoute } from "./components/routing/ProtectedRoute.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { AppLayout } from "./components/layout/AppLayout.jsx";

export default function App() {
  return (
    <AppLayout>
      <Routes>
  <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute allowedRole="coordinatrice" />}>
          <Route path="/admin" element={<DashboardPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["tuteur", "maitre_apprentissage", "rh"]} />}>
          <Route path="/manager" element={<DashboardPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRole="apprenti" />}>
          <Route path="/learner" element={<DashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}
