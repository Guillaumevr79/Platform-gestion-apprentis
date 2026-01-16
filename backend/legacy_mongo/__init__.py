"""Legacy Mongo compatibility package.

This package contains the original Motor/pymongo-based repository
implementations kept for archival and migration purposes. The application
defaults to PostgreSQL; these modules are only loaded when
DATABASE_TYPE=mongodb is explicitly configured.
"""

__all__ = ["app"]
