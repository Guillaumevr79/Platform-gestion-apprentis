"""
Service métier pour les évaluations de compétences (nouveau système).
Phase 1: Grille d'évaluation pour Tuteur/MA
"""
from typing import List, Optional
from app.repositories.sql_repositories import (
    CompetenceTemplateRepository,
    CompetenceEvaluationRepository,
    UserRepository
)
from app.schemas.competence_evaluation import (
    CompetenceEvaluationCreate,
    CompetenceEvaluationUpdate,
    CompetenceEvaluationResponse,
    CompetenceGridRow,
    CompetenceGridResponse
)
from app.db.sql_models import User, UserRole


class CompetenceEvaluationService:
    """Service pour gérer les évaluations de compétences"""

    def __init__(
        self,
        evaluation_repository: CompetenceEvaluationRepository,
        template_repository: CompetenceTemplateRepository,
        user_repository: UserRepository
    ):
        self.evaluation_repository = evaluation_repository
        self.template_repository = template_repository
        self.user_repository = user_repository

    async def create_evaluation(
        self,
        evaluation_data: CompetenceEvaluationCreate,
        current_user: User
    ) -> CompetenceEvaluationResponse:
        """
        Créer une évaluation de compétence.
        Seuls tuteur, MA, RH et coordinatrice peuvent évaluer.
        """
        # Vérification: seuls tuteur/MA/RH/coordinatrice peuvent évaluer
        if current_user.role not in [
            UserRole.TUTEUR_PEDAGOGIQUE,
            UserRole.MAITRE_APPRENTISSAGE,
            UserRole.RH_ENTREPRISE,
            UserRole.COORDINATRICE
        ]:
            raise PermissionError("Seuls les tuteurs, MA, RH et coordinatrice peuvent évaluer des compétences")
        
        # Vérification: peut évaluer cet apprenti
        if not self._can_evaluate_apprenti(evaluation_data.apprenti_id, current_user):
            raise PermissionError("Vous ne pouvez évaluer que vos apprentis assignés")
        
        # Vérification: le template existe
        template = self.template_repository.get_by_id(evaluation_data.competence_template_id)
        if not template or not template.is_active:
            raise ValueError("Template de compétence introuvable ou inactif")
        
        # Vérification: l'apprenti existe
        apprenti = self.user_repository.get_by_id(str(evaluation_data.apprenti_id))
        if not apprenti or apprenti.role != UserRole.APPRENTI:
            raise ValueError("Apprenti introuvable")
        
        # Vérification: pas de doublon (même template, apprenti, semestre, évaluateur)
        existing = self.evaluation_repository.get_existing(
            evaluation_data.competence_template_id,
            evaluation_data.apprenti_id,
            evaluation_data.semester,
            current_user.id
        )
        if existing:
            raise ValueError(
                f"Vous avez déjà évalué cette compétence pour cet apprenti au semestre {evaluation_data.semester}. "
                "Utilisez PUT pour modifier l'évaluation existante."
            )

        # Créer l'évaluation
        evaluation = self.evaluation_repository.create(
            competence_template_id=evaluation_data.competence_template_id,
            apprenti_id=evaluation_data.apprenti_id,
            evaluator_id=current_user.id,
            rating=evaluation_data.rating,
            semester=evaluation_data.semester,
            comments=evaluation_data.comments
        )
        
        return CompetenceEvaluationResponse.model_validate(evaluation)

    async def get_evaluation(
        self,
        evaluation_id: int,
        current_user: User
    ) -> Optional[CompetenceEvaluationResponse]:
        """Récupérer une évaluation par ID"""
        evaluation = self.evaluation_repository.get_by_id(evaluation_id)
        if not evaluation:
            return None
        
        # Vérification des permissions
        if not self._can_access_evaluation(evaluation, current_user):
            raise PermissionError("Accès refusé à cette évaluation")
        
        return CompetenceEvaluationResponse.model_validate(evaluation)

    async def update_evaluation(
        self,
        evaluation_id: int,
        evaluation_data: CompetenceEvaluationUpdate,
        current_user: User
    ) -> Optional[CompetenceEvaluationResponse]:
        """Mettre à jour une évaluation"""
        evaluation = self.evaluation_repository.get_by_id(evaluation_id)
        if not evaluation:
            return None
        
        # Vérification: seul l'évaluateur ou coordinatrice peut modifier
        if not self._can_edit_evaluation(evaluation, current_user):
            raise PermissionError("Seul l'évaluateur ou la coordinatrice peut modifier cette évaluation")
        
        # Mise à jour
        update_dict = evaluation_data.model_dump(exclude_unset=True)
        updated = self.evaluation_repository.update(evaluation_id, **update_dict)
        
        return CompetenceEvaluationResponse.model_validate(updated) if updated else None

    async def delete_evaluation(
        self,
        evaluation_id: int,
        current_user: User
    ) -> bool:
        """Supprimer une évaluation"""
        evaluation = self.evaluation_repository.get_by_id(evaluation_id)
        if not evaluation:
            return False
        
        # Vérification: seul l'évaluateur ou coordinatrice peut supprimer
        if not self._can_edit_evaluation(evaluation, current_user):
            raise PermissionError("Seul l'évaluateur ou la coordinatrice peut supprimer cette évaluation")
        
        return self.evaluation_repository.delete(evaluation_id)

    async def get_apprenti_grid(
        self,
        apprenti_id: int,
        semester: Optional[str],
        current_user: User
    ) -> CompetenceGridResponse:
        """
        Récupérer la grille de compétences complète d'un apprenti.
        Retourne tous les templates avec leurs évaluations existantes.
        """
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux compétences de cet apprenti")
        
        # Récupérer tous les templates actifs
        templates = self.template_repository.list_all(active_only=True, limit=1000)
        
        # Récupérer les évaluations de l'apprenti
        evaluations = self.evaluation_repository.list_by_apprenti(apprenti_id, semester)
        
        # Grouper les évaluations par template
        evaluations_by_template = {}
        for eval in evaluations:
            if eval.competence_template_id not in evaluations_by_template:
                evaluations_by_template[eval.competence_template_id] = []
            evaluations_by_template[eval.competence_template_id].append(eval)
        
        # Construire les lignes de la grille
        rows = []
        evaluated_count = 0
        total_rating = 0.0
        rating_count = 0
        
        for template in templates:
            evals = evaluations_by_template.get(template.id, [])
            eval_responses = []
            
            for eval in evals:
                # Convertir l'évaluation en dict
                eval_dict = {
                    'id': eval.id,
                    'competence_template_id': eval.competence_template_id,
                    'apprenti_id': eval.apprenti_id,
                    'rating': eval.rating,
                    'semester': eval.semester,
                    'comments': eval.comments,
                    'evaluator_id': eval.evaluator_id,
                    'evaluation_date': eval.evaluation_date,
                    'created_at': eval.created_at,
                    'updated_at': eval.updated_at,
                }
                
                # Ajouter les informations de l'évaluateur si disponible
                if eval.evaluator:
                    from app.schemas.competence_evaluation import EvaluatorInfo
                    eval_dict['evaluator'] = EvaluatorInfo(
                        id=eval.evaluator.id,
                        first_name=eval.evaluator.first_name,
                        last_name=eval.evaluator.last_name,
                        role=eval.evaluator.role.value
                    )
                
                eval_responses.append(CompetenceEvaluationResponse(**eval_dict))
            
            if eval_responses:
                evaluated_count += 1
                # Calculer la moyenne des ratings pour ce template
                avg = sum(e.rating for e in eval_responses) / len(eval_responses)
                total_rating += avg
                rating_count += 1
            
            rows.append(CompetenceGridRow(
                template_id=template.id,
                template_name=template.name,
                template_category=template.category,
                template_description=template.description,
                display_order=template.display_order,
                evaluations=eval_responses
            ))
        
        # Trier par display_order
        rows.sort(key=lambda r: r.display_order)
        
        average_rating = (total_rating / rating_count) if rating_count > 0 else None
        
        return CompetenceGridResponse(
            apprenti_id=apprenti_id,
            semester=semester,
            rows=rows,
            total_competences=len(templates),
            evaluated_count=evaluated_count,
            average_rating=round(average_rating, 2) if average_rating else None
        )

    async def list_my_evaluations(
        self,
        current_user: User
    ) -> List[CompetenceEvaluationResponse]:
        """Lister toutes mes évaluations (en tant qu'évaluateur)"""
        if current_user.role not in [
            UserRole.TUTEUR_PEDAGOGIQUE,
            UserRole.MAITRE_APPRENTISSAGE,
            UserRole.RH_ENTREPRISE,
            UserRole.COORDINATRICE
        ]:
            raise PermissionError("Seuls les évaluateurs peuvent accéder à cette ressource")
        
        evaluations = self.evaluation_repository.list_by_evaluator(current_user.id)
        return [CompetenceEvaluationResponse.model_validate(e) for e in evaluations]

    # Méthodes de vérification des permissions

    def _can_evaluate_apprenti(self, apprenti_id: int, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut évaluer cet apprenti"""
        # Coordinatrice: tous les apprentis
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        # Tuteur/MA/RH: ses apprentis assignés
        if current_user.role in [UserRole.TUTEUR_PEDAGOGIQUE, UserRole.MAITRE_APPRENTISSAGE, UserRole.RH_ENTREPRISE]:
            return apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        return False

    def _can_access_apprenti(self, apprenti_id: int, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder aux données d'un apprenti"""
        # Apprenti: ses propres données
        if current_user.role == UserRole.APPRENTI:
            return apprenti_id == current_user.id
        
        # Coordinatrice: tous les apprentis
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        # Tuteur/MA/RH: ses apprentis assignés
        if current_user.role in [UserRole.TUTEUR_PEDAGOGIQUE, UserRole.MAITRE_APPRENTISSAGE, UserRole.RH_ENTREPRISE]:
            return apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        return False

    def _can_access_evaluation(self, evaluation, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut voir cette évaluation"""
        # Apprenti: ses propres évaluations
        if current_user.role == UserRole.APPRENTI:
            return evaluation.apprenti_id == current_user.id
        
        # Évaluateur: ses évaluations
        if evaluation.evaluator_id == current_user.id:
            return True
        
        # Coordinatrice: toutes les évaluations
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        # Tuteur/MA/RH: évaluations de ses apprentis
        if current_user.role in [UserRole.TUTEUR_PEDAGOGIQUE, UserRole.MAITRE_APPRENTISSAGE, UserRole.RH_ENTREPRISE]:
            return evaluation.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        return False

    def _can_edit_evaluation(self, evaluation, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut modifier/supprimer cette évaluation"""
        # Coordinatrice: toutes les évaluations
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        # Évaluateur original: sa propre évaluation
        if evaluation.evaluator_id == current_user.id:
            return True
        
        return False
