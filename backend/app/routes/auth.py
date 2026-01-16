from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials
from jose import JWTError, jwt

from app.core.config import settings
from app.core.security import create_access_token
from app.dependencies.auth import bearer_scheme, get_auth_service, get_current_user
from app.schemas.auth import ForgotPasswordRequest, ForgotPasswordResponse, LoginRequest, TokenResponse
from app.schemas.password import ResetPasswordRequest
from app.services.auth_service import AuthService


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, auth_service: AuthService = Depends(get_auth_service)):
    user = await auth_service.authenticate(payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Identifiants invalides")

    # Sérialiser l'utilisateur pour construire le token et la réponse
    user_public = auth_service.serialize_user(user)
    token = create_access_token(
        {"sub": str(user_public.get("id")), "email": user_public.get("email"), "role": user_public.get("role", "learner")}
    )
    return TokenResponse(access_token=token, user=user_public)


@router.get("/me")
async def read_profile(
    current_user=Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service)
):
    return auth_service.serialize_user(current_user)


@router.post("/logout")
async def logout(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    auth_service: AuthService = Depends(get_auth_service),
):
    token = credentials.credentials
    if await auth_service.is_token_revoked(token):
        return {"detail": "Déconnexion effectuée"}

    try:
        payload = jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        user_id = payload.get("sub")
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token invalide") from None

    exp = payload.get("exp")
    if exp is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Impossible de déterminer l'expiration du token",
        )

    try:
        expires_at = datetime.fromtimestamp(int(exp), tz=timezone.utc)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Impossible de déterminer l'expiration du token",
        ) from None

    await auth_service.revoke_token(token, user_id, expires_at)
    return {"detail": "Déconnexion effectuée"}


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
async def forgot_password(
    payload: ForgotPasswordRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Envoie un email de réinitialisation de mot de passe.
    Pour des raisons de sécurité, retourne toujours un message de succès
    même si l'email n'existe pas dans la base de données.
    """
    try:
        await auth_service.send_password_reset_email(payload.email)
    except Exception:
        # En cas d'erreur, on ne révèle pas si l'utilisateur existe ou non
        pass
    
    return ForgotPasswordResponse(
        detail="Si cette adresse email est enregistrée, vous recevrez un lien de réinitialisation."
    )


@router.post("/reset-password")
async def reset_password(
    payload: ResetPasswordRequest,
    auth_service: AuthService = Depends(get_auth_service)
):
    """
    Réinitialise le mot de passe en utilisant un token de réinitialisation.
    """
    try:
        # Décoder le token
        decoded = jwt.decode(payload.token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
        
        # Vérifier que c'est bien un token de réinitialisation
        if decoded.get("type") != "password_reset":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Token invalide"
            )
        
        user_id = decoded.get("sub")
        if not user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Token invalide"
            )
        
        # Mettre à jour le mot de passe
        await auth_service.reset_user_password(user_id, payload.new_password)
        
        return {"detail": "Mot de passe modifié avec succès"}
    
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Token invalide ou expiré"
        ) from None
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erreur lors de la réinitialisation du mot de passe"
        ) from e

