"""
Routes d'administration pour les coordinatrices.

Permet de gérer les établissements, promotions et journaux.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from datetime import datetime, timedelta

from app.dependencies.auth import get_current_user
from app.db.sql_models import User, UserRole, Etablissement, Promotion, JournalTemplate
from app.schemas.etablissement import EtablissementCreate, EtablissementUpdate, EtablissementResponse
from app.schemas.promotion import PromotionCreate, PromotionUpdate, PromotionResponse
from app.schemas.journal import (
    JournalTemplateCreate,
    JournalTemplateUpdate,
    JournalTemplateResponse
)

router = APIRouter()


def require_coordinator(current_user: User = Depends(get_current_user)) -> User:
    """Vérifie que l'utilisateur est coordinatrice"""
    if current_user.role != UserRole.COORDINATRICE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seules les coordinatrices peuvent accéder à cette ressource"
        )
    return current_user


# ===========================
# Gestion des établissements
# ===========================

@router.get("/etablissements", response_model=List[EtablissementResponse])
async def list_etablissements(
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Lister tous les établissements"""
    db = request.app.state.db_session
    etablissements = db.query(Etablissement).all()
    return [EtablissementResponse.model_validate(e) for e in etablissements]


@router.post("/etablissements", response_model=EtablissementResponse, status_code=status.HTTP_201_CREATED)
async def create_etablissement(
    etablissement_data: EtablissementCreate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Créer un nouvel établissement"""
    db = request.app.state.db_session

    etablissement = Etablissement(
        name=etablissement_data.name,
        address=etablissement_data.address,
        city=etablissement_data.city,
        postal_code=etablissement_data.postal_code,
        phone=etablissement_data.phone,
        email=etablissement_data.email,
        created_at=datetime.utcnow()
    )

    db.add(etablissement)
    db.commit()
    db.refresh(etablissement)

    return EtablissementResponse.model_validate(etablissement)


@router.get("/etablissements/{etablissement_id}", response_model=EtablissementResponse)
async def get_etablissement(
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Récupérer un établissement par ID"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    return EtablissementResponse.model_validate(etablissement)


@router.put("/etablissements/{etablissement_id}", response_model=EtablissementResponse)
async def update_etablissement(
    etablissement_id: int,
    etablissement_data: EtablissementUpdate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Mettre à jour un établissement"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    # Mise à jour des champs
    if etablissement_data.name is not None:
        etablissement.name = etablissement_data.name
    if etablissement_data.address is not None:
        etablissement.address = etablissement_data.address
    if etablissement_data.city is not None:
        etablissement.city = etablissement_data.city
    if etablissement_data.postal_code is not None:
        etablissement.postal_code = etablissement_data.postal_code
    if etablissement_data.phone is not None:
        etablissement.phone = etablissement_data.phone
    if etablissement_data.email is not None:
        etablissement.email = etablissement_data.email

    etablissement.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(etablissement)

    return EtablissementResponse.model_validate(etablissement)


@router.delete("/etablissements/{etablissement_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_etablissement(
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Supprimer un établissement"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    db.delete(etablissement)
    db.commit()


# ===========================
# Gestion des promotions
# ===========================

@router.get("/promotions", response_model=List[PromotionResponse])
async def list_promotions(
    request: Request,
    etablissement_id: int = None,
    current_user: User = Depends(get_current_user)
):
    """Lister toutes les promotions (filtrables par établissement)"""
    db = request.app.state.db_session

    query = db.query(Promotion)
    if etablissement_id:
        query = query.filter(Promotion.etablissement_id == etablissement_id)

    promotions = query.all()
    return [PromotionResponse.model_validate(p) for p in promotions]


@router.post("/promotions", response_model=PromotionResponse, status_code=status.HTTP_201_CREATED)
async def create_promotion(
    promotion_data: PromotionCreate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Créer une nouvelle promotion"""
    db = request.app.state.db_session

    # Vérifier que l'établissement existe
    etablissement = db.query(Etablissement).filter(
        Etablissement.id == promotion_data.etablissement_id
    ).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    promotion = Promotion(
        name=promotion_data.name,
        year=promotion_data.year,
        description=promotion_data.description,
        etablissement_id=promotion_data.etablissement_id,
        created_at=datetime.utcnow()
    )

    db.add(promotion)
    db.commit()
    db.refresh(promotion)

    return PromotionResponse.model_validate(promotion)


@router.get("/promotions/{promotion_id}", response_model=PromotionResponse)
async def get_promotion(
    promotion_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """Récupérer une promotion par ID"""
    db = request.app.state.db_session
    promotion = db.query(Promotion).filter(Promotion.id == promotion_id).first()

    if not promotion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion introuvable"
        )

    return PromotionResponse.model_validate(promotion)


@router.put("/promotions/{promotion_id}", response_model=PromotionResponse)
async def update_promotion(
    promotion_id: int,
    promotion_data: PromotionUpdate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Mettre à jour une promotion"""
    db = request.app.state.db_session
    promotion = db.query(Promotion).filter(Promotion.id == promotion_id).first()

    if not promotion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion introuvable"
        )

    # Mise à jour des champs
    if promotion_data.name is not None:
        promotion.name = promotion_data.name
    if promotion_data.year is not None:
        promotion.year = promotion_data.year
    if promotion_data.description is not None:
        promotion.description = promotion_data.description
    if promotion_data.etablissement_id is not None:
        # Vérifier que l'établissement existe
        etablissement = db.query(Etablissement).filter(
            Etablissement.id == promotion_data.etablissement_id
        ).first()
        if not etablissement:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Établissement introuvable"
            )
        promotion.etablissement_id = promotion_data.etablissement_id

    promotion.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(promotion)

    return PromotionResponse.model_validate(promotion)


@router.delete("/promotions/{promotion_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_promotion(
    promotion_id: int,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Supprimer une promotion"""
    db = request.app.state.db_session
    promotion = db.query(Promotion).filter(Promotion.id == promotion_id).first()

    if not promotion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion introuvable"
        )

    db.delete(promotion)
    db.commit()


# ===========================
# Gestion des templates de journaux
# ===========================

@router.get("/journal-templates", response_model=List[JournalTemplateResponse])
async def list_journal_templates(
    request: Request,
    promotion_id: int = None,
    current_user: User = Depends(get_current_user)
):
    """Lister tous les templates de journaux, optionnellement filtré par promotion"""
    db = request.app.state.db_session

    query = db.query(JournalTemplate)
    if promotion_id:
        query = query.filter(JournalTemplate.promotion_id == promotion_id)

    templates = query.all()
    return [JournalTemplateResponse.model_validate(t) for t in templates]


@router.post("/journal-templates", response_model=JournalTemplateResponse, status_code=status.HTTP_201_CREATED)
async def create_journal_template(
    template_data: JournalTemplateCreate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """
    Créer un template de journal de formation pour une promotion.

    Permet à la coordinatrice de créer un template que tous les apprentis
    de la promotion pourront utiliser pour créer leurs journaux individuels.
    """
    db = request.app.state.db_session

    # Vérifier que la promotion existe
    promotion = db.query(Promotion).filter(
        Promotion.id == template_data.promotion_id
    ).first()

    if not promotion:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Promotion introuvable"
        )

    # Créer le template
    template = JournalTemplate(
        promotion_id=template_data.promotion_id,
        title=template_data.title,
        description=template_data.description,
        deadline=template_data.deadline,
        expected_hours=template_data.expected_hours,
        created_at=datetime.utcnow()
    )

    db.add(template)
    db.commit()
    db.refresh(template)

    return JournalTemplateResponse.model_validate(template)


@router.get("/journal-templates/{template_id}", response_model=JournalTemplateResponse)
async def get_journal_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """Récupérer un template de journal par ID"""
    db = request.app.state.db_session
    template = db.query(JournalTemplate).filter(JournalTemplate.id == template_id).first()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template de journal introuvable"
        )

    return JournalTemplateResponse.model_validate(template)


@router.put("/journal-templates/{template_id}", response_model=JournalTemplateResponse)
async def update_journal_template(
    template_id: int,
    template_data: JournalTemplateUpdate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Mettre à jour un template de journal"""
    db = request.app.state.db_session
    template = db.query(JournalTemplate).filter(JournalTemplate.id == template_id).first()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template de journal introuvable"
        )

    # Mise à jour des champs
    if template_data.title is not None:
        template.title = template_data.title
    if template_data.description is not None:
        template.description = template_data.description
    if template_data.deadline is not None:
        template.deadline = template_data.deadline
    if template_data.expected_hours is not None:
        template.expected_hours = template_data.expected_hours

    template.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(template)

    return JournalTemplateResponse.model_validate(template)


@router.delete("/journal-templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Supprimer un template de journal"""
    db = request.app.state.db_session
    template = db.query(JournalTemplate).filter(JournalTemplate.id == template_id).first()

    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template de journal introuvable"
        )

    db.delete(template)
    db.commit()


