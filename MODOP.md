# 📘 Mode Opératoire - Projet SIGL v2

Guide complet pour lancer le projet et initialiser la base de données.

---

## 📋 Table des matières

1. [Prérequis](#prérequis)
2. [Installation initiale](#installation-initiale)
3. [Configuration de la base de données](#configuration-de-la-base-de-données)
4. [Lancement du projet](#lancement-du-projet)
5. [Création d'un compte administrateur](#création-dun-compte-administrateur)
6. [Dépannage](#dépannage)

---

## 🔧 Prérequis

Assurez-vous d'avoir installé sur votre machine :

- **Docker Desktop** (version 20.10+)
- **Docker Compose** (version 2.0+)
- **Git**
- **Un terminal** (Terminal sur macOS, WSL/PowerShell sur Windows, Bash sur Linux)

### Vérification des installations

```bash
# Vérifier Docker
docker --version

# Vérifier Docker Compose
docker-compose --version

# Vérifier Git
git --version
```

---

## 📥 Installation initiale

### 1. Cloner le projet

```bash
# Cloner le dépôt
git clone <URL_DU_DEPOT>
cd projet-sigl-v2
```

### 2. Vérifier la structure du projet

```bash
# Lister les fichiers principaux
ls -la

# Vous devriez voir :
# - docker-compose.yml
# - backend/
# - frontend/
# - README.md
# - MODOP.md (ce fichier)
```

---

## 🗄️ Configuration de la base de données

### Étape 1 : Configuration des fichiers d'environnement

#### Backend : Créer `backend/.env`

Créez un fichier `.env` dans le dossier `backend/` :

```bash
# Créer le fichier .env dans backend
touch backend/.env
```

Ajoutez-y les variables d'environnement suivantes :

```env
##Initialisation de l'environnement pour le backend du projet SIGL v2

MONGO_URI=mongodb://mongo:27017/sigl
JWT_SECRET=ebcf1abf1£4£9431ddd582eff2142528da2£7b4bc62ede40d572dc2140bd4537
JWT_EXPIRE_MIN=60
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin2025sig1!

###configuration SMTP pour l'envoi d'emails (édition locale uniquement)

# Hôte SMTP (ex: smtp.gmail.com, smtp.sendgrid.net)
SMTP_HOST=smtp.gmail.com

# Port SMTP (587 pour STARTTLS, 465 pour SMTPS)
SMTP_PORT=587

# Nom d'utilisateur SMTP (si requis)
SMTP_USER=no.reply.sigl2025@gmail.com

# Mot de passe SMTP (si requis)
SMTP_PASSWORD=ahor kbmq nsis kpjd

# Adresse "From" par défaut pour les emails envoyés par l'application
SMTP_FROM=siglproject

# Utiliser STARTTLS (true/false)
SMTP_USE_TLS=true

# Désactiver l'envoi réel d'emails (utile en dev) : true pour désactiver
SMTP_DISABLED=false 

MEDIA_ROOT=storage/uploads
MEDIA_URL=/uploads
PUBLIC_BASE_URL=http://localhost:8000
```

#### Frontend : Créer `frontend/.env`

Créez un fichier `.env` dans le dossier `frontend/` :

```bash
# Créer le fichier .env dans frontend
touch frontend/.env
```

Ajoutez-y :

```env
VITE_API_URL=http://localhost:8000/api
```

> ⚠️ **Important pour la production** : 
> - Ces fichiers `.env` sont partagés sur Bitbucket pour la branche `dev` uniquement
> - **En production**, créez de nouveaux fichiers avec des valeurs sécurisées différentes :
>   - Changez le `JWT_SECRET` (nouvelle clé aléatoire longue et complexe)
>   - Changez les mots de passe PostgreSQL
>   - Changez les identifiants SMTP
>   - Adaptez les URLs selon votre environnement de production
> - Ne partagez JAMAIS les fichiers `.env` de production sur Git !

### Étape 2 : Démarrer les conteneurs Docker

```bash
# Lancer tous les services (PostgreSQL, Backend, Frontend)
docker-compose up -d

# Vérifier que les conteneurs sont bien démarrés
docker-compose ps

# Vous devriez voir 3 services :
# - projet-sigl-v2-postgres-1   (port 5432)
# - projet-sigl-v2-backend-1    (port 8000)
# - projet-sigl-v2-frontend-1   (port 5173)
```

### Étape 3 : Créer les tables dans la base de données

#### Option A : Via Alembic (migrations) - **Recommandé**

```bash
# Entrer dans le conteneur backend
docker-compose exec backend bash

# Appliquer les migrations
alembic upgrade head

# Sortir du conteneur
exit
```

#### Option B : Via script Python direct

```bash
# Entrer dans le conteneur backend
docker-compose exec backend bash

# Exécuter le script de création des tables
python3 -c "from app.db.database import Base, engine; Base.metadata.create_all(bind=engine)"

# Sortir du conteneur
exit
```

#### Option C : Via le script SQL fourni

```bash
# Si vous avez un script SQL de migration
docker-compose exec postgres psql -U sigl_user -d sigl_db -f /path/to/migration.sql
```

### Étape 4 : Vérifier que les tables sont créées

```bash
# Se connecter à PostgreSQL
docker-compose exec postgres psql -U sigl_user -d sigl_db

# Lister les tables
\dt

# Vous devriez voir :
# - users
# - relations
# - revoked_tokens
# (et d'autres tables selon votre schéma)

# Quitter psql
\q
```

---

## 🚀 Lancement du projet

### Démarrage normal

```bash
# Lancer tous les services
docker-compose up -d

# Voir les logs en temps réel
docker-compose logs -f

# Voir les logs d'un service spécifique
docker-compose logs -f backend
docker-compose logs -f frontend
```

### Arrêter le projet

```bash
# Arrêter tous les services
docker-compose down

# Arrêter ET supprimer les volumes (⚠️ ATTENTION : supprime la base de données)
docker-compose down -v
```

### Redémarrer un service spécifique

```bash
# Redémarrer le backend
docker-compose restart backend

# Redémarrer le frontend
docker-compose restart frontend
```

---

## 👤 Création d'un compte administrateur

### Méthode 1 : Via le script Python (Recommandé)

```bash
# Entrer dans le conteneur backend
docker-compose exec backend bash

# Exécuter le script de création d'admin
python3 scripts/create_admin.py

# Suivre les instructions à l'écran
# Vous devrez fournir :
# - Email
# - Prénom
# - Nom
# - Mot de passe

# Sortir du conteneur
exit
```

### Méthode 2 : Via l'API (inscription puis modification manuelle)

1. Accédez à l'interface : http://localhost:5173
2. Créez un compte via l'inscription
3. Modifiez le rôle dans la base de données :

```bash
# Se connecter à PostgreSQL
docker-compose exec postgres psql -U sigl_user -d sigl_db

# Mettre à jour le rôle en admin
UPDATE users SET role = 'admin' WHERE email = 'votre.email@example.com';

# Vérifier la modification
SELECT id, email, first_name, last_name, role FROM users;

# Quitter
\q
```

---

## 🌐 Accéder à l'application

Une fois tout démarré :

- **Frontend** : http://localhost:5173
- **Backend API** : http://localhost:8000
- **Documentation API** : http://localhost:8000/docs
- **PostgreSQL** : localhost:5432

### Identifiants par défaut (si admin créé via script)

- **Email** : celui que vous avez choisi
- **Mot de passe** : celui que vous avez choisi

---

## 🔍 Dépannage

### Problème : Les conteneurs ne démarrent pas

```bash
# Vérifier les logs
docker-compose logs

# Vérifier l'état des conteneurs
docker-compose ps

# Reconstruire les images
docker-compose build --no-cache
docker-compose up -d
```

### Problème : Erreur de connexion à la base de données

```bash
# Vérifier que PostgreSQL est bien démarré
docker-compose ps postgres

# Vérifier les logs de PostgreSQL
docker-compose logs postgres

# Les identifiants PostgreSQL sont définis dans docker-compose.yml :
# - User: sigl_user
# - Password: sigl_password
# - Database: sigl_db
# - URL: postgresql://sigl_user:sigl_password@postgres:5432/sigl_db
```

### Problème : Les tables ne sont pas créées

```bash
# Méthode 1 : Forcer la recréation
docker-compose exec backend python3 -c "from app.db.database import Base, engine; Base.metadata.drop_all(bind=engine); Base.metadata.create_all(bind=engine)"

# Méthode 2 : Utiliser Alembic
docker-compose exec backend alembic downgrade base
docker-compose exec backend alembic upgrade head
```

### Problème : Port déjà utilisé

```bash
# Vérifier les processus utilisant le port 8000 (backend)
lsof -i :8000

# Ou le port 5173 (frontend)
lsof -i :5173

# Ou le port 5432 (PostgreSQL)
lsof -i :5432

# Tuer le processus si nécessaire
kill -9 <PID>
```

### Problème : Le frontend ne se connecte pas au backend

1. Vérifiez que `VITE_API_URL` dans `frontend/.env` pointe bien vers `http://localhost:8000/api`
2. Redémarrez le conteneur frontend :
   ```bash
   docker-compose restart frontend
   ```

### Problème : Erreur "Module not found" dans le backend

```bash
# Reconstruire le conteneur backend
docker-compose build backend
docker-compose up -d backend

# Ou installer les dépendances manuellement
docker-compose exec backend pip install -r requirements.txt
```

---

## 📚 Commandes utiles

### Docker Compose

```bash
# Voir l'état des services
docker-compose ps

# Voir les logs
docker-compose logs -f

# Reconstruire les images
docker-compose build

# Entrer dans un conteneur
docker-compose exec backend bash
docker-compose exec frontend sh
docker-compose exec postgres psql -U sigl_user -d sigl_db

# Nettoyer complètement (⚠️ ATTENTION : supprime tout)
docker-compose down -v
docker system prune -a
```

### Base de données PostgreSQL

```bash
# Se connecter à PostgreSQL
docker-compose exec postgres psql -U sigl_user -d sigl_db

# Commandes psql utiles
\dt                    # Lister les tables
\d users              # Décrire la table users
\l                    # Lister les bases de données
\du                   # Lister les utilisateurs
\q                    # Quitter
```

### Backend Python

```bash
# Entrer dans le conteneur
docker-compose exec backend bash

# Exécuter des tests
pytest

# Créer une migration Alembic
alembic revision --autogenerate -m "Description de la migration"

# Appliquer les migrations
alembic upgrade head

# Revenir en arrière
alembic downgrade -1
```

---

## 📞 Support

Si vous rencontrez des problèmes :

1. Consultez les logs : `docker-compose logs -f`
2. Vérifiez la section [Dépannage](#dépannage)
3. Consultez les fichiers de documentation :
   - `README.md` : Vue d'ensemble du projet
   - `START_HERE.md` : Guide de démarrage rapide
   - `MIGRATION_GUIDE.md` : Guide de migration de la base de données
4. Contactez l'équipe de développement

---

## ✅ Checklist de démarrage rapide

- [ ] Docker et Docker Compose installés
- [ ] Projet cloné
- [ ] Fichier `.env` créé avec les bonnes variables
- [ ] `docker-compose up -d` exécuté
- [ ] Tables créées dans la base de données
- [ ] Compte administrateur créé
- [ ] Accès à http://localhost:5173 fonctionnel
- [ ] Connexion avec le compte admin réussie

---

**Bon développement ! 🚀**
