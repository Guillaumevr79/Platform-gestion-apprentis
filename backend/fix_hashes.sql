UPDATE users SET hashed_password = '$2b$12$v0VpMxM8H6Y8K8p3x5q8K.nM0Y9Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7' WHERE email='maitre@sigl.com';
UPDATE users SET hashed_password = '$2b$12$v0VpMxM8H6Y8K8p3x5q8K.nM0Y9Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7' WHERE email='apprenti@sigl.com';
UPDATE users SET hashed_password = '$2b$12$v0VpMxM8H6Y8K8p3x5q8K.nM0Y9Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7Z7' WHERE email='coordinatrice@sigl.com';
SELECT email, role FROM users ORDER BY id;
