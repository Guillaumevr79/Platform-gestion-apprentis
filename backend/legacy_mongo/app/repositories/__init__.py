"""Legacy MongoDB repositories (Motor-based).

These modules are read-only archival copies of the original Mongo
implementations. They may be used by the migration scripts but are not
part of the default PostgreSQL-based runtime.
"""

__all__ = [
    "user_repository",
    "relation_repository",
    "revoked_token_repository",
]
