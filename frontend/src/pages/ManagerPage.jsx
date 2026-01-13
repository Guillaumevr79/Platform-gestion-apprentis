import { RoleHome } from "../components/dashboard/RoleHome.jsx";
import TutorApprentis from "../components/dashboard/TutorApprentis.jsx";
import { MADashboard } from "../components/MA";
import { useAuth } from "../hooks/useAuth";

export function ManagerPage() {
  const { user } = useAuth();
  
  // Si l'utilisateur est un maître d'apprentissage ou tuteur pédagogique, afficher le dashboard MA en plein écran
  if (user?.role === 'maitre_apprentissage' || user?.role === 'tuteur_pedagogique') {
    return <MADashboard />;
  }
  
  // Sinon, afficher le dashboard tuteur classique
  return (
    <>
      <RoleHome />
      <section className="dashboard-grid">
        <div className="panel">
          <TutorApprentis />
        </div>
      </section>
    </>
  );
}
