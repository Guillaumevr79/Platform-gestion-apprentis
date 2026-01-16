"""
Routes d'administration pour les coordinatrices.

Permet de gérer les établissements, promotions et journaux.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from datetime import datetime, timedelta

from app.dependencies.auth import get_current_user
from app.db.sql_models import User, UserRole, Etablissement, Promotion, JournalTemplate, JournalDeFormation, DeliverableTemplate, Deliverable
from app.schemas.etablissement import EtablissementCreate, EtablissementUpdate, EtablissementResponse
from app.schemas.promotion import PromotionCreate, PromotionUpdate, PromotionResponse
from app.schemas.journal import (
    JournalTemplateCreate,
    JournalTemplateUpdate,
    JournalTemplateResponse
)
from app.schemas.deliverable import (
    DeliverableTemplateCreate,
    DeliverableTemplateUpdate,
    DeliverableTemplateResponse
)
from app.schemas.user import UserResponse, UserUpdate
from app.core.security import get_password_hash

router = APIRouter()


def require_coordinator(current_user: User = Depends(get_current_user)) -> User:
    """Vérifie que l'utilisateur est coordinatrice"""
    # Accès direct à l'attribut sans lazy loading
    role_value = current_user.role
    if role_value != UserRole.COORDINATRICE and role_value != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seules les coordinatrices peuvent accéder à cette ressource"
        )
    return current_user


def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Vérifie que l'utilisateur est super_admin"""
    role_value = current_user.role
    if role_value != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seul le super administrateur peut effectuer cette action"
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
    current_user: User = Depends(require_super_admin)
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
    current_user: User = Depends(require_super_admin)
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

    # Vérifier que l'établissement existe
    etablissement = db.query(Etablissement).filter(
        Etablissement.id == template_data.etablissement_id
    ).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    # Créer le template
    template = JournalTemplate(
        promotion_id=template_data.promotion_id,
        etablissement_id=template_data.etablissement_id,
        title=template_data.title,
        description=template_data.description,
        school_level=template_data.school_level,
        deadline=template_data.deadline,
        created_at=datetime.utcnow()
    )

    db.add(template)
    db.commit()
    db.refresh(template)

    # Créer un journal en brouillon pour chaque apprenti de la promotion
    from app.db.sql_models import User as UserModel
    apprentis = db.query(UserModel).filter(
        UserModel.role == UserRole.APPRENTI,
        UserModel.promotion_id == template.promotion_id
    ).all()

    created = 0
    from app.db.sql_models import JournalDeFormation as JournalModel
    for apprenti in apprentis:
        # Eviter de créer un doublon si un journal existe déjà pour ce template et cet apprenti
        existing = db.query(JournalModel).filter(
            JournalModel.template_id == template.id,
            JournalModel.apprenti_id == apprenti.id
        ).first()
        if existing:
            continue

        journal = JournalModel(
            template_id=template.id,
            apprenti_id=apprenti.id,
            date=datetime.utcnow(),
            status='draft',
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(journal)
        created += 1

    if created:
        db.commit()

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


# ===========================
# Gestion des templates de livrables
# ===========================

@router.get("/deliverable-templates", response_model=List[DeliverableTemplateResponse])
async def list_deliverable_templates(
    request: Request,
    promotion_id: int = None,
    current_user: User = Depends(get_current_user)
):
    """Lister tous les templates de livrables ou filtrer par promotion"""
    db = request.app.state.db_session
    
    query = db.query(DeliverableTemplate)
    if promotion_id:
        query = query.filter(DeliverableTemplate.promotion_id == promotion_id)
    
    templates = query.all()
    return [DeliverableTemplateResponse.model_validate(t) for t in templates]


@router.post("/deliverable-templates", response_model=DeliverableTemplateResponse, status_code=status.HTTP_201_CREATED)
async def create_deliverable_template(
    template_data: DeliverableTemplateCreate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """
    Créer un template de livrable pour une promotion.
    
    Permet à la coordinatrice de créer un template que tous les apprentis
    de la promotion pourront utiliser pour créer leurs livrables individuels.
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
    
    # Vérifier que l'établissement existe
    etablissement = db.query(Etablissement).filter(
        Etablissement.id == template_data.etablissement_id
    ).first()
    
    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )
    
    # Créer le template
    template = DeliverableTemplate(
        promotion_id=template_data.promotion_id,
        etablissement_id=template_data.etablissement_id,
        title=template_data.title,
        description=template_data.description,
        school_level=template_data.school_level,
        deadline=template_data.deadline,
        created_at=datetime.utcnow()
    )
    
    db.add(template)
    db.commit()
    db.refresh(template)
    
    # Créer un livrable en brouillon pour chaque apprenti de la promotion
    from app.db.sql_models import User as UserModel
    apprentis = db.query(UserModel).filter(
        UserModel.role == UserRole.APPRENTI,
        UserModel.promotion_id == template.promotion_id
    ).all()
    
    created = 0
    for apprenti in apprentis:
        # Éviter de créer un doublon si un livrable existe déjà pour ce template et cet apprenti
        existing = db.query(Deliverable).filter(
            Deliverable.template_id == template.id,
            Deliverable.apprenti_id == apprenti.id
        ).first()
        if existing:
            continue
        
        deliverable = Deliverable(
            template_id=template.id,
            apprenti_id=apprenti.id,
            title=template.title,
            description=template.description,
            status='draft',
            submitted_date=datetime.utcnow(),
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        db.add(deliverable)
        created += 1
    
    if created:
        db.commit()
    
    return DeliverableTemplateResponse.model_validate(template)


@router.get("/deliverable-templates/{template_id}", response_model=DeliverableTemplateResponse)
async def get_deliverable_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(get_current_user)
):
    """Récupérer un template de livrable par ID"""
    db = request.app.state.db_session
    template = db.query(DeliverableTemplate).filter(DeliverableTemplate.id == template_id).first()
    
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template de livrable introuvable"
        )
    
    # TODO: Vérifier les permissions (appartenance à l'établissement)
    
    return DeliverableTemplateResponse.model_validate(template)


@router.put("/deliverable-templates/{template_id}", response_model=DeliverableTemplateResponse)
async def update_deliverable_template(
    template_id: int,
    template_data: DeliverableTemplateUpdate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Mettre à jour un template de livrable"""
    db = request.app.state.db_session
    template = db.query(DeliverableTemplate).filter(DeliverableTemplate.id == template_id).first()
    
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template de livrable introuvable"
        )
    
    # Mettre à jour les champs fournis
    if template_data.title is not None:
        template.title = template_data.title
    if template_data.description is not None:
        template.description = template_data.description
    if template_data.school_level is not None:
        template.school_level = template_data.school_level
    if template_data.deadline is not None:
        template.deadline = template_data.deadline
    
    template.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(template)
    
    return DeliverableTemplateResponse.model_validate(template)


@router.delete("/deliverable-templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_deliverable_template(
    template_id: int,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Supprimer un template de livrable"""
    db = request.app.state.db_session
    template = db.query(DeliverableTemplate).filter(DeliverableTemplate.id == template_id).first()
    
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template de livrable introuvable"
        )
    
    db.delete(template)
    db.commit()


# ===========================
# Gestion des utilisateurs
# ===========================

@router.get("/users", response_model=List[UserResponse])
async def list_users(
    request: Request,
    role: str = None,
    current_user: User = Depends(require_coordinator)
):
    """Lister tous les utilisateurs de l'établissement de la coordinatrice, avec filtrage optionnel par rôle"""
    db = request.app.state.db_session
    
    # Si c'est une coordinatrice, afficher les utilisateurs de son établissement
    if current_user.role == UserRole.COORDINATRICE:
        query = db.query(User).filter(User.etablissement_id == current_user.etablissement_id)
    # Si c'est un super_admin, afficher tous les utilisateurs
    elif current_user.role == UserRole.SUPER_ADMIN:
        query = db.query(User)
    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès refusé"
        )
    
    # Appliquer le filtre par rôle si fourni
    if role:
        query = query.filter(User.role == role)
    
    users = query.all()
    return [UserResponse.from_orm(user) for user in users]


@router.get("/users/{user_id}", response_model=UserResponse)
async def get_user(
    user_id: int,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Récupérer les détails d'un utilisateur"""
    db = request.app.state.db_session
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable"
        )
    
    # Vérifier les permissions
    if current_user.role == UserRole.COORDINATRICE and user.etablissement_id != current_user.etablissement_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez consulter que les utilisateurs de votre établissement"
        )
    
    return UserResponse.from_orm(user)


@router.put("/users/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: int,
    user_data: UserUpdate,
    request: Request,
    current_user: User = Depends(require_coordinator)
):
    """Mettre à jour les détails d'un utilisateur"""
    db = request.app.state.db_session
    user = db.query(User).filter(User.id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Utilisateur introuvable"
        )
    
    # Vérifier les permissions
    if current_user.role == UserRole.COORDINATRICE and user.etablissement_id != current_user.etablissement_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Vous ne pouvez modifier que les utilisateurs de votre établissement"
        )
    
    # Mise à jour des champs
    if user_data.first_name is not None:
        user.first_name = user_data.first_name
    if user_data.last_name is not None:
        user.last_name = user_data.last_name
    if user_data.phone is not None:
        user.phone = user_data.phone
    if user_data.is_active is not None:
        user.is_active = user_data.is_active

    # Allow updating etablissement_id and promotion_id (with validation)
    if getattr(user_data, 'etablissement_id', None) is not None:
        etab = db.query(Etablissement).filter(Etablissement.id == user_data.etablissement_id).first()
        if not etab:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Établissement introuvable")
        if current_user.role == UserRole.COORDINATRICE and etab.id != current_user.etablissement_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Vous ne pouvez affecter des utilisateurs qu'à votre établissement")
        user.etablissement_id = user_data.etablissement_id

    if getattr(user_data, 'promotion_id', None) is not None:
        promo = db.query(Promotion).filter(Promotion.id == user_data.promotion_id).first()
        if not promo:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Promotion introuvable")
        # If an etablissement_id was provided, verify the promotion belongs to it
        if user.etablissement_id and promo.etablissement_id != user.etablissement_id:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="La promotion n'appartient pas à l'établissement sélectionné")
        # If etablissement not set but promo provides one, set user's etablissement to promotion's
        if not user.etablissement_id:
            if current_user.role == UserRole.COORDINATRICE and promo.etablissement_id != current_user.etablissement_id:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Vous ne pouvez affecter des utilisateurs à une promotion hors de votre établissement")
            user.etablissement_id = promo.etablissement_id
        user.promotion_id = user_data.promotion_id
    
    user.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(user)
    
    return UserResponse.from_orm(user)


# ============================================================================
# SUPER ADMIN - ÉTABLISSEMENT ET COORDINATRICE
# ============================================================================

@router.post("/coordinatrices", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
async def create_coordinatrice(
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """
    Créer une nouvelle coordinatrice et l'assigner à un établissement.
    Super Admin uniquement.
    """
    db = request.app.state.db_session
    
    # Récupérer le body JSON
    body = await request.json()
    email = body.get('email')
    first_name = body.get('first_name')
    last_name = body.get('last_name')
    etablissement_id = body.get('etablissement_id')

    # Vérifier que l'email n'existe pas déjà
    existing = db.query(User).filter(User.email == email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"L'email {email} existe déjà"
        )

    # Vérifier que l'établissement existe (si fourni)
    if etablissement_id:
        etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()
        if not etablissement:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Établissement non trouvé"
            )

    # Créer la coordinatrice
    coordinatrice = User(
        email=email,
        first_name=first_name,
        last_name=last_name,
        full_name=f"{first_name} {last_name}" if first_name and last_name else email,
        hashed_password=get_password_hash("TempPassword123!"),
        role=UserRole.COORDINATRICE,
        is_temp_password=True,  # Force le changement au premier login
        is_active=True,
        etablissement_id=etablissement_id,  # Peut être None
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )

    db.add(coordinatrice)
    db.commit()
    db.refresh(coordinatrice)

    return UserResponse.from_orm(coordinatrice)


@router.put("/coordinatrices/{coordinatrice_id}/etablissement", response_model=UserResponse)
async def assign_coordinatrice_to_etablissement(
    coordinatrice_id: int,
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """
    Assigner une coordinatrice à un établissement.
    Super Admin uniquement.
    """
    db = request.app.state.db_session

    # Vérifier que la coordinatrice existe
    coordinatrice = db.query(User).filter(User.id == coordinatrice_id).first()
    if not coordinatrice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Coordinatrice non trouvée"
        )

    # Vérifier que c'est bien une coordinatrice
    if coordinatrice.role != UserRole.COORDINATRICE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cet utilisateur n'est pas une coordinatrice"
        )

    # Vérifier que l'établissement existe
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()
    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement non trouvé"
        )

    # Assigner l'établissement
    coordinatrice.etablissement_id = etablissement_id
    coordinatrice.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(coordinatrice)

    return UserResponse.from_orm(coordinatrice)

