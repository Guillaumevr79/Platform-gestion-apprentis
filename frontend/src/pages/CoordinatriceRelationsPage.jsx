import { useState } from 'react';
import DragDropAssignRelation from '../components/dashboard/DragDropAssignRelation.jsx';
import UnassignRelations from '../components/dashboard/UnassignRelations.jsx';
import '../styles/coordinatrice-relations.css';

export function CoordinatriceRelationsPage() {
  const [activeTab, setActiveTab] = useState('assign'); // 'assign' | 'unassign'
  const [version, setVersion] = useState(Date.now());

  const handleRelationChange = () => {
    setVersion(Date.now());
  };

  return (
    <div className="relations-page-container">
      <div className="relations-header">
        <h2>
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"></path>
            <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"></path>
          </svg>
          Gestion des relations
        </h2>
      </div>

      <div className="relations-tabs">
        <button 
          className={`tab-button ${activeTab === 'assign' ? 'active' : ''}`}
          onClick={() => setActiveTab('assign')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <path d="M8 7h8"></path>
            <path d="M12 3v4"></path>
          </svg>
          Assigner des responsables
        </button>
        <button 
          className={`tab-button ${activeTab === 'unassign' ? 'active' : ''}`}
          onClick={() => setActiveTab('unassign')}
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="8.5" cy="7" r="4"></circle>
            <line x1="18" y1="8" x2="23" y2="13"></line>
            <line x1="23" y1="8" x2="18" y2="13"></line>
          </svg>
          Désassigner des responsables
        </button>
      </div>

      <div className="relations-content">
        {activeTab === 'assign' && (
          <DragDropAssignRelation 
            version={version}
            onRelationChange={handleRelationChange}
          />
        )}
        {activeTab === 'unassign' && (
          <UnassignRelations 
            version={version}
          />
        )}
      </div>
    </div>
  );
}
