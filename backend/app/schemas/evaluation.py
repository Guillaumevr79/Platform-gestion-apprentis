"""Schemas Pydantic pour les évaluations et notifications."""
from pydantic import BaseModel
from datetime import datetime
from typing import Optional


# User Summary Schema (for nested objects)
class UserSummary(BaseModel):
    """Schéma résumé pour un utilisateur."""
    id: int
    first_name: str
    last_name: str
    email: str
    promotion_id: Optional[int] = None

    class Config:
        from_attributes = True


# Evaluation Schemas
class EvaluationCreate(BaseModel):
    """Schéma pour créer une évaluation."""
    apprenti_id: int
    deliverable_id: Optional[int] = None
    journal_id: Optional[int] = None
    score: int  # 0-20
    comment: Optional[str] = None

    class Config:
        from_attributes = True


class EvaluationUpdate(BaseModel):
    """Schéma pour mettre à jour une évaluation."""
    score: int
    comment: Optional[str] = None

    class Config:
        from_attributes = True


class EvaluationResponse(BaseModel):
    """Schéma pour retourner une évaluation."""
    id: int
    ma_id: int
    apprenti_id: int
    deliverable_id: Optional[int]
    journal_id: Optional[int]
    score: int
    comment: Optional[str]
    created_at: datetime
    updated_at: datetime
    apprenti: Optional[UserSummary] = None
    ma: Optional[UserSummary] = None

    class Config:
        from_attributes = True


# Notification Schemas
class NotificationCreate(BaseModel):
    """Schéma pour créer une notification."""
    user_id: int
    type: str  # zone_opened, deliverable_submitted, journal_submitted, evaluated
    title: str
    message: Optional[str] = None
    related_type: Optional[str] = None
    related_id: Optional[int] = None

    class Config:
        from_attributes = True


class NotificationUpdate(BaseModel):
    """Schéma pour marquer une notification comme lue."""
    is_read: bool

    class Config:
        from_attributes = True


class NotificationResponse(BaseModel):
    """Schéma pour retourner une notification."""
    id: int
    user_id: int
    type: str
    title: str
    message: Optional[str]
    related_type: Optional[str]
    related_id: Optional[int]
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
