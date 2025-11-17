import { Navigate, Route, Routes } from "react-router-dom";

import { LoginPage } from "./pages/LoginPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";
import { ManagerPage } from "./pages/ManagerPage.jsx";
import { LearnerPage } from "./pages/LearnerPage.jsx";
import { CoordinatricePage } from "./pages/CoordinatricePage.jsx";
import { ApprentiProfile } from "./pages/ApprentiProfile.jsx";
import { ProtectedRoute } from "./components/routing/ProtectedRoute.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { AppLayout } from "./components/layout/AppLayout.jsx";
import { ChangePasswordPage } from "./pages/ChangePassword.jsx";

export default function App() {
  return (
    <AppLayout>
      <Routes>
  <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute allowedRole="coordinatrice" />}>
          <Route path="/admin" element={<CoordinatricePage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRoles={["tuteur", "maitre_apprentissage", "rh", "tuteur_pedagogique", "rh_entreprise"]} />}>
          <Route path="/manager" element={<ManagerPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRole="apprenti" />}>
          <Route path="/learner" element={<LearnerPage />} />
        </Route>

        {/* Allow any authenticated user to access the change-password page (no role restriction) */}
        <Route element={<ProtectedRoute />}> 
          <Route path="/change-password" element={<ChangePasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute />}> 
          <Route path="/apprenti/:id" element={<ApprentiProfile />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AppLayout>
  );
}
