"""
RelationService - SQL Version (Stub)
TODO: Implement N-to-N relationship management for SQL

For now, relations are managed directly via User.apprenti_responsable N-to-N table.
To manage relations, use UserRepository methods:
  - add_apprenti_responsable(user_id, apprenti_id)
  - remove_apprenti_responsable(user_id, apprenti_id)
"""

from typing import List, Optional, Tuple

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
        assigner = await self.user_repository.get_by_id(assigned_by)
        if not assigner or assigner.role != UserRole.COORDINATRICE:
            return None, "Seule une coordinatrice peut assigner des relations"

        # Vérifier que les utilisateurs existent
        apprenti = await self.user_repository.get_by_id(apprenti_id)
        responsable = await self.user_repository.get_by_id(responsable_id)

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

        # Créer la relation via N-to-N table
        updated = await self.user_repository.add_apprenti_responsable(
            responsable_id,
            apprenti_id
        )

        if updated:
            return {"success": True, "message": f"Relation {relation_type} créée"}, ""
        return None, "Erreur lors de la création de la relation"

    async def get_apprenti_responsables(
        self,
        apprenti_id: str,
        requesting_user_id: str
    ) -> List[Tuple[User, str]]:
        """Récupère les responsables d'un apprenti avec leur type de relation"""
        # Vérifier les permissions
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        apprenti = await self.user_repository.get_by_id(apprenti_id)

        if not apprenti or not requesting_user:
            return []

        # Permissions
        if (requesting_user.role != UserRole.COORDINATRICE and
            requesting_user_id != apprenti_id):
            return []

        # Retourner les responsables de l'apprenti
        # Note: On perd le type de relation pour le moment
        # TODO: Ajouter un champ relation_type dans la table N-to-N
        responsables = []
        for resp in requesting_user.apprenti_responsable:
            if resp.id == apprenti_id:
                # Inférer le type de relation basé sur le rôle
                relation_type = "tuteur" if resp.role == UserRole.TUTEUR_PEDAGOGIQUE else "maitre"
                responsables.append((resp, relation_type))

        return responsables

    async def get_responsable_apprentis(
        self,
        responsable_id: str,
        requesting_user_id: str
    ) -> List[User]:
        """Récupère les apprentis d'un responsable"""
        # Vérifier les permissions
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        responsable = await self.user_repository.get_by_id(responsable_id)

        if not responsable or not requesting_user:
            return []

        # Permissions: coordinatrice ou le responsable lui-même
        if (requesting_user.role != UserRole.COORDINATRICE and
            requesting_user_id != responsable_id):
            return []

        # Retourner les apprentis du responsable
        return responsable.apprenti_responsable if responsable.apprenti_responsable else []
