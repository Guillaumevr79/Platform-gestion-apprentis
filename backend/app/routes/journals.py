"""
Routes pour les journaux de formation (MA1).
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status, Request
from app.dependencies.auth import get_current_user
from app.schemas.journal import JournalCreate, JournalUpdate, JournalResponse
from app.services.journal_service import JournalService
from app.db.sql_models import User

router = APIRouter(prefix="/journals", tags=["journals"])


def get_journal_service(request: Request) -> JournalService:
    """Dependency pour obtenir le JournalService"""
    return request.app.state.journal_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=JournalResponse)
async def create_journal(
    journal_data: JournalCreate,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Créer une entrée de journal de formation.
    Un apprenti ne peut créer que son propre journal.
    """
    try:
        journal = await journal_service.create_journal(journal_data, current_user)
        return journal
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/my-journals", response_model=List[JournalResponse])
async def list_my_journals(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Lister mes journaux (apprenti), les journaux de mes apprentis (MA), ou tous les journaux (coordinatrice).
    """
    try:
        journals = await journal_service.list_my_apprentis_journals(
            current_user, skip, limit
        )
        return journals
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/apprenti/{apprenti_id}", response_model=List[JournalResponse])
async def list_journals_by_apprenti(
    apprenti_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Lister les journaux d'un apprenti spécifique (MA1).
    """
    try:
        journals = await journal_service.list_journals_by_apprenti(
            apprenti_id, current_user, skip, limit
        )
        return journals
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{journal_id}", response_model=JournalResponse)
async def get_journal(
    journal_id: int,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Récupérer un journal par ID.
    """
    try:
        journal = await journal_service.get_journal(journal_id, current_user)
        if not journal:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal introuvable")
        return journal
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{journal_id}", response_model=JournalResponse)
async def update_journal(
    journal_id: int,
    journal_data: JournalUpdate,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Mettre à jour un journal.
    """
    try:
        journal = await journal_service.update_journal(journal_id, journal_data, current_user)
        if not journal:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal introuvable")
        return journal
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{journal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_journal(
    journal_id: int,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Supprimer un journal.
    """
    try:
        deleted = await journal_service.delete_journal(journal_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))

@router.post("/{journal_id}/submit", response_model=JournalResponse)
async def submit_journal(
    journal_id: int,
    current_user: User = Depends(get_current_user),
    journal_service: JournalService = Depends(get_journal_service)
):
    """
    Soumettre un journal (change le statut de draft à submitted).
    """
    try:
        # Récupérer le journal
        journal = journal_service.journal_repository.get_by_id(journal_id)
        if not journal:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Journal introuvable")
        
        # Vérifier les permissions
        if journal.apprenti_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Vous pouvez seulement soumettre vos propres journaux")
        
        # Mettre à jour le statut
        journal.status = 'submitted'
        journal_service.journal_repository.db.commit()
        
        return journal_service._enrich_journal_with_template(journal)
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))