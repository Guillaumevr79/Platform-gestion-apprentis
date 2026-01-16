"""
Schémas Pydantic pour les évaluations de compétences.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class EvaluatorInfo(BaseModel):
    """Informations simplifiées sur l'évaluateur"""
    id: int
    first_name: str
    last_name: str
    role: str
    
    class Config:
        from_attributes = True


class CompetenceEvaluationBase(BaseModel):
    """Base pour évaluation de compétence"""
    competence_template_id: int = Field(..., gt=0, description="ID du template de compétence")
    apprenti_id: int = Field(..., gt=0, description="ID de l'apprenti")
    rating: int = Field(..., ge=1, le=5, description="Note de 1 à 5 étoiles")
    semester: str = Field(..., min_length=2, max_length=10, description="Semestre (S1, S2, etc.)")
    comments: Optional[str] = Field(None, max_length=2000, description="Commentaires")


class CompetenceEvaluationCreate(CompetenceEvaluationBase):
    """Création d'une évaluation de compétence"""
    pass


class CompetenceEvaluationUpdate(BaseModel):
    """Mise à jour d'une évaluation de compétence"""
    rating: Optional[int] = Field(None, ge=1, le=5)
    semester: Optional[str] = Field(None, min_length=2, max_length=10)
    comments: Optional[str] = Field(None, max_length=2000)


class CompetenceEvaluationResponse(CompetenceEvaluationBase):
    """Réponse avec évaluation de compétence"""
    id: int
    evaluator_id: Optional[int] = None
    evaluator: Optional[EvaluatorInfo] = None
    evaluation_date: datetime
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CompetenceEvaluationWithTemplate(CompetenceEvaluationResponse):
    """Évaluation avec informations du template"""
    template_name: str
    template_category: str
    template_description: Optional[str] = None


class CompetenceGridRow(BaseModel):
    """Ligne de la grille de compétences (template + évaluations)"""
    template_id: int
    template_name: str
    template_category: str
    template_description: Optional[str] = None
    display_order: int
    evaluations: list[CompetenceEvaluationResponse] = []


class CompetenceGridResponse(BaseModel):
    """Grille complète de compétences pour un apprenti"""
    apprenti_id: int
    semester: Optional[str] = None
    rows: list[CompetenceGridRow]
    total_competences: int
    evaluated_count: int
    average_rating: Optional[float] = None
