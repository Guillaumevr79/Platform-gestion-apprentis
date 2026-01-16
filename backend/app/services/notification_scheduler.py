"""
Système de tâches programmées pour les rappels de deadlines.
"""
import asyncio
from datetime import datetime, timedelta
from typing import Optional

from sqlalchemy.orm import Session
from sqlalchemy import select

from app.db.sql_models import (
    JournalDeFormation, 
    JournalTemplate, 
    DepositZone, 
    DepositZoneTemplate,
    User
)
from app.services.email_notification_service import get_email_notification_service


class NotificationScheduler:
    """Gère les tâches de rappel automatiques"""
    
    def __init__(self, db: Session):
        self.db = db
        self.email_service = get_email_notification_service()
    
    async def check_expiring_journals(self):
        """
        Vérifier les journaux qui expirent bientôt et envoyer des rappels.
        Envoie des rappels pour les journaux expirant dans 3, 7 et 14 jours.
        """
        try:
            now = datetime.utcnow()
            
            # Vérifier les journaux expirant dans 3, 7 et 14 jours
            for days_ahead in [3, 7, 14]:
                deadline_window_start = now + timedelta(days=days_ahead - 1)
                deadline_window_end = now + timedelta(days=days_ahead + 1)
                
                # Récupérer les templates de journaux expirant dans cette fenêtre
                query = select(JournalTemplate).where(
                    JournalTemplate.deadline.between(deadline_window_start, deadline_window_end)
                )
                templates = self.db.execute(query).scalars().all()
                
                for template in templates:
                    # Récupérer tous les journaux non soumis de ce template
                    query = select(JournalDeFormation).where(
                        (JournalDeFormation.template_id == template.id) &
                        (JournalDeFormation.status != 'submitted') &
                        (JournalDeFormation.status != 'validated')
                    )
                    journals = self.db.execute(query).scalars().all()
                    
                    for journal in journals:
                        apprenti = journal.apprenti
                        if apprenti and apprenti.email:
                            days_remaining = (template.deadline - now).days
                            
                            # Envoyer le rappel
                            self.email_service.send_journal_deadline_reminder(
                                recipient_email=apprenti.email,
                                recipient_name=f"{apprenti.first_name} {apprenti.last_name}",
                                journal_title=template.title,
                                deadline=template.deadline,
                                days_remaining=days_remaining
                            )
                            
                            print(f"[scheduler] Journal deadline reminder sent to {apprenti.email}")
            
        except Exception as e:
            print(f"[scheduler] Error checking expiring journals: {e}")
    
    async def check_expiring_deposit_zones(self):
        """
        Vérifier les zones de dépôt qui expirent bientôt et envoyer des rappels.
        Envoie des rappels pour les zones expirant dans 3, 7 et 14 jours.
        """
        try:
            now = datetime.utcnow()
            
            # Vérifier les zones expirant dans 3, 7 et 14 jours
            for days_ahead in [3, 7, 14]:
                deadline_window_start = now + timedelta(days=days_ahead - 1)
                deadline_window_end = now + timedelta(days=days_ahead + 1)
                
                # Récupérer les templates de zones expirant dans cette fenêtre
                query = select(DepositZoneTemplate).where(
                    DepositZoneTemplate.closing_date.between(deadline_window_start, deadline_window_end)
                )
                templates = self.db.execute(query).scalars().all()
                
                for template in templates:
                    # Récupérer toutes les zones ouvertes de ce template
                    query = select(DepositZone).where(
                        (DepositZone.template_id == template.id) &
                        (DepositZone.is_open == True)
                    )
                    zones = self.db.execute(query).scalars().all()
                    
                    for zone in zones:
                        apprenti = zone.apprenti
                        if apprenti and apprenti.email:
                            days_remaining = (template.closing_date - now).days
                            
                            # Envoyer le rappel
                            self.email_service.send_deposit_zone_deadline_reminder(
                                recipient_email=apprenti.email,
                                recipient_name=f"{apprenti.first_name} {apprenti.last_name}",
                                zone_title=template.title,
                                deadline=template.closing_date,
                                days_remaining=days_remaining
                            )
                            
                            print(f"[scheduler] Deposit zone deadline reminder sent to {apprenti.email}")
            
        except Exception as e:
            print(f"[scheduler] Error checking expiring deposit zones: {e}")
    
    async def run_daily_checks(self):
        """
        Exécuter tous les contrôles de rappel une fois par jour.
        À appeler depuis le serveur FastAPI.
        """
        print("[scheduler] Running daily notification checks...")
        
        await self.check_expiring_journals()
        await self.check_expiring_deposit_zones()
        
        print("[scheduler] Daily notification checks completed")


def create_scheduler(db: Session) -> NotificationScheduler:
    """Factory pour créer le scheduler"""
    return NotificationScheduler(db)
