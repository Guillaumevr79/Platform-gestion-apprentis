from fastapi import APIRouter, Depends

from app.dependencies.auth import get_current_user
from app.db.sql_models import User


router = APIRouter(prefix="/resources", tags=["resources"])


RESOURCES_BY_ROLE = {
    "admin": [
        {"name": "Pilotage global", "description": "Vue consolidée des indicateurs SIGL."},
        {"name": "Gestion des utilisateurs", "description": "Créer, activer ou désactiver les comptes."},
    ],
    "manager": [
        {"name": "Suivi des équipes", "description": "Consulter les ressources et allocations."},
        {"name": "Demandes en attente", "description": "Valider les demandes soumises par les collaborateurs."},
    ],
    "learner": [
        {"name": "Catalogue", "description": "Parcourir les ressources et supports accessibles."},
        {"name": "Planning", "description": "Consulter ses sessions programmées."},
    ],
}


@router.get("/")
async def list_resources(current_user: User = Depends(get_current_user)):
    # Extraire le rôle en tant que string
    role = current_user.role.value if hasattr(current_user.role, 'value') else str(current_user.role)
    
    # Sérialiser l'utilisateur manuellement
    owner = {
        "id": str(current_user.id),
        "email": current_user.email,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "role": role,
        "is_temp_password": current_user.is_temp_password
    }
    
    common_resources = [{"name": "Centre d'aide", "description": "FAQ et support"}]
    role_resources = RESOURCES_BY_ROLE.get(role, [])
    return {
        "owner": owner,
        "resources": common_resources + role_resources,
    }
