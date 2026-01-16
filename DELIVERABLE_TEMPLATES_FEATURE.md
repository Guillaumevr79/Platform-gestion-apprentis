# Système de Templates pour les Livrables

## Vue d'ensemble

Le système de templates pour les livrables permet à la **coordinatrice** de créer des livrables pour une promotion entière. Quand elle crée un template, le système crée automatiquement un livrable en brouillon pour **tous les apprentis** de cette promotion.

Ce système est similaire au système existant pour les journaux de formation (`JournalTemplate` → `JournalDeFormation`).

## Architecture

### Nouveaux Modèles

#### 1. DeliverableTemplate
Table: `deliverable_templates`

Contient les templates créés par la coordinatrice :
- `id`: Identifiant unique
- `promotion_id`: FK vers la promotion
- `etablissement_id`: FK vers l'établissement
- `title`: Titre du livrable
- `description`: Instructions pour les apprentis
- `school_level`: Niveau (Ea1-Ea5)
- `deadline`: Date limite de soumission
- `created_at` / `updated_at`: Horodatage

#### 2. Deliverable (modifié)
Table: `deliverables`

Ajout du champ :
- `template_id`: FK vers `deliverable_templates` (nullable pour compatibilité avec anciens livrables)
- `status`: Changé de `submitted` par défaut à `draft`

## Fonctionnement

### 1. Création d'un Template par la Coordinatrice

**Endpoint:** `POST /api/deliverable-templates`

```json
{
  "promotion_id": 1,
  "etablissement_id": 1,
  "title": "Rapport d'activité Janvier 2026",
  "description": "Décrivez vos activités en entreprise pour le mois de janvier",
  "school_level": "Ea3",
  "deadline": "2026-02-01T23:59:59Z"
}
```

**Processus automatique :**
1. Le template est créé dans `deliverable_templates`
2. Le système récupère **tous les apprentis** de la promotion
3. Pour chaque apprenti :
   - Vérification qu'un livrable n'existe pas déjà pour ce template
   - Création d'un livrable en brouillon (`status: 'draft'`)
   - Le livrable est lié au template via `template_id`

### 2. Les Apprentis Voient leurs Livrables

**Endpoint:** `GET /api/deliverables/my-deliverables`

- Chaque apprenti voit automatiquement les livrables créés pour lui
- Le livrable contient :
  - `title`, `description` du template
  - `deadline` du template
  - `status: 'draft'` (modifiable par l'apprenti)
  - `template_id` pour traçabilité

### 3. Les Apprentis Éditent leurs Livrables

**Endpoint:** `PUT /api/deliverables/{deliverable_id}`

- L'apprenti peut :
  - Ajouter un fichier (`file_url`, `file_name`, `file_type`)
  - Modifier le titre et la description (personnalisation)
  - Changer le statut (`draft` → `submitted`)

### 4. Visibilité pour les Tuteurs et Maîtres d'Apprentissage

**Déjà implémenté** dans `DeliverableService` :
- Les tuteurs pédagogiques voient les livrables de leurs apprentis
- Les maîtres d'apprentissage voient les livrables de leurs apprentis
- Basé sur les relations dans `apprenti_responsable_table`

### 5. Gestion des Templates

**Endpoints disponibles :**
- `GET /api/deliverable-templates` - Lister les templates (avec filtre par promotion)
- `GET /api/deliverable-templates/{id}` - Récupérer un template
- `PUT /api/deliverable-templates/{id}` - Modifier un template
- `DELETE /api/deliverable-templates/{id}` - Supprimer un template (supprime aussi les livrables associés)

## Migration Database

**Fichier:** `backend/alembic/versions/b79d7d9c8bb1_add_deliverable_templates.py`

**Changements :**
1. Création de la table `deliverable_templates`
2. Ajout de la colonne `template_id` dans `deliverables`
3. Ajout de la FK `deliverables.template_id` → `deliverable_templates.id`
4. Modification du statut par défaut de `submitted` à `draft`

**Appliquée avec :**
```bash
docker-compose exec backend alembic upgrade head
```

## Schemas Pydantic

**Fichier:** `backend/app/schemas/deliverable.py`

Nouveaux schemas :
- `DeliverableTemplateBase`
- `DeliverableTemplateCreate`
- `DeliverableTemplateUpdate`
- `DeliverableTemplateResponse`

Schema modifié :
- `DeliverableResponse` : Ajout de `template_id`, `deadline`, `template_title`, `template_description`

## Service Layer

**Fichier:** `backend/app/services/deliverable_service.py`

Nouvelle méthode :
- `_enrich_deliverable_with_template()` : Enrichit un livrable avec les infos du template

Modifications :
- Toutes les méthodes utilisent maintenant `_enrich_deliverable_with_template()`
- Vérification de la promotion lors de la création d'un livrable avec template

## Routes API

**Fichier:** `backend/app/routes/admin.py`

Nouvelles routes :
- `GET /api/deliverable-templates`
- `POST /api/deliverable-templates` (avec auto-création pour tous les apprentis)
- `GET /api/deliverable-templates/{template_id}`
- `PUT /api/deliverable-templates/{template_id}`
- `DELETE /api/deliverable-templates/{template_id}`

## Permissions

- **Coordinatrice** : Peut créer, modifier, supprimer les templates
- **Apprenti** : Peut voir et éditer ses propres livrables créés depuis un template
- **Tuteur Pédagogique** : Peut voir les livrables de ses apprentis
- **Maître d'Apprentissage** : Peut voir les livrables de ses apprentis

## Cas d'Usage

### Scénario 1 : Livrable mensuel pour toute une promotion

1. **Coordinatrice** : Crée un template "Rapport Janvier 2026" pour la promotion Ea3
2. **Système** : Crée automatiquement un livrable en brouillon pour chaque apprenti de Ea3
3. **Apprentis** : Voient le livrable, uploadent leur rapport PDF
4. **Tuteurs/MA** : Peuvent consulter et commenter les rapports de leurs apprentis

### Scénario 2 : Réutilisation de templates

1. **Coordinatrice** : Crée un template "Rapport d'activité type"
2. Chaque mois, elle peut créer un nouveau template basé sur ce modèle
3. Les apprentis reçoivent automatiquement les livrables chaque mois

## Améliorations Futures Possibles

1. **Template réutilisable** : Ajouter un flag `is_template_model` pour marquer certains templates comme modèles réutilisables
2. **Notifications** : Notifier les apprentis par email quand un nouveau livrable est créé
3. **Dashboard** : Afficher le taux de complétion des livrables par promotion
4. **Relances automatiques** : Envoyer des rappels avant la deadline

## Tests Recommandés

1. Créer un template pour une promotion
2. Vérifier que tous les apprentis ont bien un livrable en brouillon
3. Se connecter en tant qu'apprenti et modifier le livrable
4. Vérifier que les tuteurs/MA voient bien le livrable
5. Supprimer le template et vérifier que les livrables sont supprimés (cascade)

## Notes Techniques

- **Cascade Delete** : Si un template est supprimé, tous les livrables associés sont également supprimés
- **Backward Compatibility** : Les anciens livrables sans `template_id` continuent de fonctionner
- **Performance** : La création de livrables pour une promotion de 100 étudiants se fait en une seule transaction

---

**Date de mise en œuvre :** 15 janvier 2026
**Révision de migration :** b79d7d9c8bb1
**Status :** ✅ Déployé et fonctionnel
