# Gestion des utilisateurs et des rôles

Ce document décrit les endpoints et le workflow pour la gestion des utilisateurs, des relations (apprenti ↔ responsable) et le changement de mot de passe.

Rôles disponibles :

- `coordinatrice` : accès administrateur (création/suppression/assignation)
- `tuteur_pedagogique`
- `maitre_apprentissage`
- `intervenant`
- `rh_entreprise`
- `apprenti`

Principes :

- Seule la `coordinatrice` peut créer, supprimer et assigner des relations.
- Un `apprenti` ne voit que ses propres informations.
- Les `tuteur_pedagogique`, `maitre_apprentissage`, `intervenant`, `rh_entreprise` voient uniquement les apprenti·s qui leur sont assignés.
- Lors de la création d'un compte, un mot de passe temporaire est généré. L'utilisateur doit le changer à la première connexion.

API Endpoints principaux

- POST /api/users/

  - Création d'un utilisateur (réservé à la coordinatrice)
  - Body : { email, first_name, last_name, role }
  - Retourne l'utilisateur créé (le mot de passe temporaire est généré côté serveur)

- GET /api/users/

  - Liste des utilisateurs (réservé à la coordinatrice)
  - Query params : skip, limit, role

- GET /api/users/{user_id}

  - Récupère les détails d'un utilisateur (selon permissions)

- DELETE /api/users/{user_id}

  - Supprime un utilisateur (réservé à la coordinatrice)

- POST /api/users/change-password

  - Changement de mot de passe (utilisateur connecté)
  - Body : { current_password, new_password }

- POST /api/users/first-login
  - Changement du mot de passe temporaire lors de la première connexion
  - Body : { temp_password, new_password }

Relations

- POST /api/relations/

  - Assigner un responsable à un apprenti (réservé à la coordinatrice)
  - Body : { apprenti_id, responsable_id, relation_type }

- GET /api/relations/apprenti/{apprenti_id}/responsables

  - Récupère la liste des responsables d'un apprenti

- GET /api/relations/responsable/{responsable_id}/apprentis

  - Récupère la liste des apprentis d'un responsable

- DELETE /api/relations/{relation_id}
  - Supprime une relation (réservé à la coordinatrice)

Sécurité et notes

- Les endpoints sont protégés par authentification JWT.
- Les permissions sont vérifiées côté serveur selon les rôles et les relations.
- L'envoi du mot de passe temporaire (email) doit être mis en place : TODO (intégration SMTP/queue).

Futures améliorations

- Supporter l'assignation one-to-many (un tuteur peut gérer plusieurs apprentis) — la structure actuelle facilite cette évolution.
- Ajouter audit/log des actions de la coordinatrice.
- Ajouter tests E2E et API docs plus détaillées avec exemples.
