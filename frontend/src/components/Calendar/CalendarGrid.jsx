import { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Book, FileText, XCircle, Award, Briefcase, Home, Users } from 'react-feather';
import './CalendarGrid.css';

/**
 * Couleurs par type d'événement
 */
const EVENT_COLORS = {
  course: '#3498db',         // Bleu
  exam: '#e67e22',           // Orange
  absence: '#e74c3c',        // Rouge
  holiday: '#9b59b6',        // Violet
  school_period: '#2ecc71',  // Vert
  company_period: '#1abc9c', // Turquoise
  meeting: '#f39c12'         // Jaune/Or
};

/**
 * Labels par type d'événement
 */
const EVENT_LABELS = {
  course: 'Cours',
  exam: 'Examen',
  absence: 'Absence',
  holiday: 'Jour férié',
  school_period: 'Période école',
  company_period: 'Période entreprise',
  meeting: 'Réunion'
};

/**
 * Icônes par type d'événement
 */
const getEventIcon = (eventType, size = 14) => {
  const icons = {
    course: <Book size={size} />,
    exam: <FileText size={size} />,
    absence: <XCircle size={size} />,
    holiday: <Award size={size} />,
    school_period: <Home size={size} />,
    company_period: <Briefcase size={size} />,
    meeting: <Users size={size} />
  };
  return icons[eventType] || <Book size={size} />;
};

/**
 * Composant de calendrier grille mensuelle
 */
const CalendarGrid = ({
  events = [],
  currentMonth,
  onMonthChange,
  onDayClick,
  onEventClick,
  selectedDate
}) => {
  const weekDays = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  /**
   * Génère les jours du mois avec les jours de padding
   */
  const calendarDays = useMemo(() => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    // Premier jour du mois
    const firstDay = new Date(year, month, 1);
    // Dernier jour du mois
    const lastDay = new Date(year, month + 1, 0);

    // Jour de la semaine du premier jour (0 = Dimanche, ajusté pour Lundi = 0)
    let startDayOfWeek = firstDay.getDay() - 1;
    if (startDayOfWeek < 0) startDayOfWeek = 6;

    const days = [];

    // Jours du mois précédent (padding)
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, prevMonthLastDay - i),
        isCurrentMonth: false
      });
    }

    // Jours du mois courant
    for (let day = 1; day <= lastDay.getDate(); day++) {
      days.push({
        date: new Date(year, month, day),
        isCurrentMonth: true
      });
    }

    // Jours du mois suivant (padding pour compléter la dernière semaine)
    const remainingDays = 7 - (days.length % 7);
    if (remainingDays < 7) {
      for (let i = 1; i <= remainingDays; i++) {
        days.push({
          date: new Date(year, month + 1, i),
          isCurrentMonth: false
        });
      }
    }

    return days;
  }, [currentMonth]);

  /**
   * Obtient les événements pour un jour donné
   */
  const getEventsForDay = (date) => {
    return events.filter(event => {
      const eventStart = new Date(event.start_date);
      const eventEnd = new Date(event.end_date);
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59);

      return eventStart <= dayEnd && eventEnd >= dayStart;
    });
  };

  /**
   * Vérifie si un jour est aujourd'hui
   */
  const isToday = (date) => {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
  };

  /**
   * Vérifie si un jour est sélectionné
   */
  const isSelected = (date) => {
    if (!selectedDate) return false;
    return date.getDate() === selectedDate.getDate() &&
           date.getMonth() === selectedDate.getMonth() &&
           date.getFullYear() === selectedDate.getFullYear();
  };

  /**
   * Formatte le mois pour l'affichage
   */
  const formatMonth = (date) => {
    return date.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  };

  return (
    <div className="calendar-grid-container">
      {/* Header avec navigation */}
      <div className="calendar-grid-header">
        <button
          className="calendar-nav-btn"
          onClick={() => onMonthChange(-1)}
          title="Mois précédent"
        >
          <ChevronLeft size={20} />
        </button>
        <h2 className="calendar-month-title">{formatMonth(currentMonth)}</h2>
        <button
          className="calendar-nav-btn"
          onClick={() => onMonthChange(1)}
          title="Mois suivant"
        >
          <ChevronRight size={20} />
        </button>
      </div>

      {/* Jours de la semaine */}
      <div className="calendar-grid-weekdays">
        {weekDays.map(day => (
          <div key={day} className="calendar-weekday">{day}</div>
        ))}
      </div>

      {/* Grille des jours */}
      <div className="calendar-grid">
        {calendarDays.map((dayInfo, index) => {
          const dayEvents = getEventsForDay(dayInfo.date);
          const dayClasses = [
            'calendar-day',
            !dayInfo.isCurrentMonth && 'calendar-day-other-month',
            isToday(dayInfo.date) && 'calendar-day-today',
            isSelected(dayInfo.date) && 'calendar-day-selected'
          ].filter(Boolean).join(' ');

          return (
            <div
              key={index}
              className={dayClasses}
              onClick={() => onDayClick && onDayClick(dayInfo.date, dayEvents)}
            >
              <span className="calendar-day-number">{dayInfo.date.getDate()}</span>

              <div className="calendar-day-events">
                {/* Afficher les premiers événements */}
                {dayEvents.slice(0, 3).map(event => (
                  <div
                    key={event.id}
                    className="calendar-event-pill"
                    style={{ backgroundColor: EVENT_COLORS[event.event_type] }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onEventClick && onEventClick(event);
                    }}
                    title={event.title}
                  >
                    {getEventIcon(event.event_type, 10)}
                    <span className="calendar-event-title">{event.title}</span>
                  </div>
                ))}
                {/* Indicateur si plus d'événements */}
                {dayEvents.length > 3 && (
                  <div className="calendar-more-events">
                    +{dayEvents.length - 3} autres
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Légende */}
      <div className="calendar-legend">
        <h4>Légende</h4>
        <div className="calendar-legend-items">
          {Object.entries(EVENT_LABELS).map(([type, label]) => (
            <div key={type} className="calendar-legend-item">
              <span
                className="calendar-legend-color"
                style={{ backgroundColor: EVENT_COLORS[type] }}
              />
              {getEventIcon(type, 12)}
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CalendarGrid;
export { EVENT_COLORS, EVENT_LABELS, getEventIcon };
