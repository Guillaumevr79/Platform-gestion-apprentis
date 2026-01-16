# Mode opératoire - Projet SIGL v2

Guide concis pour lancer l'environnement, peupler la base avec les mêmes données de test pour tout le monde, et dépanner rapidement.

---

## 1) Prérequis

- Docker Desktop 20.10+ et Docker Compose v2
- Git
- Terminal (macOS / WSL / Linux)

Vérification :
```bash
docker --version
docker compose version   # ou: docker-compose --version
git --version
```

---

## 2) Cloner et préparer les .env

```bash
git clone <URL_DU_DEPOT>
cd projet-sigl-v2
```

### backend/.env
```env
JWT_SECRET=ebcf1abf1£4£9431ddd582eff2142528da2£7b4bc62ede40d572dc2140bd4537
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=Admin2025sig1!
DATABASE_URL=postgresql://sigl_user:sigl_password@postgres:5432/sigl_db
MEDIA_ROOT=storage/uploads
MEDIA_URL=/uploads
PUBLIC_BASE_URL=http://localhost:8000
FRONTEND_URL=http://localhost:5173
# SMTP (optionnel en local)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=no.reply.sigl2025@gmail.com
SMTP_PASSWORD=ahor kbmq nsis kpjd
SMTP_FROM=siglproject
SMTP_USE_TLS=true
SMTP_DISABLED=false
```

### frontend/.env
```env
VITE_API_URL=http://localhost:8000/api
```

> Production : générez de nouvelles valeurs secrètes et ne versionnez jamais les .env prod.

---

## 3) Lancer la stack

```bash
docker-compose up -d      # backend, frontend, postgres
docker-compose ps         # vérifier les 3 services
```

---

## 4) Peupler la base (jeu de données partagé)

Le script remet les tables métier à zéro (TRUNCATE CASCADE + reset ID) et insère des données cohérentes communes à l'équipe. Les emails finissent tous par `.com`.

```bash
docker-compose exec backend python scripts/seed_shared_db.py
```

Contenu injecté (résumé) :
- 9 utilisateurs avec rôles prêts (admin, coordinatrice, tuteurs, MA, RH, intervenant, 2 apprentis)
- Relations apprenti ↔ responsables, promo 2025, 2 entreprises
- Journaux, livrables, commentaires
- Templates et évaluations de compétences (nouveau modèle) + grilles (ancien modèle)
- Calendrier école, rapport, note mensuelle

Identifiants utiles :
- Admin / coordinatrice : `admin@example.com` — `Admin2025sig1!`
- Tuteur : `tuteur@sigl.com` — `Tuteur2025!`
- Apprenti : `alex.durand@sigl.com` — `Apprenti2025!`

---

## 5) Accès rapides

- Frontend : http://localhost:5173
- Backend API : http://localhost:8000/api
- Swagger : http://localhost:8000/docs
- PostgreSQL : localhost:5432 (user `sigl_user`, pass `sigl_password`, base `sigl_db`)

---

## 6) Commandes utiles

Logs / état :
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose ps
```

Relancer :
```bash
docker-compose restart backend
docker-compose restart frontend
```

Entrer dans un conteneur :
```bash
docker-compose exec backend bash
docker-compose exec frontend sh
docker-compose exec postgres psql -U sigl_user -d sigl_db
```

Réinitialiser complètement (base incluse) :
```bash
docker-compose down -v
```

---

## 7) Dépannage express

- Frontend affiche “Failed to fetch” : vérifier que le backend répond `200` sur `http://localhost:8000/api/health` et que `VITE_API_URL` pointe vers `http://localhost:8000/api` ; `docker-compose restart backend frontend`.
- Migrations/tables manquantes : `docker-compose exec backend alembic upgrade head` ou `python - <<'PY' ... Base.metadata.create_all(...)`.
- Verrou DB lors du seed : relancer `docker-compose exec backend python scripts/seed_shared_db.py` (le script termine les autres sessions avant TRUNCATE).
- Port occupé : `lsof -i :8000` (ou 5173/5432) puis stopper le processus concerné.

---

## 8) Checklist éclair

- [ ] Docker tourne et expose les ports 8000/5173/5432
- [ ] `backend/.env` et `frontend/.env` présents (avec admin/password ci-dessus)
- [ ] `docker-compose up -d` OK
- [ ] `docker-compose exec backend python scripts/seed_shared_db.py` exécuté
- [ ] Front accessible sur http://localhost:5173 et login admin OK

Bon run ! 🚀
