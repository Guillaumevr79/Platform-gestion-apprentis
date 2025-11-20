# Mode opératoire – SIGL v2 (dev local)

## 1. Prérequis
- Docker / Docker Compose, Git, Python 3.11+, Node 18+.
- Ports libres : 5432 (Postgres), 8000 (API), 5173 (Front).

## 2. Cloner et préparer l'env
```bash
git clone <URL_DU_DEPOT>
cd projet-sigl-v2
```
Backend : `cp backend/.env.postgresql.example backend/.env` puis vérifier :
- `ADMIN_EMAIL=admin@example.com`
- `ADMIN_PASSWORD=Admin2025sig1!`
- `JWT_SECRET` fort
Frontend : créer `frontend/.env` avec `VITE_API_URL=http://localhost:8000/api`.

## 3. Lancer les services
```bash
docker-compose up -d
docker-compose ps   # vérifier backend, frontend, postgres
```
API : http://localhost:8000/docs  
Front : http://localhost:5173

## 4. Base et données de démo (partagées équipe)
```bash
# Remplit la base Postgres avec des données réalistes
docker-compose exec backend python scripts/seed_shared_db.py
```
Comptes de connexion créés :
- admin@example.com / Admin2025sig1! (ADMIN plateforme, issu du .env)
- coordinatrice@sigl.test / Coord2025!
- tuteur@sigl.test, tuteur2@sigl.test / Tuteur2025!
- maitre@sigl.test / Maitre2025!
- rh@sigl.test / Rh2025!
- intervenant@sigl.test / Intervenant2025!
- apprenti@sigl.test / Apprenti2025! (temp)
- lea.moreau@sigl.test / Apprenti2025! (temp)

## 5. Commandes utiles
- Logs : `docker-compose logs -f backend` (idem frontend/postgres)
- Shell Postgres : `docker-compose exec postgres psql -U sigl_user -d sigl_db`
- Rebuild (si dépendances changent) : `docker-compose build`
- Arrêt : `docker-compose down` (ajouter `-v` pour réinitialiser la base)

## 6. Tests rapides
```bash
cd backend
pytest -v
```

## 7. Dépannage express
- Backend KO : `docker-compose logs backend`
- Front ne parle pas au backend : vérifier `frontend/.env` puis `docker-compose restart frontend`
- Port occupé : `lsof -i :8000` (ou 5173/5432) puis arrêter le processus.

---

Checklist éclair :
- [ ] .env backend créé et complété
- [ ] .env frontend avec `VITE_API_URL`
- [ ] `docker-compose up -d` ok
- [ ] Seed exécuté (`seed_shared_db.py`)
- [ ] Connexion OK avec admin@example.com / Admin2025sig1!
