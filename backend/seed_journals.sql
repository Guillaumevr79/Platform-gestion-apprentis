-- Create a journal template first
INSERT INTO journal_templates (promotion_id, etablissement_id, title, description, school_level, deadline, created_at, updated_at)
VALUES (NULL, NULL, 'Journal de Formation', 'Journal quotidien ou hebdomadaire des activités', 'Bac+3', NOW() + INTERVAL '30 days', NOW(), NOW())
RETURNING id;

-- Get the template ID and create journals
WITH template_id AS (
  SELECT id FROM journal_templates ORDER BY id DESC LIMIT 1
)
INSERT INTO journals_formation (template_id, apprenti_id, date, status, created_at, updated_at)
SELECT 
  t.id,
  16,
  DATE_TRUNC('day', NOW() - INTERVAL '5 days'),
  'submitted',
  NOW(),
  NOW()
FROM template_id t
UNION ALL
SELECT 
  t.id,
  16,
  DATE_TRUNC('day', NOW() - INTERVAL '3 days'),
  'validated',
  NOW(),
  NOW()
FROM template_id t
UNION ALL
SELECT 
  t.id,
  16,
  DATE_TRUNC('day', NOW() - INTERVAL '1 day'),
  'draft',
  NOW(),
  NOW()
FROM template_id t;

-- Verify
SELECT COUNT(*) as journal_count FROM journals_formation WHERE apprenti_id=16;
