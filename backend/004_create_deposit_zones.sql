-- Migration 004: Add deposit zones template/instance system (CA7)
-- Date: 2026-01-08
-- Description: Créer les tables deposit_zone_templates et deposit_zones

-- ===========================
-- Table: deposit_zone_templates
-- ===========================

CREATE TABLE IF NOT EXISTS deposit_zone_templates (
    id SERIAL PRIMARY KEY,
    promotion_id INTEGER NOT NULL REFERENCES promotions(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description VARCHAR(1000),
    deposit_type VARCHAR(50) NOT NULL,  -- 'journal', 'deliverable', 'both'
    start_date TIMESTAMP,
    end_date TIMESTAMP,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_deposit_zone_templates_id ON deposit_zone_templates(id);
CREATE INDEX IF NOT EXISTS idx_deposit_zone_templates_promotion_id ON deposit_zone_templates(promotion_id);

COMMENT ON TABLE deposit_zone_templates IS 'Templates de zones de dépôt créés par la coordinatrice pour une promotion';
COMMENT ON COLUMN deposit_zone_templates.deposit_type IS 'Type de dépôt: journal, deliverable, ou both';


-- ===========================
-- Table: deposit_zones
-- ===========================

CREATE TABLE IF NOT EXISTS deposit_zones (
    id SERIAL PRIMARY KEY,
    template_id INTEGER NOT NULL REFERENCES deposit_zone_templates(id) ON DELETE CASCADE,
    apprenti_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_open BOOLEAN NOT NULL DEFAULT TRUE,
    closure_message VARCHAR(500),
    last_modified_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_deposit_zones_id ON deposit_zones(id);
CREATE INDEX IF NOT EXISTS idx_deposit_zones_template_id ON deposit_zones(template_id);
CREATE INDEX IF NOT EXISTS idx_deposit_zones_apprenti_id ON deposit_zones(apprenti_id);

COMMENT ON TABLE deposit_zones IS 'Zones de dépôt individuelles pour chaque apprenti, basées sur un template';
COMMENT ON COLUMN deposit_zones.is_open IS 'Si TRUE, l''apprenti peut soumettre/modifier. Si FALSE, bloqué.';
COMMENT ON COLUMN deposit_zones.closure_message IS 'Message affiché à l''apprenti quand la zone est fermée';


-- ===========================
-- Mise à jour de la table alembic_version
-- ===========================

-- Si tu utilises Alembic, décommenter cette ligne pour marquer la migration comme appliquée:
-- UPDATE alembic_version SET version_num = '004' WHERE version_num = '003';

-- Vérification
SELECT 'Tables créées avec succès!' as status;
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_name IN ('deposit_zone_templates', 'deposit_zones')
ORDER BY table_name, ordinal_position;
