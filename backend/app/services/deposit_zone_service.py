"""
Service métier pour les zones de dépôt (CA7).
Système Template/Instance comme les journaux.
"""
from typing import List, Optional
from app.repositories.sql_repositories import (
    DepositZoneTemplateRepository,
    DepositZoneRepository,
    UserRepository
)
from app.schemas.deposit_zone import (
    DepositZoneTemplateCreate,
    DepositZoneTemplateUpdate,
    DepositZoneTemplateResponse,
    DepositZoneUpdate,
    DepositZoneResponse,
    BulkToggleRequest,
    DepositZoneStatus
)
from app.db.sql_models import User, UserRole


class DepositZoneService:
    """Service pour gérer les zones de dépôt (templates et instances)"""

    def __init__(self, template_repo: DepositZoneTemplateRepository,
                 zone_repo: DepositZoneRepository, user_repo: UserRepository):
        self.template_repo = template_repo
        self.zone_repo = zone_repo
        self.user_repo = user_repo

    def _require_coordinatrice(self, current_user: User):
        """Vérifie que l'utilisateur est coordinatrice"""
        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seules les coordinatrices peuvent gérer les zones de dépôt")

    def _enrich_zone_with_template(self, zone) -> DepositZoneResponse:
        """Enrichit une zone avec les informations du template"""
        response = DepositZoneResponse.model_validate(zone)

        # Ajouter les infos du template
        if zone.template:
            response.template_name = zone.template.name
            response.template_description = zone.template.description
            response.deposit_type = zone.template.deposit_type

        return response

    # ===========================
    # Gestion des Templates
    # ===========================

    async def create_template(self, template_data: DepositZoneTemplateCreate,
                             current_user: User) -> DepositZoneTemplateResponse:
        """Créer un template de zone et les zones individuelles pour chaque apprenti"""
        self._require_coordinatrice(current_user)

        # Vérifier que la promotion existe
        from app.db.sql_models import Promotion
        from sqlalchemy import select
        stmt = select(Promotion).where(Promotion.id == template_data.promotion_id)
        result = self.template_repo.db.execute(stmt)
        promotion = result.scalars().first()

        if not promotion:
            raise ValueError("Promotion introuvable")

        # Créer le template
        template = self.template_repo.create(
            name=template_data.name,
            promotion_id=template_data.promotion_id,
            deposit_type=template_data.deposit_type,
            description=template_data.description,
            start_date=template_data.start_date,
            end_date=template_data.end_date,
            created_by=current_user.id
        )

        # Récupérer tous les apprentis de cette promotion
        from app.db.sql_models import User as UserModel
        stmt = select(UserModel).where(
            UserModel.role == UserRole.APPRENTI
        )
        result = self.user_repo.db.execute(stmt)
        all_apprentis = result.scalars().all()

        # Filtrer les apprentis de cette promotion
        # Note: Ajouter promotion_id sur User si ce n'est pas déjà fait
        apprentis_promo = [a for a in all_apprentis if getattr(a, 'promotion_id', None) == promotion.id]

        # Créer une zone pour chaque apprenti
        for apprenti in apprentis_promo:
            self.zone_repo.create(
                template_id=template.id,
                apprenti_id=apprenti.id,
                is_open=True  # Ouvert par défaut
            )

        return DepositZoneTemplateResponse.model_validate(template)

    async def list_templates(self, current_user: User, skip: int = 0, limit: int = 100) -> List[DepositZoneTemplateResponse]:
        """Lister tous les templates"""
        self._require_coordinatrice(current_user)

        templates = self.template_repo.list_all(skip, limit)
        return [DepositZoneTemplateResponse.model_validate(t) for t in templates]

    async def get_template(self, template_id: int, current_user: User) -> Optional[DepositZoneTemplateResponse]:
        """Récupérer un template par ID"""
        self._require_coordinatrice(current_user)

        template = self.template_repo.get_by_id(template_id)
        if not template:
            return None
        return DepositZoneTemplateResponse.model_validate(template)

    async def update_template(self, template_id: int, template_data: DepositZoneTemplateUpdate,
                             current_user: User) -> Optional[DepositZoneTemplateResponse]:
        """Mettre à jour un template"""
        self._require_coordinatrice(current_user)

        update_data = template_data.model_dump(exclude_unset=True)
        updated_template = self.template_repo.update(template_id, **update_data)

        if not updated_template:
            return None

        return DepositZoneTemplateResponse.model_validate(updated_template)

    async def delete_template(self, template_id: int, current_user: User) -> bool:
        """Supprimer un template (et toutes ses zones)"""
        self._require_coordinatrice(current_user)
        return self.template_repo.delete(template_id)

    # ===========================
    # Gestion des Zones individuelles
    # ===========================

    async def list_zones_by_template(self, template_id: int, current_user: User) -> List[DepositZoneResponse]:
        """Lister toutes les zones d'un template (toutes les zones des apprentis)"""
        self._require_coordinatrice(current_user)

        zones = self.zone_repo.list_by_template(template_id)
        return [self._enrich_zone_with_template(z) for z in zones]

    async def get_zone(self, zone_id: int, current_user: User) -> Optional[DepositZoneResponse]:
        """Récupérer une zone par ID"""
        self._require_coordinatrice(current_user)

        zone = self.zone_repo.get_by_id(zone_id)
        if not zone:
            return None
        return self._enrich_zone_with_template(zone)

    async def update_zone(self, zone_id: int, zone_data: DepositZoneUpdate,
                         current_user: User) -> Optional[DepositZoneResponse]:
        """Mettre à jour une zone individuelle"""
        self._require_coordinatrice(current_user)

        update_data = zone_data.model_dump(exclude_unset=True)
        update_data['last_modified_by'] = current_user.id

        updated_zone = self.zone_repo.update(zone_id, **update_data)
        if not updated_zone:
            return None

        return self._enrich_zone_with_template(updated_zone)

    async def toggle_zone(self, zone_id: int, is_open: bool, closure_message: Optional[str],
                         current_user: User) -> Optional[DepositZoneResponse]:
        """Ouvrir/fermer une zone individuelle"""
        self._require_coordinatrice(current_user)

        zone = self.zone_repo.toggle_status(
            zone_id=zone_id,
            is_open=is_open,
            closure_message=closure_message,
            modified_by=current_user.id
        )

        if not zone:
            return None

        return self._enrich_zone_with_template(zone)

    # ===========================
    # Opérations groupées
    # ===========================

    async def toggle_all_zones(self, template_id: int, toggle_data: BulkToggleRequest,
                               current_user: User) -> int:
        """Ouvrir/fermer toutes les zones d'un template"""
        self._require_coordinatrice(current_user)

        count = self.zone_repo.toggle_all_by_template(
            template_id=template_id,
            is_open=toggle_data.is_open,
            closure_message=toggle_data.closure_message,
            modified_by=current_user.id
        )

        return count

    # ===========================
    # Vérification d'accès (pour les apprentis)
    # ===========================

    async def check_deposit_access(self, apprenti: User, deposit_type: str) -> DepositZoneStatus:
        """Vérifier si un apprenti peut soumettre/modifier des documents

        Args:
            apprenti: L'utilisateur apprenti
            deposit_type: 'journal' ou 'deliverable'

        Returns:
            DepositZoneStatus avec les permissions et messages appropriés
        """
        # La coordinatrice a toujours accès complet
        if apprenti.role == UserRole.COORDINATRICE:
            return DepositZoneStatus(
                can_submit=True,
                can_modify=True,
                is_open=True,
                message=None
            )

        # Récupérer la zone de l'apprenti pour ce type de dépôt
        zone = self.zone_repo.get_zone_for_user(apprenti.id, deposit_type)

        # Si aucune zone définie, l'accès est permis par défaut
        if not zone:
            return DepositZoneStatus(
                can_submit=True,
                can_modify=True,
                is_open=True,
                message=None
            )

        # Vérifier si la zone est fermée
        if not zone.is_open:
            message = zone.closure_message or f"La zone de dépôt '{zone.template.name}' est actuellement fermée."

            return DepositZoneStatus(
                can_submit=False,
                can_modify=False,
                is_open=False,
                message=message,
                zone_name=zone.template.name
            )

        # Zone ouverte
        return DepositZoneStatus(
            can_submit=True,
            can_modify=True,
            is_open=True,
            message=None
        )

    def can_user_submit(self, apprenti: User, deposit_type: str) -> bool:
        """Méthode synchrone rapide pour vérifier l'accès (pour les services)"""
        # La coordinatrice a toujours accès
        if apprenti.role == UserRole.COORDINATRICE:
            return True

        zone = self.zone_repo.get_zone_for_user(apprenti.id, deposit_type)

        # Si aucune zone définie, accès permis
        if not zone:
            return True

        # Vérifier si la zone est ouverte
        return zone.is_open
