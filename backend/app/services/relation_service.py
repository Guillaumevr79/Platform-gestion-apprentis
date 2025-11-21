"""
RelationService - SQL Version
Manages N-to-N relationship between apprentis and responsables with relation_type.
"""

from typing import List, Optional, Tuple
from datetime import datetime

from app.db.sql_models import UserRole, User
from app.repositories.sql_repositories import UserRepository


class RelationService:
    """SQL-based relation service for managing user N-to-N relationships"""
    
    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository

    async def assign_relation(
        self,
        apprenti_id: str,
        responsable_id: str,
        relation_type: str,
        assigned_by: str
    ) -> Tuple[Optional[dict], str]:
        """Assigne un responsable à un apprenti"""
        # Vérifier les permissions
        assigner = self.user_repository.get_by_id(assigned_by)
        if not assigner or assigner.role != UserRole.COORDINATRICE:
            return None, "Seule une coordinatrice peut assigner des relations"

        # Vérifier que les utilisateurs existent
        apprenti = self.user_repository.get_by_id(apprenti_id)
        responsable = self.user_repository.get_by_id(responsable_id)

        if not apprenti or not responsable:
            return None, "Utilisateur non trouvé"

        # Vérifier les rôles
        if apprenti.role != UserRole.APPRENTI:
            return None, "L'utilisateur doit être un apprenti"

        expected_role = None
        if relation_type == "tuteur":
            expected_role = UserRole.TUTEUR_PEDAGOGIQUE
        elif relation_type == "maitre":
            expected_role = UserRole.MAITRE_APPRENTISSAGE
        elif relation_type == "rh":
            expected_role = UserRole.RH_ENTREPRISE
        else:
            return None, "Type de relation invalide"

        if responsable.role != expected_role:
            return None, f"L'utilisateur doit être un {relation_type}"

        # Vérifier qu'un apprenti n'a pas déjà un maître ou un tuteur du même type
        if relation_type in ["tuteur", "maitre"]:
            existing_relations = self.user_repository.get_apprenti_responsables_with_type(apprenti_id)
            
            # Compter les relations existantes du même type
            count_same_type = sum(1 for _, rel_type, _ in existing_relations if rel_type == relation_type)
            
            if count_same_type >= 1:
                type_label = "tuteur pédagogique" if relation_type == "tuteur" else "maître d'apprentissage"
                return None, f"Cet apprenti a déjà un {type_label}"

        # Créer la relation via N-to-N table avec le type de relation
        updated = self.user_repository.add_apprenti_responsable(
            responsable_id,
            apprenti_id,
            relation_type
        )

        if updated:
            # Return a dict that matches UserRelationResponse schema
            return {
                "id": f"{apprenti_id}_{responsable_id}",
                "apprenti_id": str(apprenti_id),
                "responsable_id": str(responsable_id),
                "relation_type": relation_type,
                "active": True,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }, ""
        return None, "Erreur lors de la création de la relation"

    async def get_apprenti_responsables(
        self,
        apprenti_id: str,
        requesting_user_id: str
    ) -> List[Tuple[User, str]]:
        """Récupère les responsables d'un apprenti avec leur type de relation"""
        # Vérifier les permissions
        requesting_user = self.user_repository.get_by_id(requesting_user_id)
        apprenti = self.user_repository.get_by_id(apprenti_id)

        if not apprenti or not requesting_user:
            return []

        # Permissions: coordinatrice, l'apprenti lui-même, ou un responsable de cet apprenti
        is_authorized = (
            requesting_user.role == UserRole.COORDINATRICE or
            requesting_user_id == apprenti_id
        )

        if not is_authorized:
            # Check if requesting user is a responsable of this apprenti
            responsables = self.user_repository.get_apprenti_responsables_with_type(apprenti_id)
            is_authorized = any(resp[0].id == int(requesting_user_id) for resp in responsables)

        if not is_authorized:
            return []

        # Retourner les responsables de l'apprenti avec leur type de relation
        return self.user_repository.get_apprenti_responsables_with_type(apprenti_id)

    async def get_responsable_apprentis(
        self,
        responsable_id: str,
        requesting_user_id: str
    ) -> List[User]:
        """Récupère les apprentis d'un responsable"""
        # Vérifier les permissions
        requesting_user = self.user_repository.get_by_id(requesting_user_id)
        responsable = self.user_repository.get_by_id(responsable_id)

        if not responsable or not requesting_user:
            return []

        # Permissions: coordinatrice ou le responsable lui-même
        if (requesting_user.role != UserRole.COORDINATRICE and
            requesting_user_id != responsable_id):
            return []

        # Retourner les apprentis du responsable
        return self.user_repository.get_responsable_apprentis(responsable_id)

    async def remove_relation(
        self,
        relation_id: str,
        requesting_user_id: str
    ) -> Tuple[bool, str]:
        """
        Supprime une relation entre un apprenti et un responsable.
        relation_id est au format composite: 'apprenti_id_responsable_id'
        """
        # Vérifier les permissions
        requesting_user = self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user or requesting_user.role != UserRole.COORDINATRICE:
            return False, "Seule une coordinatrice peut supprimer des relations"

        # Parser l'ID composite
        try:
            apprenti_id_str, responsable_id_str = relation_id.split('_')
            apprenti_id = int(apprenti_id_str)
            responsable_id = int(responsable_id_str)
        except (ValueError, AttributeError):
            return False, "Format d'ID de relation invalide"

        # Vérifier que la relation existe
        apprenti = self.user_repository.get_by_id(str(apprenti_id))
        responsable = self.user_repository.get_by_id(str(responsable_id))

        if not apprenti or not responsable:
            return False, "Utilisateur non trouvé"

        # Supprimer la relation
        result = self.user_repository.remove_apprenti_responsable(
            user_id=str(responsable_id),
            apprenti_id=str(apprenti_id)
        )

        if result:
            return True, "Relation supprimée avec succès"
        return False, "Erreur lors de la suppression de la relation"
