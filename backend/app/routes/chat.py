"""Routes pour la messagerie interne."""
from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status, WebSocket, WebSocketDisconnect
from jose import JWTError, jwt

from app.core.config import settings
from app.db.sql_models import User
from app.dependencies.auth import get_current_user
from app.schemas.chat import (
    ChatContact,
    ConversationResponse,
    MessageCreate,
    MessageResponse,
    UnreadCountResponse,
)
from app.services.chat_service import ChatService


router = APIRouter(prefix="/chat", tags=["chat"])


def get_chat_service(request: Request) -> ChatService:
    return request.app.state.chat_service


@router.get("/contacts", response_model=List[ChatContact])
async def list_contacts(
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    return service.list_contacts(current_user)


@router.get("/conversations", response_model=List[ConversationResponse])
async def list_conversations(
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    try:
        return service.list_conversations(current_user)
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.post("/conversations/with/{user_id}", response_model=ConversationResponse)
async def get_or_create_conversation(
    user_id: int,
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    try:
        convo = service.get_or_create_conversation(current_user, user_id)
        conversations = service.list_conversations(current_user)
        for item in conversations:
            if item.id == convo.id:
                return item
        return conversations[0] if conversations else None
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.get("/conversations/{conversation_id}/messages", response_model=List[MessageResponse])
async def list_messages(
    conversation_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(200, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    try:
        return service.list_messages(conversation_id, current_user, skip, limit)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    try:
        deleted = service.delete_conversation(conversation_id, current_user)
        if not deleted:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation introuvable")
        return None
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.post("/conversations/{conversation_id}/messages", response_model=MessageResponse, status_code=status.HTTP_201_CREATED)
async def send_message(
    conversation_id: int,
    payload: MessageCreate,
    request: Request,
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    try:
        message = service.send_message(conversation_id, payload, current_user)
        recipient_id = service.get_recipient_id(conversation_id, current_user.id)
        if recipient_id:
            recipient = await request.app.state.auth_service.get_user_by_id(str(recipient_id))
            unread = service.unread_count(recipient) if recipient else 0
            await request.app.state.chat_manager.send_to_user(
                recipient_id,
                {
                    "type": "message",
                    "message": message.model_dump(),
                    "conversation_id": conversation_id,
                    "unread_count": unread,
                },
            )
        return message
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.post("/conversations/{conversation_id}/read", response_model=UnreadCountResponse)
async def mark_conversation_read(
    conversation_id: int,
    request: Request,
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    try:
        service.mark_conversation_read(conversation_id, current_user)
        unread = service.unread_count(current_user)
        return UnreadCountResponse(unread_count=unread)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc))
    except PermissionError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(exc))


@router.get("/unread-count", response_model=UnreadCountResponse)
async def unread_count(
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):
    return UnreadCountResponse(unread_count=service.unread_count(current_user))


@router.websocket("/ws/chat")
async def chat_websocket(websocket: WebSocket, request: Request, token: str = Query(None)):
    if not token:
        await websocket.close(code=4401)
        return
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
    except JWTError:
        await websocket.close(code=4401)
        return

    auth_service = request.app.state.auth_service
    if await auth_service.is_token_revoked(token):
        await websocket.close(code=4401)
        return

    user = await auth_service.get_user_by_id(user_id)
    if not user:
        await websocket.close(code=4401)
        return

    manager = request.app.state.chat_manager
    await manager.connect(user.id, websocket)

    # Send initial unread count
    service: ChatService = request.app.state.chat_service
    await manager.send_to_user(user.id, {"type": "unread_count", "unread_count": service.unread_count(user)})

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(user.id, websocket)
