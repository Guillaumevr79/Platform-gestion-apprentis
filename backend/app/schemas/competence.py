"""
Schémas Pydantic pour la grille de compétences (MA4).
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CompetenceBase(BaseModel):
    """Base schema pour une compétence"""
    competence_name: str = Field(..., min_length=1, max_length=500)
    competence_category: Optional[str] = Field(None, max_length=255)
    level: int = Field(..., ge=1, le=10)
    max_level: int = Field(default=5, ge=1, le=10)
    comments: Optional[str] = Field(None, max_length=2000)


class CompetenceCreate(CompetenceBase):
    """Schema pour créer une évaluation de compétence"""
    apprenti_id: int


class CompetenceUpdate(BaseModel):
    """Schema pour mettre à jour une évaluation"""
    level: int = Field(..., ge=1, le=10)
    comments: Optional[str] = Field(None, max_length=2000)


class CompetenceResponse(CompetenceBase):
    """Schema de réponse pour une compétence"""
    id: int
    apprenti_id: int
    evaluator_id: Optional[int] = None
    evaluation_date: datetime
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CompetenceGridSummary(BaseModel):
    """Résumé de la grille de compétences d'un apprenti"""
    apprenti_id: int
    total_competences: int
    average_level: float
    competences: list[CompetenceResponse]

    class Config:
        from_attributes = True
