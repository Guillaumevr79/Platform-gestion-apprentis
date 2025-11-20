from enum import Enum


class UserRole(str, Enum):
    """Énumération des rôles utilisateurs.

    Utilisez ces valeurs pour vérifier les permissions et stocker le rôle
    de l'utilisateur dans la base de données.
    """
    ADMIN = "ADMIN"
    COORDINATRICE = "COORDINATRICE"
    TUTEUR_PEDAGOGIQUE = "TUTEUR_PEDAGOGIQUE"
    MAITRE_APPRENTISSAGE = "MAITRE_APPRENTISSAGE"
    INTERVENANT = "INTERVENANT"
    RH_ENTREPRISE = "RH_ENTREPRISE"
    APPRENTI = "APPRENTI"

    @classmethod
    def has_admin_rights(cls, role: str) -> bool:
        """Retourne True si le rôle fourni a des droits d'administration.

        Cette méthode accepte soit une instance `UserRole` soit la valeur
        string correspondante.
        """
        return role in (cls.ADMIN, cls.COORDINATRICE)

    @classmethod
    def can_manage_apprenti(cls, role: str) -> bool:
        """Retourne True si le rôle peut gérer des apprentis.

        Exemples de rôles pouvant gérer des apprentis : tuteur, maître, RH,
        et la coordinatrice.
        """
        return role in [
            cls.ADMIN,
            cls.TUTEUR_PEDAGOGIQUE,
            cls.MAITRE_APPRENTISSAGE,
            cls.RH_ENTREPRISE,
            cls.COORDINATRICE,
        ]
