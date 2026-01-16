from app.core.security import get_password_hash

passwords = {
    'coordinatrice@sigl.com': 'Coord2025!',
    'maitre@sigl.com': 'Maitre2025!',
    'apprenti@sigl.com': 'Apprenti2025!'
}

for email, password in passwords.items():
    hash_val = get_password_hash(password)
    # Escape for SQL
    escaped = hash_val.replace("'", "''")
    print(f"UPDATE users SET hashed_password = '{escaped}' WHERE email='{email}';")
