# Frontend - Phase 3 (MA Features)

## 📦 Composants créés

### Services API (`src/api/`)
- ✅ `journals.js` - API pour les journaux de formation
- ✅ `deliverables.js` - API pour les livrables
- ✅ `comments.js` - API pour les commentaires
- ✅ `competences.js` - API pour les compétences
- ✅ `calendar.js` - API pour le calendrier

### Composants React (`src/components/MA/`)
- ✅ `MADashboard.jsx` - Dashboard principal du Maître d'Apprentissage
- ✅ `JournalsList.jsx` - Liste et détails des journaux (MA1)
- ✅ `DeliverablesList.jsx` - Liste et détails des livrables (MA2)
- ✅ `CompetencesList.jsx` - Grille de compétences avec édition (MA4)
- ✅ `CalendarView.jsx` - Vue calendrier des événements école (MA5)

### Styles (`src/components/MA/*.css`)
- ✅ CSS complet pour chaque composant avec design responsive

## 🎯 Fonctionnalités implémentées

### MA Dashboard
- Sélection de l'apprenti parmi la liste des apprentis assignés
- Navigation par onglets entre les 4 fonctionnalités
- Design responsive et moderne

### Journaux (MA1)
- Liste des journaux avec filtrage et tri
- Détail d'un journal avec description complète
- Ajout de commentaires par le MA
- Badges de statut (draft, submitted, validated)

### Livrables (MA2)
- Liste des livrables avec statuts
- Détail avec téléchargement de fichier
- Ajout de commentaires
- Badges de statut (submitted, reviewed, approved, rejected)
- Icônes par type de fichier

### Compétences (MA4)
- Résumé par catégorie avec moyennes
- Liste des compétences avec barres de progression
- Formulaire modal pour ajouter/éditer une compétence
- Évaluation sur échelle personnalisable (1-10)
- Catégorisation (Technique, Comportemental, Métier, Transverse)

### Calendrier (MA5)
- Navigation par mois
- Timeline groupée par date
- Événements typés (cours, examen, absence, vacances)
- Modal de détail pour chaque événement
- Légende avec codes couleur
- Support événements toute la journée

## 🔧 Intégration

### 1. Ajouter la route dans votre routeur

```jsx
// Dans App.jsx ou votre fichier de routes
import { MADashboard } from './components/MA';

// Ajouter la route
<Route path="/ma-dashboard" element={<MADashboard />} />
```

### 2. Ajouter le lien dans la navigation

```jsx
// Pour les utilisateurs avec role = 'maitre_apprentissage'
{user?.role === 'maitre_apprentissage' && (
  <Link to="/ma-dashboard">Dashboard MA</Link>
)}
```

### 3. Configuration de l'API

Les services API utilisent le client axios configuré dans `src/api/client.js`.
Assurez-vous que :
- L'URL de base pointe vers `http://localhost:8000/api`
- Le token JWT est inclus dans les headers
- CORS est configuré sur le backend

## 🧪 Test

### Test rapide avec curl :

```bash
# 1. Se connecter en tant que MA
TOKEN=$(curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"mikhaela@orange.fr","password":"VOTRE_PASSWORD"}' \
  | jq -r '.access_token')

# 2. Récupérer les journaux de l'apprenti ID 19
curl http://localhost:8000/api/journals/apprenti/19 \
  -H "Authorization: Bearer $TOKEN"

# 3. Récupérer les livrables
curl http://localhost:8000/api/deliverables/apprenti/19 \
  -H "Authorization: Bearer $TOKEN"

# 4. Récupérer les compétences
curl http://localhost:8000/api/competences/apprenti/19 \
  -H "Authorization: Bearer $TOKEN"
```

### Test dans le navigateur :

1. Démarrer le frontend : `docker-compose up frontend`
2. Ouvrir http://localhost:5173
3. Se connecter avec un compte MA : `mikhaela@orange.fr`
4. Accéder au dashboard MA
5. Tester les 4 onglets

## 📱 Responsive Design

Tous les composants sont responsive :
- Desktop (> 1024px) : Layout 2 colonnes (liste + détail)
- Tablet/Mobile (< 1024px) : Stack vertical avec modals

## 🎨 Thème de couleurs

- **Journaux** : Bleu (#3498db)
- **Livrables** : Violet (#9b59b6)
- **Compétences** : Vert (#27ae60)
- **Calendrier** : Multi-couleur par type d'événement

## 📝 Notes de développement

- Composants fonctionnels avec hooks React
- Gestion d'état locale avec `useState`
- Effets de bord avec `useEffect`
- Pas de bibliothèque externe requise (sauf React et axios)
- Code formaté et commenté
- CSS modulaire par composant

## 🚀 Prochaines améliorations

1. Pagination pour les grandes listes
2. Filtres et recherche avancés
3. Export PDF des journaux/livrables
4. Notifications en temps réel
5. Upload de fichiers pour les livrables
6. Graphiques pour les compétences (Chart.js)
7. Vue calendrier mensuelle (grille)
8. Mode sombre

---

**Phase 3 Frontend** ✅ Complet
**Date** : 18 novembre 2025
