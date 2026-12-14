/*
# Create MediKiosk visit tables (single-tenant, no auth)

1. New Tables
- `visits`: one row per patient kiosk session.
  - `id` (uuid, primary key, default gen_random_uuid())
  - `token` (text, unique, not null): short code the patient takes to the doctor view
  - `status` (text, not null, default 'in_progress'): in_progress | submitted | reviewed
  - `language` (text, not null, default 'en'): language code chosen at the kiosk
  - `consent_given` (boolean, not null, default false): patient consent recorded
  - `patient` (jsonb): name, age, gender, phone, abha_id, village/district
  - `complaints` (jsonb): array of chief complaints with free-text detail
  - `followups` (jsonb): AI follow-up question/answer pairs
  - `history` (jsonb): past conditions, medications, allergies, family history, habits
  - `ayush` (jsonb): Ayush-specific assessment (dosha self-report, lifestyle, prior Ayush care)
  - `red_flags` (jsonb): array of symptom keys flagged for priority attention
  - `summary` (jsonb): generated structured summary text (hpi, meds, alerts)
  - `doctor_notes` (text): doctor's editable notes
  - `doctor_confirmed` (boolean, default false): doctor has confirmed the summary
  - `created_at`, `updated_at` (timestamptz)
- `visit_documents`: files uploaded at the kiosk.
  - `id` (uuid, primary key)
  - `visit_id` (uuid, not null, FK -> visits ON DELETE CASCADE)
  - `file_name` (text, not null)
  - `file_type` (text)
  - `file_size` (integer)
  - `data_url` (text, not null): base64 data URL of the scanned page
  - `ocr_text` (text): text extracted from the document
  - `ocr_fields` (jsonb): key fields parsed from the OCR text (e.g. haemoglobin, TSH)
  - `created_at` (timestamptz)

2. Modified Tables
- none

3. Security
- Enable RLS on both tables.
- Grant SELECT, INSERT, UPDATE, DELETE on `visits`, and on `visit_documents` to anon + authenticated (no sign-in screen: kiosk is a shared public device).
- Policies `TO anon, authenticated` allow the shared kiosk to create visits and the doctor dashboard to read/update them.
- Index on `visit_documents.visit_id` for fast lookups.

4. Notes
- Single-tenant prototype: no user_id, no auth flow. USING(true) policies are intentional because the kiosk is a shared device and the doctor dashboard reads all visits.
- Documents are stored inline as data URLs (small scans/photos) to keep the prototype self-contained.
*/
CREATE TABLE IF NOT EXISTS visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token text UNIQUE NOT NULL DEFAULT substr(md5(random()::text), 1, 8) || substr(md5(random()::text), 1, 4),
  status text NOT NULL DEFAULT 'in_progress',
  language text NOT NULL DEFAULT 'en',
  consent_given boolean NOT NULL DEFAULT false,
  patient jsonb NOT NULL DEFAULT '{}'::jsonb,
  complaints jsonb NOT NULL DEFAULT '[]'::jsonb,
  followups jsonb NOT NULL DEFAULT '[]'::jsonb,
  history jsonb NOT NULL DEFAULT '{}'::jsonb,
  ayush jsonb NOT NULL DEFAULT '{}'::jsonb,
  red_flags jsonb NOT NULL DEFAULT '[]'::jsonb,
  summary jsonb NOT NULL DEFAULT '{}'::jsonb,
  doctor_notes text,
  doctor_confirmed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS visit_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  file_name text NOT NULL,
  file_type text,
  file_size integer,
  data_url text NOT NULL,
  ocr_text text,
  ocr_fields jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_visit_documents_visit_id ON visit_documents (visit_id);

ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE visit_documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON visits TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON visit_documents TO anon, authenticated;

DROP POLICY IF EXISTS "visits_select" ON visits;
CREATE POLICY "visits_select" ON visits FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "visits_insert" ON visits;
CREATE POLICY "visits_insert" ON visits FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "visits_update" ON visits;
CREATE POLICY "visits_update" ON visits FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "visits_delete" ON visits;
CREATE POLICY "visits_delete" ON visits FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "visit_documents_select" ON visit_documents;
CREATE POLICY "visit_documents_select" ON visit_documents FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "visit_documents_insert" ON visit_documents;
CREATE POLICY "visit_documents_insert" ON visit_documents FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "visit_documents_update" ON visit_documents;
CREATE POLICY "visit_documents_update" ON visit_documents FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "visit_documents_delete" ON visit_documents;
CREATE POLICY "visit_documents_delete" ON visit_documents FOR DELETE
TO anon, authenticated USING (true);