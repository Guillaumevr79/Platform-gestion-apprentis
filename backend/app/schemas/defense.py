"""
Schémas Pydantic pour les défenses et soutenances.
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field


class JuryMemberBase(BaseModel):
    """Base pour un membre du jury."""
    user_id: int
    role: str  # intervenant_externe, maitre_apprentissage, professeur, tuteur_pedagogique


class JuryMemberResponse(JuryMemberBase):
    """Réponse pour un membre du jury."""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    
    class Config:
        from_attributes = True


class JuryCreate(BaseModel):
    """Création d'un jury."""
    session_id: int
    title: Optional[str] = None
    description: Optional[str] = None
    members: List[JuryMemberBase]


class JuryUpdate(BaseModel):
    """Mise à jour d'un jury."""
    title: Optional[str] = None
    description: Optional[str] = None
    members: Optional[List[JuryMemberBase]] = None


class JuryResponse(BaseModel):
    """Réponse pour un jury."""
    id: int
    session_id: int
    title: Optional[str] = None
    description: Optional[str] = None
    members: List[JuryMemberResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DefenseEvaluationCreate(BaseModel):
    """Création d'une évaluation de soutenance."""
    rating: int = Field(..., ge=0, le=20)
    technical_score: Optional[int] = Field(None, ge=0, le=20)
    presentation_score: Optional[int] = Field(None, ge=0, le=20)
    comments: Optional[str] = None


class DefenseEvaluationResponse(BaseModel):
    """Réponse pour une évaluation de soutenance."""
    id: int
    defense_id: int
    evaluator_id: int
    rating: int
    technical_score: Optional[int] = None
    presentation_score: Optional[int] = None
    comments: Optional[str] = None
    evaluation_date: datetime
    created_at: datetime

    class Config:
        from_attributes = True


class DefenseCreate(BaseModel):
    """Création d'une soutenance."""
    session_id: int
    apprenti_id: int
    jury_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None


class DefenseUpdate(BaseModel):
    """Mise à jour d'une soutenance."""
    title: Optional[str] = None
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    location: Optional[str] = None
    jury_id: Optional[int] = None
    status: Optional[str] = None
    grade: Optional[str] = None
    feedback: Optional[str] = None


class DefenseResponse(BaseModel):
    """Réponse pour une soutenance."""
    id: int
    session_id: int
    apprenti_id: int
    jury_id: Optional[int] = None
    title: str
    description: Optional[str] = None
    start_time: datetime
    end_time: datetime
    location: Optional[str] = None
    status: str
    grade: Optional[str] = None
    feedback: Optional[str] = None
    apprenti_first_name: Optional[str] = None
    apprenti_last_name: Optional[str] = None
    apprenti_email: Optional[str] = None
    evaluations: List[DefenseEvaluationResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class DefenseSessionCreate(BaseModel):
    """Création d'une session de soutenance."""
    title: str
    description: Optional[str] = None
    promotion_id: int
    start_date: datetime
    end_date: datetime
    location: Optional[str] = None


class DefenseSessionUpdate(BaseModel):
    """Mise à jour d'une session de soutenance."""
    title: Optional[str] = None
    description: Optional[str] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    location: Optional[str] = None
    status: Optional[str] = None


class DefenseSessionResponse(BaseModel):
    """Réponse pour une session de soutenance."""
    id: int
    title: str
    description: Optional[str] = None
    promotion_id: int
    start_date: datetime
    end_date: datetime
    location: Optional[str] = None
    status: str
    juries: List[JuryResponse] = []
    defenses: List[DefenseResponse] = []
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
