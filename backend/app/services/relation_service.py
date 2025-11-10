from typing import List, Optional, Tuple

from app.models.role import UserRole
from app.models.user import User
from app.models.relation import UserRelation
from app.repositories.user_repository import UserRepository
from app.repositories.relation_repository import UserRelationRepository

class RelationService:
    def __init__(
        self,
        user_repository: UserRepository,
        relation_repository: UserRelationRepository
    ):
        self.user_repository = user_repository
        self.relation_repository = relation_repository

    async def assign_relation(
        self,
        apprenti_id: str,
        responsable_id: str,
        relation_type: str,
        assigned_by: str
    ) -> Tuple[Optional[UserRelation], str]:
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
            return None, f"Le responsable doit avoir le rôle {expected_role.value}"

        # Désactiver les relations précédentes du même type
        await self.relation_repository.deactivate_previous_relations(
            apprenti_id,
            relation_type
        )

        # Créer la nouvelle relation
        relation = UserRelation(
            apprenti_id=apprenti_id,
            responsable_id=responsable_id,
            relation_type=relation_type,
            active=True
        )

        created_relation = await self.relation_repository.create_relation(relation)
        return created_relation, "Relation créée avec succès"

    async def get_apprenti_responsables(
        self,
        apprenti_id: str,
        requesting_user_id: str
    ) -> List[Tuple[User, str]]:
        """Récupère tous les responsables d'un apprenti"""
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user:
            return []

        # Vérifier les permissions
        can_view = False
        if requesting_user.role == UserRole.COORDINATRICE:
            can_view = True
        elif requesting_user_id == apprenti_id:
            can_view = True
        else:
            # Vérifier si le demandeur est un des responsables de l'apprenti
            relations = await self.relation_repository.get_apprenti_relations(apprenti_id)
            can_view = any(rel.responsable_id == requesting_user_id for rel in relations)

        if not can_view:
            return []

        # Récupérer toutes les relations actives
        relations = await self.relation_repository.get_apprenti_relations(apprenti_id)
        result = []

        for relation in relations:
            responsable = await self.user_repository.get_by_id(relation.responsable_id)
            if responsable:
                result.append((responsable, relation.relation_type))

        return result

    async def get_responsable_apprentis(
        self,
        responsable_id: str,
        requesting_user_id: str
    ) -> List[User]:
        """Récupère tous les apprentis d'un responsable"""
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user:
            return []

        # Vérifier les permissions
        if requesting_user.role != UserRole.COORDINATRICE and requesting_user_id != responsable_id:
            return []

        # Récupérer toutes les relations actives
        relations = await self.relation_repository.get_responsable_relations(responsable_id)
        result = []

        for relation in relations:
            apprenti = await self.user_repository.get_by_id(relation.apprenti_id)
            if apprenti:
                result.append(apprenti)

        return result

    async def remove_relation(
        self,
        relation_id: str,
        requesting_user_id: str
    ) -> Tuple[bool, str]:
        """Supprime une relation"""
        requesting_user = await self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user or requesting_user.role != UserRole.COORDINATRICE:
            return False, "Seule une coordinatrice peut supprimer des relations"

        success = await self.relation_repository.delete_relation(relation_id)
        return success, "Relation supprimée" if success else "Relation non trouvée"