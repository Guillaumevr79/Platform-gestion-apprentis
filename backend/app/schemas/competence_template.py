"""
Schémas Pydantic pour les templates de compétences.
"""
from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field


class CompetenceTemplateBase(BaseModel):
    """Base pour template de compétence"""
    name: str = Field(..., min_length=1, max_length=500, description="Nom de la compétence")
    category: str = Field(..., min_length=1, max_length=255, description="Catégorie")
    description: Optional[str] = Field(None, max_length=2000, description="Description")
    display_order: int = Field(0, ge=0, description="Ordre d'affichage")
    semester: Optional[str] = Field(None, max_length=10, description="Semestre (S1, S2, etc.)")
    is_active: bool = Field(True, description="Template actif")


class CompetenceTemplateCreate(CompetenceTemplateBase):
    """Création d'un template de compétence"""
    pass


class CompetenceTemplateUpdate(BaseModel):
    """Mise à jour d'un template de compétence"""
    name: Optional[str] = Field(None, min_length=1, max_length=500)
    category: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = Field(None, max_length=2000)
    display_order: Optional[int] = Field(None, ge=0)
    semester: Optional[str] = Field(None, max_length=10)
    is_active: Optional[bool] = None


class CompetenceTemplateResponse(CompetenceTemplateBase):
    """Réponse avec template de compétence"""
    id: int
    created_by: Optional[int] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# Catégories prédéfinies suggérées
COMPETENCE_CATEGORIES = [
    "Gestion de projet",
    "Technique",
    "Communication",
    "Analyse",
    "Travail d'équipe",
    "Autonomie",
    "Qualité"
]
