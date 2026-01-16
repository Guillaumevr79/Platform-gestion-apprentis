# Comptes utilisateurs du système

## 👑 Super Administrateur

### Super Admin Principal
- **Email :** admin@sigl.com
- **Mot de passe :** admin123
- **Rôle :** SUPER_ADMIN
- **ID :** 13
- **Accès :** `/super-admin` - Gestion globale du site

---

## 👩‍💼 Coordinatrices d'apprentissage

### Coordinatrice 1
- **Email :** coordinatrice@sigl.com
- **Mot de passe :** admin123
- **Rôle :** COORDINATRICE
- **ID :** 2
- **Accès :** `/admin/*` - Gestion des établissements, promotions, journaux

### Coordinatrice 2
- **Email :** admin@example.com
- **Mot de passe :** admin123
- **Rôle :** COORDINATRICE
- **ID :** 1
- **Accès :** `/admin/*` - Gestion des établissements, promotions, journaux

---

## 🔐 Réinitialiser un mot de passe

### Pour créer un nouveau super admin :
```bash
cd backend
bin/python3 scripts/create_super_admin.py
```

### Pour réinitialiser un mot de passe manuellement :
```bash
cd backend
bin/python3 -c "
import bcrypt
from app.db.database import SessionLocal
from app.db.sql_models import User

db = SessionLocal()
user = db.query(User).filter(User.email == 'EMAIL_ICI').first()
if user:
    new_password = 'NOUVEAU_MOT_DE_PASSE'
    hashed = bcrypt.hashpw(new_password.encode('utf-8'), bcrypt.gensalt())
    user.hashed_password = hashed.decode('utf-8')
    db.commit()
    print(f'✅ Mot de passe réinitialisé pour {user.email}')
db.close()
"
```

---

## 📊 Récapitulatif des rôles

| Email | Mot de passe | Rôle | Pages accessibles |
|-------|--------------|------|-------------------|
| admin@sigl.com | admin123 | SUPER_ADMIN | `/super-admin` |
| coordinatrice@sigl.com | admin123 | COORDINATRICE | `/admin/etablissements`, `/admin/promotions`, `/admin/journaux` |
| admin@example.com | admin123 | COORDINATRICE | `/admin/etablissements`, `/admin/promotions`, `/admin/journaux` |

---

## 🚀 Connexion

1. Lancer le backend : `docker-compose up -d` ou `cd backend && uvicorn app.main:app --reload`
2. Accéder au frontend : http://localhost:5173
3. Se connecter avec un des comptes ci-dessus
4. Vous serez redirigé selon votre rôle :
   - SUPER_ADMIN → `/super-admin`
   - COORDINATRICE → `/admin/etablissements`
