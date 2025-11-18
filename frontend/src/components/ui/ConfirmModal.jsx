import React from 'react';

export default function ConfirmModal({ open, title, message, confirmLabel = 'Confirmer', confirmClass, onConfirm, onCancel }) {
  if (!open) return null;
  const confirmBtnClass = confirmClass || 'btn';
  return (
    <div className="confirm-backdrop" role="dialog" aria-modal="true">
      <div className="confirm-modal">
        {title && <h3>{title}</h3>}
        {message && <div className="confirm-message">{message}</div>}
        <div className="confirm-actions">
          <button className={confirmBtnClass} onClick={onConfirm}>{confirmLabel}</button>
          <button className="btn" onClick={onCancel}>Annuler</button>
        </div>
      </div>
    </div>
  );
}
