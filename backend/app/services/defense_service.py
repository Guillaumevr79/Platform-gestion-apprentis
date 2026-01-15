"""
Service pour la gestion des défenses et soutenances.
"""
from datetime import datetime
from typing import List, Optional
from sqlalchemy.orm import Session
from app.db.sql_models import (
    DefenseSession, Defense, Jury, DefenseEvaluation, User, 
    UserRole, jury_member_table
)
from app.schemas.defense import (
    DefenseSessionCreate, DefenseSessionUpdate, DefenseSessionResponse,
    DefenseCreate, DefenseUpdate, DefenseResponse,
    JuryCreate, JuryUpdate, JuryResponse,
    DefenseEvaluationCreate, DefenseEvaluationResponse
)


class DefenseService:
    """Service pour gérer les défenses et soutenances."""

    def __init__(self, db: Session):
        self.db = db

    # ============================================================
    # Sessions de soutenances
    # ============================================================

    def create_defense_session(
        self,
        session_data: DefenseSessionCreate,
        current_user: User
    ) -> DefenseSessionResponse:
        """Créer une session de soutenance (coordinatrice uniquement)."""
        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut créer des sessions de soutenance")

        db_session = DefenseSession(
            title=session_data.title,
            description=session_data.description,
            promotion_id=session_data.promotion_id,
            start_date=session_data.start_date,
            end_date=session_data.end_date,
            location=session_data.location,
            created_by=current_user.id
        )
        self.db.add(db_session)
        self.db.commit()
        self.db.refresh(db_session)
        return DefenseSessionResponse.model_validate(db_session)

    def get_defense_session(self, session_id: int) -> Optional[DefenseSessionResponse]:
        """Récupérer une session de soutenance."""
        session = self.db.query(DefenseSession).filter(
            DefenseSession.id == session_id
        ).first()
        if not session:
            return None
        return DefenseSessionResponse.model_validate(session)

    def list_defense_sessions(
        self,
        promotion_id: Optional[int] = None,
        skip: int = 0,
        limit: int = 100
    ) -> List[DefenseSessionResponse]:
        """Lister les sessions de soutenance."""
        query = self.db.query(DefenseSession)
        
        if promotion_id:
            query = query.filter(DefenseSession.promotion_id == promotion_id)
        
        sessions = query.offset(skip).limit(limit).all()
        return [DefenseSessionResponse.model_validate(s) for s in sessions]

    def update_defense_session(
        self,
        session_id: int,
        session_data: DefenseSessionUpdate,
        current_user: User
    ) -> DefenseSessionResponse:
        """Mettre à jour une session de soutenance."""
        session = self.db.query(DefenseSession).filter(
            DefenseSession.id == session_id
        ).first()
        
        if not session:
            raise ValueError("Session introuvable")
        
        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut modifier les sessions")

        if session_data.title:
            session.title = session_data.title
        if session_data.description is not None:
            session.description = session_data.description
        if session_data.start_date:
            session.start_date = session_data.start_date
        if session_data.end_date:
            session.end_date = session_data.end_date
        if session_data.location is not None:
            session.location = session_data.location
        if session_data.status:
            session.status = session_data.status

        session.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(session)
        return DefenseSessionResponse.model_validate(session)

    # ============================================================
    # Jurys
    # ============================================================

    def create_jury(
        self,
        jury_data: JuryCreate,
        current_user: User
    ) -> JuryResponse:
        """Créer un jury (coordinatrice uniquement)."""
        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut créer des jurys")

        # Vérifier que la session existe
        session = self.db.query(DefenseSession).filter(
            DefenseSession.id == jury_data.session_id
        ).first()
        if not session:
            raise ValueError("Session introuvable")

        jury = Jury(
            session_id=jury_data.session_id,
            title=jury_data.title,
            description=jury_data.description
        )
        self.db.add(jury)
        self.db.flush()

        # Ajouter les membres du jury
        for member in jury_data.members:
            user = self.db.query(User).filter(User.id == member.user_id).first()
            if not user:
                raise ValueError(f"Utilisateur {member.user_id} introuvable")
            
            # Vérifier que l'utilisateur a le rôle approprié
            valid_roles = [
                UserRole.INTERVENANT,
                UserRole.MAITRE_APPRENTISSAGE,
                UserRole.TUTEUR_PEDAGOGIQUE
            ]
            if user.role not in valid_roles and member.role != "professeur":
                raise ValueError(f"L'utilisateur {user.email} n'a pas un rôle valide pour le jury")
            
            jury.members.append(user)

        self.db.commit()
        self.db.refresh(jury)
        return JuryResponse.model_validate(jury)

    def get_jury(self, jury_id: int) -> Optional[JuryResponse]:
        """Récupérer un jury."""
        jury = self.db.query(Jury).filter(Jury.id == jury_id).first()
        if not jury:
            return None
        return JuryResponse.model_validate(jury)

    def list_juries_by_session(
        self,
        session_id: int,
        skip: int = 0,
        limit: int = 100
    ) -> List[JuryResponse]:
        """Lister les jurys d'une session."""
        juries = self.db.query(Jury).filter(
            Jury.session_id == session_id
        ).offset(skip).limit(limit).all()
        return [JuryResponse.model_validate(j) for j in juries]

    def update_jury(
        self,
        jury_id: int,
        jury_data: JuryUpdate,
        current_user: User
    ) -> JuryResponse:
        """Mettre à jour un jury."""
        jury = self.db.query(Jury).filter(Jury.id == jury_id).first()
        if not jury:
            raise ValueError("Jury introuvable")

        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut modifier les jurys")

        if jury_data.title:
            jury.title = jury_data.title
        if jury_data.description is not None:
            jury.description = jury_data.description
        
        # Mettre à jour les membres si fournis
        if jury_data.members is not None:
            jury.members.clear()
            for member in jury_data.members:
                user = self.db.query(User).filter(User.id == member.user_id).first()
                if not user:
                    raise ValueError(f"Utilisateur {member.user_id} introuvable")
                jury.members.append(user)

        jury.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(jury)
        return JuryResponse.model_validate(jury)

    # ============================================================
    # Défenses
    # ============================================================

    def create_defense(
        self,
        defense_data: DefenseCreate,
        current_user: User
    ) -> DefenseResponse:
        """Créer une soutenance."""
        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut créer des soutenances")

        # Vérifier que la session existe
        session = self.db.query(DefenseSession).filter(
            DefenseSession.id == defense_data.session_id
        ).first()
        if not session:
            raise ValueError("Session introuvable")

        # Vérifier que l'apprenti existe
        apprenti = self.db.query(User).filter(
            User.id == defense_data.apprenti_id,
            User.role == UserRole.APPRENTI
        ).first()
        if not apprenti:
            raise ValueError("Apprenti introuvable")

        defense = Defense(
            session_id=defense_data.session_id,
            apprenti_id=defense_data.apprenti_id,
            jury_id=defense_data.jury_id,
            title=defense_data.title,
            description=defense_data.description,
            start_time=defense_data.start_time,
            end_time=defense_data.end_time,
            location=defense_data.location
        )
        self.db.add(defense)
        self.db.commit()
        self.db.refresh(defense)
        
        return self._format_defense_response(defense)

    def get_defense(self, defense_id: int) -> Optional[DefenseResponse]:
        """Récupérer une soutenance."""
        defense = self.db.query(Defense).filter(Defense.id == defense_id).first()
        if not defense:
            return None
        return self._format_defense_response(defense)

    def list_defenses_by_session(
        self,
        session_id: int,
        skip: int = 0,
        limit: int = 100
    ) -> List[DefenseResponse]:
        """Lister les soutenances d'une session."""
        defenses = self.db.query(Defense).filter(
            Defense.session_id == session_id
        ).offset(skip).limit(limit).all()
        return [self._format_defense_response(d) for d in defenses]

    def list_my_defenses_to_evaluate(
        self,
        current_user: User,
        skip: int = 0,
        limit: int = 100
    ) -> List[DefenseResponse]:
        """Lister les soutenances que l'utilisateur doit évaluer (en tant que juré)."""
        # Récupérer tous les jurys où l'utilisateur est membre
        juries = self.db.query(Jury).join(
            jury_member_table,
            Jury.id == jury_member_table.c.jury_id
        ).filter(
            jury_member_table.c.user_id == current_user.id
        ).all()

        jury_ids = [j.id for j in juries]
        if not jury_ids:
            return []

        # Récupérer les défenses associées à ces jurys
        defenses = self.db.query(Defense).filter(
            Defense.jury_id.in_(jury_ids)
        ).offset(skip).limit(limit).all()

        return [self._format_defense_response(d) for d in defenses]

    def update_defense(
        self,
        defense_id: int,
        defense_data: DefenseUpdate,
        current_user: User
    ) -> DefenseResponse:
        """Mettre à jour une soutenance."""
        defense = self.db.query(Defense).filter(Defense.id == defense_id).first()
        if not defense:
            raise ValueError("Soutenance introuvable")

        if current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule la coordinatrice peut modifier les soutenances")

        if defense_data.title:
            defense.title = defense_data.title
        if defense_data.description is not None:
            defense.description = defense_data.description
        if defense_data.start_time:
            defense.start_time = defense_data.start_time
        if defense_data.end_time:
            defense.end_time = defense_data.end_time
        if defense_data.location is not None:
            defense.location = defense_data.location
        if defense_data.jury_id is not None:
            defense.jury_id = defense_data.jury_id
        if defense_data.status:
            defense.status = defense_data.status
        if defense_data.grade is not None:
            defense.grade = defense_data.grade
        if defense_data.feedback is not None:
            defense.feedback = defense_data.feedback

        defense.updated_at = datetime.utcnow()
        self.db.commit()
        self.db.refresh(defense)
        
        return self._format_defense_response(defense)

    # ============================================================
    # Évaluations
    # ============================================================

    def create_evaluation(
        self,
        defense_id: int,
        evaluation_data: DefenseEvaluationCreate,
        current_user: User
    ) -> DefenseEvaluationResponse:
        """Créer une évaluation de soutenance."""
        # Vérifier que la défense existe
        defense = self.db.query(Defense).filter(Defense.id == defense_id).first()
        if not defense:
            raise ValueError("Soutenance introuvable")

        # Vérifier que l'utilisateur est membre du jury
        if not defense.jury:
            raise ValueError("Le jury n'a pas été assigné à cette soutenance")

        is_jury_member = current_user in defense.jury.members
        if not is_jury_member and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Vous n'êtes pas membre du jury pour cette soutenance")

        # Vérifier qu'il n'y a pas déjà une évaluation
        existing = self.db.query(DefenseEvaluation).filter(
            DefenseEvaluation.defense_id == defense_id,
            DefenseEvaluation.evaluator_id == current_user.id
        ).first()
        if existing:
            raise ValueError("Vous avez déjà évalué cette soutenance")

        evaluation = DefenseEvaluation(
            defense_id=defense_id,
            evaluator_id=current_user.id,
            rating=evaluation_data.rating,
            technical_score=evaluation_data.technical_score,
            presentation_score=evaluation_data.presentation_score,
            comments=evaluation_data.comments
        )
        self.db.add(evaluation)
        self.db.commit()
        self.db.refresh(evaluation)
        return DefenseEvaluationResponse.model_validate(evaluation)

    def get_evaluations_for_defense(self, defense_id: int) -> List[DefenseEvaluationResponse]:
        """Récupérer les évaluations d'une soutenance."""
        evaluations = self.db.query(DefenseEvaluation).filter(
            DefenseEvaluation.defense_id == defense_id
        ).all()
        return [DefenseEvaluationResponse.model_validate(e) for e in evaluations]

    # ============================================================
    # Helpers
    # ============================================================

    def _format_defense_response(self, defense: Defense) -> DefenseResponse:
        """Formater une réponse de défense avec les infos de l'apprenti."""
        return DefenseResponse(
            id=defense.id,
            session_id=defense.session_id,
            apprenti_id=defense.apprenti_id,
            jury_id=defense.jury_id,
            title=defense.title,
            description=defense.description,
            start_time=defense.start_time,
            end_time=defense.end_time,
            location=defense.location,
            status=defense.status,
            grade=defense.grade,
            feedback=defense.feedback,
            apprenti_first_name=defense.apprenti.first_name,
            apprenti_last_name=defense.apprenti.last_name,
            apprenti_email=defense.apprenti.email,
            evaluations=[
                DefenseEvaluationResponse.model_validate(e)
                for e in defense.evaluations
            ],
            created_at=defense.created_at,
            updated_at=defense.updated_at
        )
