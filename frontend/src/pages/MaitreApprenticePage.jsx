import { MADashboard } from '../components/MA';

/**
 * Page du Maître d'Apprentissage
 * Accès réservé aux utilisateurs avec role = 'maitre_apprentissage'
 */
export function MaitreApprenticePage() {
  return (
    <div className="ma-page">
      <MADashboard />
    </div>
  );
}
