/*
# Restructure MediKiosk data: patients table, flattened visit columns, documents table

1. New Tables
- `patients`: one row per patient.
  - `id` (uuid, primary key)
  - `name` (text, not null)
  - `age` (text)
  - `gender` (text)
  - `language` (text, default 'en')
  - `created_at` (timestamptz)
- `documents`: files uploaded at the kiosk.
  - `id` (uuid, primary key)
  - `visit_id` (uuid, not null, FK -> visits ON DELETE CASCADE)
  - `file_url` (text, not null): data URL of the scanned page/photo
  - `extracted_text` (text): OCR text and extracted lab values
  - `uploaded_at` (timestamptz, default now())

2. Modified Tables
- `visits`: added `patient_id` (FK -> patients), `chief_complaint` (text),
  `history_json` (jsonb — full kiosk answers: complaints, follow-ups, history,
  Ayush assessment, summary, red-flag details), and `red_flag` (boolean).
  Existing rows are backfilled: a patients row is created per existing visit's
  embedded patient info, chief_complaint/history_json/red_flag are derived from
  the old jsonb columns, and rows stuck at 'in_progress' are moved to
  'submitted' so they appear on the doctor dashboard.
- `visit_documents`: dropped. It held 0 rows (verified), so no data is lost;
  its role is taken over by `documents`.

3. Security
- Enable RLS on `patients` and `documents`.
- Grant SELECT, INSERT, UPDATE, DELETE on `patients` and `documents` to anon +
  authenticated (shared kiosk device, no sign-in — documented decision).
- Four separate policies per table, TO anon, authenticated.
- `visits` policies/grants from the earlier migration already cover the new columns.

4. Notes
- Single-tenant prototype: no user_id, no auth flow. USING(true) policies are
  intentional because the kiosk is a shared public device.
*/
CREATE TABLE IF NOT EXISTS patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  age text,
  gender text,
  language text NOT NULL DEFAULT 'en',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE visits ADD COLUMN IF NOT EXISTS patient_id uuid REFERENCES patients(id) ON DELETE CASCADE;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS chief_complaint text;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS history_json jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE visits ADD COLUMN IF NOT EXISTS red_flag boolean NOT NULL DEFAULT false;

-- Backfill: create patients rows from visits that have embedded patient info.
INSERT INTO patients (name, age, gender, language)
SELECT v.patient->>'name', v.patient->>'age', v.patient->>'gender', v.language
FROM visits v
WHERE coalesce(v.patient->>'name', '') <> ''
  AND NOT EXISTS (SELECT 1 FROM patients p WHERE p.name = v.patient->>'name');

UPDATE visits v
SET patient_id = p.id
FROM patients p
WHERE p.name = v.patient->>'name'
  AND v.patient_id IS NULL;

-- Backfill flattened columns from the old jsonb shape.
UPDATE visits SET
  chief_complaint = coalesce(summary->>'chief', ''),
  history_json = jsonb_build_object(
    'patient', patient,
    'complaints', complaints,
    'followups', followups,
    'history', history,
    'ayush', ayush,
    'summary', summary,
    'red_flags', red_flags,
    'language', language,
    'token', token
  ),
  red_flag = jsonb_array_length(red_flags) > 0
WHERE chief_complaint IS NULL OR history_json = '{}'::jsonb;

-- Rows that finished the kiosk flow but were never marked submitted become visible.
UPDATE visits SET status = 'submitted' WHERE status = 'in_progress';

DROP TABLE IF EXISTS visit_documents;

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  file_url text NOT NULL,
  extracted_text text,
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_documents_visit_id ON documents (visit_id);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON patients TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON documents TO anon, authenticated;

DROP POLICY IF EXISTS "patients_select" ON patients;
CREATE POLICY "patients_select" ON patients FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "patients_insert" ON patients;
CREATE POLICY "patients_insert" ON patients FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "patients_update" ON patients;
CREATE POLICY "patients_update" ON patients FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "patients_delete" ON patients;
CREATE POLICY "patients_delete" ON patients FOR DELETE
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "documents_select" ON documents;
CREATE POLICY "documents_select" ON documents FOR SELECT
TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "documents_insert" ON documents;
CREATE POLICY "documents_insert" ON documents FOR INSERT
TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "documents_update" ON documents;
CREATE POLICY "documents_update" ON documents FOR UPDATE
TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "documents_delete" ON documents;
CREATE POLICY "documents_delete" ON documents FOR DELETE
TO anon, authenticated USING (true);