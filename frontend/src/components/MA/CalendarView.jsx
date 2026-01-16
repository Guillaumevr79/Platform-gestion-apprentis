import { useState, useEffect } from 'react';
import { searchCalendarEvents, updateCalendarEvent } from '../../api/calendar';
import { Book, FileText, XCircle, Award, Calendar as CalendarIcon, Clock, Home, Briefcase, Users, Link, Edit2, Check, X } from 'react-feather';
import './CalendarView.css';

/**
 * Vue du calendrier école pour un apprenti (MA5)
 * Avec support des nouveaux types d'événements et édition du lien Teams pour MA
 */
const CalendarView = ({ apprentiId, token, userRole }) => {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedEvent, setSelectedEvent] = useState(null);

  // États pour l'édition du lien meeting
  const [editingMeetingLink, setEditingMeetingLink] = useState(false);
  const [meetingLinkValue, setMeetingLinkValue] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  useEffect(() => {
    if (token && apprentiId) {
      loadEvents();
    }
  }, [apprentiId, currentMonth, token]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      setError(null);

      // Charger les événements du mois actuel
      const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);

      const data = await searchCalendarEvents(
        firstDay.toISOString(),
        lastDay.toISOString(),
        apprentiId,
        token
      );
      setEvents(data);
    } catch (err) {
      console.error('Erreur lors du chargement du calendrier:', err);
      setError('Impossible de charger le calendrier');
    } finally {
      setLoading(false);
    }
  };

  const changeMonth = (direction) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + direction);
    setCurrentMonth(newMonth);
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getEventTypeIcon = (eventType) => {
    const icons = {
      course: <Book size={16} />,
      exam: <FileText size={16} />,
      absence: <XCircle size={16} />,
      holiday: <Award size={16} />,
      school_period: <Home size={16} />,
      company_period: <Briefcase size={16} />,
      meeting: <Users size={16} />
    };
    return icons[eventType] || <CalendarIcon size={16} />;
  };

  const getEventTypeLabel = (eventType) => {
    const labels = {
      course: 'Cours',
      exam: 'Examen',
      absence: 'Absence',
      holiday: 'Jour férié',
      school_period: 'Période école',
      company_period: 'Période entreprise',
      meeting: 'Réunion'
    };
    return labels[eventType] || eventType;
  };

  const getEventTypeClass = (eventType) => {
    return `event-type-${eventType}`;
  };

  // Sauvegarder le lien meeting
  const handleSaveMeetingLink = async () => {
    if (!selectedEvent) return;

    setSavingLink(true);
    try {
      await updateCalendarEvent(selectedEvent.id, {
        meeting_link: meetingLinkValue || null
      }, token);

      // Mettre à jour l'événement localement
      setSelectedEvent({ ...selectedEvent, meeting_link: meetingLinkValue || null });
      setEvents(events.map(e =>
        e.id === selectedEvent.id ? { ...e, meeting_link: meetingLinkValue || null } : e
      ));
      setEditingMeetingLink(false);
    } catch (err) {
      console.error('Erreur lors de la sauvegarde du lien:', err);
    } finally {
      setSavingLink(false);
    }
  };

  // Annuler l'édition du lien
  const handleCancelEditLink = () => {
    setMeetingLinkValue(selectedEvent?.meeting_link || '');
    setEditingMeetingLink(false);
  };

  // Grouper les événements par date
  const eventsByDate = events.reduce((acc, event) => {
    const dateKey = new Date(event.start_date).toLocaleDateString('fr-FR');
    if (!acc[dateKey]) {
      acc[dateKey] = [];
    }
    acc[dateKey].push(event);
    return acc;
  }, {});

  const sortedDates = Object.keys(eventsByDate).sort((a, b) => {
    return new Date(a.split('/').reverse().join('-')) - new Date(b.split('/').reverse().join('-'));
  });

  // Vérifier si l'utilisateur peut éditer le lien meeting
  const canEditMeetingLink = userRole === 'maitre_apprentissage' || userRole === 'coordinatrice';

  if (loading) {
    return <div className="loading">Chargement du calendrier...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="calendar-container">
      <div className="calendar-header">
        <button className="btn-nav" onClick={() => changeMonth(-1)}>
          ◀ Mois précédent
        </button>
        <h2>
          {currentMonth.toLocaleDateString('fr-FR', {
            month: 'long',
            year: 'numeric'
          })}
        </h2>
        <button className="btn-nav" onClick={() => changeMonth(1)}>
          Mois suivant ▶
        </button>
      </div>

      {events.length === 0 ? (
        <div className="no-data">
          <p>Aucun événement pour ce mois.</p>
        </div>
      ) : (
        <div className="events-timeline">
          {sortedDates.map(date => (
            <div key={date} className="date-group">
              <div className="date-header">
                <span className="date-label">{date}</span>
                <span className="event-count">
                  {eventsByDate[date].length} événement{eventsByDate[date].length > 1 ? 's' : ''}
                </span>
              </div>
              <div className="events-list">
                {eventsByDate[date].map(event => (
                  <div
                    key={event.id}
                    className={`event-card ${getEventTypeClass(event.event_type)} ${
                      selectedEvent?.id === event.id ? 'selected' : ''
                    }`}
                    onClick={() => {
                      setSelectedEvent(event);
                      setMeetingLinkValue(event.meeting_link || '');
                      setEditingMeetingLink(false);
                    }}
                  >
                    <div className="event-icon">
                      {getEventTypeIcon(event.event_type)}
                    </div>
                    <div className="event-content">
                      <div className="event-header">
                        <h4>{event.title}</h4>
                        <span className="event-type-badge">
                          {getEventTypeLabel(event.event_type)}
                        </span>
                      </div>
                      {!event.is_all_day && (
                        <div className="event-time">
                          <Clock size={14} />
                          <span>{formatTime(event.start_date)} - {formatTime(event.end_date)}</span>
                        </div>
                      )}
                      {event.is_all_day && (
                        <div className="event-time">
                          <CalendarIcon size={14} />
                          <span>Journée entière</span>
                        </div>
                      )}
                      {event.location && (
                        <div className="event-location">📍 {event.location}</div>
                      )}
                      {event.event_type === 'meeting' && event.meeting_link && (
                        <div className="event-meeting-link">
                          <Link size={14} />
                          <span>Lien Teams disponible</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal de détail */}
      {selectedEvent && (
        <div className="event-modal" onClick={() => setSelectedEvent(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{getEventTypeIcon(selectedEvent.event_type)} {selectedEvent.title}</h3>
              <button className="btn-close" onClick={() => setSelectedEvent(null)}>
                ✕
              </button>
            </div>
            <div className="modal-body">
              <div className="detail-row">
                <strong>Type :</strong> {getEventTypeLabel(selectedEvent.event_type)}
              </div>
              <div className="detail-row">
                <strong>Date :</strong> {formatDate(selectedEvent.start_date)}
                {selectedEvent.start_date !== selectedEvent.end_date && (
                  <> au {formatDate(selectedEvent.end_date)}</>
                )}
              </div>
              {!selectedEvent.is_all_day && (
                <div className="detail-row">
                  <strong>Horaires :</strong> {formatTime(selectedEvent.start_date)} - {formatTime(selectedEvent.end_date)}
                </div>
              )}
              {selectedEvent.location && (
                <div className="detail-row">
                  <strong>Lieu :</strong> {selectedEvent.location}
                </div>
              )}
              {selectedEvent.description && (
                <div className="detail-row">
                  <strong>Description :</strong>
                  <p>{selectedEvent.description}</p>
                </div>
              )}

              {/* Section lien Teams pour les réunions */}
              {selectedEvent.event_type === 'meeting' && (
                <div className="detail-row meeting-link-section">
                  <strong><Link size={14} /> Lien de réunion :</strong>
                  {editingMeetingLink ? (
                    <div className="meeting-link-edit">
                      <input
                        type="url"
                        value={meetingLinkValue}
                        onChange={(e) => setMeetingLinkValue(e.target.value)}
                        placeholder="https://teams.microsoft.com/..."
                        className="meeting-link-input"
                      />
                      <div className="meeting-link-actions">
                        <button
                          className="btn-save-link"
                          onClick={handleSaveMeetingLink}
                          disabled={savingLink}
                        >
                          <Check size={14} />
                        </button>
                        <button
                          className="btn-cancel-link"
                          onClick={handleCancelEditLink}
                          disabled={savingLink}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="meeting-link-display">
                      {selectedEvent.meeting_link ? (
                        <a
                          href={selectedEvent.meeting_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="teams-link"
                        >
                          <Users size={14} />
                          Rejoindre la réunion Teams
                        </a>
                      ) : (
                        <span className="no-link">Aucun lien configuré</span>
                      )}
                      {canEditMeetingLink && (
                        <button
                          className="btn-edit-link"
                          onClick={() => setEditingMeetingLink(true)}
                        >
                          <Edit2 size={14} />
                          {selectedEvent.meeting_link ? 'Modifier' : 'Ajouter le lien'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Légende */}
      <div className="calendar-legend">
        <h4>Légende</h4>
        <div className="legend-items">
          <div className="legend-item">
            <span className="legend-color event-type-course"></span>
            <Book size={14} /> Cours
          </div>
          <div className="legend-item">
            <span className="legend-color event-type-exam"></span>
            <FileText size={14} /> Examen
          </div>
          <div className="legend-item">
            <span className="legend-color event-type-school_period"></span>
            <Home size={14} /> École
          </div>
          <div className="legend-item">
            <span className="legend-color event-type-company_period"></span>
            <Briefcase size={14} /> Entreprise
          </div>
          <div className="legend-item">
            <span className="legend-color event-type-meeting"></span>
            <Users size={14} /> Réunion
          </div>
          <div className="legend-item">
            <span className="legend-color event-type-holiday"></span>
            <Award size={14} /> Férié
          </div>
        </div>
      </div>
    </div>
  );
};

export default CalendarView;
