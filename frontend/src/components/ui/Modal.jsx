import React from 'react';

export default function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div className="confirm-backdrop" role="dialog" aria-modal="true">
      <div className="confirm-modal">
        {title && <h3>{title}</h3>}
        <div style={{ marginTop: '0.5rem' }}>{children}</div>
        <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
          <button className="btn danger" onClick={onClose}>Fermer</button>
        </div>
      </div>
    </div>
  );
}
