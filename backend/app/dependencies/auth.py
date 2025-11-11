from typing import Optional

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from app.core.config import settings
from app.services.auth_service import AuthService
from app.services.user_service import UserService
from app.services.relation_service import RelationService


bearer_scheme = HTTPBearer(auto_error=True)


async def get_auth_service(request: Request) -> AuthService:
    service: AuthService = request.app.state.auth_service
    return service


async def get_user_service(request: Request) -> UserService:
    """Retourne l'instance `UserService` stockée dans `app.state`.

    Utilisé comme dépendance dans les routes pour injecter le service.
    """
    return request.app.state.user_service


async def get_relation_service(request: Request) -> RelationService:
    """Retourne l'instance `RelationService` stockée dans `app.state`.

    Utilisé comme dépendance dans les routes pour injecter le service.
    """
    return request.app.state.relation_service


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    auth_service: AuthService = Depends(get_auth_service),
):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id: Optional[str] = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide") from None

    if await auth_service.is_token_revoked(token):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expirée")

    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide")

    user = await auth_service.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur non trouvé")

    return auth_service.serialize_user(user)
    user = await auth_service.get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Utilisateur introuvable")

    return await auth_service.serialize_user(user)
