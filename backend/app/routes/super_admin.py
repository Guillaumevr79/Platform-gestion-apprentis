"""
Routes d'administration pour le Super Admin.

Permet de gérer tous les établissements, archivages et assignations de coordinatrices.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from datetime import datetime

from app.dependencies.auth import get_current_user
from app.db.sql_models import User, UserRole, Etablissement, Deliverable
from app.schemas.etablissement import (
    EtablissementCreate,
    EtablissementUpdate,
    EtablissementResponse
)

router = APIRouter()


def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Vérifie que l'utilisateur est super admin"""
    if current_user.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Seul le super admin peut accéder à cette ressource"
        )
    return current_user


# ===========================
# Gestion des établissements
# ===========================

@router.get("/etablissements", response_model=List[EtablissementResponse])
async def list_all_etablissements(
    request: Request,
    include_archived: bool = False,
    current_user: User = Depends(require_super_admin)
):
    """Lister tous les établissements (avec ou sans archivés)"""
    db = request.app.state.db_session
    query = db.query(Etablissement)
    
    if not include_archived:
        query = query.filter(Etablissement.archived == False)
    
    etablissements = query.all()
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
        archived=False,
        created_at=datetime.utcnow()
    )

    db.add(etablissement)
    db.commit()
    db.refresh(etablissement)

    return EtablissementResponse.model_validate(etablissement)


@router.put("/etablissements/{etablissement_id}", response_model=EtablissementResponse)
async def update_etablissement(
    etablissement_id: int,
    etablissement_data: EtablissementUpdate,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Mettre à jour un établissement"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    # Mettre à jour les champs fournis
    update_data = etablissement_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(etablissement, field, value)

    etablissement.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(etablissement)

    return EtablissementResponse.model_validate(etablissement)


@router.post("/etablissements/{etablissement_id}/archive")
async def archive_etablissement(
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Archiver un établissement"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    etablissement.archived = True
    etablissement.updated_at = datetime.utcnow()
    db.commit()

    return {"message": "Établissement archivé avec succès", "id": etablissement_id}


@router.post("/etablissements/{etablissement_id}/unarchive")
async def unarchive_etablissement(
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Désarchiver un établissement"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    etablissement.archived = False
    etablissement.updated_at = datetime.utcnow()
    db.commit()

    return {"message": "Établissement désarchivé avec succès", "id": etablissement_id}


@router.delete("/etablissements/{etablissement_id}")
async def delete_etablissement(
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Supprimer définitivement un établissement"""
    db = request.app.state.db_session
    etablissement = db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()

    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )

    db.delete(etablissement)
    db.commit()

    return {"message": "Établissement supprimé définitivement", "id": etablissement_id}


# ===========================
# Gestion des coordinatrices
# ===========================

@router.get("/coordinatrices")
async def list_coordinatrices(
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Lister toutes les coordinatrices"""
    db = request.app.state.db_session
    coordinatrices = db.query(User).filter(
        User.role == UserRole.COORDINATRICE,
        User.is_active == True
    ).all()

    return [{
        "id": c.id,
        "email": c.email,
        "first_name": c.first_name,
        "last_name": c.last_name,
        "full_name": c.full_name,
        "etablissements_count": len(c.etablissements_assignes)
    } for c in coordinatrices]


@router.post("/coordinatrices/{coordinatrice_id}/assign-etablissement")
async def assign_etablissement_to_coordinatrice(
    coordinatrice_id: int,
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Assigner un établissement à une coordinatrice"""
    db = request.app.state.db_session
    
    coordinatrice = db.query(User).filter(
        User.id == coordinatrice_id,
        User.role == UserRole.COORDINATRICE
    ).first()
    
    if not coordinatrice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Coordinatrice introuvable"
        )
    
    etablissement = db.query(Etablissement).filter(
        Etablissement.id == etablissement_id
    ).first()
    
    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )
    
    # Vérifier si l'assignation existe déjà
    if etablissement in coordinatrice.etablissements_assignes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cet établissement est déjà assigné à cette coordinatrice"
        )
    
    coordinatrice.etablissements_assignes.append(etablissement)
    db.commit()
    
    return {
        "message": "Établissement assigné avec succès",
        "coordinatrice_id": coordinatrice_id,
        "etablissement_id": etablissement_id
    }


@router.delete("/coordinatrices/{coordinatrice_id}/unassign-etablissement/{etablissement_id}")
async def unassign_etablissement_from_coordinatrice(
    coordinatrice_id: int,
    etablissement_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Retirer un établissement d'une coordinatrice"""
    db = request.app.state.db_session
    
    coordinatrice = db.query(User).filter(
        User.id == coordinatrice_id,
        User.role == UserRole.COORDINATRICE
    ).first()
    
    if not coordinatrice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Coordinatrice introuvable"
        )
    
    etablissement = db.query(Etablissement).filter(
        Etablissement.id == etablissement_id
    ).first()
    
    if not etablissement:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Établissement introuvable"
        )
    
    # Vérifier si l'assignation existe
    if etablissement not in coordinatrice.etablissements_assignes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cet établissement n'est pas assigné à cette coordinatrice"
        )
    
    coordinatrice.etablissements_assignes.remove(etablissement)
    db.commit()
    
    return {
        "message": "Établissement retiré avec succès",
        "coordinatrice_id": coordinatrice_id,
        "etablissement_id": etablissement_id
    }


@router.get("/coordinatrices/{coordinatrice_id}/etablissements")
async def get_coordinatrice_etablissements(
    coordinatrice_id: int,
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Obtenir les établissements assignés à une coordinatrice"""
    db = request.app.state.db_session
    
    coordinatrice = db.query(User).filter(
        User.id == coordinatrice_id,
        User.role == UserRole.COORDINATRICE
    ).first()
    
    if not coordinatrice:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Coordinatrice introuvable"
        )
    
    return [EtablissementResponse.model_validate(e) for e in coordinatrice.etablissements_assignes]


# ===========================
# Gestion des livrables
# ===========================

@router.delete("/deliverables/submitted")
async def delete_submitted_deliverables(
    request: Request,
    current_user: User = Depends(require_super_admin)
):
    """Supprimer tous les livrables avec status 'submitted'"""
    db = request.app.state.db_session
    
    try:
        # Récupérer tous les livrables submitted
        deliverables = db.query(Deliverable).filter(Deliverable.status == 'submitted').all()
        count = len(deliverables)
        
        if count == 0:
            return {"message": "Aucun livrable 'submitted' trouvé."}
        
        # Supprimer les livrables
        for d in deliverables:
            db.delete(d)
        
        db.commit()
        return {
            "message": f"{count} livrables 'submitted' ont été supprimés avec succès.",
            "count": count
        }
        
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la suppression: {str(e)}"
        )
