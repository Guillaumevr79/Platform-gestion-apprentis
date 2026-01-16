"""
Service métier pour la grille de compétences (MA4).
"""
from typing import List, Optional
from app.repositories.sql_repositories import CompetenceRepository, UserRepository
from app.schemas.competence import CompetenceCreate, CompetenceUpdate, CompetenceResponse, CompetenceGridSummary
from app.db.sql_models import User, UserRole


class CompetenceService:
    """Service pour gérer la grille de compétences"""

    def __init__(self, competence_repository: CompetenceRepository, user_repository: UserRepository):
        self.competence_repository = competence_repository
        self.user_repository = user_repository

    async def create_competence(self, competence_data: CompetenceCreate, current_user: User) -> CompetenceResponse:
        """Créer une évaluation de compétence (MA4)"""
        # Vérification: seul MA ou coordinatrice peut évaluer
        if current_user.role not in [UserRole.MAITRE_APPRENTISSAGE, UserRole.COORDINATRICE]:
            raise PermissionError("Seul un maître d'apprentissage ou coordinatrice peut évaluer des compétences")
        
        # Vérification: MA ne peut évaluer que ses apprentis
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            apprenti_ids = [a.id for a in current_user.apprentis_relations]
            if competence_data.apprenti_id not in apprenti_ids:
                raise PermissionError("Vous ne pouvez évaluer que vos apprentis assignés")
        
        # Vérification: l'apprenti existe
        apprenti = self.user_repository.get_by_id(str(competence_data.apprenti_id))
        if not apprenti or apprenti.role != UserRole.APPRENTI:
            raise ValueError("Apprenti introuvable")

        competence = self.competence_repository.create(
            apprenti_id=competence_data.apprenti_id,
            evaluator_id=current_user.id,
            competence_name=competence_data.competence_name,
            level=competence_data.level,
            max_level=competence_data.max_level,
            competence_category=competence_data.competence_category,
            comments=competence_data.comments
        )
        return CompetenceResponse.model_validate(competence)

    async def get_competence(self, competence_id: int, current_user: User) -> Optional[CompetenceResponse]:
        """Récupérer une évaluation par ID"""
        competence = self.competence_repository.get_by_id(competence_id)
        if not competence:
            return None
        
        # Vérification des permissions
        if not self._can_access_competence(competence, current_user):
            raise PermissionError("Accès refusé à cette évaluation")
        
        return CompetenceResponse.model_validate(competence)

    async def list_competences_by_apprenti(self, apprenti_id: int, current_user: User) -> List[CompetenceResponse]:
        """Lister les compétences d'un apprenti"""
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux compétences de cet apprenti")

        competences = self.competence_repository.list_by_apprenti(apprenti_id)
        return [CompetenceResponse.model_validate(c) for c in competences]

    async def get_competence_grid_summary(self, apprenti_id: int, current_user: User) -> CompetenceGridSummary:
        """Obtenir un résumé de la grille de compétences d'un apprenti"""
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux compétences de cet apprenti")

        competences = self.competence_repository.list_by_apprenti(apprenti_id)
        competence_list = [CompetenceResponse.model_validate(c) for c in competences]
        
        total = len(competence_list)
        avg_level = sum(c.level for c in competence_list) / total if total > 0 else 0.0

        return CompetenceGridSummary(
            apprenti_id=apprenti_id,
            total_competences=total,
            average_level=round(avg_level, 2),
            competences=competence_list
        )

    async def list_my_evaluations(self, current_user: User) -> List[CompetenceResponse]:
        """Lister toutes les évaluations faites par le MA actuel"""
        if current_user.role != UserRole.MAITRE_APPRENTISSAGE:
            raise PermissionError("Seul un maître d'apprentissage peut accéder à cette ressource")

        evaluations = self.competence_repository.list_by_evaluator(current_user.id)
        return [CompetenceResponse.model_validate(e) for e in evaluations]

    async def update_competence(self, competence_id: int, competence_data: CompetenceUpdate, 
                               current_user: User) -> Optional[CompetenceResponse]:
        """Mettre à jour une évaluation de compétence"""
        competence = self.competence_repository.get_by_id(competence_id)
        if not competence:
            return None
        
        # Vérification: seul l'évaluateur ou coordinatrice peut modifier
        if competence.evaluator_id != current_user.id and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Accès refusé pour modifier cette évaluation")

        updated = self.competence_repository.update(
            competence_id, 
            competence_data.level, 
            competence_data.comments
        )
        return CompetenceResponse.model_validate(updated) if updated else None

    async def delete_competence(self, competence_id: int, current_user: User) -> bool:
        """Supprimer une évaluation"""
        competence = self.competence_repository.get_by_id(competence_id)
        if not competence:
            return False
        
        # Vérification: seul l'évaluateur ou coordinatrice peut supprimer
        if competence.evaluator_id != current_user.id and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Accès refusé pour supprimer cette évaluation")

        return self.competence_repository.delete(competence_id)

    def _can_access_competence(self, competence, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder à l'évaluation"""
        # Apprenti: ses propres évaluations
        if current_user.role == UserRole.APPRENTI:
            return competence.apprenti_id == current_user.id

        # MA/tuteur/RH: évaluations de ses apprentis
        if current_user.role in [UserRole.MAITRE_APPRENTISSAGE, UserRole.TUTEUR_PEDAGOGIQUE, UserRole.RH_ENTREPRISE]:
            return competence.apprenti_id in [a.id for a in current_user.apprentis_relations]

        # Coordinatrice: toutes les évaluations
        if current_user.role == UserRole.COORDINATRICE:
            return True

        return False

    def _can_access_apprenti(self, apprenti_id: int, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder aux données d'un apprenti"""
        # Apprenti: ses propres données
        if current_user.role == UserRole.APPRENTI:
            return apprenti_id == current_user.id

        # MA/tuteur/RH: ses apprentis assignés
        if current_user.role in [UserRole.MAITRE_APPRENTISSAGE, UserRole.TUTEUR_PEDAGOGIQUE, UserRole.RH_ENTREPRISE]:
            return apprenti_id in [a.id for a in current_user.apprentis_relations]

        # Coordinatrice: tous les apprentis
        if current_user.role == UserRole.COORDINATRICE:
            return True

        return False
