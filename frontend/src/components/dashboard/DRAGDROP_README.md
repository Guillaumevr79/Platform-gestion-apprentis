# Interface Drag & Drop - Assignation de Responsables

## 🎯 Concept

Une interface visuelle intuitive permettant d'assigner des responsables aux apprentis via un système de glisser-déposer (drag & drop).

## 📋 Fonctionnalités

### 1. Pool d'utilisateurs
- Affiche tous les utilisateurs disponibles sous forme de cercles colorés
- Chaque utilisateur a une couleur selon son rôle :
  - 🟠 **Apprenti** : Orange (#f59e0b)
  - 🔵 **Tuteur pédagogique** : Bleu (#3b82f6)
  - 🟣 **Maître d'apprentissage** : Violet (#8b5cf6)
  - 🟢 **RH** : Vert (#10b981)
  - 🟦 **RH Entreprise** : Turquoise (#14b8a6)

### 2. Deux paniers de sélection

#### Panier Apprentis (Jaune/Orange)
- Glissez-y les apprentis que vous voulez assigner
- Fond jaune clair avec bordure en pointillés

#### Panier Responsables (Bleu)
- Glissez-y les responsables (tuteur, maître d'app, RH...)
- Fond bleu clair avec bordure en pointillés

### 3. Fonctionnement

1. **Sélectionner les utilisateurs** : Glissez un cercle utilisateur depuis le pool vers le panier approprié
2. **Ajuster la sélection** : Vous pouvez glisser un utilisateur d'un panier vers l'autre, ou le remettre dans le pool
3. **Créer les relations** : Cliquez sur "Créer X relation(s)"
   - Le système créera automatiquement toutes les relations entre chaque apprenti et chaque responsable sélectionné
   - Exemple : 2 apprentis + 3 responsables = 6 relations créées
4. **Réinitialiser** : Le bouton rouge vide les deux paniers

## 🔄 Gestion d'erreurs et Rollback

### Validation
- Vérification que les paniers contiennent au moins 1 utilisateur chaque
- Messages d'erreur si la sélection est invalide

### Tentative de Rollback
En cas d'erreur lors de la création :
- Message d'erreur avec détails
- Les relations partiellement créées devraient être annulées (TODO: implémenter la suppression automatique)

### États de chargement
- Le bouton affiche "Création en cours..." pendant le traitement
- Désactivation des interactions pendant le chargement

## 🎨 Design

### Animations
- **Survol** : Les cercles s'agrandissent et se soulèvent
- **Glisser** : Curseur change en "grabbing"
- **Drop zones** : Les paniers changent d'apparence au survol
- **Toast** : Notification animée en bas à droite

### Responsive
- Grid adaptatif pour les paniers
- Passe en colonne unique sur mobile
- Cercles utilisateurs flexibles

## 🚀 Utilisation

### Accès
Depuis l'espace coordinatrice :
1. Cliquer sur "Assigner (Drag & Drop)"
2. L'interface se charge avec tous les utilisateurs

### Navigation
- **Assigner (Formulaire)** : Ancien formulaire classique
- **Assigner (Drag & Drop)** : Nouvelle interface visuelle

## 🔮 Améliorations futures

- [ ] Recherche/filtre dans le pool d'utilisateurs
- [ ] Vue prévisualisation des relations avant création
- [ ] Suppression automatique des relations partielles en cas d'erreur
- [ ] Sauvegarde temporaire de la sélection (localStorage)
- [ ] Mode batch avec import CSV
- [ ] Historique des actions avec undo
- [ ] Validation des doublons avant création

## 📝 Composants

### Fichiers
- `DragDropAssignRelation.jsx` : Composant principal
- `DragDropAssign.css` : Styles dédiés
- `RoleHome.jsx` : Intégration dans l'interface coordinatrice

### API utilisées
- `listUsers()` : Récupération de tous les utilisateurs
- `createRelation()` : Création d'une relation apprenti-responsable

## 🐛 Debugging

### Si les cercles ne se déplacent pas
- Vérifier que `draggable="true"` est bien présent
- Vérifier les handlers `onDragStart`, `onDragOver`, `onDrop`

### Si les relations ne se créent pas
- Vérifier la console pour les erreurs API
- Vérifier le format du payload envoyé
- Vérifier les droits d'accès (token valide)

### Si le style est incorrect
- Vérifier que `DragDropAssign.css` est importé
- Vérifier l'ordre des imports CSS (conflits potentiels)
