"""
Schémas Pydantic pour le journal de formation (MA1).
"""
from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, computed_field


# ===== SCHEMAS POUR JOURNAL TEMPLATE =====

class JournalTemplateBase(BaseModel):
    """Base schema pour le template de journal"""
    title: str = Field(..., min_length=1, max_length=200)
    description: str = Field(..., min_length=1, max_length=2000)
    school_level: str = Field(..., description="Niveau scolaire (Ea1-Ea5)")
    deadline: datetime = Field(..., description="Date limite pour soumettre le journal")


class JournalTemplateCreate(JournalTemplateBase):
    """Schema pour créer un template de journal"""
    promotion_id: int
    etablissement_id: int


class JournalTemplateUpdate(BaseModel):
    """Schema pour mettre à jour un template de journal"""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = Field(None, min_length=1, max_length=2000)
    school_level: Optional[str] = None
    deadline: Optional[datetime] = None


class JournalTemplateResponse(JournalTemplateBase):
    """Schema de réponse pour un template de journal"""
    id: int
    promotion_id: int
    etablissement_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ===== SCHEMAS POUR PERIODE =====

class PeriodeBase(BaseModel):
    """Base schema pour une période de travail"""
    date_debut: datetime = Field(..., description="Date de début de la période")
    date_fin: datetime = Field(..., description="Date de fin de la période")
    description_missions: str = Field(..., min_length=1, max_length=2000, description="Description des missions effectuées")


class PeriodeCreate(PeriodeBase):
    """Schema pour créer une période"""
    pass


class PeriodeUpdate(BaseModel):
    """Schema pour mettre à jour une période"""
    date_debut: Optional[datetime] = None
    date_fin: Optional[datetime] = None
    description_missions: Optional[str] = Field(None, min_length=1, max_length=2000)


class PeriodeResponse(PeriodeBase):
    """Schema de réponse pour une période"""
    id: int
    journal_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ===== SCHEMAS POUR JOURNAL DE FORMATION =====

class JournalBase(BaseModel):
    """Base schema pour le journal de formation individuel"""
    date: datetime = Field(default_factory=datetime.utcnow)
    status: str = Field(default="draft", pattern="^(draft|submitted|validated)$")


class JournalCreate(JournalBase):
    """Schema pour créer un journal de formation"""
    template_id: int
    apprenti_id: int
    periodes: List[PeriodeCreate] = Field(default_factory=list, description="Liste des périodes (au moins 1)")


class JournalUpdate(BaseModel):
    """Schema pour mettre à jour un journal de formation"""
    date: Optional[datetime] = None
    status: Optional[str] = Field(None, pattern="^(draft|submitted|validated)$")
    periodes: Optional[List[PeriodeCreate]] = None


class JournalResponse(JournalBase):
    """Schema de réponse pour un journal de formation"""
    id: int
    template_id: int
    apprenti_id: int
    periodes: List[PeriodeResponse] = []
    created_at: datetime
    updated_at: datetime
    deadline: Optional[datetime] = None  # Sera rempli par le service depuis le template
    template_title: Optional[str] = None  # Titre du template
    template_description: Optional[str] = None  # Description du template

    # Champs calculés pour compatibilité frontend
    @computed_field
    @property
    def description(self) -> str:
        """Agrège les descriptions de toutes les périodes"""
        if not self.periodes:
            return ""
        return "\n\n".join([
            f"Période du {p.date_debut.strftime('%d/%m/%Y')} au {p.date_fin.strftime('%d/%m/%Y')}:\n{p.description_missions}"
            for p in self.periodes
        ])

    @computed_field
    @property
    def hours(self) -> int:
        """Retourne 0 car les heures ne sont plus utilisées (système de périodes)"""
        return 0

    class Config:
        from_attributes = True


class JournalWithComments(JournalResponse):
    """Schema avec commentaires inclus"""
    comments: List['CommentResponse'] = []

    class Config:
        from_attributes = True


# Import pour éviter les références circulaires
from app.schemas.comment import CommentResponse
JournalWithComments.model_rebuild()
