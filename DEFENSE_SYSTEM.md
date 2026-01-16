# Système de Jury pour les Soutenances

## Description

Ce système permet à la coordinatrice de mettre en place des sessions de soutenances avec des jurys composés de :
- Un intervenant externe
- Un maître d'apprentissage
- Un professeur
- Un tuteur pédagogique

Les professeurs (jurés) auront accès à leur espace personnel pour évaluer les soutenances auxquelles ils ont participé.

## Architecture

### Modèles de Données

#### DefenseSession
- **id** : Identifiant unique
- **title** : Titre de la session (ex: "Soutenances S6 - Promotion 2024")
- **description** : Description optionnelle
- **promotion_id** : FK vers Promotion
- **start_date** : Date/heure de début
- **end_date** : Date/heure de fin
- **location** : Lieu (optionnel)
- **status** : draft, scheduled, in_progress, completed
- **created_by** : FK vers User (la coordinatrice)

#### Jury
- **id** : Identifiant unique
- **session_id** : FK vers DefenseSession
- **title** : Titre du jury (ex: "Jury 1 - Matin")
- **description** : Description optionnelle
- **members** : Relation M-N avec User via jury_members

#### Defense
- **id** : Identifiant unique
- **session_id** : FK vers DefenseSession
- **apprenti_id** : FK vers User (apprenti)
- **jury_id** : FK vers Jury (optionnel, peut être assigné après création)
- **title** : Titre du projet
- **description** : Description du projet
- **start_time** : Date/heure de début
- **end_time** : Date/heure de fin
- **location** : Lieu (optionnel)
- **status** : scheduled, in_progress, completed, evaluated
- **grade** : Note/grade attribué (ex: "A", "16/20")
- **feedback** : Commentaires globaux

#### DefenseEvaluation
- **id** : Identifiant unique
- **defense_id** : FK vers Defense
- **evaluator_id** : FK vers User (le juré qui évalue)
- **rating** : Note sur 20
- **technical_score** : Score technique (optionnel)
- **presentation_score** : Score présentation (optionnel)
- **comments** : Commentaires du juré
- **evaluation_date** : Date de l'évaluation

### Table d'Association
**jury_members** : Relie les jurys aux utilisateurs avec leur rôle

## Flux d'Utilisation

### 1. Créer une Session de Soutenance (Coordinatrice)

```bash
POST /api/defenses/sessions
Content-Type: application/json

{
  "title": "Soutenances S6 - Promotion 2024",
  "description": "Session de soutenances de fin d'année",
  "promotion_id": 1,
  "start_date": "2026-06-01T08:00:00",
  "end_date": "2026-06-05T17:00:00",
  "location": "Campus ESEO"
}
```

### 2. Créer un Jury (Coordinatrice)

```bash
POST /api/defenses/juries
Content-Type: application/json

{
  "session_id": 1,
  "title": "Jury 1 - Matin",
  "description": "Jury pour les matin du lundi et mardi",
  "members": [
    {
      "user_id": 10,
      "role": "professeur"
    },
    {
      "user_id": 11,
      "role": "maitre_apprentissage"
    },
    {
      "user_id": 12,
      "role": "tuteur_pedagogique"
    },
    {
      "user_id": 13,
      "role": "intervenant_externe"
    }
  ]
}
```

### 3. Créer une Soutenance (Coordinatrice)

```bash
POST /api/defenses/
Content-Type: application/json

{
  "session_id": 1,
  "apprenti_id": 100,
  "jury_id": 1,
  "title": "Plateforme de Gestion Collaborative",
  "description": "Développement d'une plateforme web pour la gestion de projets collectifs",
  "start_time": "2026-06-01T09:00:00",
  "end_time": "2026-06-01T10:00:00",
  "location": "Salle A201"
}
```

### 4. Afficher les Soutenances à Évaluer (Professeur/Juré)

```bash
GET /api/defenses/my-evaluations
Authorization: Bearer <token_du_jure>
```

Retourne une liste des soutenances où l'utilisateur est membre du jury.

### 5. Évaluer une Soutenance (Professeur/Juré)

```bash
POST /api/defenses/{defense_id}/evaluations
Content-Type: application/json
Authorization: Bearer <token_du_jure>

{
  "rating": 16,
  "technical_score": 17,
  "presentation_score": 15,
  "comments": "Excellente réalisation technique. Points d'amélioration sur la présentation visuelle."
}
```

### 6. Voir les Évaluations d'une Soutenance (Coordinatrice)

```bash
GET /api/defenses/{defense_id}/evaluations
Authorization: Bearer <token_coordinatrice>
```

## Endpoints API

### Sessions de Soutenances
- `POST /api/defenses/sessions` - Créer une session
- `GET /api/defenses/sessions` - Lister les sessions
- `GET /api/defenses/sessions/{session_id}` - Récupérer une session
- `PATCH /api/defenses/sessions/{session_id}` - Mettre à jour une session

### Jurys
- `POST /api/defenses/juries` - Créer un jury
- `GET /api/defenses/juries/{jury_id}` - Récupérer un jury
- `GET /api/defenses/sessions/{session_id}/juries` - Lister les jurys d'une session
- `PATCH /api/defenses/juries/{jury_id}` - Mettre à jour un jury

### Défenses
- `POST /api/defenses/` - Créer une soutenance
- `GET /api/defenses/{defense_id}` - Récupérer une soutenance
- `GET /api/defenses/sessions/{session_id}/defenses` - Lister les soutenances d'une session
- `GET /api/defenses/my-evaluations` - Lister mes soutenances à évaluer (pour les jurés)
- `PATCH /api/defenses/{defense_id}` - Mettre à jour une soutenance

### Évaluations
- `POST /api/defenses/{defense_id}/evaluations` - Créer une évaluation
- `GET /api/defenses/{defense_id}/evaluations` - Lister les évaluations d'une soutenance

## Permissions

### Coordinatrice
- ✅ Créer/modifier/consulter sessions, jurys, défenses
- ✅ Assigner des jurys aux défenses
- ✅ Voir toutes les évaluations

### Professeur/Juré
- ✅ Voir les soutenances où ils sont jurés (`/my-evaluations`)
- ✅ Évaluer les soutenances
- ❌ Créer/modifier sessions ou défenses

### Apprenti
- ✅ Voir sa propre soutenance (à implémenter dans le frontend)
- ❌ Modifier ou créer des sessions/défenses

## Prochaines Étapes

1. **Frontend Coordinatrice** : Créer une interface pour :
   - Gérer les sessions de soutenances
   - Assigner les jurys
   - Planifier les défenses
   - Consulter les évaluations

2. **Frontend Professeur** : Créer un espace dédié pour :
   - Voir les soutenances à évaluer
   - Remplir les feuilles d'évaluation
   - Consulter l'historique des évaluations

3. **Amélioration** :
   - Notifications des jurés
   - Export des résultats
   - Moyenne automatique des notes
   - Planification calendrier des défenses
