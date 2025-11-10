from datetime import datetime
from typing import Dict, Optional, List
from app.models.role import UserRole

TEST_COORDINATRICE = {
    "_id": "507f1f77bcf86cd799439001",
    "email": "coordinatrice@eseo.fr",
    "first_name": "Marie",
    "last_name": "Coordinatrice",
    "role": UserRole.COORDINATRICE,
    "is_temp_password": False,
    "created_at": datetime.utcnow(),
    "updated_at": datetime.utcnow()
}

TEST_APPRENTI = {
    "_id": "507f1f77bcf86cd799439002",
    "email": "apprenti@eseo.fr",
    "first_name": "Jean",
    "last_name": "Apprenti",
    "role": UserRole.APPRENTI,
    "is_temp_password": True,
    "created_at": datetime.utcnow(),
    "updated_at": datetime.utcnow()
}

TEST_TUTEUR = {
    "_id": "507f1f77bcf86cd799439003",
    "email": "tuteur@eseo.fr",
    "first_name": "Pierre",
    "last_name": "Tuteur",
    "role": UserRole.TUTEUR_PEDAGOGIQUE,
    "is_temp_password": False,
    "created_at": datetime.utcnow(),
    "updated_at": datetime.utcnow()
}

TEST_MAITRE = {
    "_id": "507f1f77bcf86cd799439004",
    "email": "maitre@entreprise.com",
    "first_name": "Sophie",
    "last_name": "Maitre",
    "role": UserRole.MAITRE_APPRENTISSAGE,
    "is_temp_password": False,
    "created_at": datetime.utcnow(),
    "updated_at": datetime.utcnow()
}

class FakeUserRepository:
    def __init__(self):
        self.users = {
            TEST_COORDINATRICE["_id"]: TEST_COORDINATRICE.copy(),
            TEST_APPRENTI["_id"]: TEST_APPRENTI.copy(),
            TEST_TUTEUR["_id"]: TEST_TUTEUR.copy(),
            TEST_MAITRE["_id"]: TEST_MAITRE.copy(),
        }

    async def get_by_id(self, user_id: str) -> Optional[Dict]:
        return self.users.get(user_id)

    async def get_by_email(self, email: str) -> Optional[Dict]:
        return next(
            (user for user in self.users.values() if user["email"] == email),
            None
        )

    async def create_user(self, user_data: Dict) -> Dict:
        user_id = user_data.get("_id", "new_id")
        self.users[user_id] = user_data
        return user_data

    async def update_user(self, user_id: str, update_data: Dict) -> Optional[Dict]:
        if user_id not in self.users:
            return None
        self.users[user_id].update(update_data)
        return self.users[user_id]

    async def delete_user(self, user_id: str) -> bool:
        if user_id not in self.users:
            return False
        del self.users[user_id]
        return True

    async def list_users(
        self,
        skip: int = 0,
        limit: int = 100,
        role: Optional[UserRole] = None
    ) -> List[Dict]:
        users = list(self.users.values())
        if role:
            users = [u for u in users if u["role"] == role]
        return users[skip:skip + limit]

class FakeRelationRepository:
    def __init__(self):
        self.relations = {}

    async def create_relation(self, relation_data: Dict) -> Dict:
        relation_id = relation_data.get("_id", "new_relation_id")
        self.relations[relation_id] = relation_data
        return relation_data

    async def get_apprenti_relations(self, apprenti_id: str) -> List[Dict]:
        return [
            rel for rel in self.relations.values()
            if rel["apprenti_id"] == apprenti_id and rel["active"]
        ]

    async def get_responsable_relations(self, responsable_id: str) -> List[Dict]:
        return [
            rel for rel in self.relations.values()
            if rel["responsable_id"] == responsable_id and rel["active"]
        ]

    async def get_relation(self, apprenti_id: str, responsable_id: str, relation_type: str) -> Optional[Dict]:
        return next(
            (rel for rel in self.relations.values()
             if rel["apprenti_id"] == apprenti_id
             and rel["responsable_id"] == responsable_id
             and rel["relation_type"] == relation_type
             and rel["active"]),
            None
        )

    async def delete_relation(self, relation_id: str) -> bool:
        if relation_id not in self.relations:
            return False
        del self.relations[relation_id]
        return True