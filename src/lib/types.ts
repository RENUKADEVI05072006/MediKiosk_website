export type LangCode = 'en' | 'hi' | 'ta' | 'te' | 'bn' | 'mr';

export interface PatientInfo {
  name?: string;
  age?: string;
  gender?: string;
  phone?: string;
  abhaId?: string;
  village?: string;
}

export interface Complaint {
  key: string;
  detail?: string;
  duration?: string;
  severity?: number;
}

export interface FollowUpQA {
  q: string;
  a: string;
}

export interface MedicalHistory {
  conditions: string[];
  medications?: string;
  allergies?: string;
  familyHistory?: string;
  habits: string[];
}

export interface AyushInfo {
  prakriti?: string;
  appetite?: string;
  sleep?: string;
  bowel?: string;
  priorAyush?: string;
  currentAyushMeds?: string;
}

export interface OcrField {
  label: string;
  value: string;
}

export interface Summary {
  chief?: string;
  hpi?: string;
  meds?: string;
  alerts?: string;
}

export interface HistoryJson {
  patient: PatientInfo;
  complaints: Complaint[];
  followups: FollowUpQA[];
  history: MedicalHistory;
  ayush: AyushInfo;
  summary: Summary;
  red_flags: string[];
}

// Row in the `patients` table.
export interface DbPatient {
  id: string;
  name: string;
  age: string | null;
  gender: string | null;
  language: string;
  created_at: string;
}

// Row in the `visits` table.
export interface DbVisit {
  id: string;
  token: string;
  status: 'in_progress' | 'submitted' | 'reviewed';
  language: LangCode;
  patient_id: string | null;
  chief_complaint: string | null;
  history_json: HistoryJson;
  red_flag: boolean;
  doctor_notes: string | null;
  doctor_confirmed: boolean;
  created_at: string;
  updated_at: string;
}

// Row in the `documents` table.
export interface DbDocument {
  id: string;
  visit_id: string;
  file_url: string;
  extracted_text: string | null;
  uploaded_at: string;
}

// Document held locally at the kiosk until submit.
export interface KioskDocument {
  id: string;
  file_name: string;
  file_type: string | null;
  file_size: number | null;
  data_url: string;
  ocr_text: string | null;
  ocr_fields: OcrField[];
  created_at: string;
}

// Parsed shape of the JSON stored in documents.extracted_text.
export interface ExtractedDoc {
  text: string;
  fields: OcrField[];
}

export function parseExtracted(raw: string | null): ExtractedDoc {
  if (!raw) return { text: '', fields: [] };
  try {
    const parsed = JSON.parse(raw) as Partial<ExtractedDoc>;
    if (typeof parsed.text === 'string' && Array.isArray(parsed.fields)) {
      return { text: parsed.text, fields: parsed.fields };
    }
  } catch {
    // fall through: treat the whole value as plain text
  }
  return { text: raw, fields: [] };
}
