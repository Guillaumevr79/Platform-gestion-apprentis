"""
Routes pour le calendrier école (MA5).
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request, Body
from app.dependencies.auth import get_current_user
from app.schemas.calendar import CalendarEventCreate, CalendarEventUpdate, CalendarEventResponse, CalendarRangeQuery
from app.services.calendar_service import CalendarService
from app.db.sql_models import User

router = APIRouter(prefix="/calendar", tags=["calendar"])


def get_calendar_service(request: Request) -> CalendarService:
    """Dependency pour obtenir le CalendarService"""
    return request.app.state.calendar_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=CalendarEventResponse)
async def create_event(
    event_data: CalendarEventCreate,
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Créer un événement de calendrier (MA5).
    Seule la coordinatrice peut créer des événements.
    """
    try:
        event = await calendar_service.create_event(event_data, current_user)
        return event
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.post("/search", response_model=List[CalendarEventResponse])
async def list_events_by_date_range(
    query: CalendarRangeQuery = Body(...),
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Lister les événements dans une plage de dates.
    """
    try:
        events = await calendar_service.list_events_by_date_range(query, current_user)
        return events
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/my-events", response_model=List[CalendarEventResponse])
async def list_my_events(
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Lister mes événements de calendrier.
    Pour un MA, retourne les événements de tous ses apprentis.
    """
    try:
        events = await calendar_service.list_my_events(current_user)
        return events
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/apprenti/{apprenti_id}", response_model=List[CalendarEventResponse])
async def list_events_by_apprenti(
    apprenti_id: int,
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Lister les événements d'un apprenti spécifique.
    """
    try:
        events = await calendar_service.list_events_by_apprenti(apprenti_id, current_user)
        return events
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{event_id}", response_model=CalendarEventResponse)
async def get_event(
    event_id: int,
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Récupérer un événement par ID.
    """
    try:
        event = await calendar_service.get_event(event_id, current_user)
        if not event:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Événement introuvable")
        return event
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{event_id}", response_model=CalendarEventResponse)
async def update_event(
    event_id: int,
    event_data: CalendarEventUpdate,
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Mettre à jour un événement.
    Seule la coordinatrice peut modifier des événements.
    """
    try:
        event = await calendar_service.update_event(event_id, event_data, current_user)
        if not event:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Événement introuvable")
        return event
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event(
    event_id: int,
    current_user: User = Depends(get_current_user),
    calendar_service: CalendarService = Depends(get_calendar_service)
):
    """
    Supprimer un événement.
    Seule la coordinatrice peut supprimer des événements.
    """
    try:
        deleted = await calendar_service.delete_event(event_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Événement introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
