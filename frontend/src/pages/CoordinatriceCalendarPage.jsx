import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../hooks/useAuth';
import CalendarGrid, { EVENT_LABELS, EVENT_COLORS, getEventIcon } from '../components/Calendar/CalendarGrid';
import EventModal from '../components/Calendar/EventModal';
import {
  searchCalendarEvents,
  createCalendarEvent,
  updateCalendarEvent,
  deleteCalendarEvent
} from '../api/calendar';
import { listPromotions } from '../api/admin';
import { Plus, Home, Briefcase, Calendar, Clock, MapPin, Link as LinkIcon } from 'react-feather';
import './CoordinatriceCalendarPage.css';

/**
 * Page de gestion du calendrier pour la coordinatrice
 */
export default function CoordinatriceCalendarPage() {
  const { token } = useAuth();

  // State
  const [events, setEvents] = useState([]);
  const [promotions, setPromotions] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedDayEvents, setSelectedDayEvents] = useState([]);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Filters
  const [filterPromotion, setFilterPromotion] = useState('');

  // Modal state
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);

  // Loading
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  /**
   * Charger les événements du mois
   */
  const loadEvents = useCallback(async () => {
    if (!token) return;

    try {
      setLoading(true);
      setError(null);

      // Calculer les dates du mois (avec marge pour les événements qui débordent)
      const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0, 23, 59, 59);

      const data = await searchCalendarEvents(
        firstDay.toISOString(),
        lastDay.toISOString(),
        null,
        token
      );

      // Filtrer par promotion si nécessaire
      let filteredEvents = data;
      if (filterPromotion) {
        filteredEvents = data.filter(e =>
          e.promotion_id === parseInt(filterPromotion) || e.promotion_id === null
        );
      }

      setEvents(filteredEvents);
    } catch (err) {
      console.error('Erreur chargement événements:', err);
      setError('Impossible de charger les événements');
    } finally {
      setLoading(false);
    }
  }, [token, currentMonth, filterPromotion]);

  /**
   * Charger les promotions
   */
  const loadPromotions = useCallback(async () => {
    if (!token) return;

    try {
      const data = await listPromotions();
      setPromotions(data);
    } catch (err) {
      console.error('Erreur chargement promotions:', err);
    }
  }, [token]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    loadPromotions();
  }, [loadPromotions]);

  /**
   * Changer de mois
   */
  const handleMonthChange = (direction) => {
    const newMonth = new Date(currentMonth);
    newMonth.setMonth(currentMonth.getMonth() + direction);
    setCurrentMonth(newMonth);
    setSelectedDate(null);
    setSelectedDayEvents([]);
  };

  /**
   * Clic sur un jour
   */
  const handleDayClick = (date, dayEvents) => {
    setSelectedDate(date);
    setSelectedDayEvents(dayEvents);
    setSelectedEvent(null);
  };

  /**
   * Clic sur un événement
   */
  const handleEventClick = (event) => {
    setSelectedEvent(event);
  };

  /**
   * Ouvrir le modal pour créer un événement
   */
  const handleCreateEvent = (eventType = null) => {
    setEditingEvent(null);
    setShowEventModal(true);
  };

  /**
   * Ouvrir le modal pour éditer un événement
   */
  const handleEditEvent = (event) => {
    setEditingEvent(event);
    setShowEventModal(true);
  };

  /**
   * Sauvegarder un événement (création ou mise à jour)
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
      await loadEvents();
    } catch (err) {
      console.error('Erreur suppression événement:', err);
      throw err;
    }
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

  return (
    <div className="coordinatrice-calendar-page">
      <div className="page-header">
        <h1>
          <Calendar size={28} />
          Gestion du Calendrier
        </h1>
        <p className="page-subtitle">
          Gérez les périodes d'alternance, les événements et les réunions
        </p>
      </div>

      {/* Actions rapides */}
      <div className="quick-actions">
        <button className="action-btn primary" onClick={() => handleCreateEvent()}>
          <Plus size={18} />
          Nouvel événement
        </button>
        <button
          className="action-btn school"
          onClick={() => {
            setEditingEvent({ event_type: 'school_period' });
            setShowEventModal(true);
          }}
        >
          <Home size={18} />
          Période école
        </button>
        <button
          className="action-btn company"
          onClick={() => {
            setEditingEvent({ event_type: 'company_period' });
            setShowEventModal(true);
          }}
        >
          <Briefcase size={18} />
          Période entreprise
        </button>
      </div>

      {/* Filtres */}
      <div className="calendar-filters">
        <div className="filter-group">
          <label>Filtrer par promotion :</label>
          <select
            value={filterPromotion}
            onChange={(e) => setFilterPromotion(e.target.value)}
          >
            <option value="">Toutes les promotions</option>
            {promotions.map(promo => (
              <option key={promo.id} value={promo.id}>{promo.name}</option>
            ))}
          </select>
        </div>
      </div>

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
                  <button
                    className="btn-add-event"
                    onClick={() => handleCreateEvent()}
                  >
                    <Plus size={16} />
                    Ajouter un événement
                  </button>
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
                  {selectedEvent.meeting_link && (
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
                  <div className="event-actions">
                    <button
                      className="btn-edit"
                      onClick={() => handleEditEvent(selectedEvent)}
                    >
                      Modifier
                    </button>
                    <button
                      className="btn-delete"
                      onClick={() => handleDeleteEvent(selectedEvent.id)}
                    >
                      Supprimer
                    </button>
                  </div>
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

      {/* Modal création/édition */}
      <EventModal
        isOpen={showEventModal}
        onClose={() => {
          setShowEventModal(false);
          setEditingEvent(null);
        }}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
        event={editingEvent}
        promotions={promotions}
        canDelete={!!editingEvent?.id}
      />
    </div>
  );
}
