"""Service pour les documents pedagogiques partages."""
from datetime import datetime
from typing import List, Optional

from app.db.sql_models import User, UserRole
from app.repositories.sql_repositories import PedagogicalDocumentRepository
from app.schemas.pedagogical_document import (
    PedagogicalDocumentCreate,
    PedagogicalDocumentUpdate,
    PedagogicalDocumentResponse,
)


class PedagogicalDocumentService:
    """Gestion des documents pedagogiques visibles par tous."""

    def __init__(self, repo: PedagogicalDocumentRepository):
        self.repo = repo

    def _require_coordinatrice(self, current_user: User) -> None:
        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut gerer les documents pedagogiques")

    def list_published(self, skip: int = 0, limit: int = 100) -> List[PedagogicalDocumentResponse]:
        docs = self.repo.list_published(skip, limit)
        return [PedagogicalDocumentResponse.model_validate(d) for d in docs]

    def list_all(self, current_user: User, skip: int = 0, limit: int = 100) -> List[PedagogicalDocumentResponse]:
        self._require_coordinatrice(current_user)
        docs = self.repo.list_all(skip, limit)
        return [PedagogicalDocumentResponse.model_validate(d) for d in docs]

    def get_document(self, doc_id: int, current_user: User) -> Optional[PedagogicalDocumentResponse]:
        doc = self.repo.get_by_id(doc_id)
        if not doc:
            return None
        if not doc.is_published and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Acces refuse a ce document")
        return PedagogicalDocumentResponse.model_validate(doc)

    def create_document(self, data: PedagogicalDocumentCreate, current_user: User) -> PedagogicalDocumentResponse:
        self._require_coordinatrice(current_user)
        published_at = datetime.utcnow() if data.is_published else None
        doc = self.repo.create(
            title=data.title,
            description=data.description,
            file_url=data.file_url,
            file_name=data.file_name,
            file_type=data.file_type,
            publish_comment=data.publish_comment,
            is_published=data.is_published,
            created_by=current_user.id,
            published_at=published_at,
        )
        return PedagogicalDocumentResponse.model_validate(doc)

    def update_document(self, doc_id: int, data: PedagogicalDocumentUpdate, current_user: User) -> Optional[PedagogicalDocumentResponse]:
        self._require_coordinatrice(current_user)
        existing = self.repo.get_by_id(doc_id)
        if not existing:
            return None

        is_published = data.is_published
        published_at = existing.published_at
        if is_published is True and not existing.published_at:
            published_at = datetime.utcnow()

        updated = self.repo.update(
            doc_id,
            title=data.title,
            description=data.description,
            file_url=data.file_url,
            file_name=data.file_name,
            file_type=data.file_type,
            publish_comment=data.publish_comment,
            is_published=is_published,
            published_at=published_at if is_published is True else existing.published_at,
        )
        return PedagogicalDocumentResponse.model_validate(updated) if updated else None

    def delete_document(self, doc_id: int, current_user: User) -> bool:
        self._require_coordinatrice(current_user)
        return self.repo.delete(doc_id)
