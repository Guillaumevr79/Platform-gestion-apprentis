"""Deprecated Mongo-based RevokedTokenRepository shim.

Full implementation available at
`backend/legacy_mongo/app/repositories/revoked_token_repository.py`.
This file raises on import to avoid accidental runtime use when the
project targets PostgreSQL.
"""

from typing import Any


class RevokedTokenRepository:  # pragma: no cover - shim
    def __init__(self, *args: Any, **kwargs: Any):
        raise RuntimeError(
            "MongoDB RevokedTokenRepository is deprecated. If you need legacy behavior,"
            " import from legacy_mongo.app.repositories.revoked_token_repository instead."
        )
