"""
Routes pour les notifications par email et les tâches programmées.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.dependencies.auth import get_current_user
from app.db.database import SessionLocal
from app.db.sql_models import User, UserRole
from app.services.notification_scheduler import create_scheduler

router = APIRouter(prefix="/notifications", tags=["notifications"])


def get_db():
    """Dépendance pour obtenir la session DB"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@router.post("/email/trigger-reminders", status_code=status.HTTP_200_OK)
async def trigger_email_reminders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Déclencher manuellement les rappels d'expiration des deadlines.
    (Admin/Coordinatrice uniquement)
    """
    # Vérifier que l'utilisateur est admin ou coordinatrice
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.COORDINATRICE]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les administrateurs peuvent déclencher les rappels"
        )
    
    try:
        scheduler = create_scheduler(db)
        await scheduler.run_daily_checks()
        return {
            "status": "success",
            "message": "Rappels de deadlines envoyés avec succès"
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de l'envoi des rappels: {str(e)}"
        )


@router.get("/email/config", status_code=status.HTTP_200_OK)
async def get_email_config(
    current_user: User = Depends(get_current_user)
):
    """
    Obtenir la configuration email (info de diagnostic).
    (Admin/Coordinatrice uniquement)
    """
    # Vérifier que l'utilisateur est admin ou coordinatrice
    if current_user.role not in [UserRole.SUPER_ADMIN, UserRole.COORDINATRICE]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seuls les administrateurs peuvent voir la configuration"
        )
    
    from app.utils.mailer import _get_smtp_config
    
    config = _get_smtp_config()
    
    return {
        "smtp_enabled": not config["disabled"],
        "smtp_host": config["host"],
        "smtp_port": config["port"],
        "smtp_user": config["user"],
        "smtp_from": config["from"],
        "smtp_use_tls": config["use_tls"],
        "status": "✅ Configuré" if config["host"] else "❌ Non configuré"
    }
