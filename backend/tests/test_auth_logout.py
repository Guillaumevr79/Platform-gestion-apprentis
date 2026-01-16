def test_logout_revokes_token(client, auth_token, fake_auth_service):
    response = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert response.status_code == 200
    assert response.json() == {"detail": "Déconnexion effectuée"}
    assert auth_token in fake_auth_service.revoked_tokens


def test_revoked_token_denied_on_protected_route(client, auth_token):
    revoke_response = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {auth_token}"},
    )
    assert revoke_response.status_code == 200

    response = client.get(
        "/api/resources/",
        headers={"Authorization": f"Bearer {auth_token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Session expirée"


def test_logout_with_invalid_token_returns_401(client):
    response = client.post(
        "/api/auth/logout",
        headers={"Authorization": "Bearer invalid-token"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Token invalide"


def test_logout_with_tampered_token_returns_401(client, auth_token):
    # Corrupt the signature part of the token
    parts = auth_token.split(".")
    tampered_token = ".".join(parts[:-1] + ["invalidsignature"])

    response = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {tampered_token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Token invalide"


def test_logout_with_expired_token_returns_401(client, expired_token):
    response = client.post(
        "/api/auth/logout",
        headers={"Authorization": f"Bearer {expired_token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Token invalide"


def test_expired_token_cannot_access_protected_route(client, expired_token):
    response = client.get(
        "/api/resources/",
        headers={"Authorization": f"Bearer {expired_token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Token invalide"


def test_access_with_tampered_token_is_denied(client, auth_token):
    parts = auth_token.split(".")
    tampered_token = ".".join(parts[:-1] + ["invalidsignature"])

    response = client.get(
        "/api/resources/",
        headers={"Authorization": f"Bearer {tampered_token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Token invalide"
