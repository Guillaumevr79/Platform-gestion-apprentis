-- Create test journals for apprenti (ID 16) 
INSERT INTO journals_formation (apprenti_id, date, description, hours, status, created_at, updated_at)
VALUES 
  (16, NOW() - INTERVAL '5 days', 'Travail sur l''API REST avec FastAPI. Création des endpoints CRUD pour les utilisateurs.', 7.5, 'submitted', NOW(), NOW()),
  (16, NOW() - INTERVAL '3 days', 'Migration de MongoDB vers PostgreSQL. Apprentissage de SQLAlchemy et ORM.', 8.0, 'validated', NOW(), NOW()),
  (16, NOW() - INTERVAL '1 day', 'Développement des tests unitaires avec pytest. Coverage à 85%.', 6.5, 'draft', NOW(), NOW());

-- Create test deliverables for apprenti
INSERT INTO deliverables (apprenti_id, title, description, status, file_name, file_type, submitted_date, reviewed_date, created_at, updated_at)
VALUES
  (16, 'Documentation API REST', 'Documentation complète de l''API avec Swagger/OpenAPI', 'submitted', 'doc_api_rest.pdf', 'pdf', NOW() - INTERVAL '2 days', NULL, NOW(), NOW()),
  (16, 'Tests unitaires backend', 'Suite de tests pour tous les services métier', 'reviewed', 'tests_backend.zip', 'zip', NOW() - INTERVAL '5 days', NOW() - INTERVAL '3 days', NOW(), NOW()),
  (16, 'Rapport de migration DB', 'Document détaillé du processus de migration Mongo->PG', 'approved', 'migration_report.pdf', 'pdf', NOW() - INTERVAL '10 days', NOW() - INTERVAL '8 days', NOW(), NOW());

-- Verify
SELECT COUNT(*) as journal_count FROM journals_formation WHERE apprenti_id=16;
SELECT COUNT(*) as deliverable_count FROM deliverables WHERE apprenti_id=16;
