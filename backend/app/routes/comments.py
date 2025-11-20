"""
Routes pour les commentaires (MA3).
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Request
from app.dependencies.auth import get_current_user
from app.schemas.comment import CommentCreate, CommentUpdate, CommentResponse
from app.services.comment_service import CommentService
from app.db.sql_models import User

router = APIRouter(prefix="/comments", tags=["comments"])


def get_comment_service(request: Request) -> CommentService:
    """Dependency pour obtenir le CommentService"""
    return request.app.state.comment_service


@router.post("/", status_code=status.HTTP_201_CREATED, response_model=CommentResponse)
async def create_comment(
    comment_data: CommentCreate,
    current_user: User = Depends(get_current_user),
    comment_service: CommentService = Depends(get_comment_service)
):
    """
    Créer un commentaire sur un journal ou un livrable (MA3).
    """
    try:
        comment = await comment_service.create_comment(comment_data, current_user)
        return comment
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/journal/{journal_id}", response_model=List[CommentResponse])
async def list_comments_by_journal(
    journal_id: int,
    current_user: User = Depends(get_current_user),
    comment_service: CommentService = Depends(get_comment_service)
):
    """
    Lister les commentaires d'un journal.
    """
    try:
        comments = await comment_service.list_comments_by_journal(journal_id, current_user)
        return comments
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/deliverable/{deliverable_id}", response_model=List[CommentResponse])
async def list_comments_by_deliverable(
    deliverable_id: int,
    current_user: User = Depends(get_current_user),
    comment_service: CommentService = Depends(get_comment_service)
):
    """
    Lister les commentaires d'un livrable.
    """
    try:
        comments = await comment_service.list_comments_by_deliverable(deliverable_id, current_user)
        return comments
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except ValueError as e:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.get("/{comment_id}", response_model=CommentResponse)
async def get_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    comment_service: CommentService = Depends(get_comment_service)
):
    """
    Récupérer un commentaire par ID.
    """
    try:
        comment = await comment_service.get_comment(comment_id, current_user)
        if not comment:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Commentaire introuvable")
        return comment
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.put("/{comment_id}", response_model=CommentResponse)
async def update_comment(
    comment_id: int,
    comment_data: CommentUpdate,
    current_user: User = Depends(get_current_user),
    comment_service: CommentService = Depends(get_comment_service)
):
    """
    Mettre à jour un commentaire.
    """
    try:
        comment = await comment_service.update_comment(comment_id, comment_data, current_user)
        if not comment:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Commentaire introuvable")
        return comment
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))


@router.delete("/{comment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_comment(
    comment_id: int,
    current_user: User = Depends(get_current_user),
    comment_service: CommentService = Depends(get_comment_service)
):
    """
    Supprimer un commentaire.
    """
    try:
        deleted = await comment_service.delete_comment(comment_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Commentaire introuvable")
        return None
    except PermissionError as e:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=str(e))
