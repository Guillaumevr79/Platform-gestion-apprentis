
from datetime import datetime
from typing import List, Optional
import secrets
import string

from app.core.security import get_password_hash, verify_password
from app.db.sql_models import UserRole
from app.db.sql_models import User
from app.repositories.sql_repositories import UserRepository
from app.utils.mailer import send_credentials_email


class UserService:
    """Service métier pour la gestion des utilisateurs avec SQLAlchemy.

    Cette couche encapsule la logique applicative (règles de création,
    génération du mot de passe temporaire, vérification des droits, etc.) et
    orchestre les appels aux repositories.
    """

    def __init__(self, user_repository: UserRepository):
        self.user_repository = user_repository

    def generate_temp_password(self, length: int = 12) -> str:
        """Génère un mot de passe temporaire sécurisé respectant une politique
        minimale (majuscules, minuscules, chiffres, caractère spécial).
        """
        alphabet = string.ascii_letters + string.digits + "!@#$%^&*"
        while True:
            password = "".join(secrets.choice(alphabet) for _ in range(length))
            if (
                any(c.islower() for c in password)
                and any(c.isupper() for c in password)
                and any(c.isdigit() for c in password)
                and any(c in "!@#$%^&*" for c in password)
            ):
                return password

    async def create_user(
        self,
        email: str,
        first_name: str,
        last_name: str,
        role: UserRole,
        created_by: str,
        etablissement_id: int = None,
        promotion_id: int = None,
    ) -> tuple[User, str]:
        """Crée un nouvel utilisateur et retourne un tuple (user, temp_password).

        Vérifie que l'utilisateur `created_by` est une coordinatrice.
        Valide la cohérence `promotion` ↔ `etablissement` si fournie.
        """
        # Vérifier si l'utilisateur créateur est une coordinatrice
        creator = self.user_repository.get_by_id(created_by)
        if not creator or creator.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule une coordinatrice peut créer des utilisateurs")

        # Si l'etablissement n'est pas fourni, par défaut prendre celui de la coordinatrice
        if role == UserRole.APPRENTI and not etablissement_id:
            etablissement_id = creator.etablissement_id

        # Vérifier que l'établissement existe (si fourni)
        if etablissement_id is not None:
            from app.db.sql_models import Etablissement
            etab = self.user_repository.db.query(Etablissement).filter(Etablissement.id == etablissement_id).first()
            if not etab:
                raise ValueError("Établissement introuvable")
            # Une coordinatrice ne peut créer un utilisateur pour un autre établissement
            if creator.role == UserRole.COORDINATRICE and creator.etablissement_id and creator.etablissement_id != etablissement_id:
                raise PermissionError("Vous ne pouvez créer des utilisateurs que pour votre établissement")

        # Vérifier que la promotion existe (si fournie) et qu'elle appartient à l'établissement
        if promotion_id is not None:
            from app.db.sql_models import Promotion
            promo = self.user_repository.db.query(Promotion).filter(Promotion.id == promotion_id).first()
            if not promo:
                raise ValueError("Promotion introuvable")
            if etablissement_id is not None and promo.etablissement_id != etablissement_id:
                raise ValueError("La promotion n'appartient pas à l'établissement sélectionné")

        # Générer un mot de passe temporaire
        temp_password = self.generate_temp_password()

        # Créer l'utilisateur
        user = self.user_repository.create(
            email=email,
            first_name=first_name,
            last_name=last_name,
            role=role,
            hashed_password=get_password_hash(temp_password),
            is_temp_password=True,
            etablissement_id=etablissement_id,
            promotion_id=promotion_id,
        )

        # Try to send credentials by email; log failure but do not block creation
        try:
            send_credentials_email(user.email, f"{user.first_name} {user.last_name}", temp_password)
        except Exception:
            # mailer already prints errors; continue
            pass

        return user, temp_password

    async def change_password(
        self, user_id: str, current_password: str, new_password: str
    ) -> Optional[User]:
        """Change le mot de passe d'un utilisateur en vérifiant l'ancien."""
        user = self.user_repository.get_by_id(user_id)
        if not user:
            return None

        if not verify_password(current_password, user.hashed_password):
            raise ValueError("Mot de passe actuel incorrect")

        if current_password == new_password:
            raise ValueError("Le nouveau mot de passe doit être différent de l'ancien")

        updated_user = self.user_repository.update_password(
            user_id, get_password_hash(new_password)
        )
        return updated_user

    async def change_temp_password(
        self, user_id: str, temp_password: str, new_password: str
    ) -> Optional[User]:
        """Permet de remplacer le mot de passe temporaire lors de la première connexion."""
        user = self.user_repository.get_by_id(user_id)
        if not user:
            return None

        if not user.is_temp_password:
            raise ValueError("Ce n'est pas un mot de passe temporaire")

        if not verify_password(temp_password, user.hashed_password):
            raise ValueError("Mot de passe temporaire incorrect")

        if temp_password == new_password:
            raise ValueError("Le nouveau mot de passe doit être différent du mot de passe temporaire")

        updated_user = self.user_repository.update_password(
            user_id, get_password_hash(new_password)
        )
        return updated_user

    async def reset_temp_password(self, user_id: str, requesting_user_id: str) -> tuple[User, str]:
        """Régénère un mot de passe temporaire pour un utilisateur (coordinatrice uniquement)."""
        # Vérifier que le demandeur est une coordinatrice
        creator = self.user_repository.get_by_id(requesting_user_id)
        if not creator or creator.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule une coordinatrice peut réinitialiser le mot de passe d'un utilisateur")
        user = self.user_repository.get_by_id(user_id)
        if not user:
            raise ValueError("Utilisateur introuvable")
        temp_password = self.generate_temp_password()
        updated_user = self.user_repository.update_temp_password(user_id, temp_password)
        try:
            send_credentials_email(updated_user.email, f"{updated_user.first_name} {updated_user.last_name}", temp_password)
        except Exception:
            pass
        return updated_user, temp_password

    async def get_user_details(
        self, user_id: str, requesting_user_id: str
    ) -> Optional[User]:
        """Récupère les détails d'un utilisateur selon les permissions du demandeur.

        - La coordinatrice voit tous les utilisateurs
        - L'utilisateur voit ses propres données
        - Les responsables voient uniquement leurs apprentis
        """
        requesting_user = self.user_repository.get_by_id(requesting_user_id)
        target_user = self.user_repository.get_by_id(user_id)

        if not requesting_user or not target_user:
            return None

        # La coordinatrice peut voir tous les utilisateurs
        if requesting_user.role == UserRole.COORDINATRICE:
            return target_user

        # Un utilisateur peut voir ses propres informations
        if requesting_user_id == user_id:
            return target_user

        # Vérifier les relations pour les autres rôles
        if requesting_user.role in [
            UserRole.TUTEUR_PEDAGOGIQUE,
            UserRole.MAITRE_APPRENTISSAGE,
            UserRole.RH_ENTREPRISE,
        ]:
            # Vérifier si l'utilisateur est dans les apprentis du responsable.
            # On utilise le repository pour récupérer explicitement la liste
            # d'apprentis liée au responsable afin d'éviter de dépendre du
            # nom d'attribut de relation sur le modèle ORM.
            apprentis = self.user_repository.get_responsable_apprentis(requesting_user_id)
            # comparer par id pour éviter les problèmes d'instances SQLAlchemy
            if any(a.id == target_user.id for a in apprentis):
                return target_user

        return None

    async def list_users(
        self,
        requesting_user_id: str,
        skip: int = 0,
        limit: int = 100,
        role: Optional[UserRole] = None,
    ) -> List[User]:
        """Liste les utilisateurs si le demandeur a le droit (coordinatrice)."""
        requesting_user = self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user:
            return []

        # Seule la coordinatrice peut lister tous les utilisateurs
        if requesting_user.role != UserRole.COORDINATRICE:
            return []

        if role:
            return self.user_repository.list_by_role(role, skip, limit)
        return self.user_repository.list_all(skip, limit)

    async def delete_user(self, user_id: str, requesting_user_id: str) -> bool:
        """Supprime un utilisateur après vérification des permissions."""
        requesting_user = self.user_repository.get_by_id(requesting_user_id)
        if not requesting_user or requesting_user.role != UserRole.COORDINATRICE:
            raise PermissionError("Seule une coordinatrice peut supprimer des utilisateurs")

        return self.user_repository.delete(user_id)

    async def update_profile(
        self,
        user_id: str,
        full_name: Optional[str] = None,
        phone: Optional[str] = None,
        civility: Optional[str] = None,
        birthDate: Optional[str] = None,
        nationality: Optional[str] = None,
        address: Optional[str] = None,
        city: Optional[str] = None,
        postalCode: Optional[str] = None,
        socialSecurityNumber: Optional[str] = None,
    ) -> Optional[User]:
        """
        Met à jour le profil d'un utilisateur.
        L'utilisateur ne peut mettre à jour que son propre profil.
        """
        user = self.user_repository.get_by_id(user_id)
        if not user:
            return None

        # Mettre à jour les champs fournis
        if full_name is not None:
            user.full_name = full_name
        if phone is not None:
            user.phone = phone
        if civility is not None:
            user.civility = civility
        if birthDate is not None:
            user.birthDate = birthDate
        if nationality is not None:
            user.nationality = nationality
        if address is not None:
            user.address = address
        if city is not None:
            user.city = city
        if postalCode is not None:
            user.postalCode = postalCode
        if socialSecurityNumber is not None:
            user.socialSecurityNumber = socialSecurityNumber

        # Sauvegarder les changements
        self.user_repository.db.commit()
        self.user_repository.db.refresh(user)
        return user
