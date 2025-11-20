"""
Service métier pour les templates de compétences.
Phase 2: Gestion des templates par la coordinatrice
"""
from typing import List, Optional
from app.repositories.sql_repositories import CompetenceTemplateRepository, UserRepository
from app.schemas.competence_template import (
    CompetenceTemplateCreate,
    CompetenceTemplateUpdate,
    CompetenceTemplateResponse,
    COMPETENCE_CATEGORIES
)
from app.db.sql_models import User, UserRole

ADMIN_ROLES = {UserRole.ADMIN, UserRole.COORDINATRICE}


class CompetenceTemplateService:
    """Service pour gérer les templates de compétences"""

    def __init__(
        self,
        template_repository: CompetenceTemplateRepository,
        user_repository: UserRepository
    ):
        self.template_repository = template_repository
        self.user_repository = user_repository

    async def create_template(
        self,
        template_data: CompetenceTemplateCreate,
        current_user: User
    ) -> CompetenceTemplateResponse:
        """
        Créer un template de compétence.
        Seule la coordinatrice peut créer des templates.
        """
        # Vérification: admin/coordinatrice peuvent créer
        if current_user.role not in ADMIN_ROLES:
            raise PermissionError("Seuls l'admin ou la coordinatrice peuvent créer des templates de compétences")
        
        # Créer le template
        template = self.template_repository.create(
            name=template_data.name,
            category=template_data.category,
            description=template_data.description,
            display_order=template_data.display_order,
            semester=template_data.semester,
            is_active=template_data.is_active,
            created_by=current_user.id
        )
        
        return CompetenceTemplateResponse.model_validate(template)

    async def get_template(
        self,
        template_id: int,
        current_user: User
    ) -> Optional[CompetenceTemplateResponse]:
        """Récupérer un template par ID"""
        template = self.template_repository.get_by_id(template_id)
        if not template:
            return None
        
        return CompetenceTemplateResponse.model_validate(template)

    async def list_templates(
        self,
        current_user: User,
        active_only: bool = True,
        skip: int = 0,
        limit: int = 100
    ) -> List[CompetenceTemplateResponse]:
        """
        Lister tous les templates.
        Tous les utilisateurs peuvent voir les templates actifs.
        """
        templates = self.template_repository.list_all(active_only=active_only, skip=skip, limit=limit)
        return [CompetenceTemplateResponse.model_validate(t) for t in templates]

    async def list_by_category(
        self,
        category: str,
        current_user: User,
        active_only: bool = True
    ) -> List[CompetenceTemplateResponse]:
        """Lister les templates par catégorie"""
        templates = self.template_repository.list_by_category(category, active_only=active_only)
        return [CompetenceTemplateResponse.model_validate(t) for t in templates]

    async def list_by_semester(
        self,
        semester: str,
        current_user: User,
        active_only: bool = True
    ) -> List[CompetenceTemplateResponse]:
        """Lister les templates par semestre"""
        templates = self.template_repository.list_by_semester(semester, active_only=active_only)
        return [CompetenceTemplateResponse.model_validate(t) for t in templates]

    async def update_template(
        self,
        template_id: int,
        template_data: CompetenceTemplateUpdate,
        current_user: User
    ) -> Optional[CompetenceTemplateResponse]:
        """
        Mettre à jour un template.
        Seule la coordinatrice peut modifier.
        """
        # Vérification: admin/coordinatrice peuvent modifier
        if current_user.role not in ADMIN_ROLES:
            raise PermissionError("Seuls l'admin ou la coordinatrice peuvent modifier des templates")
        
        template = self.template_repository.get_by_id(template_id)
        if not template:
            return None
        
        # Mise à jour
        update_dict = template_data.model_dump(exclude_unset=True)
        updated = self.template_repository.update(template_id, **update_dict)
        
        return CompetenceTemplateResponse.model_validate(updated) if updated else None

    async def delete_template(
        self,
        template_id: int,
        current_user: User
    ) -> bool:
        """
        Désactiver un template (soft delete).
        Seule la coordinatrice peut désactiver.
        """
        # Vérification: admin/coordinatrice peuvent désactiver
        if current_user.role not in ADMIN_ROLES:
            raise PermissionError("Seuls l'admin ou la coordinatrice peuvent désactiver des templates")
        
        template = self.template_repository.get_by_id(template_id)
        if not template:
            return False
        
        return self.template_repository.delete(template_id)

    async def get_categories(self) -> List[str]:
        """Retourner la liste des catégories suggérées"""
        return COMPETENCE_CATEGORIES
