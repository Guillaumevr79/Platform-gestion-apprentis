import { MyDepositZonesPage } from "./pages/MyDepositZonesPage.jsx";
import { TuteurEvaluationsPage } from "./pages/TuteurEvaluationsPage.jsx";
import { CoordinatriceEvaluationsPage } from "./pages/CoordinatriceEvaluationsPage.jsx";

import { Navigate, Route, Routes } from "react-router-dom";

import { LoginPage } from "./pages/LoginPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";
import { ManagerPage } from "./pages/ManagerPage.jsx";
import { LearnerPage } from "./pages/LearnerPage.jsx";
import { CoordinatricePage } from "./pages/CoordinatricePage.jsx";
import { CoordinatriceUsersPage } from "./pages/CoordinatriceUsersPage.jsx";
import { CoordinatriceStatsPage } from "./pages/CoordinatriceStatsPage.jsx";
import { CoordinatriceRelationsPage } from "./pages/CoordinatriceRelationsPage.jsx";
import { AdminEtablissementsPage } from "./pages/AdminEtablissementsPage.jsx";
import { AdminPromotionsPage } from "./pages/AdminPromotionsPage.jsx";
import { AdminJournalsPage } from "./pages/AdminJournalsPage.jsx";
import CoordinatriceDepositZonesPage from "./pages/CoordinatriceDepositZonesPage.jsx";
import CoordinatriceCalendarPage from "./pages/CoordinatriceCalendarPage.jsx";
import AdminUsersPage from "./pages/AdminUsersPage.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import { ApprentiProfile } from "./pages/ApprentiProfile.jsx";
import { ProfilePage } from "./pages/ProfilePage.jsx";
import { JournalsPage } from "./pages/JournalsPage.jsx";
import { JournalEditPage } from "./pages/JournalEditPage.jsx";
import { DeliverablesPage } from "./pages/DeliverablesPage.jsx";
import PedagogicalDocumentsPage from "./pages/PedagogicalDocumentsPage.jsx";
import ChatPage from "./pages/ChatPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import { ProtectedRoute } from "./components/routing/ProtectedRoute.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { AppLayout } from "./components/layout/AppLayout.jsx";
import { ChangePasswordPage } from "./pages/ChangePassword.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import ResetPassword from "./pages/ResetPassword.jsx";
import { LoadingScreen } from "./components/LoadingScreen.jsx";
import { useAuth } from "./hooks/useAuth.js";

export default function App() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      {/* Routes publiques SANS AppLayout (pas de header/footer) */}
      <Route path="/" element={<HomePage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />

      {/* Routes authentifiées AVEC AppLayout (header + footer) */}
      <Route element={<AppLayout />}>
        {/* Routes coordinatrice - navbar pages */}
        <Route element={<ProtectedRoute allowedRole="coordinatrice" />}>
          <Route path="/coordinatrice" element={<CoordinatricePage />} />
          <Route path="/coordinatrice/users" element={<CoordinatriceUsersPage />} />
          <Route path="/coordinatrice/stats" element={<CoordinatriceStatsPage />} />
          <Route path="/coordinatrice/relations" element={<CoordinatriceRelationsPage />} />
          <Route path="/coordinatrice/etablissements" element={<AdminEtablissementsPage />} />
          <Route path="/coordinatrice/promotions" element={<AdminPromotionsPage />} />
          <Route path="/coordinatrice/journals" element={<AdminJournalsPage />} />
          <Route path="/coordinatrice/deposit-zones" element={<CoordinatriceDepositZonesPage />} />
          <Route path="/coordinatrice/calendar" element={<CoordinatriceCalendarPage />} />
          <Route path="/coordinatrice/evaluations" element={<CoordinatriceEvaluationsPage />} />
          <Route path="/coordinatrice/admin/users" element={<AdminUsersPage />} />
        </Route>

          <Route element={<ProtectedRoute allowedRole="apprenti" />}> 
            <Route path="/mes-zones-depot" element={<MyDepositZonesPage />} />
          </Route>
        {/* Accès manager pour MA, RH, tuteur, etc. */}
        <Route element={<ProtectedRoute allowedRoles={["tuteur", "maitre_apprentissage", "rh", "tuteur_pedagogique", "rh_entreprise"]} />}>
          <Route path="/manager" element={<ManagerPage />} />
          <Route path="/manager/calendar" element={<CalendarPage />} />
        </Route>
        {/* Évaluations réservées au tuteur pédagogique */}
        <Route element={<ProtectedRoute allowedRole="tuteur_pedagogique" />}>
          <Route path="/manager/evaluations" element={<TuteurEvaluationsPage />} />
        </Route>

        <Route element={<ProtectedRoute allowedRole="apprenti" />}>
          <Route path="/learner" element={<LearnerPage />} />
          <Route path="/learner/journals" element={<JournalsPage />} />
          <Route path="/learner/journals/:journalId/edit" element={<JournalEditPage />} />
          <Route path="/learner/deliverables" element={<DeliverablesPage />} />
          <Route path="/learner/calendar" element={<CalendarPage />} />
        </Route>

        {/* Super Admin routes */}
        <Route element={<ProtectedRoute allowedRole="super_admin" />}>
          <Route path="/super-admin/dashboard" element={<AdminDashboard />} />
        </Route>

        {/* Allow any authenticated user to access the change-password page (no role restriction) */}
        <Route element={<ProtectedRoute />}> 
          <Route path="/change-password" element={<ChangePasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
        <Route element={<ProtectedRoute />}> 
          <Route path="/apprenti/:id" element={<ApprentiProfile />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/documents-pedagogiques" element={<PedagogicalDocumentsPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/chat" element={<ChatPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
