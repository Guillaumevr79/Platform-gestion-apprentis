"""
Service métier pour les commentaires (MA3).
"""
from typing import List, Optional
from app.repositories.sql_repositories import CommentRepository, JournalRepository, DeliverableRepository, UserRepository
from app.schemas.comment import CommentCreate, CommentUpdate, CommentResponse
from app.db.sql_models import User, UserRole
from app.services.email_notification_service import get_email_notification_service


class CommentService:
    """Service pour gérer les commentaires"""

    def __init__(self, comment_repository: CommentRepository, journal_repository: JournalRepository,
                 deliverable_repository: DeliverableRepository, user_repository: UserRepository):
        self.comment_repository = comment_repository
        self.journal_repository = journal_repository
        self.deliverable_repository = deliverable_repository
        self.user_repository = user_repository
        self.email_service = get_email_notification_service()

    async def create_comment(self, comment_data: CommentCreate, current_user: User) -> CommentResponse:
        """Créer un commentaire (MA3)"""
        # Vérification: au moins un target (journal ou deliverable)
        if not comment_data.journal_id and not comment_data.deliverable_id:
            raise ValueError("Au moins journal_id ou deliverable_id doit être fourni")
        
        # Vérification: le journal/deliverable existe et l'utilisateur y a accès
        if comment_data.journal_id:
            journal = self.journal_repository.get_by_id(comment_data.journal_id)
            if not journal:
                raise ValueError("Journal introuvable")
            if not self._can_comment_journal(journal, current_user):
                raise PermissionError("Accès refusé pour commenter ce journal")
        
        if comment_data.deliverable_id:
            deliverable = self.deliverable_repository.get_by_id(comment_data.deliverable_id)
            if not deliverable:
                raise ValueError("Livrable introuvable")
            if not self._can_comment_deliverable(deliverable, current_user):
                raise PermissionError("Accès refusé pour commenter ce livrable")

        comment = self.comment_repository.create(
            author_id=current_user.id,
            content=comment_data.content,
            journal_id=comment_data.journal_id,
            deliverable_id=comment_data.deliverable_id
        
        # Envoyer une notification par email à l'apprenti
        try:
            if comment_data.journal_id:
                journal = self.journal_repository.get_by_id(comment_data.journal_id)
                if journal and journal.apprenti:
                    self.email_service.send_comment_notification(
                        recipient_email=journal.apprenti.email,
                        recipient_name=f"{journal.apprenti.first_name} {journal.apprenti.last_name}",
                        author_name=f"{current_user.first_name} {current_user.last_name}",
                        document_type="journal",
                        document_title=journal.template.title,
                        comment_content=comment_data.content
                    )
            
            if comment_data.deliverable_id:
                deliverable = self.deliverable_repository.get_by_id(comment_data.deliverable_id)
                if deliverable and deliverable.apprenti:
                    self.email_service.send_comment_notification(
                        recipient_email=deliverable.apprenti.email,
                        recipient_name=f"{deliverable.apprenti.first_name} {deliverable.apprenti.last_name}",
                        author_name=f"{current_user.first_name} {current_user.last_name}",
                        document_type="livrable",
                        document_title=deliverable.title,
                        comment_content=comment_data.content
                    )
        except Exception as e:
            print(f"[comment_service] Error sending email notification: {e}")
        
        )
        return CommentResponse.model_validate(comment)

    async def get_comment(self, comment_id: int, current_user: User) -> Optional[CommentResponse]:
        """Récupérer un commentaire par ID"""
        comment = self.comment_repository.get_by_id(comment_id)
        if not comment:
            return None
        
        # Vérification des permissions (accès via le journal/deliverable parent)
        if comment.journal_id:
            journal = self.journal_repository.get_by_id(comment.journal_id)
            if not self._can_access_journal(journal, current_user):
                raise PermissionError("Accès refusé à ce commentaire")
        
        if comment.deliverable_id:
            deliverable = self.deliverable_repository.get_by_id(comment.deliverable_id)
            if not self._can_access_deliverable(deliverable, current_user):
                raise PermissionError("Accès refusé à ce commentaire")
        
        return CommentResponse.model_validate(comment)

    async def list_comments_by_journal(self, journal_id: int, current_user: User) -> List[CommentResponse]:
        """Lister les commentaires d'un journal"""
        journal = self.journal_repository.get_by_id(journal_id)
        if not journal:
            raise ValueError("Journal introuvable")
        
        if not self._can_access_journal(journal, current_user):
            raise PermissionError("Accès refusé aux commentaires de ce journal")

        comments = self.comment_repository.list_by_journal(journal_id)
        return [CommentResponse.model_validate(c) for c in comments]

    async def list_comments_by_deliverable(self, deliverable_id: int, current_user: User) -> List[CommentResponse]:
        """Lister les commentaires d'un livrable"""
        deliverable = self.deliverable_repository.get_by_id(deliverable_id)
        if not deliverable:
            raise ValueError("Livrable introuvable")
        
        if not self._can_access_deliverable(deliverable, current_user):
            raise PermissionError("Accès refusé aux commentaires de ce livrable")

        comments = self.comment_repository.list_by_deliverable(deliverable_id)
        return [CommentResponse.model_validate(c) for c in comments]

    async def update_comment(self, comment_id: int, comment_data: CommentUpdate, 
                           current_user: User) -> Optional[CommentResponse]:
        """Mettre à jour un commentaire"""
        comment = self.comment_repository.get_by_id(comment_id)
        if not comment:
            return None
        
        # Vérification: seul l'auteur ou coordinatrice peut éditer
        if comment.author_id != current_user.id and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Accès refusé pour modifier ce commentaire")

        updated = self.comment_repository.update(comment_id, comment_data.content)
        return CommentResponse.model_validate(updated) if updated else None

    async def delete_comment(self, comment_id: int, current_user: User) -> bool:
        """Supprimer un commentaire"""
        comment = self.comment_repository.get_by_id(comment_id)
        if not comment:
            return False
        
        # Vérification: seul l'auteur ou coordinatrice peut supprimer
        if comment.author_id != current_user.id and current_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Accès refusé pour supprimer ce commentaire")

        return self.comment_repository.delete(comment_id)

    def _can_comment_journal(self, journal, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut commenter le journal"""
        # Apprenti: son propre journal
        if current_user.role == UserRole.APPRENTI:
            return journal.apprenti_id == current_user.id
        
        # MA: journaux de ses apprentis
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            return journal.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # Tuteur pédagogique: tous les journaux de sa/ses promotion(s)
        if current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            return True
        
        # Coordinatrice: tous les journaux
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False

    def _can_comment_deliverable(self, deliverable, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut commenter le livrable"""
        # Apprenti: son propre livrable
        if current_user.role == UserRole.APPRENTI:
            return deliverable.apprenti_id == current_user.id
        
        # MA: livrables de ses apprentis
        if current_user.role == UserRole.MAITRE_APPRENTISSAGE:
            return deliverable.apprenti_id in [a.id for a in current_user.apprentis_relations]
        
        # Tuteur pédagogique: tous les livrables de sa/ses promotion(s)
        if current_user.role == UserRole.TUTEUR_PEDAGOGIQUE:
            return True
        
        # Coordinatrice: tous les livrables
        if current_user.role == UserRole.COORDINATRICE:
            return True
        
        return False

    def _can_access_journal(self, journal, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder au journal"""
        return self._can_comment_journal(journal, current_user)

    def _can_access_deliverable(self, deliverable, current_user: User) -> bool:
        """Vérifier si l'utilisateur peut accéder au livrable"""
        return self._can_comment_deliverable(deliverable, current_user)
