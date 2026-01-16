# Évaluations et Notifications API

## Vue d'ensemble

Ce système permet aux maîtres d'apprentissage (MA) et tuteurs pédagogiques d'évaluer les apprentis basé sur leurs livrables et journaux de formation. Le système de notifications informe automatiquement les utilisateurs de événements importants.

## Modèles de données

### Evaluation

```python
{
  "id": 1,
  "ma_id": 5,
  "apprenti_id": 13,
  "deliverable_id": 42,  # optional
  "journal_id": 15,      # optional
  "score": 15,           # 0-20
  "comment": "Bon travail",
  "created_at": "2026-01-21T10:30:00",
  "updated_at": "2026-01-21T10:30:00"
}
```

### Notification

```python
{
  "id": 1,
  "user_id": 13,
  "type": "evaluated",  # evaluated, deliverable_submitted, journal_submitted, zone_opened
  "title": "Vous avez reçu une évaluation",
  "message": "Le livrable 'Projet X' a été évalué avec un score de 15/20",
  "related_type": "deliverable",  # deliverable, journal, zone, calendar
  "related_id": 42,
  "is_read": false,
  "created_at": "2026-01-21T10:30:00"
}
```

## Endpoints API

### Évaluations

#### POST /api/evaluations/

Créer une nouvelle évaluation.

**Permissions**: MA ou Tuteur pédagogique

**Body**:

```json
{
  "ma_id": 5,
  "apprenti_id": 13,
  "deliverable_id": 42,
  "score": 15,
  "comment": "Bon travail avec les API"
}
```

**Response**: `201 Created` + Evaluation object

#### GET /api/evaluations/{evaluation_id}

Récupérer une évaluation spécifique.

**Response**: `200 OK` + Evaluation object

#### GET /api/evaluations/apprenti/{apprenti_id}

Lister toutes les évaluations d'un apprenti.

**Query params**:

- `skip` (default: 0)
- `limit` (default: 50)

**Response**: `200 OK` + List[Evaluation]

#### GET /api/evaluations/ma/{ma_id}

Lister toutes les évaluations données par un MA.

**Query params**:

- `skip` (default: 0)
- `limit` (default: 50)

**Response**: `200 OK` + List[Evaluation]

#### GET /api/evaluations/deliverable/{deliverable_id}

Lister toutes les évaluations d'un livrable.

**Response**: `200 OK` + List[Evaluation]

#### GET /api/evaluations/journal/{journal_id}

Lister toutes les évaluations d'un journal.

**Response**: `200 OK` + List[Evaluation]

#### PUT /api/evaluations/{evaluation_id}

Mettre à jour une évaluation.

**Permissions**: MA qui a créé l'évaluation

**Body**:

```json
{
  "score": 18,
  "comment": "Très bon travail!"
}
```

**Response**: `200 OK` + Updated Evaluation object

#### DELETE /api/evaluations/{evaluation_id}

Supprimer une évaluation.

**Permissions**: MA qui a créé l'évaluation

**Response**: `204 No Content`

### Notifications

#### GET /api/notifications/

Récupérer les notifications de l'utilisateur actuel.

**Query params**:

- `skip` (default: 0)
- `limit` (default: 50)
- `unread_only` (default: false) - Uniquement les non lues

**Response**: `200 OK` + List[Notification]

#### GET /api/notifications/unread-count

Récupérer le nombre de notifications non lues.

**Response**: `200 OK`

```json
{
  "count": 5
}
```

#### POST /api/notifications/{notification_id}/read

Marquer une notification comme lue.

**Response**: `200 OK` + Updated Notification object

#### POST /api/notifications/read-all

Marquer toutes les notifications de l'utilisateur comme lues.

**Response**: `200 OK`

```json
{
  "message": "Toutes les notifications ont été marquées comme lues"
}
```

#### DELETE /api/notifications/{notification_id}

Supprimer une notification.

**Response**: `204 No Content`

## Types de notifications

- **evaluated**: Un apprenti a reçu une évaluation
- **deliverable_submitted**: Un livrable a été soumis
- **journal_submitted**: Un journal a été soumis
- **zone_opened**: Une zone de dépôt a été ouverte

## Exemples d'utilisation

### Créer une évaluation

```bash
curl -X POST http://localhost:8000/api/evaluations/ \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "ma_id": 5,
    "apprenti_id": 13,
    "deliverable_id": 42,
    "score": 15,
    "comment": "Excellent travail"
  }'
```

### Récupérer les notifications

```bash
curl -X GET 'http://localhost:8000/api/notifications/?unread_only=true' \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Marquer comme lu

```bash
curl -X POST http://localhost:8000/api/notifications/1/read \
  -H "Authorization: Bearer YOUR_TOKEN"
```

## Frontend Components

### NotificationsDropdown

Composant dropdown affichant les notifications avec badge de compte non lu.

**Props**: None (utilise le contexte AuthContext)

**Placement**: Navbar

### EvaluationPanel

Composant permettant au MA d'évaluer les livrables et journaux d'un apprenti.

**Props**:

- `apprentiId` (number) - ID de l'apprenti
- `maId` (number) - ID du MA

**Onglets**:

- Livrables
- Journaux

### MAEvaluationsPage

Page complète pour que le MA gère les évaluations de ses apprentis.

**Route**: `/manager/evaluations`

**Accès**: MA et Tuteur pédagogique

## Sécurité

- Seuls MA et Tuteur pédagogique peuvent créer des évaluations
- Une évaluation ne peut être modifiée que par son créateur
- Les apprentis ne peuvent voir que leurs propres évaluations
- Les MA ne peuvent voir que les évaluations qu'ils ont créées

## Points d'intégration future

1. **Notifications automatiques au livrable/journal**: Modifier DeliverableService et JournalService pour créer une notification lors de la soumission
2. **Export des évaluations**: Générer des rapports PDF avec les évaluations
3. **Statistiques**: Dashboard pour voir les moyennes d'évaluation
4. **Émails**: Envoyer des notifications par email en plus du système interne
