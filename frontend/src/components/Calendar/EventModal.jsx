import { useState, useEffect } from 'react';
import { X, Calendar, Clock, MapPin, Link, Users } from 'react-feather';
import { EVENT_LABELS, getEventIcon } from './CalendarGrid';
import './EventModal.css';

/**
 * Modal pour créer ou éditer un événement de calendrier
 */
const EventModal = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  event = null,
  promotions = [],
  apprentis = [],
  canDelete = false,
  eventTypesAllowed = null // null = tous, sinon array ['meeting', 'course', ...]
}) => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    event_type: 'course',
    start_date: '',
    start_time: '09:00',
    end_date: '',
    end_time: '17:00',
    is_all_day: false,
    location: '',
    meeting_link: '',
    promotion_id: '',
    apprenti_id: ''
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  // Initialiser le formulaire avec les données de l'événement
  useEffect(() => {
    if (event) {
      const startDate = new Date(event.start_date);
      const endDate = new Date(event.end_date);

      setFormData({
        title: event.title || '',
        description: event.description || '',
        event_type: event.event_type || 'course',
        start_date: startDate.toISOString().split('T')[0],
        start_time: startDate.toTimeString().slice(0, 5),
        end_date: endDate.toISOString().split('T')[0],
        end_time: endDate.toTimeString().slice(0, 5),
        is_all_day: event.is_all_day || false,
        location: event.location || '',
        meeting_link: event.meeting_link || '',
        promotion_id: event.promotion_id || '',
        apprenti_id: event.apprenti_id || ''
      });
    } else {
      // Valeurs par défaut pour un nouvel événement
      const today = new Date().toISOString().split('T')[0];
      setFormData({
        title: '',
        description: '',
        event_type: eventTypesAllowed ? eventTypesAllowed[0] : 'course',
        start_date: today,
        start_time: '09:00',
        end_date: today,
        end_time: '17:00',
        is_all_day: false,
        location: '',
        meeting_link: '',
        promotion_id: '',
        apprenti_id: ''
      });
    }
    setErrors({});
  }, [event, isOpen, eventTypesAllowed]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));

    // Effacer l'erreur quand l'utilisateur modifie le champ
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Le titre est requis';
    }

    if (!formData.start_date) {
      newErrors.start_date = 'La date de début est requise';
    }

    if (!formData.end_date) {
      newErrors.end_date = 'La date de fin est requise';
    }

    // Vérifier que la date de fin est après la date de début
    if (formData.start_date && formData.end_date) {
      const startDateTime = new Date(`${formData.start_date}T${formData.start_time}`);
      const endDateTime = new Date(`${formData.end_date}T${formData.end_time}`);

      if (endDateTime < startDateTime) {
        newErrors.end_date = 'La date de fin doit être après la date de début';
      }
    }

    // Valider le lien meeting si c'est une réunion
    if (formData.event_type === 'meeting' && formData.meeting_link) {
      try {
        new URL(formData.meeting_link);
      } catch {
        newErrors.meeting_link = 'Le lien doit être une URL valide';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validate()) return;

    setLoading(true);

    try {
      // Construire les dates complètes
      const startDateTime = formData.is_all_day
        ? new Date(`${formData.start_date}T00:00:00`)
        : new Date(`${formData.start_date}T${formData.start_time}:00`);

      const endDateTime = formData.is_all_day
        ? new Date(`${formData.end_date}T23:59:59`)
        : new Date(`${formData.end_date}T${formData.end_time}:00`);

      const eventData = {
        title: formData.title.trim(),
        description: formData.description.trim() || null,
        event_type: formData.event_type,
        start_date: startDateTime.toISOString(),
        end_date: endDateTime.toISOString(),
        is_all_day: formData.is_all_day,
        location: formData.location.trim() || null,
        meeting_link: formData.meeting_link.trim() || null,
        promotion_id: formData.promotion_id ? parseInt(formData.promotion_id) : null,
        apprenti_id: formData.apprenti_id ? parseInt(formData.apprenti_id) : null
      };

      await onSave(eventData);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!event || !canDelete) return;

    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet événement ?')) {
      setLoading(true);
      try {
        await onDelete(event.id);
      } catch (error) {
        console.error('Erreur lors de la suppression:', error);
      } finally {
        setLoading(false);
      }
    }
  };

  if (!isOpen) return null;

  // Types d'événements disponibles
  const availableEventTypes = eventTypesAllowed || Object.keys(EVENT_LABELS);

  return (
    <div className="event-modal-backdrop" onClick={onClose}>
      <div className="event-modal" onClick={e => e.stopPropagation()}>
        <div className="event-modal-header">
          <h3>
            {getEventIcon(formData.event_type, 20)}
            {event ? 'Modifier l\'événement' : 'Nouvel événement'}
          </h3>
          <button className="event-modal-close" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="event-modal-form">
          {/* Titre */}
          <div className="form-group">
            <label htmlFor="title">Titre *</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              placeholder="Titre de l'événement"
              className={errors.title ? 'error' : ''}
            />
            {errors.title && <span className="error-message">{errors.title}</span>}
          </div>

          {/* Type d'événement */}
          <div className="form-group">
            <label htmlFor="event_type">Type *</label>
            <select
              id="event_type"
              name="event_type"
              value={formData.event_type}
              onChange={handleChange}
            >
              {availableEventTypes.map(type => (
                <option key={type} value={type}>{EVENT_LABELS[type]}</option>
              ))}
            </select>
          </div>

          {/* Dates */}
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="start_date">
                <Calendar size={14} /> Date de début *
              </label>
              <input
                type="date"
                id="start_date"
                name="start_date"
                value={formData.start_date}
                onChange={handleChange}
                className={errors.start_date ? 'error' : ''}
              />
              {errors.start_date && <span className="error-message">{errors.start_date}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="end_date">
                <Calendar size={14} /> Date de fin *
              </label>
              <input
                type="date"
                id="end_date"
                name="end_date"
                value={formData.end_date}
                onChange={handleChange}
                className={errors.end_date ? 'error' : ''}
              />
              {errors.end_date && <span className="error-message">{errors.end_date}</span>}
            </div>
          </div>

          {/* Journée entière + Heures */}
          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                name="is_all_day"
                checked={formData.is_all_day}
                onChange={handleChange}
              />
              Journée entière
            </label>
          </div>

          {!formData.is_all_day && (
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="start_time">
                  <Clock size={14} /> Heure de début
                </label>
                <input
                  type="time"
                  id="start_time"
                  name="start_time"
                  value={formData.start_time}
                  onChange={handleChange}
                />
              </div>

              <div className="form-group">
                <label htmlFor="end_time">
                  <Clock size={14} /> Heure de fin
                </label>
                <input
                  type="time"
                  id="end_time"
                  name="end_time"
                  value={formData.end_time}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}

          {/* Lieu */}
          <div className="form-group">
            <label htmlFor="location">
              <MapPin size={14} /> Lieu
            </label>
            <input
              type="text"
              id="location"
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="Salle, bâtiment, adresse..."
            />
          </div>

          {/* Lien réunion (uniquement pour les meetings) */}
          {formData.event_type === 'meeting' && (
            <div className="form-group">
              <label htmlFor="meeting_link">
                <Link size={14} /> Lien de la réunion (Teams, Zoom...)
              </label>
              <input
                type="url"
                id="meeting_link"
                name="meeting_link"
                value={formData.meeting_link}
                onChange={handleChange}
                placeholder="https://teams.microsoft.com/..."
                className={errors.meeting_link ? 'error' : ''}
              />
              {errors.meeting_link && <span className="error-message">{errors.meeting_link}</span>}
            </div>
          )}

          {/* Promotion (si disponible) */}
          {promotions.length > 0 && (
            <div className="form-group">
              <label htmlFor="promotion_id">
                <Users size={14} /> Promotion
              </label>
              <select
                id="promotion_id"
                name="promotion_id"
                value={formData.promotion_id}
                onChange={handleChange}
              >
                <option value="">Toutes les promotions</option>
                {promotions.map(promo => (
                  <option key={promo.id} value={promo.id}>{promo.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Apprenti (si disponible) */}
          {apprentis.length > 0 && (
            <div className="form-group">
              <label htmlFor="apprenti_id">Apprenti</label>
              <select
                id="apprenti_id"
                name="apprenti_id"
                value={formData.apprenti_id}
                onChange={handleChange}
              >
                <option value="">Tous les apprentis</option>
                {apprentis.map(apprenti => (
                  <option key={apprenti.id} value={apprenti.id}>
                    {apprenti.first_name} {apprenti.last_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Description */}
          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Description de l'événement..."
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="event-modal-actions">
            {event && canDelete && (
              <button
                type="button"
                className="btn-danger"
                onClick={handleDelete}
                disabled={loading}
              >
                Supprimer
              </button>
            )}
            <div className="action-buttons-right">
              <button
                type="button"
                className="btn-secondary"
                onClick={onClose}
                disabled={loading}
              >
                Annuler
              </button>
              <button
                type="submit"
                className="btn-primary"
                disabled={loading}
              >
                {loading ? 'Enregistrement...' : (event ? 'Modifier' : 'Créer')}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EventModal;
