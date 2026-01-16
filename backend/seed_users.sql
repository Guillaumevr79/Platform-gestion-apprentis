DELETE FROM users;
DELETE FROM apprenti_responsable;

-- Insert Coordinatrice
INSERT INTO users (email, first_name, last_name, full_name, hashed_password, role, is_temp_password, is_active, created_at, updated_at) 
VALUES ('coordinatrice@sigl.com', 'Mikhaela', 'Amougou', 'Mikhaela Amougou', 
'$2b$12$abcdefghijklmnopqrstuvwxyz1234567890', 'COORDINATRICE', false, true, NOW(), NOW());

-- Insert Maître d'Apprentissage  
INSERT INTO users (email, first_name, last_name, full_name, hashed_password, role, is_temp_password, is_active, created_at, updated_at) 
VALUES ('maitre@sigl.com', 'Guillaume', 'Tchouassi', 'Guillaume Tchouassi', 
'$2b$12$abcdefghijklmnopqrstuvwxyz1234567890', 'MAITRE_APPRENTISSAGE', false, true, NOW(), NOW());

-- Insert Apprenti
INSERT INTO users (email, first_name, last_name, full_name, hashed_password, role, is_temp_password, is_active, created_at, updated_at) 
VALUES ('apprenti@sigl.com', 'Jean', 'Apprenti', 'Jean Apprenti', 
'$2b$12$abcdefghijklmnopqrstuvwxyz1234567890', 'APPRENTI', false, true, NOW(), NOW());

-- Assign apprenti to maitre
INSERT INTO apprenti_responsable (apprenti_id, responsable_id, relation_type, created_at)
SELECT (SELECT id FROM users WHERE email='apprenti@sigl.com'), 
       (SELECT id FROM users WHERE email='maitre@sigl.com'), 
       'maitre',
       NOW();

-- Verify
SELECT id, email, role FROM users ORDER BY id;
