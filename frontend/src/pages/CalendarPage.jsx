import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import CalendarGrid, { EVENT_LABELS, EVENT_COLORS, getEventIcon } from '../components/Calendar/CalendarGrid';
import EventModal from '../components/Calendar/EventModal';
import { searchCalendarEvents, createCalendarEvent, updateCalendarEvent, deleteCalendarEvent } from '../api/calendar';
import { Calendar, Clock, MapPin, Link as LinkIcon, Edit2, Check, X, Users, Plus, Trash2 } from 'react-feather';
import './CoordinatriceCalendarPage.css';

/**
 * Page calendrier (pour apprentis, MA, tuteurs pédagogiques)
 * - Apprentis : peuvent créer/modifier/supprimer leurs réunions (entretiens, soutenances)
 * - MA/Tuteurs : peuvent voir les événements de leurs apprentis et modifier les liens Teams
 */
export default function CalendarPage() {
  const { user, token } = useAuth();

  // State
  const [events, setEvents] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Loading
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Modal
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  // Edition lien meeting (pour MA)
  const [editingMeetingLink, setEditingMeetingLink] = useState(false);
  const [meetingLinkValue, setMeetingLinkValue] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  // Permissions
  const isApprenti = user?.role === 'apprenti';
  const canEditMeetingLink = user?.role === 'maitre_apprentissage' || user?.role === 'coordinatrice';
  const canCreateMeeting = isApprenti;

  /**
   * Charger les événements du mois
   */
  const loadEvents = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      setError(null);

      const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);

      // Pour les apprentis, on passe leur ID pour filtrer par promotion
      const apprentiId = isApprenti ? user.id : null;

      const data = await searchCalendarEvents(
        firstDay.toISOString(),
        lastDay.toISOString(),
        apprentiId,
        token
      );

      setEvents(data);
    } catch (err) {
      console.error('Erreur chargement événements:', err);
      setError('Impossible de charger les événements');
    } finally {
      setLoading(false);
    }
  }, [token, currentMonth, user, isApprenti]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  /**
   * Changer de mois
   */
  const handleMonthChange = (direction) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + direction);
    setCurrentMonth(newMonth);
    setSelectedDate(null);
    setSelectedDayEvents([]);
    setSelectedEvent(null);
  };

  /**
   * Clic sur un jour
   */
  const handleDayClick = (date, dayEvents) => {
    setSelectedDate(date);
    setSelectedDayEvents(dayEvents);
    setSelectedEvent(null);
    setEditingMeetingLink(false);
  };

  /**
   * Clic sur un événement
   */
  const handleEventClick = (event) => {
    setSelectedEvent(event);
    setMeetingLinkValue(event.meeting_link || '');
    setEditingMeetingLink(false);
  };

  /**
   * Ouvrir le modal pour créer une réunion
   */
  const handleCreateMeeting = () => {
    setEditingEvent(null);
    setShowEventModal(true);
  };

  /**
   * Ouvrir le modal pour éditer une réunion (apprenti uniquement)
   */
  const handleEditMeeting = (event) => {
    setEditingEvent(event);
    setShowEventModal(true);
  };

  /**
   * Sauvegarder un événement
   */
  const handleSaveEvent = async (eventData) => {
    try {
      if (editingEvent) {
        await updateCalendarEvent(editingEvent.id, eventData, token);
      } else {
        await createCalendarEvent(eventData, token);
      }
      setShowEventModal(false);
      setEditingEvent(null);
      setSelectedEvent(null);
      await loadEvents();
    } catch (err) {
      console.error('Erreur sauvegarde événement:', err);
      throw err;
    }
  };

  /**
   * Supprimer un événement
   */
  const handleDeleteEvent = async (eventId) => {
    try {
      await deleteCalendarEvent(eventId, token);
      setShowEventModal(false);
      setEditingEvent(null);
      setSelectedEvent(null);
      setSelectedDayEvents(selectedDayEvents.filter(e => e.id !== eventId));
      await loadEvents();
    } catch (err) {
      console.error('Erreur suppression événement:', err);
      throw err;
    }
  };

  /**
   * Sauvegarder le lien meeting (MA uniquement)
   */
  const handleSaveMeetingLink = async () => {
    if (!selectedEvent) return;

    setSavingLink(true);
    try {
      await updateCalendarEvent(selectedEvent.id, {
        meeting_link: meetingLinkValue || null
      }, token);

      const updatedEvent = { ...selectedEvent, meeting_link: meetingLinkValue || null };
      setSelectedEvent(updatedEvent);
      setEvents(events.map(e =>
        e.id === selectedEvent.id ? updatedEvent : e
      ));
      setSelectedDayEvents(selectedDayEvents.map(e =>
        e.id === selectedEvent.id ? updatedEvent : e
      ));
      setEditingMeetingLink(false);
    } catch (err) {
      console.error('Erreur lors de la sauvegarde du lien:', err);
    } finally {
      setSavingLink(false);
    }
  };

  /**
   * Vérifier si l'apprenti peut modifier/supprimer cet événement
   */
  const canEditEvent = (event) => {
    return isApprenti && event.apprenti_id === user?.id && event.event_type === 'meeting';
  };

  /**
   * Formater une date
   */
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  /**
   * Formater une heure
   */
  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleLabel = () => {
    switch (user?.role) {
      case 'apprenti': return 'Mon calendrier';
      case 'maitre_apprentissage': return 'Calendrier école';
      case 'tuteur_pedagogique': return 'Calendrier école';
      default: return 'Calendrier';
    }
  };

  return (
    <div className="coordinatrice-calendar-page">
      <div className="page-header">
        <h1>
          <Calendar size={28} />
          {getRoleLabel()}
        </h1>
        <p className="page-subtitle">
          {isApprenti
            ? 'Consultez votre calendrier et planifiez vos entretiens/soutenances'
            : 'Consultez les périodes d\'alternance, les événements et les réunions'
          }
        </p>
      </div>

      {/* Bouton pour créer une réunion (apprenti uniquement) */}
      {canCreateMeeting && (
        <div className="quick-actions">
          <button className="action-btn primary" onClick={handleCreateMeeting}>
            <Plus size={18} />
            Planifier un entretien / soutenance
          </button>
        </div>
      )}

      {/* Contenu principal */}
      <div className="calendar-content">
        {/* Calendrier grille */}
        <div className="calendar-main">
          {loading ? (
            <div className="loading-state">Chargement du calendrier...</div>
          ) : error ? (
            <div className="error-state">{error}</div>
          ) : (
            <CalendarGrid
              events={events}
              currentMonth={currentMonth}
              onMonthChange={handleMonthChange}
              onDayClick={handleDayClick}
              onEventClick={handleEventClick}
              selectedDate={selectedDate}
            />
          )}
        </div>

        {/* Panel latéral - détail du jour */}
        <div className="calendar-sidebar">
          {selectedDate ? (
            <>
              <div className="sidebar-header">
                <h3>{formatDate(selectedDate)}</h3>
                <span className="event-count">
                  {selectedDayEvents.length} événement{selectedDayEvents.length !== 1 ? 's' : ''}
                </span>
              </div>

              {selectedDayEvents.length === 0 ? (
                <div className="no-events">
                  <p>Aucun événement ce jour</p>
                  {canCreateMeeting && (
                    <button className="btn-add-event" onClick={handleCreateMeeting}>
                      <Plus size={16} />
                      Planifier un entretien
                    </button>
                  )}
                </div>
              ) : (
                <div className="day-events-list">
                  {selectedDayEvents.map(event => (
                    <div
                      key={event.id}
                      className={`day-event-card ${selectedEvent?.id === event.id ? 'selected' : ''}`}
                      onClick={() => handleEventClick(event)}
                      style={{ borderLeftColor: EVENT_COLORS[event.event_type] }}
                    >
                      <div className="event-card-header">
                        {getEventIcon(event.event_type, 16)}
                        <span className="event-type-label">{EVENT_LABELS[event.event_type]}</span>
                        {canEditEvent(event) && (
                          <span className="my-event-badge">Mon RDV</span>
                        )}
                      </div>
                      <h4>{event.title}</h4>
                      {!event.is_all_day && (
                        <div className="event-time">
                          <Clock size={12} />
                          {formatTime(event.start_date)} - {formatTime(event.end_date)}
                        </div>
                      )}
                      {event.location && (
                        <div className="event-location">
                          <MapPin size={12} />
                          {event.location}
                        </div>
                      )}
                      {event.event_type === 'meeting' && event.meeting_link && (
                        <div className="event-meeting-indicator">
                          <LinkIcon size={12} />
                          <span>Lien disponible</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Détail de l'événement sélectionné */}
              {selectedEvent && (
                <div className="event-detail">
                  <h4>Détails</h4>
                  {selectedEvent.description && (
                    <p className="event-description">{selectedEvent.description}</p>
                  )}

                  {/* Section lien Teams pour les réunions */}
                  {selectedEvent.event_type === 'meeting' && (
                    <div className="meeting-link-section">
                      <strong><LinkIcon size={14} /> Lien de réunion :</strong>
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
                              onClick={() => {
                                setMeetingLinkValue(selectedEvent.meeting_link || '');
                                setEditingMeetingLink(false);
                              }}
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
                              className="meeting-link"
                            >
                              <Users size={14} />
                              Rejoindre la réunion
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
                              {selectedEvent.meeting_link ? 'Modifier' : 'Ajouter'}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Lien meeting pour les autres types d'événements */}
                  {selectedEvent.event_type !== 'meeting' && selectedEvent.meeting_link && (
                    <a
                      href={selectedEvent.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="meeting-link"
                    >
                      <LinkIcon size={14} />
                      Rejoindre la réunion
                    </a>
                  )}

                  {/* Actions pour l'apprenti sur ses propres réunions */}
                  {canEditEvent(selectedEvent) && (
                    <div className="event-actions">
                      <button
                        className="btn-edit"
                        onClick={() => handleEditMeeting(selectedEvent)}
                      >
                        <Edit2 size={14} />
                        Modifier
                      </button>
                      <button
                        className="btn-delete"
                        onClick={() => {
                          if (window.confirm('Supprimer cet entretien ?')) {
                            handleDeleteEvent(selectedEvent.id);
                          }
                        }}
                      >
                        <Trash2 size={14} />
                        Supprimer
                      </button>
                    </div>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="sidebar-placeholder">
              <Calendar size={48} />
              <p>Sélectionnez un jour pour voir les événements</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal création/édition (apprentis uniquement) */}
      {canCreateMeeting && (
        <EventModal
          isOpen={showEventModal}
          onClose={() => {
            setShowEventModal(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
          onDelete={handleDeleteEvent}
          event={editingEvent}
          canDelete={!!editingEvent?.id}
          eventTypesAllowed={['meeting']}
        />
      )}
    </div>
  );
}
