"""
Service métier pour les livrables (MA2).
"""
from typing import List, Optional
from datetime import datetime
from app.repositories.sql_repositories import DeliverableRepository, UserRepository
from app.schemas.deliverable import DeliverableCreate, DeliverableUpdate, DeliverableResponse
from app.db.sql_models import User, UserRole


class DeliverableService:
    """Service pour gérer les livrables"""

    def __init__(self, deliverable_repository: DeliverableRepository, user_repository: UserRepository):
        self.deliverable_repository = deliverable_repository
        self.user_repository = user_repository

    def _enrich_deliverable_with_template(self, deliverable) -> DeliverableResponse:
        """Enrichit un livrable avec les informations du template"""
        from app.db.sql_models import DeliverableTemplate
        from sqlalchemy import select

        # Créer la réponse
        response = DeliverableResponse.model_validate(deliverable)

        # Ajouter les infos du template si disponible
        if deliverable.template_id:
            stmt = select(DeliverableTemplate).where(DeliverableTemplate.id == deliverable.template_id)
            result = self.deliverable_repository.db.execute(stmt)
            template = result.scalars().first()

            if template:
                response.deadline = template.deadline
                response.template_title = template.title
                response.template_description = template.description
                # Ajouter un flag pour indiquer si le livrable est encore éditable
                response.can_edit = datetime.utcnow() < template.deadline if template.deadline else False

        return response

    async def create_deliverable(self, deliverable_data: DeliverableCreate, current_user: User) -> DeliverableResponse:
        """
        Créer un livrable (upload de PDF).
        Seuls l'apprenti et la coordinatrice peuvent créer des livrables.
        Les tuteurs/MA peuvent seulement approuver/rejeter/commenter.
        """
        # Vérification: seuls apprenti et coordinatrice peuvent créer
        if current_user.role not in [UserRole.APPRENTI, UserRole.COORDINATRICE]:
            raise PermissionError("Seuls les apprentis et la coordinatrice peuvent créer des livrables")
        
        # Vérification: apprenti ne peut créer que son propre livrable
        if current_user.role == UserRole.APPRENTI and deliverable_data.apprenti_id != current_user.id:
            raise PermissionError("Un apprenti ne peut créer que son propre livrable")
        
        # Vérification: l'apprenti existe
        apprenti = self.user_repository.get_by_id(str(deliverable_data.apprenti_id))
        if not apprenti or apprenti.role != UserRole.APPRENTI:
            raise ValueError("Apprenti introuvable")

        # Vérification du template si fourni
        if deliverable_data.template_id:
            from app.db.sql_models import DeliverableTemplate
            from sqlalchemy import select
            stmt = select(DeliverableTemplate).where(DeliverableTemplate.id == deliverable_data.template_id)
            result = self.deliverable_repository.db.execute(stmt)
            template = result.scalars().first()

            if not template:
                raise ValueError("Template de livrable introuvable")

            # Vérifier que l'apprenti fait partie de la promotion du template
            if apprenti.promotion_id != template.promotion_id:
                raise ValueError("Ce template n'est pas accessible pour cet apprenti (promotion différente)")

        deliverable = self.deliverable_repository.create(
            apprenti_id=deliverable_data.apprenti_id,
            title=deliverable_data.title,
            description=deliverable_data.description,
            file_url=deliverable_data.file_url,
            file_name=deliverable_data.file_name,
            file_type=deliverable_data.file_type,
            status=deliverable_data.status or "draft",
            template_id=deliverable_data.template_id
        )
        return self._enrich_deliverable_with_template(deliverable)

    async def get_deliverable(self, deliverable_id: int, current_user: User) -> Optional[DeliverableResponse]:
        """Récupérer un livrable par ID"""
        deliverable = self.deliverable_repository.get_by_id(deliverable_id)
        if not deliverable:
            return None
        
        # Vérification des permissions
        if not self._can_access_deliverable(deliverable, current_user):
            raise PermissionError("Accès refusé à ce livrable")
        
        return self._enrich_deliverable_with_template(deliverable)

    async def list_deliverables_by_apprenti(self, apprenti_id: int, current_user: User, 
                                           skip: int = 0, limit: int = 100) -> List[DeliverableResponse]:
        """Lister les livrables d'un apprenti (MA2)"""
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux livrables de cet apprenti")

        deliverables = self.deliverable_repository.list_by_apprenti(apprenti_id, skip, limit)
        
        # Filtrer les brouillons pour les responsables (sauf si c'est l'apprenti lui-même)
        if current_user.role != UserRole.APPRENTI and current_user.id != apprenti_id:
            deliverables = [d for d in deliverables if d.status != 'draft']
        
        return [self._enrich_deliverable_with_template(d) for d in deliverables]

    async def list_my_apprentis_deliverables(self, current_user: User, 
                                            skip: int = 0, limit: int = 100) -> List[DeliverableResponse]:
        """Lister les livrables de tous mes apprentis (pour MA) ou mes propres livrables (apprenti)"""
        if current_user.role == UserRole.APPRENTI:
            # Un apprenti récupère ses propres livrables (tous les statuts)
            deliverables = self.deliverable_repository.list_by_apprenti(current_user.id, skip, limit)
            return [self._enrich_deliverable_with_template(d) for d in deliverables]
        
        elif current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            # Récupérer les IDs des apprentis assignés
            apprenti_ids = [apprenti.id for apprenti in current_user.apprentis_relations]
            
            if not apprenti_ids:
                return []

            deliverables = self.deliverable_repository.list_by_apprentis(apprenti_ids, skip, limit)
            # Filtrer les brouillons pour le MA
            deliverables = [d for d in deliverables if d.status != 'draft']
            return [self._enrich_deliverable_with_template(d) for d in deliverables]
        
        elif current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            # Le tuteur pédagogique récupère les livrables de tous les apprentis (pas de brouillons)
            deliverables = self.deliverable_repository.list_all(skip, limit)
            deliverables = [d for d in deliverables if d.status != 'draft']
            return [self._enrich_deliverable_with_template(d) for d in deliverables]
        
        elif current_user.role == UserRole.COORDINATRICE:
            # La coordinatrice peut voir tous les livrables (y compris les brouillons)
            deliverables = self.deliverable_repository.list_all(skip, limit)
            return [self._enrich_deliverable_with_template(d) for d in deliverables]
        
        else:
            raise PermissionError("Seuls les apprentis, maîtres d'apprentissage, tuteurs pédagogiques et coordinatrices peuvent accéder à cette ressource")

    async def update_deliverable(self, deliverable_id: int, deliverable_data: DeliverableUpdate, 
                                current_user: User) -> Optional[DeliverableResponse]:
        """Mettre à jour un livrable"""
        deliverable = self.deliverable_repository.get_by_id(deliverable_id)
        if not deliverable:
            return None
        
        # Vérification des permissions
        if not self._can_edit_deliverable(deliverable, current_user):
            raise PermissionError("Accès refusé pour modifier ce livrable")

        # Mise à jour des champs
        if deliverable_data.title is not None:
            deliverable.title = deliverable_data.title
        if deliverable_data.description is not None:
            deliverable.description = deliverable_data.description
        if deliverable_data.file_url is not None:
            deliverable.file_url = deliverable_data.file_url
        if deliverable_data.file_name is not None:
            deliverable.file_name = deliverable_data.file_name
        if deliverable_data.file_type is not None:
            deliverable.file_type = deliverable_data.file_type
        if deliverable_data.status is not None:
            deliverable.status = deliverable_data.status
            # Si review, mettre à jour la date
            if deliverable_data.status in ['reviewed', 'approved', 'rejected']:
                deliverable.reviewed_date = datetime.utcnow()

        deliverable.updated_at = datetime.utcnow()
        self.deliverable_repository.db.commit()
        self.deliverable_repository.db.refresh(deliverable)

        return DeliverableResponse.model_validate(deliverable)

    async def delete_deliverable(self, deliverable_id: int, current_user: User) -> bool:
        """Supprimer un livrable"""
        deliverable = self.deliverable_repository.get_by_id(deliverable_id)
        if not deliverable:
            return False
        
        # Vérification des permissions
        if not self._can_edit_deliverable(deliverable, current_user):
            raise PermissionError("Accès refusé pour supprimer ce livrable")

        return self.deliverable_repository.delete(deliverable_id)

    def _can_access_deliverable(self, deliverable, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder au livrable"""
        # Apprenti: son propre livrable
        if current_user.role == UserRole.APPRENTI:
            return deliverable.apprenti_id == current_user.id
        
        # Tuteur: livrables de ses apprentis
        if current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # MA: livrables de ses apprentis
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # RH: livrables de ses apprentis
        if current_user.role == UserRole.RH_ENTREPRISE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # Coordinatrice: tous les livrables
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False

    def _can_access_apprenti(self, apprenti_id: int, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder aux données d'un apprenti"""
        # Apprenti: ses propres données
        if current_user.role == UserRole.APPRENTI:
            return apprenti_id == current_user.id
        
        # Tuteur, MA, RH: ses apprentis assignés
        if current_user.role in [UserRole.TUTEUR_PEDAGOGIQUE, UserRole.MAITRE_APPRENTISSAGE, UserRole.RH_ENTREPRISE]:
            return apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # Coordinatrice: tous les apprentis
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False

    def _can_edit_deliverable(self, deliverable, current_user: User) -> bool:
        """
        Vérifier si l'utilisateur peut éditer le livrable.
        - Apprenti: PEUT éditer tant que la deadline n'est pas passée, NE PEUT PAS éditer après la deadline
        - Tuteur/MA: peuvent changer le status (reviewed, approved, rejected)
        - Coordinatrice: peut tout modifier
        """
        # Apprenti: PEUT éditer uniquement ses propres livrables avant la deadline
        if current_user.role == UserRole.APPRENTI:
            if deliverable.apprenti_id != current_user.id:
                return False
            
            # Vérifier si le template a une deadline
            if deliverable.template_id:
                from app.db.sql_models import DeliverableTemplate
                from sqlalchemy import select
                stmt = select(DeliverableTemplate).where(DeliverableTemplate.id == deliverable.template_id)
                result = self.deliverable_repository.db.execute(stmt)
                template = result.scalars().first()
                
                if template and template.deadline:
                    # Autoriser l'édition si la deadline n'est pas encore passée
                    return datetime.utcnow() < template.deadline
            
            # Si pas de template ou pas de deadline, autoriser l'édition uniquement des brouillons
            return deliverable.status == "draft"
        
        # Tuteur: peut changer le status de ses apprentis
        if current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # MA: peut changer le status (review, approve, reject)
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # RH: peut changer le status de ses apprentis
        if current_user.role == UserRole.RH_ENTREPRISE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # Coordinatrice: peut tout modifier
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False
