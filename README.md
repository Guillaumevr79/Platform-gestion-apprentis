# Projet SIGL v2 - Plateforme de Gestion de l'Alternance# Projet SIGL – Starter (FastAPI + React/Vite + Docker)



Application web moderne pour la gestion des formations en alternance, facilitant le suivi des apprentis, des journaux d'activité, des livrables et des évaluations de compétences.Starter minimal sans logique métier :

- **Backend** : FastAPI (endpoint `/health`)

## 🚀 Fonctionnalités principales- **Frontend** : React + Vite

- **MongoDB** : service de données

- **Gestion des utilisateurs** : Rôles différenciés (admin, coordinateur, tuteur pédagogique, maître d'apprentissage, RH, intervenant, apprenti)- **Docker Compose** pour lancer l'ensemble

- **Suivi d'activité** : Journaux hebdomadaires avec validation par les responsables

- **Livrables** : Soumission et évaluation de documents de formation## Lancement

- **Évaluations** : Système d'évaluation des compétences avec templates personnalisables

- **Relations** : Gestion des liens apprenti ↔ tuteur ↔ maître d'apprentissage```bash

- **Calendrier** : Suivi des périodes école/entreprise et événements# À la racine

- **Rapports** : Génération de rapports d'activité et statistiquescp backend/.env.example backend/.env

# (optionnel) cp frontend/.env.example frontend/.env

## 📋 Prérequisdocker compose up -d --build

```

- **Docker Desktop** 20.10+ et **Docker Compose** v2

- **Git**- Frontend : http://localhost:5173

- **Terminal** (macOS / Linux / WSL)- API docs : http://localhost:8000/docs

- Health : http://localhost:8000/health

Vérification des versions :

```bash## Développement

docker --version- Les répertoires `backend/` et `frontend/` sont montés dans les conteneurs pour le hot reload.

docker compose version- Ajustez `VITE_API_URL` côté front si nécessaire.

git --version
```

## 🛠️ Installation

### 1. Cloner le dépôt

```bash
git clone <URL_DU_DEPOT>
cd projet-sigl-v2
```

### 2. Configuration des variables d'environnement

#### backend/.env
```env
# Sécurité JWT
JWT_SECRET=ebcf1abf1£4£9431ddd582eff2142528da2£7b4bc62ede40d572dc2140bd4537
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# Admin par défaut
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin2025sig1!

# Base de données
DATABASE_URL=postgresql://sigl_user:sigl_password@postgres:5432/sigl_db

# Stockage de fichiers
MEDIA_ROOT=storage/uploads
MEDIA_URL=/uploads
PUBLIC_BASE_URL=http://localhost:8000

# Frontend
FRONTEND_URL=http://localhost:5173

# SMTP (optionnel en développement)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=no.reply.sigl2025@gmail.com
SMTP_PASSWORD=ahor kbmq nsis kpjd
SMTP_FROM=siglproject
SMTP_USE_TLS=true
SMTP_DISABLED=false
```

#### frontend/.env
```env
VITE_API_URL=http://localhost:8000/api
```

> ⚠️ **Production** : Générez de nouvelles valeurs secrètes et ne versionnez jamais les fichiers .env de production.

### 3. Lancer l'application

```bash
# Démarrer tous les services
docker compose up -d

# Vérifier que les 3 services sont actifs
docker compose ps
```

### 4. Peupler la base de données

Le script d'initialisation crée un jeu de données cohérent pour le développement et les tests :

```bash
docker compose exec backend python scripts/seed_shared_db.py
```

**Données créées** :
- 9 utilisateurs avec rôles variés
- Relations apprenti ↔ responsables
- Promotion 2025 avec 2 entreprises partenaires
- Journaux, livrables et commentaires d'exemple
- Templates d'évaluation et grilles de compétences
- Calendrier école et événements

**Comptes de test** :
- Admin/Coordinateur : `admin@example.com` / `Admin2025sig1!`
- Tuteur pédagogique : `tuteur@sigl.com` / `Tuteur2025!`
- Apprenti : `alex.durand@sigl.com` / `Apprenti2025!`

## 🌐 Accès à l'application

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:5173 | Interface utilisateur |
| **Backend API** | http://localhost:8000/api | API REST |
| **Documentation API** | http://localhost:8000/docs | Swagger UI |
| **PostgreSQL** | localhost:5432 | Base de données |

**Identifiants PostgreSQL** :
- User : `sigl_user`
- Password : `sigl_password`
- Database : `sigl_db`

## 🏗️ Architecture technique

### Stack technologique

**Backend** :
- Python 3.13
- FastAPI (framework web)
- SQLAlchemy (ORM)
- Alembic (migrations)
- PostgreSQL 16
- JWT (authentification)

**Frontend** :
- React 18
- Vite (build tool)
- React Router (navigation)
- CSS moderne

**Infrastructure** :
- Docker & Docker Compose
- Nginx (production)

### Structure du projet

```
projet-sigl-v2/
├── backend/                 # API Python/FastAPI
│   ├── app/
│   │   ├── core/           # Configuration, sécurité
│   │   ├── db/             # Modèles et connexion DB
│   │   ├── routes/         # Endpoints API
│   │   ├── services/       # Logique métier
│   │   ├── repositories/   # Accès données
│   │   ├── schemas/        # Validation Pydantic
│   │   └── main.py         # Point d'entrée
│   ├── scripts/            # Scripts utilitaires
│   ├── tests/              # Tests unitaires
│   └── requirements.txt    # Dépendances Python
│
├── frontend/               # Application React
│   ├── src/
│   │   ├── api/           # Clients API
│   │   ├── components/    # Composants React
│   │   ├── context/       # Contextes React
│   │   ├── pages/         # Pages de l'application
│   │   ├── styles/        # Feuilles de style
│   │   └── main.jsx       # Point d'entrée
│   └── package.json       # Dépendances Node
│
└── docker-compose.yml     # Orchestration services
```

## 📦 Commandes utiles

### Gestion des services

```bash
# Voir les logs en temps réel
docker compose logs -f backend
docker compose logs -f frontend

# Redémarrer un service
docker compose restart backend
docker compose restart frontend

# Arrêter tous les services
docker compose down

# Arrêter et supprimer les volumes (⚠️ perte de données)
docker compose down -v
```

### Accès aux conteneurs

```bash
# Shell backend
docker compose exec backend bash

# Shell frontend
docker compose exec frontend sh

# Accès PostgreSQL
docker compose exec postgres psql -U sigl_user -d sigl_db
```

### Migrations de base de données

```bash
# Appliquer les migrations
docker compose exec backend alembic upgrade head

# Créer une nouvelle migration
docker compose exec backend alembic revision --autogenerate -m "Description"

# Historique des migrations
docker compose exec backend alembic history
```

### Tests

```bash
# Lancer les tests backend
docker compose exec backend pytest

# Tests avec couverture
docker compose exec backend pytest --cov=app
```

## 🔧 Dépannage

### Frontend affiche "Failed to fetch"

**Causes possibles** :
- Backend non démarré
- Mauvaise configuration de `VITE_API_URL`

**Solutions** :
```bash
# Vérifier que le backend répond
curl http://localhost:8000/api/health

# Redémarrer les services
docker compose restart backend frontend
```

### Erreurs de base de données

**Tables manquantes** :
```bash
# Appliquer les migrations
docker compose exec backend alembic upgrade head
```

**Verrous de base de données** :
```bash
# Redémarrer PostgreSQL
docker compose restart postgres

# Relancer le script de peuplement
docker compose exec backend python scripts/seed_shared_db.py
```

### Ports déjà utilisés

```bash
# Trouver le processus utilisant le port 8000
lsof -i :8000

# Ou pour le frontend (5173)
lsof -i :5173

# Puis stopper le processus concerné
kill -9 <PID>
```

### Rebuild complet

```bash
# Arrêter et supprimer tout (⚠️ perte de données)
docker compose down -v

# Reconstruire les images
docker compose build --no-cache

# Redémarrer
docker compose up -d

# Repeupler la base
docker compose exec backend python scripts/seed_shared_db.py
```

## ✅ Checklist de démarrage

- [ ] Docker Desktop lancé et fonctionnel
- [ ] Fichiers `.env` créés dans `backend/` et `frontend/`
- [ ] `docker compose up -d` exécuté avec succès
- [ ] Les 3 services (postgres, backend, frontend) sont actifs
- [ ] Script `seed_shared_db.py` exécuté
- [ ] Frontend accessible sur http://localhost:5173
- [ ] Login admin fonctionne avec `admin@example.com` / `Admin2025sig1!`

## 📚 Documentation API

L'API REST est documentée automatiquement via Swagger UI :
- **Swagger UI** : http://localhost:8000/docs
- **ReDoc** : http://localhost:8000/redoc

### Endpoints principaux

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/auth/login` | POST | Connexion utilisateur |
| `/api/auth/logout` | POST | Déconnexion |
| `/api/users/me` | GET | Profil utilisateur actuel |
| `/api/users/me` | PATCH | Mise à jour du profil |
| `/api/journals/my-journals` | GET | Journaux de l'utilisateur |
| `/api/deliverables/my-deliverables` | GET | Livrables de l'utilisateur |
| `/api/relations/apprenti/{id}/responsables` | GET | Responsables d'un apprenti |
| `/api/evaluations/templates` | GET | Templates d'évaluation |

## 🔐 Sécurité

- **Authentification JWT** avec tokens Bearer
- **Hachage des mots de passe** via bcrypt
- **CORS configuré** pour le frontend
- **Validation des entrées** via Pydantic
- **Protection CSRF** sur les endpoints sensibles

## 🚀 Déploiement en production

### Recommandations

1. **Variables d'environnement** :
   - Générer un nouveau `JWT_SECRET` sécurisé
   - Utiliser des mots de passe forts pour PostgreSQL
   - Configurer un serveur SMTP dédié

2. **Base de données** :
   - Utiliser une instance PostgreSQL managée (AWS RDS, Azure Database, etc.)
   - Configurer des sauvegardes automatiques
   - Activer SSL pour les connexions

3. **Reverse proxy** :
   - Utiliser Nginx ou Traefik
   - Configurer HTTPS avec Let's Encrypt
   - Activer la compression gzip

4. **Monitoring** :
   - Logs centralisés (ELK, Datadog)
   - Métriques applicatives (Prometheus, Grafana)
   - Alertes sur les erreurs critiques

5. **Sécurité** :
   - Firewall restrictif
   - Rate limiting sur l'API
   - Mises à jour régulières des dépendances
   - Scan de vulnérabilités (Snyk, Dependabot)

## 📝 Licence

Ce projet est développé dans le cadre du programme SIGL.

## 👥 Support

Pour toute question ou problème :
1. Consulter la documentation API : http://localhost:8000/docs
2. Vérifier les logs : `docker compose logs -f`
3. Contacter l'équipe de développement

---

**Version** : 2.0  
**Dernière mise à jour** : Novembre 2025
