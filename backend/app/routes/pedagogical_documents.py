"""Routes pour les documents pedagogiques."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status

from app.dependencies.auth import get_current_user
from app.db.sql_models import User
from app.schemas.pedagogical_document import (
    PedagogicalDocumentCreate,
    PedagogicalDocumentUpdate,
    PedagogicalDocumentResponse,
)
from app.services.pedagogical_document_service import PedagogicalDocumentService


router = APIRouter(prefix="/pedagogical-documents", tags=["pedagogical-documents"])


def get_service(request: Request) -> PedagogicalDocumentService:
    return request.app.state.pedagogical_document_service


@router.get("/", response_model=List[PedagogicalDocumentResponse])
async def list_pedagogical_documents(
    include_all: bool = Query(False),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    service: PedagogicalDocumentService = Depends(get_service),
):
    try:
        if include_all:
            return service.list_all(current_user, skip, limit)
        return service.list_published(skip, limit)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.get("/{doc_id}", response_model=PedagogicalDocumentResponse)
async def get_pedagogical_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    service: PedagogicalDocumentService = Depends(get_service),
):
    try:
        doc = service.get_document(doc_id, current_user)
        if not doc:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document introuvable")
        return doc
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.post("/", response_model=PedagogicalDocumentResponse, status_code=status.HTTP_201_CREATED)
async def create_pedagogical_document(
    payload: PedagogicalDocumentCreate,
    current_user: User = Depends(get_current_user),
    service: PedagogicalDocumentService = Depends(get_service),
):
    try:
        return service.create_document(payload, current_user)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.put("/{doc_id}", response_model=PedagogicalDocumentResponse)
async def update_pedagogical_document(
    doc_id: int,
    payload: PedagogicalDocumentUpdate,
    current_user: User = Depends(get_current_user),
    service: PedagogicalDocumentService = Depends(get_service),
):
    try:
        updated = service.update_document(doc_id, payload, current_user)
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document introuvable")
        return updated
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.delete("/{doc_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_pedagogical_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    service: PedagogicalDocumentService = Depends(get_service),
):
    try:
        deleted = service.delete_document(doc_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document introuvable")
        return None
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))
