"""Service pour gérer les notifications."""
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.repositories.sql_repositories import NotificationRepository
from app.schemas.evaluation import NotificationResponse, NotificationCreate


class NotificationService:
    """Service pour les opérations de notification."""

    def __init__(self, db: Session):
        self.db = db
        self.repo = NotificationRepository(db)

    async def create_notification(
        self, 
        user_id: int, 
        type: str, 
        title: str,
        message: Optional[str] = None,
        related_type: Optional[str] = None,
        related_id: Optional[int] = None
    ) -> NotificationResponse:
        """Créer une notification."""
        notification = self.repo.create(
            user_id=user_id,
            type=type,
            title=title,
            message=message,
            related_type=related_type,
            related_id=related_id
        )
        return NotificationResponse.from_orm(notification)

    async def get_user_notifications(
        self, 
        user_id: int, 
        skip: int = 0, 
        limit: int = 50,
        unread_only: bool = False
    ) -> List[NotificationResponse]:
        """Récupérer les notifications d'un utilisateur."""
        notifications = self.repo.get_user_notifications(user_id, skip, limit, unread_only)
        return [NotificationResponse.from_orm(n) for n in notifications]

    async def get_unread_count(self, user_id: int) -> int:
        """Compter les notifications non lues."""
        return self.repo.get_unread_count(user_id)

    async def mark_as_read(self, notification_id: int) -> bool:
        """Marquer une notification comme lue."""
        return self.repo.mark_as_read(notification_id)

    async def mark_all_as_read(self, user_id: int) -> int:
        """Marquer toutes les notifications comme lues."""
        return self.repo.mark_all_as_read(user_id)

    async def delete_notification(self, notification_id: int) -> bool:
        """Supprimer une notification."""
        return self.repo.delete(notification_id)

    async def notify_deliverable_submitted(
        self, 
        apprenti_id: int, 
        deliverable_id: int,
        tuteur_id: Optional[int] = None,
        ma_id: Optional[int] = None
    ) -> None:
        """Notifier MA et tuteur qu'un livrable a été soumis."""
        recipients = []
        if ma_id:
            recipients.append(ma_id)
        if tuteur_id:
            recipients.append(tuteur_id)
        
        for recipient_id in recipients:
            await self.create_notification(
                user_id=recipient_id,
                type="deliverable_submitted",
                title="Nouveau livrable à évaluer",
                message=f"L'apprenti a soumis un nouveau livrable",
                related_type="deliverable",
                related_id=deliverable_id
            )

    async def notify_journal_submitted(
        self, 
        apprenti_id: int, 
        journal_id: int,
        tuteur_id: Optional[int] = None,
        ma_id: Optional[int] = None
    ) -> None:
        """Notifier MA et tuteur qu'un journal a été soumis."""
        recipients = []
        if ma_id:
            recipients.append(ma_id)
        if tuteur_id:
            recipients.append(tuteur_id)
        
        for recipient_id in recipients:
            await self.create_notification(
                user_id=recipient_id,
                type="journal_submitted",
                title="Nouveau journal de formation",
                message=f"L'apprenti a soumis un nouveau journal",
                related_type="journal",
                related_id=journal_id
            )

    async def notify_zone_opened(
        self, 
        apprenti_id: int, 
        zone_id: int
    ) -> None:
        """Notifier un apprenti qu'une zone a été ouverte."""
        await self.create_notification(
            user_id=apprenti_id,
            type="zone_opened",
            title="Zone de dépôt ouverte",
            message="Une zone de dépôt a été ouverte pour vous",
            related_type="zone",
            related_id=zone_id
        )

    async def notify_evaluation_received(
        self, 
        apprenti_id: int,
        evaluation_id: int
    ) -> None:
        """Notifier un apprenti qu'il a reçu une évaluation."""
        await self.create_notification(
            user_id=apprenti_id,
            type="evaluated",
            title="Vous avez une nouvelle évaluation",
            message="Votre tuteur pédagogique vous a évalué",
            related_type="evaluation",
            related_id=evaluation_id
        )
