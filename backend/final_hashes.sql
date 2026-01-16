UPDATE users SET hashed_password = '$2b$12$zoKa.AxSlHeE0QzPL9dxquovsAAkkrK4o84MUi8A6GxHykE1GuLg6' WHERE email='maitre@sigl.com';
UPDATE users SET hashed_password = '$2b$12$qCX8BYysYAsxZdQ/G5pfKud2u3Vv/QGbemmkGAA1vBDiR7R.GrCGS' WHERE email='apprenti@sigl.com';
SELECT email, role, hashed_password, LENGTH(hashed_password) as hash_len FROM users ORDER BY email;
