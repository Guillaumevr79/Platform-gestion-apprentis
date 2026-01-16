UPDATE users SET hashed_password = '$2b$12$SA9Qim81CIpEWfSaL0h1juqUcAf3N4A4dZHVhqCP5mJ2BYApOCIYW' WHERE email='coordinatrice@sigl.com';
SELECT email, role, LENGTH(hashed_password) as hash_len FROM users;
