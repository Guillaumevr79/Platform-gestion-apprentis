"""
Service métier pour les journaux de formation (MA1).
"""
from typing import List, Optional
from datetime import datetime
from app.repositories.sql_repositories import JournalRepository, UserRepository
from app.schemas.journal import JournalCreate, JournalUpdate, JournalResponse
from app.db.sql_models import User, UserRole


class JournalService:
    """Service pour gérer les journaux de formation"""

    def __init__(self, journal_repository: JournalRepository, user_repository: UserRepository):
        self.journal_repository = journal_repository
        self.user_repository = user_repository

    async def create_journal(self, journal_data: JournalCreate, current_user: User) -> JournalResponse:
        """Créer un journal de formation"""
        # Vérification: apprenti ne peut créer que son propre journal
        if current_user.role == UserRole.APPRENTI and journal_data.apprenti_id != current_user.id:
            raise ValueError("Un apprenti ne peut créer que son propre journal")

        # Vérification: l'apprenti existe
        apprenti = self.user_repository.get_by_id(str(journal_data.apprenti_id))
        if not apprenti or apprenti.role != UserRole.APPRENTI:
            raise ValueError("Apprenti introuvable")

        journal = self.journal_repository.create(
            apprenti_id=journal_data.apprenti_id,
            promotion_id=journal_data.promotion_id,
            date=journal_data.date,
            deadline=journal_data.deadline,
            description=journal_data.description,
            hours=journal_data.hours,
            status=journal_data.status
        )
        return JournalResponse.model_validate(journal)

    async def get_journal(self, journal_id: int, current_user: User) -> Optional[JournalResponse]:
        """Récupérer un journal par ID"""
        journal = self.journal_repository.get_by_id(journal_id)
        if not journal:
            return None
        
        # Vérification des permissions
        if not self._can_access_journal(journal, current_user):
            raise PermissionError("Accès refusé à ce journal")
        
        return JournalResponse.model_validate(journal)

    async def list_journals_by_apprenti(self, apprenti_id: int, current_user: User, 
                                       skip: int = 0, limit: int = 100) -> List[JournalResponse]:
        """Lister les journaux d'un apprenti (MA1)"""
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux journaux de cet apprenti")

        journals = self.journal_repository.list_by_apprenti(apprenti_id, skip, limit)
        return [JournalResponse.model_validate(j) for j in journals]

    async def list_my_apprentis_journals(self, current_user: User, 
                                        skip: int = 0, limit: int = 100) -> List[JournalResponse]:
        """Lister les journaux de tous mes apprentis (pour MA) ou mes propres journaux (apprenti)"""
        if current_user.role == UserRole.APPRENTI:
            # Un apprenti récupère ses propres journaux
            journals = self.journal_repository.list_by_apprenti(current_user.id, skip, limit)
            return [JournalResponse.model_validate(j) for j in journals]
        
        elif current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            # Un MA récupère les journaux de ses apprentis
            # Requête directe au repository pour éviter les relations lazy
            apprenti_ids = self.user_repository.get_apprentis_ids_for_ma(current_user.id)
            
            if not apprenti_ids:
                return []

            journals = self.journal_repository.list_by_apprentis(apprenti_ids, skip, limit)
            return [JournalResponse.model_validate(j) for j in journals]
        
        elif current_user.role == UserRole.COORDINATRICE:
            # La coordinatrice peut voir tous les journaux
            journals = self.journal_repository.list_all(skip, limit)
            return [JournalResponse.model_validate(j) for j in journals]
        
        else:
            raise PermissionError("Seuls les apprentis, maîtres d'apprentissage et coordinatrices peuvent accéder à cette ressource")

    async def update_journal(self, journal_id: int, journal_data: JournalUpdate,
                           current_user: User) -> Optional[JournalResponse]:
        """Mettre à jour un journal"""
        journal = self.journal_repository.get_by_id(journal_id)
        if not journal:
            return None

        # Vérification des permissions
        if not self._can_edit_journal(journal, current_user):
            raise PermissionError("Accès refusé pour modifier ce journal")

        # Vérification de la deadline (sauf pour la coordinatrice qui peut toujours modifier)
        if current_user.role != UserRole.COORDINATRICE:
            if not self._is_before_deadline(journal):
                raise PermissionError("Impossible de modifier ce journal : la date limite est dépassée")

        # Mise à jour des champs
        if journal_data.description is not None:
            journal.description = journal_data.description
        if journal_data.hours is not None:
            journal.hours = journal_data.hours
        if journal_data.date is not None:
            journal.date = journal_data.date
        if journal_data.deadline is not None:
            # Seule la coordinatrice peut modifier la deadline
            if current_user.role == UserRole.COORDINATRICE:
                journal.deadline = journal_data.deadline
            else:
                raise PermissionError("Seule la coordinatrice peut modifier la deadline")
        if journal_data.status is not None:
            journal.status = journal_data.status

        journal.updated_at = datetime.utcnow()
        self.journal_repository.db.commit()
        self.journal_repository.db.refresh(journal)

        return JournalResponse.model_validate(journal)

    async def delete_journal(self, journal_id: int, current_user: User) -> bool:
        """Supprimer un journal"""
        journal = self.journal_repository.get_by_id(journal_id)
        if not journal:
            return False

        # Vérification des permissions
        if not self._can_edit_journal(journal, current_user):
            raise PermissionError("Accès refusé pour supprimer ce journal")

        # Vérification de la deadline (sauf pour la coordinatrice qui peut toujours supprimer)
        if current_user.role != UserRole.COORDINATRICE:
            if not self._is_before_deadline(journal):
                raise PermissionError("Impossible de supprimer ce journal : la date limite est dépassée")

        return self.journal_repository.delete(journal_id)

    def _can_access_journal(self, journal, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder au journal"""
        # Apprenti: son propre journal
        if current_user.role == UserRole.APPRENTI:
            return journal.apprenti_id == current_user.id
        
        # MA: journaux de ses apprentis (requête directe)
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            apprenti_ids = self.user_repository.get_apprentis_ids_for_ma(current_user.id)
            return journal.apprenti_id in apprenti_ids
        
        # Coordinatrice: tous les journaux
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False

    def _can_access_apprenti(self, apprenti_id: int, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder aux données d'un apprenti"""
        # Apprenti: ses propres données
        if current_user.role == UserRole.APPRENTI:
            return apprenti_id == current_user.id
        
        # MA: ses apprentis assignés (requête directe)
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            apprenti_ids = self.user_repository.get_apprentis_ids_for_ma(current_user.id)
            return apprenti_id in apprenti_ids
        
        # Coordinatrice: tous les apprentis
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False

    def _can_edit_journal(self, journal, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut éditer le journal"""
        # Apprenti: son propre journal
        if current_user.role == UserRole.APPRENTI:
            return journal.apprenti_id == current_user.id

        # Coordinatrice: tous les journaux
        if current_user.role == UserRole.COORDINATRICE:
            return True

        return False

    def _is_before_deadline(self, journal) -> bool:
        """
        Vérifier si la date limite (deadline) du journal n'est pas dépassée.

        Args:
            journal: Le journal à vérifier

        Returns:
            True si la deadline n'est pas dépassée, False sinon
        """
        now = datetime.utcnow()
        return now <= journal.deadline
