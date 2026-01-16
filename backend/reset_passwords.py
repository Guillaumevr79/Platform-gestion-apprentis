#!/usr/bin/env python
from app.db.database import SessionLocal
from app.db.sql_models import User
import bcrypt

db = SessionLocal()
users = db.query(User).all()

print('=== RÉINITIALISATION MOTS DE PASSE ===\n')

for user in users:
    new_password = 'admin123'
    hashed = bcrypt.hashpw(new_password.encode('utf-8'), bcrypt.gensalt())
    user.hashed_password = hashed.decode('utf-8')
    db.commit()
    print(f'✅ {user.email} - {user.role.name}')

print('\nTous les mots de passe réinitialisés à: admin123')
db.close()
