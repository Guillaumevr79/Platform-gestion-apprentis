"""Service pour les conversations et messages."""
from typing import List, Optional, Tuple

from app.db.sql_models import User, UserRole
from app.repositories.sql_repositories import UserRepository, ConversationRepository, MessageRepository
from app.schemas.chat import ChatContact, ConversationResponse, MessageCreate, MessageResponse


class ChatService:
    """Messagerie interne 1-to-1."""

    def __init__(
        self,
        user_repo: UserRepository,
        convo_repo: ConversationRepository,
        message_repo: MessageRepository,
    ):
        self.user_repo = user_repo
        self.convo_repo = convo_repo
        self.message_repo = message_repo

    def _ensure_same_etablissement(self, user: User, other: User) -> None:
        if not user.etablissement_id or user.etablissement_id != other.etablissement_id:
            raise PermissionError("Conversation interdite entre etablissements differents")

    def list_contacts(self, current_user: User) -> List[ChatContact]:
        users = self.user_repo.list_by_etablissement(current_user.etablissement_id)
        contacts = []
        for user in users:
            if user.id == current_user.id:
                continue
            full_name = user.full_name or f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email
            role = user.role.value if hasattr(user.role, "value") else str(user.role)
            contacts.append(ChatContact(id=user.id, full_name=full_name, email=user.email, role=role))
        return contacts

    def _get_or_create_conversation(self, current_user: User, other_user: User):
        user1_id, user2_id = sorted([current_user.id, other_user.id])
        convo = self.convo_repo.get_by_users(user1_id, user2_id)
        if convo:
            return convo
        return self.convo_repo.create(user1_id, user2_id, current_user.etablissement_id)

    def get_or_create_conversation(self, current_user: User, other_user_id: int):
        other = self.user_repo.get_by_id(other_user_id)
        if not other:
            raise ValueError("Utilisateur introuvable")
        self._ensure_same_etablissement(current_user, other)
        return self._get_or_create_conversation(current_user, other)

    def list_conversations(self, current_user: User) -> List[ConversationResponse]:
        conversations = self.convo_repo.list_by_user(current_user.id)
        responses = []
        for convo in conversations:
            partner_id = convo.user2_id if convo.user1_id == current_user.id else convo.user1_id
            partner = self.user_repo.get_by_id(partner_id)
            if not partner:
                continue
            full_name = partner.full_name or f"{partner.first_name or ''} {partner.last_name or ''}".strip() or partner.email
            role = partner.role.value if hasattr(partner.role, "value") else str(partner.role)
            last_message = self.message_repo.get_last_message(convo.id)
            unread = self.message_repo.count_unread_for_conversation(convo.id, current_user.id)
            responses.append(
                ConversationResponse(
                    id=convo.id,
                    contact=ChatContact(id=partner.id, full_name=full_name, email=partner.email, role=role),
                    last_message=MessageResponse.model_validate(last_message) if last_message else None,
                    unread_count=unread,
                )
            )
        return responses

    def get_conversation_for_user(self, conversation_id: int, current_user: User):
        convo = self.convo_repo.get_by_id(conversation_id)
        if not convo:
            return None
        if current_user.id not in (convo.user1_id, convo.user2_id):
            raise PermissionError("Acces refuse a cette conversation")
        return convo

    def list_messages(self, conversation_id: int, current_user: User, skip: int = 0, limit: int = 200) -> List[MessageResponse]:
        convo = self.get_conversation_for_user(conversation_id, current_user)
        if not convo:
            raise ValueError("Conversation introuvable")
        messages = self.message_repo.list_by_conversation(conversation_id, skip, limit)
        return [MessageResponse.model_validate(msg) for msg in messages]

    def send_message(self, conversation_id: int, payload: MessageCreate, current_user: User) -> MessageResponse:
        convo = self.get_conversation_for_user(conversation_id, current_user)
        if not convo:
            raise ValueError("Conversation introuvable")
        if not payload.content and not payload.file_url:
            raise ValueError("Message vide")
        msg = self.message_repo.create(
            conversation_id=conversation_id,
            sender_id=current_user.id,
            content=payload.content,
            file_url=payload.file_url,
            file_name=payload.file_name,
            file_type=payload.file_type,
        )
        self.convo_repo.touch(conversation_id)
        return MessageResponse.model_validate(msg)

    def mark_conversation_read(self, conversation_id: int, current_user: User) -> int:
        convo = self.get_conversation_for_user(conversation_id, current_user)
        if not convo:
            raise ValueError("Conversation introuvable")
        return self.message_repo.mark_read_for_conversation(conversation_id, current_user.id)

    def unread_count(self, current_user: User) -> int:
        return self.message_repo.count_unread_for_user(current_user.id)

    def delete_conversation(self, conversation_id: int, current_user: User) -> bool:
        convo = self.get_conversation_for_user(conversation_id, current_user)
        if not convo:
            raise ValueError("Conversation introuvable")
        return self.convo_repo.delete(conversation_id)

    def get_recipient_id(self, conversation_id: int, sender_id: int) -> Optional[int]:
        convo = self.convo_repo.get_by_id(conversation_id)
        if not convo:
            return None
        if convo.user1_id == sender_id:
            return convo.user2_id
        if convo.user2_id == sender_id:
            return convo.user1_id
        return None
