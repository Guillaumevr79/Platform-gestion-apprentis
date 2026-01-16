"""Service pour gérer les évaluations."""
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime
from app.repositories.sql_repositories import EvaluationRepository
from app.schemas.evaluation import EvaluationCreate, EvaluationUpdate, EvaluationResponse
from app.db.sql_models import UserRole, User
from app.services.email_notification_service import get_email_notification_service


class EvaluationService:
    """Service pour les opérations d'évaluation."""

    def __init__(self, db: Session):
        self.db = db
        self.email_service = get_email_notification_service()
        self.repo = EvaluationRepository(db)

    async def create_evaluation(
        self, 
        evaluation_data: EvaluationCreate,
        current_user: User
    ) -> EvaluationResponse:
        """Créer une évaluation."""
        # Seul le tuteur pédagogique peut évaluer
        if current_user.role != UserRole.TUTEUR_PEDAGOGIQUE:
            raise PermissionError("Seul un tuteur pédagogique peut créer une évaluation")
        
        # Au moins un type de rendu doit être fourni
        if not evaluation_data.deliverable_id and not evaluation_data.journal_id:
            raise ValueError("Un livrable ou un journal doit être spécifié")
        
        # Vérifier que le score est entre 0 et 20
        if not 0 <= evaluation_data.score <= 20:
            raise ValueError("Le score doit être entre 0 et 20")
        
        evaluation = self.repo.create(
            ma_id=current_user.id,
            apprenti_id=evaluation_data.apprenti_id,
            deliverable_id=evaluation_data.deliverable_id,
            journal_id=evaluation_data.journal_id,
            score=evaluation_data.score,
            comment=evaluation_data.comment
        )
        
        # Envoyer une notification par email à l'apprenti
        try:
            apprenti = self.repo.db.query(User).filter(User.id == evaluation_data.apprenti_id).first()
            if apprenti and apprenti.email:
                self.email_service.send_evaluation_notification(
                    recipient_email=apprenti.email,
                    recipient_name=f"{apprenti.first_name} {apprenti.last_name}",
                    evaluator_name=f"{current_user.first_name} {current_user.last_name}",
                    score=evaluation_data.score
                )
        except Exception as e:
            print(f"[evaluation_service] Error sending email notification: {e}")
        
        return EvaluationResponse.from_orm(evaluation)

    async def get_evaluation(self, evaluation_id: int) -> Optional[EvaluationResponse]:
        """Récupérer une évaluation par ID."""
        evaluation = self.repo.get_by_id(evaluation_id)
        if evaluation:
            return EvaluationResponse.from_orm(evaluation)
        return None

    async def get_apprenti_evaluations(
        self, 
        apprenti_id: int,
        skip: int = 0,
        limit: int = 50
    ) -> List[EvaluationResponse]:
        """Récupérer toutes les évaluations d'un apprenti."""
        evaluations = self.repo.get_by_apprenti(apprenti_id, skip, limit)
        return [EvaluationResponse.from_orm(e) for e in evaluations]

    async def get_ma_evaluations(
        self, 
        ma_id: int,
        skip: int = 0,
        limit: int = 50
    ) -> List[EvaluationResponse]:
        """Récupérer toutes les évaluations données par un tuteur pédagogique."""
        evaluations = self.repo.get_by_ma(ma_id, skip, limit)
        return [EvaluationResponse.from_orm(e) for e in evaluations]

    async def update_evaluation(
        self, 
        evaluation_id: int,
        evaluation_data: EvaluationUpdate,
        current_user: User
    ) -> Optional[EvaluationResponse]:
        """Mettre à jour une évaluation."""
        evaluation = self.repo.get_by_id(evaluation_id)
        if not evaluation:
            return None
        
        # Vérifier que c'est le tuteur pédagogique qui a créé l'évaluation
        if evaluation.ma_id != current_user.id and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seul le tuteur pédagogique (ou la coordinatrice) peut modifier cette évaluation")
        
        # Vérifier le score
        if not 0 <= evaluation_data.score <= 20:
            raise ValueError("Le score doit être entre 0 et 20")
        
        evaluation = self.repo.update(evaluation_id, evaluation_data)
        return EvaluationResponse.from_orm(evaluation)

    async def delete_evaluation(
        self, 
        evaluation_id: int,
        current_user: User
    ) -> bool:
        """Supprimer une évaluation."""
        evaluation = self.repo.get_by_id(evaluation_id)
        if not evaluation:
            return False
        
        # Vérifier que c'est le tuteur pédagogique qui a créé l'évaluation
        if evaluation.ma_id != current_user.id and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seul le tuteur pédagogique (ou la coordinatrice) peut supprimer cette évaluation")
        
        return self.repo.delete(evaluation_id)

    async def get_deliverable_evaluations(
        self, 
        deliverable_id: int
    ) -> List[EvaluationResponse]:
        """Récupérer les évaluations d'un livrable."""
        evaluations = self.repo.get_by_deliverable(deliverable_id)
        return [EvaluationResponse.from_orm(e) for e in evaluations]

    async def get_journal_evaluations(
        self, 
        journal_id: int
    ) -> List[EvaluationResponse]:
        """Récupérer les évaluations d'un journal."""
        evaluations = self.repo.get_by_journal(journal_id)
        return [EvaluationResponse.from_orm(e) for e in evaluations]

    async def get_all_evaluations(
        self,
        skip: int = 0,
        limit: int = 100,
        apprenti_id: int = None,
        promotion_id: int = None,
        min_score: int = None,
        max_score: int = None
    ) -> List[EvaluationResponse]:
        """Récupérer toutes les évaluations avec filtres optionnels (coordinatrice)."""
        from sqlalchemy import select, and_
        from app.db.sql_models import Evaluation, User
        
        query = select(Evaluation)
        
        # Filtre par promotion via l'apprenti
        if promotion_id:
            query = query.join(User, Evaluation.apprenti_id == User.id).where(User.promotion_id == promotion_id)
        
        if apprenti_id:
            query = query.where(Evaluation.apprenti_id == apprenti_id)
        if min_score is not None:
            query = query.where(Evaluation.score >= min_score)
        if max_score is not None:
            query = query.where(Evaluation.score <= max_score)
        
        query = query.offset(skip).limit(limit)
        result = self.db.execute(query)
        evaluations = result.scalars().all()
        return [EvaluationResponse.from_orm(e) for e in evaluations]
