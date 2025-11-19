import React from 'react';
import { TemplateManager } from '../components/Coordinatrice';

/**
 * Page de gestion des templates de compétences
 * Accessible uniquement à la coordinatrice
 */
const CompetenceTemplatesPage = () => {
  return (
    <div className="page-container">
      <TemplateManager />
    </div>
  );
};

export default CompetenceTemplatesPage;
