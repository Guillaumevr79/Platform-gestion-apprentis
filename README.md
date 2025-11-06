# Projet SIGL – Starter (FastAPI + React/Vite + Docker)

Starter minimal sans logique métier :
- **Backend** : FastAPI (endpoint `/health`)
- **Frontend** : React + Vite
- **MongoDB** : service de données
- **Docker Compose** pour lancer l'ensemble

## Lancement

```bash
# À la racine
cp backend/.env.example backend/.env
# (optionnel) cp frontend/.env.example frontend/.env
docker compose up -d --build
```

- Frontend : http://localhost:5173
- API docs : http://localhost:8000/docs
- Health : http://localhost:8000/health

## Développement
- Les répertoires `backend/` et `frontend/` sont montés dans les conteneurs pour le hot reload.
- Ajustez `VITE_API_URL` côté front si nécessaire.
