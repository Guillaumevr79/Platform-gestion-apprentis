"""Routes pour les notifications."""
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from typing import List
from pydantic import BaseModel
from app.db.database import get_db
from app.db.sql_models import User
from app.dependencies.auth import get_current_user
from app.services.notification_service import NotificationService
from app.schemas.evaluation import NotificationResponse


class UnreadCountResponse(BaseModel):
    count: int


class MessageResponse(BaseModel):
    message: str

router = APIRouter(prefix="/notifications", tags=["notifications"])


def get_notification_service(db: Session = Depends(get_db)) -> NotificationService:
    """Dependency pour obtenir le service de notification"""
    return NotificationService(db)


@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    current_user: User = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service),
    skip: int = 0,
    limit: int = 50,
    unread_only: bool = False
):
    """Récupérer les notifications de l'utilisateur actuel."""
    notifications = await notification_service.get_user_notifications(
        current_user.id, skip, limit, unread_only
    )
    return notifications


@router.get("/unread-count", response_model=UnreadCountResponse)
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service)
):
    """Récupérer le nombre de notifications non lues."""
    count = await notification_service.get_unread_count(current_user.id)
    return UnreadCountResponse(count=count)


@router.post("/{notification_id}/read", status_code=status.HTTP_200_OK)
async def mark_notification_as_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service)
):
    """Marquer une notification comme lue."""
    try:
        notification = await notification_service.mark_as_read(notification_id, current_user.id)
        if not notification:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification non trouvée")
        return notification
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))


@router.post("/read-all", status_code=status.HTTP_200_OK, response_model=MessageResponse)
async def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service)
):
    """Marquer toutes les notifications comme lues."""
    success = await notification_service.mark_all_as_read(current_user.id)
    if not success:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Erreur lors de la mise à jour")
    return MessageResponse(message="Toutes les notifications ont été marquées comme lues")


@router.delete("/{notification_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_notification(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    notification_service: NotificationService = Depends(get_notification_service)
):
    """Supprimer une notification."""
    try:
        success = await notification_service.delete_notification(notification_id, current_user.id)
        if not success:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification non trouvée")
        return JSONResponse(status_code=status.HTTP_204_NO_CONTENT, content={})
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
