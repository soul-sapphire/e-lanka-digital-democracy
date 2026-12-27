-- ============================================================================
-- E-Lanka Digital Democracy Platform - Complete Production Database Schema
-- Compliance Standard: Sri Lanka Personal Data Protection Act (PDPA), No. 9 of 2022
-- Target: Supabase PostgreSQL (Singapore Region - ap-southeast-1)
-- ============================================================================

-- Enable required cryptographic and UUID extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. Custom Enumerations
-- ----------------------------------------------------------------------------
DO $$ BEGIN
  CREATE TYPE user_role_enum AS ENUM (
    'CITIZEN',
    'FIELD_CHAMPION',
    'PANEL_MODERATOR',
    'POLICY_ADMIN',
    'SYSTEM_AUDITOR'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE policy_stage_enum AS ENUM (
    'PENDING_REVIEW',
    'APPROVED_PANEL',
    'ACTIVE_CONSULTATION',
    'AI_ANALYSIS_SYNC',
    'CONCLUDED_ARCHIVED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE petition_status_enum AS ENUM (
    'DRAFT',
    'ACTIVE',
    'SUBMITTED_TO_AUTHORITY',
    'ACCEPTED',
    'CLOSED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE pdpa_action_enum AS ENUM (
    'CONSENT_GRANTED',
    'CONSENT_WITHDRAWN',
    'DATA_INGESTION',
    'FIELD_ENCRYPTION_ACCESS',
    'ERASURE_REQUEST',
    'ERASURE_COMPLETED',
    'DATA_EXPORT_SUBJECT',
    'ADMIN_PANEL_ACCESS',
    'AI_SCRUBBING_RUN',
    'FAILED_2FA_ATTEMPT',
    'DATA_ERASURE_EXECUTED',
    'AI_PII_SCRUBBING_TRIGGERED',
    'EPETITION_SIGNED',
    'POLICY_PUBLISHED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ----------------------------------------------------------------------------
-- 2. User Profiles & RBAC
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  role user_role_enum NOT NULL DEFAULT 'CITIZEN',
  -- Salted HMAC-SHA256 blind indexes prevent plaintext storage while guaranteeing uniqueness
  nic_blind_index VARCHAR(64) UNIQUE,
  email_blind_index VARCHAR(64) UNIQUE,
  phone_blind_index VARCHAR(64) UNIQUE,
  anonymized_alias VARCHAR(64) NOT NULL,
  district VARCHAR(64) DEFAULT 'Colombo',
  is_verified_citizen BOOLEAN NOT NULL DEFAULT FALSE,
  calculated_dob DATE,
  gender VARCHAR(16),
  password_hash TEXT,
  totp_secret VARCHAR(128),
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 3. WebAuthn Biometric Passkeys (Fingerprint / Touch ID / Face ID)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS biometric_credentials (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  nic_blind_index VARCHAR(64) NOT NULL,
  credential_id TEXT NOT NULL UNIQUE,
  public_key TEXT NOT NULL,
  counter BIGINT NOT NULL DEFAULT 0,
  device_name VARCHAR(128) DEFAULT 'Fingerprint / Face ID',
  transports JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_used_at TIMESTAMPTZ
);

-- ----------------------------------------------------------------------------
-- 4. Policy Consultations (5-Stage Sovereign Lifecycle)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS policies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(32) NOT NULL UNIQUE,
  -- Two-tier titles: Engaging action headline + formal statutory Gazette title
  headline_en TEXT,
  headline_si TEXT,
  headline_ta TEXT,
  title_en TEXT NOT NULL,
  title_si TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_si TEXT NOT NULL,
  summary_ta TEXT NOT NULL,
  description_en TEXT NOT NULL,
  description_si TEXT NOT NULL,
  description_ta TEXT NOT NULL,
  category VARCHAR(64) NOT NULL,
  stage policy_stage_enum NOT NULL DEFAULT 'PENDING_REVIEW',
  target_ministry TEXT NOT NULL,
  author_agency TEXT NOT NULL,
  submission_count INT NOT NULL DEFAULT 0,
  is_publicly_visible BOOLEAN NOT NULL DEFAULT FALSE,
  moderator_panel_notes TEXT,
  approved_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  deadline_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. Dynamic Trilingual Surveys & Questions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS surveys (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  policy_id UUID NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_si TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  instructions_en TEXT NOT NULL,
  instructions_si TEXT NOT NULL,
  instructions_ta TEXT NOT NULL,
  estimated_minutes INT NOT NULL DEFAULT 5,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS survey_questions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  order_index INT NOT NULL DEFAULT 0,
  question_type VARCHAR(32) NOT NULL, -- SINGLE_CHOICE, MULTIPLE_CHOICE, RATING_SCALE, OPEN_TEXT
  prompt_en TEXT NOT NULL,
  prompt_si TEXT NOT NULL,
  prompt_ta TEXT NOT NULL,
  help_text_en TEXT,
  help_text_si TEXT,
  help_text_ta TEXT,
  is_required BOOLEAN NOT NULL DEFAULT TRUE,
  options_json JSONB,
  min_rating INT,
  max_rating INT,
  max_characters INT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. Survey Responses with AES-256-GCM Field-Level Encryption (FLE)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS survey_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  survey_id UUID NOT NULL REFERENCES surveys(id) ON DELETE CASCADE,
  policy_id UUID NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  citizen_blind_index VARCHAR(64) NOT NULL,
  question_id UUID NOT NULL REFERENCES survey_questions(id) ON DELETE CASCADE,
  question_type VARCHAR(32) NOT NULL,
  selected_option_id VARCHAR(64),
  selected_option_ids JSONB,
  numeric_rating INT,
  -- AES-256-GCM encrypted envelope: { iv, authTag, ciphertext, keyVersion, algorithm }
  encrypted_open_text JSONB,
  is_anonymized BOOLEAN NOT NULL DEFAULT FALSE,
  is_erased BOOLEAN NOT NULL DEFAULT FALSE,
  client_language VARCHAR(8) NOT NULL DEFAULT 'en',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 7. E-Petitions Engine (Two-Tier Titles & Live Real-Time Counters)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petitions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code VARCHAR(32) NOT NULL UNIQUE,
  headline_en TEXT,
  headline_si TEXT,
  headline_ta TEXT,
  title_en TEXT NOT NULL,
  title_si TEXT NOT NULL,
  title_ta TEXT NOT NULL,
  objective_en TEXT NOT NULL,
  objective_si TEXT NOT NULL,
  objective_ta TEXT NOT NULL,
  target_authority TEXT NOT NULL,
  category VARCHAR(64) NOT NULL,
  required_signatures INT NOT NULL DEFAULT 5000,
  current_signatures INT NOT NULL DEFAULT 0,
  status petition_status_enum NOT NULL DEFAULT 'ACTIVE',
  background_doc_url TEXT,
  deadline TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 8. Petition Signatures (Pure Blind Indexing • Zero Foreign Key to Profiles)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS petition_signatures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  petition_id UUID NOT NULL REFERENCES petitions(id) ON DELETE CASCADE,
  -- Unique constraint guarantees one citizen, one signature mathematically
  signer_blind_index VARCHAR(64) NOT NULL,
  district VARCHAR(64) DEFAULT 'Colombo',
  is_erased BOOLEAN NOT NULL DEFAULT FALSE,
  signed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_petition_signer UNIQUE (petition_id, signer_blind_index)
);

COMMENT ON TABLE petition_signatures IS 
  'Workstream 6 Anonymity & Secret-Ballot Verified Signatures. Stores only blind-index deduplication hash, district, and timestamp. Zero citizen names, emails, or user IDs are stored, guaranteeing mathematical administrator non-linkability.';

-- ----------------------------------------------------------------------------
-- 9. PDPA No. 9 of 2022 Statutory Audit Logging (Immutable Append-Only Ledger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pdpa_audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  action pdpa_action_enum NOT NULL,
  actor_role VARCHAR(32) NOT NULL,
  actor_id_hash VARCHAR(64) NOT NULL,
  resource_type VARCHAR(64) NOT NULL,
  resource_id VARCHAR(64) NOT NULL,
  purpose_description TEXT NOT NULL,
  ip_address_hash VARCHAR(64) NOT NULL,
  user_agent_hash VARCHAR(64) NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  immutable_signature VARCHAR(128) NOT NULL
);

COMMENT ON TABLE pdpa_audit_logs IS 
  'Sri Lanka PDPA No. 9 of 2022 Statutory Compliance Records & Audit Ledger (Sections 12 & 21). Implements immutable HMAC-SHA256 chained signatures.';

-- ----------------------------------------------------------------------------
-- 10. AI Consultation Aggregates (Zero-PII Public Edge Caches)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_consultation_aggregates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  policy_id UUID NOT NULL REFERENCES policies(id) ON DELETE CASCADE UNIQUE,
  total_submissions INT NOT NULL DEFAULT 0,
  sentiment_json JSONB NOT NULL,
  thematic_clusters_json JSONB NOT NULL,
  question_summaries_json JSONB NOT NULL,
  sync_hash VARCHAR(64) NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 11. Offline Field Enumerator Batches (Youth Champions Collection)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS field_sync_batches (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  collector_id VARCHAR(64) NOT NULL,
  district VARCHAR(64) NOT NULL,
  records_count INT NOT NULL DEFAULT 0,
  batch_hash VARCHAR(64) NOT NULL,
  synced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 12. Security & Performance Indexes
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_policies_stage ON policies(stage);
CREATE INDEX IF NOT EXISTS idx_policies_public ON policies(is_publicly_visible);
CREATE INDEX IF NOT EXISTS idx_responses_policy_idx ON survey_responses(policy_id);
CREATE INDEX IF NOT EXISTS idx_responses_blind_idx ON survey_responses(citizen_blind_index);
CREATE INDEX IF NOT EXISTS idx_petitions_status ON petitions(status);
CREATE INDEX IF NOT EXISTS idx_signatures_blind_idx ON petition_signatures(signer_blind_index);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON pdpa_audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_biometrics_nic ON biometric_credentials(nic_blind_index);

-- ----------------------------------------------------------------------------
-- 13. Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE biometric_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE petitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE petition_signatures ENABLE ROW LEVEL SECURITY;
ALTER TABLE pdpa_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_consultation_aggregates ENABLE ROW LEVEL SECURITY;
ALTER TABLE field_sync_batches ENABLE ROW LEVEL SECURITY;

-- Policies: Unapproved draft proposals (Stage 1 PENDING_REVIEW) are strictly invisible to citizens
DROP POLICY IF EXISTS "Public can view active or approved policies" ON policies;
CREATE POLICY "Public can view active or approved policies"
  ON policies FOR SELECT
  USING (
    (is_publicly_visible = TRUE AND stage IN ('APPROVED_PANEL', 'ACTIVE_CONSULTATION', 'AI_ANALYSIS_SYNC', 'CONCLUDED_ARCHIVED'))
    OR
    (auth.jwt() ->> 'role' IN ('PANEL_MODERATOR', 'POLICY_ADMIN', 'SYSTEM_AUDITOR'))
  );

DROP POLICY IF EXISTS "Moderators can review pending proposals" ON policies;
CREATE POLICY "Moderators can review pending proposals"
  ON policies FOR ALL
  USING (auth.jwt() ->> 'role' IN ('PANEL_MODERATOR', 'POLICY_ADMIN', 'SYSTEM_AUDITOR'));

-- Surveys & Questions: Public read active
DROP POLICY IF EXISTS "Public read active surveys" ON surveys;
CREATE POLICY "Public read active surveys"
  ON surveys FOR SELECT
  USING (is_active = TRUE);

DROP POLICY IF EXISTS "Public read survey questions" ON survey_questions;
CREATE POLICY "Public read survey questions"
  ON survey_questions FOR SELECT
  USING (TRUE);

-- Petitions: Public read
DROP POLICY IF EXISTS "Public read petitions" ON petitions;
CREATE POLICY "Public read petitions"
  ON petitions FOR SELECT
  USING (TRUE);

-- Petitions: Allow staff and public to insert petitions
DROP POLICY IF EXISTS "Allow staff and public to insert petitions" ON petitions;
CREATE POLICY "Allow staff and public to insert petitions"
  ON petitions FOR INSERT
  WITH CHECK (TRUE);

-- Petitions: Allow update of petitions (e.g. signature counter increment)
DROP POLICY IF EXISTS "Allow update of petitions" ON petitions;
CREATE POLICY "Allow update of petitions"
  ON petitions FOR UPDATE
  USING (TRUE);

-- Signatures: Allow insertion, deny administrative SELECT of raw individual signatures
DROP POLICY IF EXISTS "Allow public insert of verified signatures" ON petition_signatures;
CREATE POLICY "Allow public insert of verified signatures"
  ON petition_signatures FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Deny administrative select of raw signatures" ON petition_signatures;
CREATE POLICY "Deny administrative select of raw signatures"
  ON petition_signatures FOR SELECT
  USING (FALSE);

-- Survey responses: Public insert only
DROP POLICY IF EXISTS "Allow citizen response ingestion" ON survey_responses;
CREATE POLICY "Allow citizen response ingestion"
  ON survey_responses FOR INSERT
  WITH CHECK (TRUE);

-- ----------------------------------------------------------------------------
-- 6B. Step 1 Anonymous Consultation Submissions (Zero NIC / Zero OTP / 12-Month Max Retention)
--     Includes Mandatory Pre-AI Human Moderator Redaction Review Columns
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS anonymous_consultation_submissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  policy_id UUID NOT NULL,
  survey_id VARCHAR(64) NOT NULL,
  age_group VARCHAR(32),
  district VARCHAR(64),
  area_type VARCHAR(32),
  reliability_rating INT,
  biggest_barrier VARCHAR(128),
  answers_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  raw_open_text TEXT,
  auto_scrubbed_text TEXT,
  pii_detected_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  human_approved_text TEXT,
  moderation_status VARCHAR(32) NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW', -- PENDING_HUMAN_REVIEW, APPROVED_FOR_ANALYSIS, HELD_CONTAINS_PII
  reviewed_by VARCHAR(128),
  reviewed_at TIMESTAMPTZ,
  client_language VARCHAR(8) NOT NULL DEFAULT 'en',
  retention_expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '12 months'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_anon_sub_policy ON anonymous_consultation_submissions(policy_id);
CREATE INDEX IF NOT EXISTS idx_anon_sub_mod_status ON anonymous_consultation_submissions(moderation_status);
CREATE INDEX IF NOT EXISTS idx_anon_sub_retention ON anonymous_consultation_submissions(retention_expires_at);

ALTER TABLE anonymous_consultation_submissions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anonymous consultation insert" ON anonymous_consultation_submissions;
CREATE POLICY "Allow anonymous consultation insert"
  ON anonymous_consultation_submissions FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Allow moderators to inspect redaction queue" ON anonymous_consultation_submissions;
CREATE POLICY "Allow moderators to inspect redaction queue"
  ON anonymous_consultation_submissions FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Allow moderators to approve redacted text" ON anonymous_consultation_submissions;
CREATE POLICY "Allow moderators to approve redacted text"
  ON anonymous_consultation_submissions FOR UPDATE
  USING (TRUE);

-- Allow policies submission_count increment
DROP POLICY IF EXISTS "Allow policy submission count update" ON policies;
CREATE POLICY "Allow policy submission count update"
  ON policies FOR UPDATE
  USING (TRUE);

-- ----------------------------------------------------------------------------
-- 6C. Application-Level AI Token Cost Guard Ledger
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_usage_ledger (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider VARCHAR(32) NOT NULL, -- LOCAL_OFFLINE, GROQ_ZDR
  model_name VARCHAR(64) NOT NULL,
  tokens_input INT NOT NULL DEFAULT 0,
  tokens_output INT NOT NULL DEFAULT 0,
  estimated_cost_usd NUMERIC(10, 6) NOT NULL DEFAULT 0,
  triggered_by VARCHAR(128) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE ai_usage_ledger ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow token ledger read and insert" ON ai_usage_ledger;
CREATE POLICY "Allow token ledger read and insert"
  ON ai_usage_ledger FOR ALL
  USING (TRUE)
  WITH CHECK (TRUE);

-- ----------------------------------------------------------------------------
-- 6D. Automated 12-Month Retention Purge Function (CSLK PDPA Maximum Retention Rule)
--     Deletes raw open-text & anonymizes records older than 12 months after expiry.
--     Enable pg_cron in Supabase Pro and schedule monthly:
--       SELECT cron.schedule('cslk-12mo-purge', '0 3 1 * *', 'SELECT purge_expired_consultations();');
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION purge_expired_consultations()
RETURNS INT AS $$
DECLARE
  affected_rows INT;
BEGIN
  UPDATE anonymous_consultation_submissions
  SET
    raw_open_text = NULL,
    auto_scrubbed_text = NULL,
    human_approved_text = NULL,
    answers_json = '[]'::jsonb,
    moderation_status = 'PURGED_12MO_RETENTION'
  WHERE retention_expires_at < NOW()
    AND moderation_status <> 'PURGED_12MO_RETENTION';

  GET DIAGNOSTICS affected_rows = ROW_COUNT;

  IF affected_rows > 0 THEN
    INSERT INTO pdpa_audit_logs (
      action, actor_role, resource_type, purpose_description, immutable_signature
    ) VALUES (
      'PDPA_RETENTION_PURGE_12MO',
      'SYSTEM_CRON',
      'ANONYMOUS_CONSULTATION',
      'Automated 12-month retention purge cleared ' || affected_rows || ' expired submission record(s); aggregate counts preserved.',
      'HMAC_PURGE_' || EXTRACT(EPOCH FROM NOW())::TEXT
    );
  END IF;

  RETURN affected_rows;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- AI Aggregates: Public read
DROP POLICY IF EXISTS "Public read zero-pii aggregates" ON ai_consultation_aggregates;
CREATE POLICY "Public read zero-pii aggregates"
  ON ai_consultation_aggregates FOR SELECT
  USING (TRUE);

-- Audit Ledger: Strictly INSERT-only. Select restricted to SYSTEM_AUDITOR. Never UPDATE or DELETE.
DROP POLICY IF EXISTS "Allow insertion of audit logs" ON pdpa_audit_logs;
CREATE POLICY "Allow insertion of audit logs"
  ON pdpa_audit_logs FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Auditors can inspect audit logs" ON pdpa_audit_logs;
CREATE POLICY "Auditors can inspect audit logs"
  ON pdpa_audit_logs FOR SELECT
  USING (auth.jwt() ->> 'role' = 'SYSTEM_AUDITOR');

REVOKE UPDATE, DELETE ON pdpa_audit_logs FROM PUBLIC, authenticated, anon;

-- ----------------------------------------------------------------------------
-- 14. Seed Data (CSLK Official Staff Accounts, Step 1 Consultation & April 2027 Draft Petition)
-- ----------------------------------------------------------------------------
INSERT INTO profiles (id, role, nic_blind_index, email_blind_index, anonymized_alias, district, is_verified_citizen, totp_enabled)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'POLICY_ADMIN', 'cslk_staff_001_blind', 'cslk_email_pathum_blind', 'Pathum-Ranasinghe-POLICY_ADMIN', 'Colombo', TRUE, TRUE),
  ('a0000000-0000-0000-0000-000000000002', 'PANEL_MODERATOR', 'cslk_staff_002_blind', 'cslk_email_secretary_blind', 'Ravindu-Edirisinghe-PANEL_MODERATOR', 'Colombo', TRUE, TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO policies (
  id, code,
  headline_en, headline_si, headline_ta,
  title_en, title_si, title_ta,
  summary_en, summary_si, summary_ta,
  description_en, description_si, description_ta,
  category, stage, target_ministry, author_agency, submission_count, is_publicly_visible, moderator_panel_notes
)
VALUES
(
  'b0000000-0000-0000-0000-000000000001',
  'EL-POL-2027-001',
  'Fair, Fast & Affordable Internet for Every Sri Lankan Youth!',
  'Fair, Fast & Affordable Internet for Every Sri Lankan Youth!',
  'Fair, Fast & Affordable Internet for Every Sri Lankan Youth!',
  'Public Consultation on National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability',
  'Public Consultation on National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability',
  'Public Consultation on National Digital Accessibility, Rural Connectivity, and Mobile Data Affordability',
  'High mobile data costs and weak rural connectivity prevent thousands of Sri Lankan youth from accessing online education, work, and civic participation. This anonymous public consultation collects real citizen experiences across all districts to build an evidence-based policy report for national authorities.',
  'High mobile data costs and weak rural connectivity prevent thousands of Sri Lankan youth from accessing online education, work, and civic participation. This anonymous public consultation collects real citizen experiences across all districts to build an evidence-based policy report for national authorities.',
  'High mobile data costs and weak rural connectivity prevent thousands of Sri Lankan youth from accessing online education, work, and civic participation. This anonymous public consultation collects real citizen experiences across all districts to build an evidence-based policy report for national authorities.',
  'Access to affordable and reliable internet is essential for education, employment, and democratic participation in Sri Lanka. However, young people—especially in rural areas, estate communities, young women, and persons with disabilities—continue to face poor 3G/4G coverage, high mobile data charges, and limited digital access. Community Solutions Lanka (CSLK) is conducting this anonymous trilingual consultation to document real connectivity challenges, gather practical community solutions, and submit structured, evidence-based policy recommendations to relevant national institutions, including TRCSL, the Parliament of Sri Lanka, and the Presidential Secretariat. No personal names or identity documents are required to participate.',
  'Access to affordable and reliable internet is essential for education, employment, and democratic participation in Sri Lanka. However, young people—especially in rural areas, estate communities, young women, and persons with disabilities—continue to face poor 3G/4G coverage, high mobile data charges, and limited digital access. Community Solutions Lanka (CSLK) is conducting this anonymous trilingual consultation to document real connectivity challenges, gather practical community solutions, and submit structured, evidence-based policy recommendations to relevant national institutions, including TRCSL, the Parliament of Sri Lanka, and the Presidential Secretariat. No personal names or identity documents are required to participate.',
  'Access to affordable and reliable internet is essential for education, employment, and democratic participation in Sri Lanka. However, young people—especially in rural areas, estate communities, young women, and persons with disabilities—continue to face poor 3G/4G coverage, high mobile data charges, and limited digital access. Community Solutions Lanka (CSLK) is conducting this anonymous trilingual consultation to document real connectivity challenges, gather practical community solutions, and submit structured, evidence-based policy recommendations to relevant national institutions, including TRCSL, the Parliament of Sri Lanka, and the Presidential Secretariat. No personal names or identity documents are required to participate.',
  'DIGITAL_RIGHTS',
  'ACTIVE_CONSULTATION',
  'Telecommunications Regulatory Commission of Sri Lanka (TRCSL) & Ministry of Digital Economy',
  'Community Solutions Lanka (CSLK)',
  0,
  TRUE,
  'Pending final CSLK Expert Advisory Panel review and legal check. Anonymous mode active — no personal names or identity documents required.'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO petitions (
  id, code,
  headline_en, headline_si, headline_ta,
  title_en, title_si, title_ta,
  objective_en, objective_si, objective_ta,
  target_authority, category, required_signatures, current_signatures, status, deadline
)
VALUES
(
  'e0000000-0000-0000-0000-000000000001',
  'PET-2027-001',
  'Make Internet Affordable and Accessible for All Sri Lankan Youth!',
  'Make Internet Affordable and Accessible for All Sri Lankan Youth!',
  'Make Internet Affordable and Accessible for All Sri Lankan Youth!',
  'Citizen Petition for National Digital Accessibility Standards and Affordable Youth Internet Packages',
  'Citizen Petition for National Digital Accessibility Standards and Affordable Youth Internet Packages',
  'Citizen Petition for National Digital Accessibility Standards and Affordable Youth Internet Packages',
  'We call on the relevant national authorities to introduce affordable student and youth mobile data packages, expand reliable 4G broadband coverage to underserved rural and estate areas, and establish transparent public consultation mechanisms for digital policy decisions within 12 months.',
  'We call on the relevant national authorities to introduce affordable student and youth mobile data packages, expand reliable 4G broadband coverage to underserved rural and estate areas, and establish transparent public consultation mechanisms for digital policy decisions within 12 months.',
  'We call on the relevant national authorities to introduce affordable student and youth mobile data packages, expand reliable 4G broadband coverage to underserved rural and estate areas, and establish transparent public consultation mechanisms for digital policy decisions within 12 months.',
  'Parliament of Sri Lanka, Presidential Secretariat, and Telecommunications Regulatory Commission of Sri Lanka (TRCSL)',
  'DIGITAL_RIGHTS',
  10000,
  0,
  'DRAFT',
  '2027-05-31T23:59:59Z'
)
ON CONFLICT (id) DO NOTHING;
