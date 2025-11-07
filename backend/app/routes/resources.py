from fastapi import APIRouter, Depends

from app.dependencies.auth import get_current_user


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
async def list_resources(current_user=Depends(get_current_user)):
    role = current_user.get("role", "learner")
    common_resources = [{"name": "Centre d'aide", "description": "FAQ et support"}]
    role_resources = RESOURCES_BY_ROLE.get(role, [])
    return {
        "owner": current_user,
        "resources": common_resources + role_resources,
    }
