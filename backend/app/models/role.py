from enum import Enum


class UserRole(str, Enum):
    """Énumération des rôles utilisateurs.

    Utilisez ces valeurs pour vérifier les permissions et stocker le rôle
    de l'utilisateur dans la base de données.
    """
    SUPER_ADMIN = "super_admin"
    COORDINATRICE = "coordinatrice"
    TUTEUR_PEDAGOGIQUE = "tuteur_pedagogique"
    MAITRE_APPRENTISSAGE = "maitre_apprentissage"
    INTERVENANT = "intervenant"
    RH_ENTREPRISE = "rh_entreprise"
    APPRENTI = "apprenti"

    @classmethod
    def has_admin_rights(cls, role: str) -> bool:
        """Retourne True si le rôle fourni a des droits d'administration.

        Cette méthode accepte soit une instance `UserRole` soit la valeur
        string correspondante.
        """
        return role in [cls.SUPER_ADMIN, cls.COORDINATRICE]

    @classmethod
    def can_manage_apprenti(cls, role: str) -> bool:
        """Retourne True si le rôle peut gérer des apprentis.

        Exemples de rôles pouvant gérer des apprentis : tuteur, maître, RH,
        et la coordinatrice.
        """
        return role in [
            cls.TUTEUR_PEDAGOGIQUE,
            cls.MAITRE_APPRENTISSAGE,
            cls.RH_ENTREPRISE,
            cls.COORDINATRICE,
            cls.SUPER_ADMIN,
        ]