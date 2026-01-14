# MA3 - Commentaires sur les documents

## Vue d'ensemble

La fonctionnalité MA3 permet aux maîtres d'apprentissage (MA) de commenter les journaux de formation et les livrables des apprentis pour fournir des retours constructifs et un suivi pédagogique.

## Architecture

### Backend

#### Modèle de données (`backend/app/db/sql_models.py`)

```python
class Comment(Base):
    __tablename__ = 'comments'
    id = Column(Integer, primary_key=True)
    author_id = Column(Integer, ForeignKey('users.id'))
    content = Column(String(2000))
    journal_id = Column(Integer, ForeignKey('journals_formation.id'), nullable=True)
    deliverable_id = Column(Integer, ForeignKey('deliverables.id'), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, onupdate=datetime.utcnow)
    author = relationship("User")
    journal = relationship("JournalDeFormation", back_populates="comments")
    deliverable = relationship("Deliverable", back_populates="comments")
```

#### Routes API (`backend/app/routes/comments.py`)

- `POST /api/comments/` - Créer un commentaire
- `GET /api/comments/journal/{journal_id}` - Lister les commentaires d'un journal
- `GET /api/comments/deliverable/{deliverable_id}` - Lister les commentaires d'un livrable
- `GET /api/comments/{comment_id}` - Récupérer un commentaire
- `PUT /api/comments/{comment_id}` - Modifier un commentaire (auteur ou coordinatrice)
- `DELETE /api/comments/{comment_id}` - Supprimer un commentaire (auteur ou coordinatrice)

#### Service (`backend/app/services/comment_service.py`)

- Gestion complète des commentaires
- Vérification des permissions basée sur le rôle de l'utilisateur
- Validation du contenu
- Horodatage automatique

### Frontend

#### Composant CommentsSection (`frontend/src/components/MA/CommentsSection.jsx`)

Composant réutilisable pour afficher et gérer les commentaires sur les journaux et livrables.

**Props :**
- `targetId` (number) - ID du journal ou livrable
- `targetType` (string) - 'journal' ou 'deliverable'
- `initialComments` (array) - Commentaires précédemment chargés (optionnel)
- `token` (string) - Token d'authentification JWT
- `currentUser` (object) - Informations de l'utilisateur actuel
- `onCommentAdded` (function) - Callback après ajout d'un commentaire (optionnel)

**Fonctionnalités :**
- Affichage de la liste des commentaires avec auteur et date
- Ajout de nouveaux commentaires via formulaire
- Édition de commentaires personnels
- Suppression de commentaires (auteur ou coordinatrice)
- Gestion des erreurs avec feedback utilisateur
- Affichage du rôle de l'auteur
- Dates formatées localisées (FR)
- Design responsive mobile

#### Intégration

Le composant est utilisé dans :
- `JournalsList.jsx` - Commentaires sur les journaux (MA1)
- `DeliverablesList.jsx` - Commentaires sur les livrables (MA2)

## Utilisation

### Pour un journal

```jsx
<CommentsSection
  targetId={journal.id}
  targetType="journal"
  initialComments={comments}
  token={token}
  currentUser={currentUser}
  onCommentAdded={handleCommentAdded}
/>
```

### Pour un livrable

```jsx
<CommentsSection
  targetId={deliverable.id}
  targetType="deliverable"
  initialComments={comments}
  token={token}
  currentUser={currentUser}
/>
```

## Permissions

### Lecture
- Tous les utilisateurs authentifiés peuvent lire les commentaires sur les documents qu'ils peuvent consulter

### Création
- Maître d'apprentissage : peut commenter les journaux et livrables de ses apprentis
- Coordinatrice : peut commenter tous les documents
- Tuteur pédagogique : peut commenter (si configuré)
- Intervenant, RH, Apprenti : accès limité (selon configuration)

### Modification/Suppression
- Auteur du commentaire
- Coordinatrice (tous les commentaires)

## Fonctionnalités améliorées par rapport à l'ancienne implémentation

| Aspect | Avant | Après |
|--------|-------|-------|
| Composant | Inline dans JournalsList/DeliverablesList | Réutilisable CommentsSection |
| Edition | ❌ Non | ✅ Oui |
| Suppression | ❌ Non | ✅ Oui avec confirmation |
| Permissions UI | ❌ Non | ✅ Affichage du rôle, contrôles basés sur rôle |
| Styling | Basique | Polished avec animations |
| Gestion d'erreurs | Minimale | Complète avec feedback utilisateur |
| Responsive | Partiel | Complètement responsive |
| Code | Dupliqué | Centralisé et maintenable |

## Tests

### Scénarios de test manuels

1. **Ajouter un commentaire**
   - Naviguer vers un journal ou livrable
   - Saisir un commentaire
   - Cliquer sur "Commenter"
   - Vérifier que le commentaire s'affiche

2. **Éditer un commentaire**
   - Cliquer sur le bouton "Éditer" de son propre commentaire
   - Modifier le texte
   - Cliquer sur "Enregistrer"
   - Vérifier les modifications

3. **Supprimer un commentaire**
   - Cliquer sur le bouton "Supprimer"
   - Confirmer la suppression
   - Vérifier que le commentaire est supprimé

4. **Vérifications de permissions**
   - Vérifier que les boutons d'édition/suppression n'apparaissent que pour l'auteur ou coordinatrice
   - Vérifier que les rôles sont affichés correctement

## Styles

### Fichier CSS principal
- `frontend/src/components/MA/CommentsSection.css` (360+ lignes)
- Thème cohérent avec le reste du dashboard
- Animations douces (slideUp)
- Indicateurs visuels clairs (couleurs, ombres)
- Scrollbar personnalisée

### Couleurs
- Accent : Bleu (#2563eb)
- Succès : Vert (#10b981)
- Erreur : Rouge (#dc2626)
- Rôle badge : Bleu ciel (#dbeafe)

## Performance

- Chargement lazy des commentaires
- Optimisation des requêtes API
- Cache local pendant l'édition
- Pas de re-rendu inutile grâce au découplage des composants

## Prochaines améliorations possibles

1. Pagination des commentaires (pour les documents très commentés)
2. Notions d'@mention pour taguer d'autres utilisateurs
3. Réactions emoji (👍 👎 ❤️)
4. Affichage du temps écoulé (ex: "il y a 2 heures")
5. Aperçu du markdown avant envoi
6. Notifications en temps réel via WebSocket
7. Édition collaborative
8. Historique des modifications de commentaires

## Statut d'implémentation

✅ **Complété**
- Composant ReusableCommentsSection avec CRUD
- Intégration dans JournalsList et DeliverablesList
- CSS styling professionnel avec animations
- Permissions basées sur les rôles
- Gestion des erreurs
- Responsive design

⏳ **À venir** (Phase 4+)
- Notifications utilisateur
- Réactions et améliorations UX
- Optimisations de performance avancées
