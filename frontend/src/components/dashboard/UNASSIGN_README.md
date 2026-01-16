# Interface de Désassignation - Documentation

## 🎯 Concept

Une interface simple et intuitive permettant de **supprimer des relations** entre apprentis et responsables.

## 📋 Fonctionnalités

### 1. Vue d'ensemble
- Liste de tous les apprentis sous forme de cartes
- Cliquez sur un apprenti pour voir ses relations
- Suppression individuelle de chaque relation

### 2. Workflow

#### Étape 1 : Sélectionner un apprenti
- Cliquez sur une carte apprenti pour l'ouvrir
- Les relations de cet apprenti se chargent automatiquement
- La carte s'étend pour afficher la liste des responsables

#### Étape 2 : Voir les relations
Pour chaque relation, vous voyez :
- **Avatar coloré** du responsable (selon type de relation)
- **Nom et prénom** du responsable
- **Badge du type** : Tuteur pédagogique / Maître d'apprentissage / RH
- **Bouton supprimer** (icône poubelle)

#### Étape 3 : Supprimer une relation
1. Cliquez sur le bouton poubelle 🗑️
2. Confirmez la suppression dans la popup
3. La relation est supprimée
4. La liste se rafraîchit automatiquement

### 3. Types de relations

| Type | Couleur | Label |
|------|---------|-------|
| `tuteur` | 🔵 Bleu (#3b82f6) | Tuteur pédagogique |
| `maitre` | 🟣 Violet (#8b5cf6) | Maître d'apprentissage |
| `rh` | 🟢 Vert (#10b981) | RH |

## 🎨 Design

### Animations
- **Expansion de carte** : Glisse vers le bas quand on ouvre un apprenti
- **Fade-in** : Les relations apparaissent progressivement
- **Hover** : Les items de relation se soulèvent au survol
- **Toast** : Notification de succès/erreur en bas à droite

### Couleurs
- **Jaune** : Theme général (warning/attention)
- **Bleu** : Tuteur pédagogique
- **Violet** : Maître d'apprentissage
- **Vert** : RH
- **Rouge** : Bouton supprimer

## 🔧 Structure technique

### Frontend
```javascript
{
  user: {
    id: "123",
    first_name: "Jean",
    last_name: "Dupont",
    email: "jean.dupont@example.com",
    role: "tuteur_pedagogique"
  },
  relation_type: "tuteur",
  relation_id: "456"  // ID de la relation pour la suppression
}
```

### Backend
- **GET** `/api/relations/apprenti/{apprenti_id}/responsables`
  - Retourne la liste des responsables avec `relation_id`
- **DELETE** `/api/relations/{relation_id}`
  - Supprime la relation

### Modifications backend
1. **Schéma** (`relation.py`) : Ajout de `relation_id` dans `UserWithRelationType`
2. **Repository** (`sql_repositories.py`) : Retourne aussi l'ID de la relation
3. **Route** (`relations.py`) : Inclut `relation_id` dans la réponse

## 🚀 Utilisation

### Accès
Depuis l'espace coordinatrice :
1. Cliquer sur **"Désassigner"**
2. L'interface se charge avec tous les apprentis

### Exemple d'utilisation
```
1. Cliquer sur "Marie Martin" (apprentie)
   → Ses relations s'affichent :
     - Pierre Durand (Tuteur pédagogique)
     - Sophie Legrand (Maître d'apprentissage)
     
2. Cliquer sur 🗑️ à côté de "Pierre Durand"
   
3. Confirmer : "Voulez-vous vraiment supprimer la relation avec Pierre Durand ?"
   
4. ✓ "Relation avec Pierre Durand supprimée avec succès !"
   
5. La liste se met à jour automatiquement
```

## 🔒 Sécurité

### Confirmation
- Popup de confirmation avant chaque suppression
- Message personnalisé avec le nom du responsable

### Gestion d'erreurs
- Messages d'erreur clairs en cas de problème
- Toast d'erreur avec détails
- Désactivation des boutons pendant le chargement

## 📱 Responsive

### Desktop
- Grille multi-colonnes (min 350px par carte)
- Hover effects complets
- Animations fluides

### Mobile
- Une colonne
- Cartes empilées
- Bouton supprimer déplacé à droite
- Touch-friendly (grandes zones tactiles)

## 🔮 Améliorations futures

- [ ] Sélection multiple pour suppression en batch
- [ ] Filtre par type de relation
- [ ] Recherche d'apprenti
- [ ] Historique des suppressions
- [ ] Annulation (undo) après suppression
- [ ] Export de la liste avant suppression
- [ ] Mode "archivage" au lieu de suppression définitive

## 🐛 Debugging

### Si les relations ne s'affichent pas
1. Vérifier la console : erreur API ?
2. Vérifier que l'apprenti a des relations
3. Vérifier les droits d'accès (token valide)

### Si la suppression échoue
1. Vérifier que `relation_id` est bien présent
2. Vérifier les logs backend
3. Vérifier les permissions (coordinatrice uniquement)

## 📝 Composants

### Fichiers
- `UnassignRelations.jsx` : Composant principal
- `UnassignRelations.css` : Styles dédiés
- `RoleHome.jsx` : Intégration dans l'interface coordinatrice

### API utilisées
- `listUsers()` : Récupération de tous les utilisateurs
- `getApprentiResponsables()` : Récupération des relations d'un apprenti
- `deleteRelation()` : Suppression d'une relation

## 🎯 Comparaison avec Drag & Drop

| Fonctionnalité | Drag & Drop (Assigner) | Accordion (Désassigner) |
|----------------|------------------------|-------------------------|
| Interface | Paniers visuels | Liste accordéon |
| Action | Créer relations | Supprimer relations |
| Batch | Oui (multiple × multiple) | Non (une par une) |
| Complexité | Moyenne | Simple |
| Cas d'usage | Assignation initiale | Ajustements individuels |
