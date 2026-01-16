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

    def _enrich_journal_with_template(self, journal) -> JournalResponse:
        """Enrichit un journal avec les informations du template"""
        from app.db.sql_models import JournalTemplate
        from sqlalchemy import select

        # Récupérer le template
        stmt = select(JournalTemplate).where(JournalTemplate.id == journal.template_id)
        result = self.journal_repository.db.execute(stmt)
        template = result.scalars().first()

        # Créer la réponse
        response = JournalResponse.model_validate(journal)

        # Ajouter les infos du template
        if template:
            response.deadline = template.deadline
            response.template_title = template.title
            response.template_description = template.description

        return response

    async def create_journal(self, journal_data: JournalCreate, current_user: User) -> JournalResponse:
        """Créer un journal de formation basé sur un template"""
        # Vérification: apprenti ne peut créer que son propre journal
        if current_user.role == UserRole.APPRENTI and journal_data.apprenti_id != current_user.id:
            raise ValueError("Un apprenti ne peut créer que son propre journal")

        # Vérification: l'apprenti existe
        apprenti = self.user_repository.get_by_id(str(journal_data.apprenti_id))
        if not apprenti or apprenti.role != UserRole.APPRENTI:
            raise ValueError("Apprenti introuvable")

        # Vérification: le template existe et est accessible pour cet apprenti
        from app.db.sql_models import JournalTemplate
        from sqlalchemy import select
        stmt = select(JournalTemplate).where(JournalTemplate.id == journal_data.template_id)
        result = self.journal_repository.db.execute(stmt)
        template = result.scalars().first()

        if not template:
            raise ValueError("Template de journal introuvable")

        # Vérifier que l'apprenti fait partie de la promotion du template
        if apprenti.promotion_id != template.promotion_id:
            raise ValueError("Ce template n'est pas accessible pour cet apprenti (promotion différente)")

        journal = self.journal_repository.create(
            apprenti_id=journal_data.apprenti_id,
            template_id=journal_data.template_id,
            status=journal_data.status
        )
        return self._enrich_journal_with_template(journal)

    async def get_journal(self, journal_id: int, current_user: User) -> Optional[JournalResponse]:
        """Récupérer un journal par ID"""
        journal = self.journal_repository.get_by_id(journal_id)
        if not journal:
            return None

        # Vérification des permissions
        if not self._can_access_journal(journal, current_user):
            raise PermissionError("Accès refusé à ce journal")

        return self._enrich_journal_with_template(journal)

    async def list_journals_by_apprenti(self, apprenti_id: int, current_user: User,
                                       skip: int = 0, limit: int = 100) -> List[JournalResponse]:
        """Lister les journaux d'un apprenti (MA1)"""
        # Vérification des permissions
        if not self._can_access_apprenti(apprenti_id, current_user):
            raise PermissionError("Accès refusé aux journaux de cet apprenti")

        journals = self.journal_repository.list_by_apprenti(apprenti_id, skip, limit)
        
        # Filtrer les brouillons pour les responsables (sauf si c'est l'apprenti lui-même)
        if current_user.role != UserRole.APPRENTI and current_user.id != apprenti_id:
            journals = [j for j in journals if j.status != 'draft']
        
        return [self._enrich_journal_with_template(j) for j in journals]

    async def list_my_apprentis_journals(self, current_user: User,
                                        skip: int = 0, limit: int = 100) -> List[JournalResponse]:
        """Lister les journaux de tous mes apprentis (pour MA/tuteur) ou mes propres journaux (apprenti)"""
        if current_user.role == UserRole.APPRENTI:
            # Un apprenti récupère ses propres journaux (tous les statuts)
            journals = self.journal_repository.list_by_apprenti(current_user.id, skip, limit)
            return [self._enrich_journal_with_template(j) for j in journals]

        elif current_user.role in [UserRole.MAITRE_APPRENTISSAGE, UserRole.TUTEUR_PEDAGOGIQUE, UserRole.RH_ENTREPRISE]:
            # Un MA/tuteur/RH récupère les journaux de ses apprentis (SAUF les brouillons)
            apprenti_ids = self.user_repository.get_apprentis_ids_for_ma(current_user.id)

            if not apprenti_ids:
                return []

            journals = self.journal_repository.list_by_apprentis(apprenti_ids, skip, limit)
            # Filtrer les brouillons pour les responsables
            journals = [j for j in journals if j.status != 'draft']
            return [self._enrich_journal_with_template(j) for j in journals]

        elif current_user.role == UserRole.COORDINATRICE:
            # La coordinatrice peut voir tous les journaux (y compris les brouillons)
            journals = self.journal_repository.list_all(skip, limit)
            return [self._enrich_journal_with_template(j) for j in journals]

        else:
            raise PermissionError("Seuls les apprentis, maîtres d'apprentissage, tuteurs pédagogiques et coordinatrices peuvent accéder à cette ressource")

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
        if journal_data.date is not None:
            journal.date = journal_data.date
        if journal_data.status is not None:
            journal.status = journal_data.status

        # Mise à jour des périodes
        if journal_data.periodes is not None:
            # Supprimer les anciennes périodes
            from app.db.sql_models import JournalPeriode
            self.journal_repository.db.query(JournalPeriode).filter(
                JournalPeriode.journal_id == journal_id
            ).delete()

            # Ajouter les nouvelles périodes
            for periode_data in journal_data.periodes:
                periode = JournalPeriode(
                    journal_id=journal_id,
                    date_debut=periode_data.date_debut,
                    date_fin=periode_data.date_fin,
                    description_missions=periode_data.description_missions,
                    created_at=datetime.utcnow(),
                    updated_at=datetime.utcnow()
                )
                self.journal_repository.db.add(periode)

        journal.updated_at = datetime.utcnow()
        self.journal_repository.db.commit()
        self.journal_repository.db.refresh(journal)

        return self._enrich_journal_with_template(journal)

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

        # MA/tuteur/RH: journaux de ses apprentis (requête directe)
        if current_user.role in [UserRole.MAITRE_APPRENTISSAGE, UserRole.TUTEUR_PEDAGOGIQUE, UserRole.RH_ENTREPRISE]:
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

        # MA/tuteur/RH: ses apprentis assignés (requête directe)
        if current_user.role in [UserRole.MAITRE_APPRENTISSAGE, UserRole.TUTEUR_PEDAGOGIQUE, UserRole.RH_ENTREPRISE]:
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
        # La deadline est maintenant dans le template
        from app.db.sql_models import JournalTemplate
        from sqlalchemy import select
        stmt = select(JournalTemplate).where(JournalTemplate.id == journal.template_id)
        result = self.journal_repository.db.execute(stmt)
        template = result.scalars().first()

        if not template:
            return False

        now = datetime.utcnow()
        return now <= template.deadline
