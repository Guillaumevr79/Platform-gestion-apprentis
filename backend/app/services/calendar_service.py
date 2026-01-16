"""
Service métier pour le calendrier école (MA5).
"""
from typing import List, Optional
from datetime import datetime
from app.repositories.sql_repositories import SchoolCalendarRepository, UserRepository
from app.schemas.calendar import CalendarEventCreate, CalendarEventUpdate, CalendarEventResponse, CalendarRangeQuery
from app.db.sql_models import User, UserRole


class CalendarService:
    """Service pour gérer le calendrier école"""

    def __init__(self, calendar_repository: SchoolCalendarRepository, user_repository: UserRepository):
        self.calendar_repository = calendar_repository
        self.user_repository = user_repository

    async def create_event(self, event_data: CalendarEventCreate, current_user: User) -> CalendarEventResponse:
        """Créer un événement de calendrier (MA5)"""
        # Coordinatrice: peut créer tous les types d'événements
        if current_user.role == UserRole.COORDINATRICE:
            pass  # Autorisé
        # Apprenti: peut créer uniquement des réunions pour lui-même
        elif current_user.role == UserRole.APPRENTI:
            if event_data.event_type != 'meeting':
                raise PermissionError("Les apprentis ne peuvent créer que des réunions")
            # Forcer l'apprenti_id à l'ID de l'utilisateur courant
            event_data.apprenti_id = current_user.id
        else:
            raise PermissionError("Permission refusée pour créer des événements")

        event = self.calendar_repository.create(
            title=event_data.title,
            description=event_data.description,
            event_type=event_data.event_type,
            start_date=event_data.start_date,
            end_date=event_data.end_date,
            apprenti_id=event_data.apprenti_id,
            promotion_id=event_data.promotion_id,
            is_all_day=event_data.is_all_day,
            location=event_data.location,
            meeting_link=event_data.meeting_link
        )
        return CalendarEventResponse.model_validate(event)

    async def get_event(self, event_id: int, current_user: User) -> Optional[CalendarEventResponse]:
        """Récupérer un événement par ID"""
        event = self.calendar_repository.get_by_id(event_id)
        if not event:
            return None

        # Vérification des permissions
        if not self._can_access_event(event, current_user):
            raise PermissionError("Accès refusé à cet événement")

        return CalendarEventResponse.model_validate(event)

    async def list_events_by_date_range(self, query: CalendarRangeQuery, current_user: User) -> List[CalendarEventResponse]:
        """Lister les événements dans une plage de dates"""
        apprenti_id = None

        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            # MA: événements globaux + événements de ses apprentis
            apprenti_ids = [a.id for a in current_user.apprentis_relations]
            if not apprenti_ids:
                return []
        elif current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            # Tuteur pédagogique: même logique que MA
            apprenti_ids = [a.id for a in current_user.apprentis_relations]
            if not apprenti_ids:
                return []
        elif current_user.role == UserRole.APPRENTI:
            apprenti_id = current_user.id

        events = self.calendar_repository.list_by_date_range(
            query.start_date,
            query.end_date,
            apprenti_id=apprenti_id
        )
        return [CalendarEventResponse.model_validate(e) for e in events]

    async def list_my_events(self, current_user: User) -> List[CalendarEventResponse]:
        """Lister mes événements de calendrier"""
        if current_user.role == UserRole.APPRENTI:
            events = self.calendar_repository.list_by_apprenti(current_user.id)
        elif current_user.role in [UserRole.MAITRE_APPRENTISSAGE, UserRole.TUTEUR_PEDAGOGIQUE]:
            # MA et Tuteur pédagogique voient les événements de tous leurs apprentis + événements globaux
            all_events = []
            for apprenti in current_user.apprentis_relations:
                events = self.calendar_repository.list_by_apprenti(apprenti.id)
                all_events.extend(events)
            # Dédupliquer les événements globaux
            seen_ids = set()
            unique_events = []
            for event in all_events:
                if event.id not in seen_ids:
                    seen_ids.add(event.id)
                    unique_events.append(event)
            return [CalendarEventResponse.model_validate(e) for e in unique_events]
        elif current_user.role == UserRole.COORDINATRICE:
            events = self.calendar_repository.list_all()
        else:
            return []

        return [CalendarEventResponse.model_validate(e) for e in events]

    async def list_events_by_apprenti(self, apprenti_id: int, current_user: User) -> List[CalendarEventResponse]:
        """Lister les événements d'un apprenti spécifique"""
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux événements de cet apprenti")

        events = self.calendar_repository.list_by_apprenti(apprenti_id)
        return [CalendarEventResponse.model_validate(e) for e in events]

    async def update_event(self, event_id: int, event_data: CalendarEventUpdate,
                          current_user: User) -> Optional[CalendarEventResponse]:
        """Mettre à jour un événement"""
        event = self.calendar_repository.get_by_id(event_id)
        if not event:
            return None

        # Coordinatrice: modification complète
        if current_user.role == UserRole.COORDINATRICE:
            updates = {}
            if event_data.title is not None:
                updates['title'] = event_data.title
            if event_data.description is not None:
                updates['description'] = event_data.description
            if event_data.event_type is not None:
                updates['event_type'] = event_data.event_type
            if event_data.start_date is not None:
                updates['start_date'] = event_data.start_date
            if event_data.end_date is not None:
                updates['end_date'] = event_data.end_date
            if event_data.is_all_day is not None:
                updates['is_all_day'] = event_data.is_all_day
            if event_data.location is not None:
                updates['location'] = event_data.location
            if event_data.meeting_link is not None:
                updates['meeting_link'] = event_data.meeting_link

            updated = self.calendar_repository.update(event_id, **updates)
            return CalendarEventResponse.model_validate(updated) if updated else None

        # MA: peut uniquement modifier le meeting_link de ses apprentis
        elif current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            if not self._can_access_apprenti(event.apprenti_id, current_user):
                raise PermissionError("Accès refusé à cet événement")

            # Seulement meeting_link autorisé
            if event_data.meeting_link is not None:
                updated = self.calendar_repository.update(event_id, meeting_link=event_data.meeting_link)
                return CalendarEventResponse.model_validate(updated) if updated else None
            else:
                raise PermissionError("Les maîtres d'apprentissage ne peuvent modifier que le lien de réunion")

        # Apprenti: peut modifier ses propres réunions
        elif current_user.role == UserRole.APPRENTI:
            if event.apprenti_id != current_user.id:
                raise PermissionError("Vous ne pouvez modifier que vos propres événements")
            if event.event_type != 'meeting':
                raise PermissionError("Vous ne pouvez modifier que vos réunions")

            updates = {}
            if event_data.title is not None:
                updates['title'] = event_data.title
            if event_data.description is not None:
                updates['description'] = event_data.description
            if event_data.start_date is not None:
                updates['start_date'] = event_data.start_date
            if event_data.end_date is not None:
                updates['end_date'] = event_data.end_date
            if event_data.is_all_day is not None:
                updates['is_all_day'] = event_data.is_all_day
            if event_data.location is not None:
                updates['location'] = event_data.location
            if event_data.meeting_link is not None:
                updates['meeting_link'] = event_data.meeting_link

            updated = self.calendar_repository.update(event_id, **updates)
            return CalendarEventResponse.model_validate(updated) if updated else None

        else:
            raise PermissionError("Permission refusée pour modifier des événements")

    async def delete_event(self, event_id: int, current_user: User) -> bool:
        """Supprimer un événement"""
        event = self.calendar_repository.get_by_id(event_id)
        if not event:
            return False

        # Coordinatrice: peut tout supprimer
        if current_user.role == UserRole.COORDINATRICE:
            return self.calendar_repository.delete(event_id)

        # Apprenti: peut supprimer ses propres réunions
        if current_user.role == UserRole.APPRENTI:
            if event.apprenti_id == current_user.id and event.event_type == 'meeting':
                return self.calendar_repository.delete(event_id)
            raise PermissionError("Vous ne pouvez supprimer que vos propres réunions")

        raise PermissionError("Permission refusée pour supprimer des événements")

    def _can_access_event(self, event, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder à l'événement"""
        # Événement global: accessible à tous
        if event.apprenti_id is None:
            return True

        # Apprenti: ses propres événements
        if current_user.role == UserRole.APPRENTI:
            return event.apprenti_id == current_user.id

        # MA: événements de ses apprentis
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            return event.apprenti_id in [a.id for a in current_user.apprentis_relations]

        # Tuteur pédagogique: événements de ses apprentis
        if current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            return event.apprenti_id in [a.id for a in current_user.apprentis_relations]

        # Coordinatrice: tous les événements
        if current_user.role == UserRole.COORDINATRICE:
            return True

        return False

    def _can_access_apprenti(self, apprenti_id: int, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder aux données d'un apprenti"""
        # Apprenti: ses propres données
        if current_user.role == UserRole.APPRENTI:
            return apprenti_id == current_user.id

        # MA: ses apprentis assignés
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            return apprenti_id in [a.id for a in current_user.apprentis_relations]

        # Tuteur pédagogique: ses apprentis assignés
        if current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            return apprenti_id in [a.id for a in current_user.apprentis_relations]

        # Coordinatrice: tous les apprentis
        if current_user.role == UserRole.COORDINATRICE:
            return True

        return False
