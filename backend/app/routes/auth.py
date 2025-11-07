from fastapi import APIRouter, Depends, HTTPException, status

from app.core.security import create_access_token
from app.dependencies.auth import get_auth_service, get_current_user
from app.schemas.auth import LoginRequest, TokenResponse
from app.services.auth_service import AuthService


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/login", response_model=TokenResponse)
async def login(payload: LoginRequest, auth_service: AuthService = Depends(get_auth_service)):
    user = await auth_service.authenticate(payload.email, payload.password)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Identifiants invalides")

    token = create_access_token(
        {"sub": str(user["_id"]), "email": user["email"], "role": user.get("role", "learner")}
    )
    user_public = await auth_service.serialize_user(user)
    return TokenResponse(access_token=token, user=user_public)


@router.get("/me")
async def read_profile(current_user=Depends(get_current_user)):
    return current_user
