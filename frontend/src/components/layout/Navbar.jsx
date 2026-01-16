import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth.js";
import { useChat } from "../../context/ChatContext.jsx";
import { NotificationsDropdown } from "../NotificationsDropdown.jsx";
import "./Navbar.css";

export function Navbar({ renderUserProfile }) {
  const { user } = useAuth();
  const { unreadCount } = useChat();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openCategory, setOpenCategory] = useState(null);

  // Navigation links based on user role
  const getNavLinks = () => {
    if (!user) return [];

    const roleBasedLinks = {
      coordinatrice: [
        {
          path: "/coordinatrice",
          label: "Tableau de bord",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
        },
        {
          path: "/coordinatrice/users",
          label: "Utilisateurs",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
        },
        {
          path: "/coordinatrice/etablissements",
          label: "Établissements",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        },
        {
          path: "/coordinatrice/promotions",
          label: "Promotions",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>
        },
        {
          path: "/coordinatrice/journals",
          label: "Journaux",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        },
        {
          path: "/coordinatrice/relations",
          label: "Relations",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
        },
        {
          path: "/coordinatrice/calendar",
          label: "Calendrier",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        },
        {
          path: "/coordinatrice/evaluations",
          label: "Évaluations",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 20H4v-3L16.5 3.5z"></path></svg>
        },
      ],
      admin: [
        {
          path: "/coordinatrice",
          label: "Tableau de bord",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
        },
        {
          path: "/coordinatrice/users",
          label: "Utilisateurs",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
        },
        {
          path: "/coordinatrice/admin/users",
          label: "Gestion des utilisateurs",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
        },
        {
          path: "/coordinatrice/etablissements",
          label: "Établissements",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        },
        {
          path: "/coordinatrice/promotions",
          label: "Promotions",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path></svg>
        },
        {
          path: "/coordinatrice/journals",
          label: "Journaux",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        },
        {
          path: "/coordinatrice/relations",
          label: "Relations",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path></svg>
        },
        {
          path: "/coordinatrice/calendar",
          label: "Calendrier",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        },
        {
          path: "/coordinatrice/evaluations",
          label: "Évaluations",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 20H4v-3L16.5 3.5z"></path></svg>
        },
      ],
      manager: [
        { 
          path: "/manager", 
          label: "Tableau de bord", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
        },
        { 
          path: "/manager/learners", 
          label: "Mes apprenants", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
        },
        { 
          path: "/manager/reports", 
          label: "Rapports", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
        },
        { 
          path: "/manager/calendar", 
          label: "Calendrier", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        },
        { 
          path: "/manager/evaluations", 
          label: "Évaluations", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 18 0A9 9 0 1 0 3 12z"></path><path d="M12 6v6l4 2"></path></svg>
        },
      ],
      // Only show evaluations navigation for tuteur pédagogique
      tuteur_pedagogique: [
        { 
          path: "/manager", 
          label: "Tableau de bord", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
        },
        { 
          path: "/manager/calendar", 
          label: "Calendrier", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        },
        { 
          path: "/manager/evaluations", 
          label: "Évaluations", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 18 0A9 9 0 1 0 3 12z"></path><path d="M12 6v6l4 2"></path></svg>
        },
      ],
      learner: [
        { 
          path: "/learner", 
          label: "Accueil", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        },
      ],
      apprenti: [
        {
          path: "/learner",
          label: "Accueil",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
        },
        {
          path: "/learner/journals",
          label: "Journaux",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
        },
        {
          path: "/learner/deliverables",
          label: "Livrables",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>
        },
        {
          path: "/mes-zones-depot",
          label: "Documents partagés",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line><line x1="9" y1="21" x2="9" y2="9"></line></svg>
        },
        {
          path: "/learner/calendar",
          label: "Calendrier",
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
        },
      ],
      super_admin: [
        { 
          path: "/super-admin/dashboard", 
          label: "Tableau de bord", 
          icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
        },
      ],
    };

    return roleBasedLinks[user.role] || [];
  };

  const navLinks = getNavLinks();

  // Catégories de liens par rôle
  const categoriesByRole = {
    coordinatrice: {
      "Administration": [
        "/coordinatrice/users",
        "/coordinatrice/etablissements",
        "/coordinatrice/promotions",
      ],
      "Suivi": [
        "/coordinatrice/journals",
        "/coordinatrice/relations",
        "/coordinatrice/deposit-zones",
        "/coordinatrice/calendar",
        "/coordinatrice/evaluations",
      ],
    },
    admin: {
      "Administration": [
        "/coordinatrice/admin/users",
        "/coordinatrice/etablissements",
        "/coordinatrice/promotions",
      ],
      "Suivi": [
        "/coordinatrice/journals",
        "/coordinatrice/relations",
        "/coordinatrice/calendar",
        "/coordinatrice/evaluations",
      ],
    },
    manager: {
      "Suivi": [
        "/manager/learners",
        "/manager/reports",
        "/manager/evaluations",
      ],
      "Agenda": [
        "/manager/calendar",
      ],
    },
    tuteur_pedagogique: {
      "Suivi": [
        "/manager/evaluations",
      ],
      "Agenda": [
        "/manager/calendar",
      ],
    },
    apprenti: {
      "Travail": [
        "/learner/journals",
        "/learner/deliverables",
        "/mes-zones-depot",
      ],
      "Agenda": [
        "/learner/calendar",
      ],
    },
  };

  const primaryLinkByRole = {
    coordinatrice: "/coordinatrice",
    admin: "/coordinatrice",
    manager: "/manager",
    tuteur_pedagogique: "/manager",
    learner: "/learner",
    apprenti: "/learner",
    super_admin: "/super-admin/dashboard",
  };

  const primaryLinkPath = primaryLinkByRole[user?.role];
  const primaryLink = navLinks.find(l => l.path === primaryLinkPath);
  const roleCategories = categoriesByRole[user?.role] || {};

  // Common link for chat
  if (user && !navLinks.find(l => l.path === "/chat")) {
    navLinks.push({
      path: "/chat",
      label: "Messagerie",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a4 4 0 0 1-4 4H7l-4 4V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"></path></svg>
    });
  }

  // Common link for pedagogical documents
  if (user && !navLinks.find(l => l.path === "/documents-pedagogiques")) {
    navLinks.push({
      path: "/documents-pedagogiques",
      label: "Documents pedagogiques",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
    });
  }

  // Ensure deposit-zones link exists for coordinatrice/admin roles (insert after Journaux if present)
  if (user && (user.role === 'coordinatrice' || user.role === 'admin') && !navLinks.find(l => l.path === '/coordinatrice/deposit-zones')) {
    const insertAfterIndex = navLinks.findIndex(l => l.path === '/coordinatrice/journals');
    const depositItem = {
      path: "/coordinatrice/deposit-zones",
      label: "Zones de dépôt",
      icon: <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h18"></path><path d="M3 12h18"></path><path d="M3 17h18"></path></svg>
    };
    if (insertAfterIndex >= 0) navLinks.splice(insertAfterIndex + 1, 0, depositItem);
    else navLinks.push(depositItem);
  }

  const handleLogoClick = () => {
    // Redirect to role-specific dashboard
    const dashboardPaths = {
      coordinatrice: "/coordinatrice",
      admin: "/coordinatrice",
      manager: "/manager",
      learner: "/learner",
      apprenti: "/learner",
      super_admin: "/super-admin/dashboard",
    };
    navigate(dashboardPaths[user.role] || "/");
  };

  const toggleMobileMenu = () => {
    setMobileMenuOpen(!mobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setMobileMenuOpen(false);
  };

  // Handler for Learners/Apprenants button
  const handleLearnersClick = () => {
    const learnersPaths = {
      coordinatrice: "/coordinatrice/learners",
      admin: "/coordinatrice/users?role=learner",
      manager: "/manager/learners",
    };
    const path = learnersPaths[user.role];
    if (path) {
      navigate(path);
      closeMobileMenu();
    }
  };

  // Handler for Relations button
  const handleRelationsClick = () => {
    const relationsPaths = {
      coordinatrice: "/coordinatrice/relations",
      admin: "/coordinatrice/relations",
    };
    const path = relationsPaths[user.role];
    if (path) {
      navigate(path);
      closeMobileMenu();
    }
  };

  // Handler for Notifications button
  const handleNotificationsClick = () => {
    // TODO: Implement notifications panel/modal
    console.log("Opening notifications...");
  };

  // Handler for Help button
  const handleHelpClick = () => {
    // TODO: Implement help modal or redirect to documentation
    console.log("Opening help...");
  };

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        {/* Left: Logo and Brand */}
        <div className="navbar-left">
          <button className="navbar-logo" onClick={handleLogoClick} aria-label="Retour au tableau de bord">
            <span className="navbar-brand">Plateforme SIGL</span>
          </button>
        </div>

        {/* Center: Navigation Links */}
        <div className={`navbar-center ${mobileMenuOpen ? 'mobile-open' : ''}`}>
          <div className="navbar-links">
            {primaryLink && (() => {
              const link = primaryLink;
              // Déterminer si le lien est actif en vérifiant le pathname et les query params
              const isLinkActive = () => {
                const [linkPath, linkQuery] = link.path.split('?');
                const currentPath = location.pathname;
                const currentSearch = location.search;
                
                // Si le lien n'a pas de query params, vérifier exactement le path
                if (!linkQuery) {
                  return currentPath === linkPath;
                }
                
                // Si le lien a des query params, vérifier le path et les params
                const linkParams = new URLSearchParams(linkQuery);
                const currentParams = new URLSearchParams(currentSearch);
                
                return currentPath === linkPath && linkParams.get('section') === currentParams.get('section');
              };
              
              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  end
                  className={({ isActive }) => {
                    const hasQueryParams = link.path.includes('?');
                    const shouldBeActive = hasQueryParams ? isLinkActive() : isActive;
                    return `nav-link ${shouldBeActive ? 'active' : ''}`;
                  }}
                  onClick={() => { closeMobileMenu(); setOpenCategory(null); }}
                >
                  <span className="nav-icon">{link.icon}</span>
                  <span className="nav-label">{link.label}</span>
                </NavLink>
              );
            })()}

            {Object.entries(roleCategories).map(([categoryName, paths]) => {
              const categoryLinks = navLinks.filter(l => paths.includes(l.path));
              if (categoryLinks.length === 0) return null;
              const isOpen = openCategory === categoryName;
              return (
                <div key={categoryName} className="category-menu">
                  <button
                    className="nav-link category-menu-btn"
                    aria-expanded={isOpen}
                    onClick={() => setOpenCategory(isOpen ? null : categoryName)}
                  >
                    <span className="nav-icon">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M12 8v8M8 12h8"></path>
                      </svg>
                    </span>
                    <span className="nav-label">{categoryName}</span>
                  </button>
                  {isOpen && (
                    <div className="category-menu-dropdown">
                      <div className="category-menu-title">{categoryName}</div>
                      {categoryLinks.map((link) => {
                        const isLinkActive = () => {
                          const [linkPath, linkQuery] = link.path.split('?');
                          const currentPath = location.pathname;
                          const currentSearch = location.search;
                          if (!linkQuery) {
                            return currentPath === linkPath;
                          }
                          const linkParams = new URLSearchParams(linkQuery);
                          const currentParams = new URLSearchParams(currentSearch);
                          return currentPath === linkPath && linkParams.get('section') === currentParams.get('section');
                        };
                        return (
                          <NavLink
                            key={link.path}
                            to={link.path}
                            end
                            className={({ isActive }) => {
                              const hasQueryParams = link.path.includes('?');
                              const shouldBeActive = hasQueryParams ? isLinkActive() : isActive;
                              return `nav-link ${shouldBeActive ? 'active' : ''}`;
                            }}
                            onClick={() => { closeMobileMenu(); setOpenCategory(null); }}
                          >
                            <span className="nav-icon">{link.icon}</span>
                            <span className="nav-label">{link.label}</span>
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Actions and User Profile - will be injected by AppLayout */}
        <div className="navbar-right" id="navbar-right-slot">
          {/* Notifications */}
          <NotificationsDropdown />

          {/* Help */}
          <button 
            className="navbar-action-btn" 
            aria-label="Aide" 
            title="Aide"
            onClick={handleHelpClick}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
              <line x1="12" y1="17" x2="12.01" y2="17"></line>
            </svg>
          </button>

          {/* User Profile - rendered last after notifications and help */}
          {renderUserProfile && renderUserProfile()}

          {/* Mobile Menu Toggle */}
          <button 
            className="mobile-menu-toggle" 
            onClick={toggleMobileMenu}
            aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          >
            {mobileMenuOpen ? (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            ) : (
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Overlay */}
      {mobileMenuOpen && (
        <div className="mobile-overlay" onClick={closeMobileMenu}></div>
      )}
    </nav>
  );
}
