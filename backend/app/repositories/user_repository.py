"""Deprecated Mongo-based UserRepository shim.

The full Motor-based implementation was moved to
`backend/legacy_mongo/app/repositories/user_repository.py`.
This module intentionally raises on import to avoid accidental use.
"""

from typing import Any


class UserRepository:  # pragma: no cover - shim
    def __init__(self, *args: Any, **kwargs: Any):
        raise RuntimeError(
            "MongoDB UserRepository is deprecated. If you need legacy behavior,"
            " import from legacy_mongo.app.repositories.user_repository instead."
        )
