# 🛠️ Commandes rapides (SIGL v2)

## Setup
- Dépendances backend : `pip install -r backend/requirements-sql.txt`
- Dépendances frontend : `cd frontend && npm install`
- Copier l'env exemple : `cd backend && cp .env.postgresql.example .env` puis ajuster `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `JWT_SECRET`, URLs.

## Démarrer / arrêter
- Tout lancer : `docker-compose up -d`
- Logs : `docker-compose logs -f backend` (ou `frontend`, `postgres`)
- Arrêt : `docker-compose down` (`-v` pour supprimer la base)

## Base PostgreSQL
- Shell : `docker-compose exec postgres psql -U sigl_user -d sigl_db`
- Lister tables : `\dt` ; utilisateurs : `SELECT email, role FROM users;`
- Reset dev (⚠️) : `python -c "from app.db.database import drop_db, init_db; drop_db(); init_db()"`

## Jeu de données commun
- Seed partagé : `docker-compose exec backend python scripts/seed_shared_db.py`
- Comptes créés :  
  - admin@example.com / Admin2025sig1! (ADMIN plateforme, .env)  
  - coordinatrice@sigl.test / Coord2025!  
  - tuteur@sigl.test, tuteur2@sigl.test / Tuteur2025!  
  - maitre@sigl.test / Maitre2025!  
  - rh@sigl.test / Rh2025!  
  - intervenant@sigl.test / Intervenant2025!  
  - apprenti@sigl.test / Apprenti2025! (temp)  
  - lea.moreau@sigl.test / Apprenti2025! (temp)

## Tests
- Backend : `cd backend && pytest -v`
- Couverture : `pytest --cov=app --cov-report=html`

## Dev local (hors Docker)
- Backend : `cd backend && uvicorn app.main:app --reload --port 8000`
- Frontend : `cd frontend && npm run dev -- --host`

## Outils utiles
- Rebuild images : `docker-compose build`
- API docs : `http://localhost:8000/docs`
- Lint frontend : `npm run lint`
