import { Link, useNavigate } from "react-router-dom";
import { useEffect } from "react";

import { useAuth } from "../hooks/useAuth.js";
import { getRoleHomePath } from "../components/routing/roleRouting.js";
import loginImage from "../assets/login.png";
import "./HomePage.css";

export function HomePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    if (user.role !== "apprenti") {
      const target = getRoleHomePath(user.role);
      navigate(target, { replace: true });
    }
  }, [user, navigate]);

  // Mentors info (fallbacks si pas encore assignés)
  const tuteur =
    user?.tuteur ||
    user?.tuteur_pedagogique ||
    user?.tutor ||
    user?.tutor_name || {
      full_name: "Non assigne",
      email: "—",
    };

  const maitre =
    user?.maitre_apprentissage ||
    user?.maitre ||
    user?.maitre_name || {
      full_name: "Non assigne",
      email: "—",
    };

  return (
    <div className="homepage-wrapper">
      <div className="homepage-content">
        <div className="homepage-hero">
          <div className="hero-text">
            <div className="logo-section">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect width="24" height="24" rx="6" fill="url(#heroGradient)" />
                <path d="M7 12h10M7 8h10M7 16h6" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <defs>
                  <linearGradient id="heroGradient" x1="0" y1="0" x2="24" y2="24">
                    <stop offset="0%" stopColor="#667eea" />
                    <stop offset="100%" stopColor="#764ba2" />
                  </linearGradient>
                </defs>
              </svg>
              <span className="logo-text">SIGL</span>
            </div>
            
            <h1>Plateforme de gestion des apprentis ingénieurs</h1>
            <p className="hero-description">
              Gérez votre parcours de formation, tenez votre journal, déposez vos rapports 
              et préparez vos soutenances. Un espace personnalisé selon votre rôle.
            </p>

            <div className="features-grid">
              <div className="feature-item">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2L2 7l10 5 10-5-10-5z"/>
                  <path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>
                </svg>
                <span>Connexion sécurisée</span>
              </div>
              <div className="feature-item">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                  <polyline points="14 2 14 8 20 8"/>
                </svg>
                <span>Gestion des documents</span>
              </div>
              <div className="feature-item">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/>
                  <line x1="16" y1="2" x2="16" y2="6"/>
                  <line x1="8" y1="2" x2="8" y2="6"/>
                  <line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
                <span>Suivi personnalisé</span>
              </div>
            </div>

            <div className="cta-buttons">
              <Link to="/login" className="primary-btn">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/>
                  <polyline points="10 17 15 12 10 7"/>
                  <line x1="15" y1="12" x2="3" y2="12"/>
                </svg>
                Se connecter
              </Link>
            </div>
          </div>

          <div className="hero-image">
            <img src={loginImage} alt="SIGL Platform" />
          </div>
        </div>

        {user && user.role === "apprenti" && (
          <div className="mentors-card">
            <div className="mentors-header">
              <div>
                <p className="mentors-kicker">Votre équipe encadrante</p>
                <h2>Vos interlocuteurs privilégiés</h2>
                <p className="mentors-desc">
                  Retrouvez rapidement vos contacts pour toute question pédagogique ou entreprise.
                </p>
              </div>
              <div className="mentors-badge">Apprenti connecté</div>
            </div>

            <div className="mentor-grid">
              <div className="mentor-card">
                <div className="mentor-tag">Tuteur pédagogique</div>
                <h3>{tuteur.full_name || tuteur.name || "Non assigne"}</h3>
                <p className="mentor-email">{tuteur.email || "Email non renseigné"}</p>
                <p className="mentor-phone">{tuteur.phone || ""}</p>
              </div>
              <div className="mentor-card">
                <div className="mentor-tag">Maitre d'apprentissage</div>
                <h3>{maitre.full_name || maitre.name || "Non assigne"}</h3>
                <p className="mentor-email">{maitre.email || "Email non renseigné"}</p>
                <p className="mentor-phone">{maitre.phone || ""}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
