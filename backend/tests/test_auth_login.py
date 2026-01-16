from jose import jwt

from app.core.config import settings


def test_login_returns_token_and_serialized_user(client, fake_auth_service):
    user_id = fake_auth_service.authenticated_user_id
    assert user_id is not None
    user = fake_auth_service.users[user_id]
    user["hashed_password"] = "super-secret"

    response = client.post(
        "/api/auth/login",
        json={"email": "test@example.com", "password": "password123"},
    )

    assert response.status_code == 200
    body = response.json()

    assert body["token_type"] == "bearer"
    assert body["user"]["_id"] == user["_id"]
    assert body["user"]["email"] == user["email"]
    assert body["user"]["full_name"] == user["full_name"]
    assert body["user"]["role"] == user["role"]
    assert "hashed_password" not in body["user"]

    decoded = jwt.decode(body["access_token"], settings.jwt_secret_key, algorithms=[settings.jwt_algorithm])
    assert decoded["sub"] == body["user"]["_id"]
    assert decoded["email"] == body["user"]["email"]
    assert decoded["role"] == body["user"]["role"]
    assert "exp" in decoded


def test_login_with_invalid_credentials_returns_401(client, fake_auth_service):
    fake_auth_service.authenticated_user_id = None

    response = client.post(
        "/api/auth/login",
        json={"email": "unknown@example.com", "password": "wrong"},
    )

    assert response.status_code == 401
    assert response.json() == {"detail": "Identifiants invalides"}
