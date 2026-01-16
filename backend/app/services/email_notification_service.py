"""
Service pour envoyer des notifications par email.
"""
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from typing import List, Optional

from app.core.config import settings
from app.utils.mailer import _get_smtp_config
from app.utils.email_templates import render_email_template


class EmailNotificationService:
    """Service pour gérer les notifications par email"""
    
    def __init__(self):
        self.smtp_config = _get_smtp_config()
    
    def send_email(self, to_email: str, subject: str, html_content: str) -> bool:
        """
        Envoyer un email avec contenu HTML.
        
        Args:
            to_email: Adresse email du destinataire
            subject: Sujet de l'email
            html_content: Contenu HTML de l'email
            
        Returns:
            bool: True si envoyé, False sinon
        """
        if self.smtp_config["disabled"] or not self.smtp_config["host"]:
            print(f"[email-notification] SMTP disabled — email not sent to {to_email}")
            print(f"  subject: {subject}")
            return False
        
        try:
            # Créer le message
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = self.smtp_config["from"]
            msg["To"] = to_email
            
            # Ajouter le contenu HTML
            part = MIMEText(html_content, "html", "utf-8")
            msg.attach(part)
            
            # Connecter au serveur SMTP
            if self.smtp_config["use_tls"]:
                server = smtplib.SMTP(self.smtp_config["host"], self.smtp_config["port"])
                server.starttls()
            else:
                server = smtplib.SMTP_SSL(self.smtp_config["host"], self.smtp_config["port"])
            
            # Authentification
            if self.smtp_config["user"] and self.smtp_config["password"]:
                server.login(self.smtp_config["user"], self.smtp_config["password"])
            
            # Envoyer l'email
            server.send_message(msg)
            server.quit()
            
            print(f"[email-notification] Email sent to {to_email}: {subject}")
            return True
            
        except Exception as e:
            print(f"[email-notification] Error sending email to {to_email}: {e}")
            return False
    
    def send_journal_submitted_notification(self, recipient_email: str, recipient_name: str,
                                           apprenti_name: str, journal_title: str) -> bool:
        """Envoyer une notification d'envoi de journal"""
        template = render_email_template(
            "journal_submitted",
            recipient_name=recipient_name,
            apprenti_name=apprenti_name,
            journal_title=journal_title,
            submission_date=datetime.now().strftime("%d/%m/%Y à %H:%M"),
            dashboard_link=f"{settings.frontend_url}/manager"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])
    
    def send_deliverable_submitted_notification(self, recipient_email: str, recipient_name: str,
                                               apprenti_name: str, deliverable_title: str) -> bool:
        """Envoyer une notification d'envoi de livrable"""
        template = render_email_template(
            "deliverable_submitted",
            recipient_name=recipient_name,
            apprenti_name=apprenti_name,
            deliverable_title=deliverable_title,
            submission_date=datetime.now().strftime("%d/%m/%Y à %H:%M"),
            dashboard_link=f"{settings.frontend_url}/manager"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])
    
    def send_journal_deadline_reminder(self, recipient_email: str, recipient_name: str,
                                      journal_title: str, deadline: datetime, days_remaining: int) -> bool:
        """Envoyer un rappel de deadline pour un journal"""
        template = render_email_template(
            "journal_deadline_approaching",
            recipient_name=recipient_name,
            journal_title=journal_title,
            deadline_date=deadline.strftime("%d/%m/%Y à %H:%M"),
            days_remaining=days_remaining,
            dashboard_link=f"{settings.frontend_url}/learner/journals"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])
    
    def send_deposit_zone_deadline_reminder(self, recipient_email: str, recipient_name: str,
                                           zone_title: str, deadline: datetime, days_remaining: int) -> bool:
        """Envoyer un rappel de deadline pour une zone de dépôt"""
        template = render_email_template(
            "deposit_zone_deadline_approaching",
            recipient_name=recipient_name,
            zone_title=zone_title,
            deadline_date=deadline.strftime("%d/%m/%Y à %H:%M"),
            days_remaining=days_remaining,
            dashboard_link=f"{settings.frontend_url}/mes-zones-depot"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])
    
    def send_comment_notification(self, recipient_email: str, recipient_name: str,
                                 author_name: str, document_type: str,
                                 document_title: str, comment_content: str) -> bool:
        """Envoyer une notification de commentaire"""
        template = render_email_template(
            "comment_added",
            recipient_name=recipient_name,
            author_name=author_name,
            document_type=document_type,
            document_title=document_title,
            comment_content=comment_content[:200],  # Limiter à 200 caractères
            dashboard_link=f"{settings.frontend_url}/manager"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])
    
    def send_evaluation_notification(self, recipient_email: str, recipient_name: str,
                                    evaluator_name: str, score: float) -> bool:
        """Envoyer une notification d'évaluation"""
        template = render_email_template(
            "evaluation_received",
            recipient_name=recipient_name,
            evaluator_name=evaluator_name,
            score=int(score),
            evaluation_date=datetime.now().strftime("%d/%m/%Y à %H:%M"),
            dashboard_link=f"{settings.frontend_url}/manager"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])
    
    def send_apprenti_assigned_notification(self, recipient_email: str, recipient_name: str,
                                           apprenti_name: str, apprenti_email: str,
                                           promotion_name: str, entreprise_name: str) -> bool:
        """Envoyer une notification d'assignment d'apprenti"""
        template = render_email_template(
            "apprenti_assigned",
            recipient_name=recipient_name,
            apprenti_name=apprenti_name,
            apprenti_email=apprenti_email,
            promotion_name=promotion_name,
            entreprise_name=entreprise_name,
            dashboard_link=f"{settings.frontend_url}/manager"
        )
        return self.send_email(recipient_email, template["subject"], template["html"])


# Instance globale du service
_email_service = None

def get_email_notification_service() -> EmailNotificationService:
    """Obtenir l'instance du service d'email"""
    global _email_service
    if _email_service is None:
        _email_service = EmailNotificationService()
    return _email_service
