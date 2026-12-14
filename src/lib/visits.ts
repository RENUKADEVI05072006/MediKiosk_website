import { supabase } from './supabase';
import { buildSummary, detectRedFlags } from './clinical';
import { parseExtracted } from './types';
import type {
  DbVisit, HistoryJson, KioskDocument, LangCode, PatientInfo, VisitDocument,
} from './types';
export { parseExtracted };

// One submission of the kiosk form, in the shape the screens collect.
export interface KioskSubmission {
  language: LangCode;
  patient: PatientInfo;
  complaints: { key: string; detail?: string; duration?: string; severity?: number }[];
  followups: { q: string; a: string }[];
  history: { conditions: string[]; medications?: string; allergies?: string; familyHistory?: string; habits: string[] };
  ayush: { prakriti?: string; appetite?: string; sleep?: string; bowel?: string; priorAyush?: string; currentAyushMeds?: string };
  docs: KioskDocument[];
}

export interface SaveResult {
  ok: boolean;
  token?: string;
  error?: string;
}

function ageNumber(info: PatientInfo): number | undefined {
  const n = parseInt(info.age || '', 10);
  return Number.isFinite(n) ? n : undefined;
}

// Saves the whole kiosk submission: patients row, visits row, documents rows.
// Everything the patient entered lands in visits.history_json so the doctor
// dashboard can rebuild the full Q&A.
export async function saveKioskSubmission(sub: KioskSubmission): Promise<SaveResult> {
  try {
    const redFlags = detectRedFlags({
      complaintKeys: sub.complaints.map((c) => c.key),
      followups: sub.followups,
      history: sub.history,
      age: ageNumber(sub.patient),
      gender: sub.patient.gender,
    });
    const summary = buildSummary({
      patient: sub.patient,
      complaints: sub.complaints,
      followups: sub.followups,
      history: sub.history,
      ayush: sub.ayush,
    });

    const { data: patient, error: pErr } = await supabase
      .from('patients')
      .insert({
        name: sub.patient.name?.trim() || 'Unnamed patient',
        age: sub.patient.age || null,
        gender: sub.patient.gender || null,
        language: sub.language,
      })
      .select('id')
      .maybeSingle();
    if (pErr) throw pErr;
    if (!patient?.id) throw new Error('Could not create the patient record.');

    const historyJson: HistoryJson = {
      patient: sub.patient,
      complaints: sub.complaints,
      followups: sub.followups,
      history: sub.history,
      ayush: sub.ayush,
      summary,
      red_flags: redFlags,
    };

    const { data: visit, error: vErr } = await supabase
      .from('visits')
      .insert({
        patient_id: patient.id,
        language: sub.language,
        status: 'submitted',
        consent_given: true,
        chief_complaint: summary.chief || 'Not recorded',
        history_json: historyJson,
        red_flag: redFlags.length > 0,
      })
      .select('token')
      .maybeSingle();
    if (vErr) throw vErr;
    if (!visit?.token) throw new Error('Could not create the visit record.');

    if (sub.docs.length > 0) {
      const { data: visitRow, error: vIdErr } = await supabase
        .from('visits')
        .select('id')
        .eq('token', visit.token)
        .maybeSingle();
      if (vIdErr || !visitRow) throw vIdErr ?? new Error('Visit not found after save.');

      const rows = sub.docs.map((d) => ({
        visit_id: visitRow.id,
        file_url: d.data_url,
        extracted_text: JSON.stringify({ text: d.ocr_text ?? '', fields: d.ocr_fields }),
      }));
      const { error: dErr } = await supabase.from('documents').insert(rows);
      if (dErr) throw dErr;
    }

    return { ok: true, token: visit.token };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong while saving.' };
  }
}

// Shape the doctor dashboard renders.
export interface VisitView {
  id: string;
  token: string;
  status: 'in_progress' | 'submitted' | 'reviewed';
  language: LangCode;
  patient: PatientInfo;
  complaints: { key: string; detail?: string; duration?: string; severity?: number }[];
  followups: { q: string; a: string }[];
  history: { conditions: string[]; medications?: string; allergies?: string; familyHistory?: string; habits: string[] };
  ayush: { prakriti?: string; appetite?: string; sleep?: string; bowel?: string; priorAyush?: string; currentAyushMeds?: string };
  red_flags: string[];
  summary: { chief?: string; hpi?: string; meds?: string; alerts?: string };
  doctor_notes: string | null;
  doctor_confirmed: boolean;
  created_at: string;
}

function toVisitView(v: DbVisit): VisitView {
  const h = v.history_json ?? ({} as Partial<HistoryJson>);
  return {
    id: v.id,
    token: v.token,
    status: v.status,
    language: v.language,
    patient: h.patient ?? {},
    complaints: h.complaints ?? [],
    followups: h.followups ?? [],
    history: h.history ?? { conditions: [], habits: [] },
    ayush: h.ayush ?? {},
    red_flags: h.red_flags ?? [],
    summary: h.summary ?? {},
    doctor_notes: v.doctor_notes,
    doctor_confirmed: v.doctor_confirmed,
    created_at: v.created_at,
  };
}

// Loads all submitted/reviewed visits for the doctor dashboard.
export async function fetchDoctorVisits(): Promise<{ visits: VisitView[]; error?: string }> {
  const { data, error } = await supabase
    .from('visits')
    .select('*')
    .neq('status', 'in_progress')
    .order('created_at', { ascending: false });
  if (error) return { visits: [], error: error.message };
  return { visits: ((data as DbVisit[]) ?? []).map(toVisitView) };
}

export async function fetchVisitDocuments(visitId: string): Promise<{ docs: VisitDocument[]; error?: string }> {
  const { data, error } = await supabase
    .from('documents')
    .select('*')
    .eq('visit_id', visitId)
    .order('uploaded_at', { ascending: true });
  if (error) return { docs: [], error: error.message };
  return {
    docs: ((data as (VisitDocument & { file_url: string; extracted_text: string | null })[]) ?? []).map((d) => {
      const parsed = parseExtracted(d.extracted_text);
      return {
        id: d.id,
        visit_id: d.visit_id,
        file_name: 'Uploaded document',
        file_type: null,
        file_size: null,
        data_url: d.file_url,
        ocr_text: parsed.text,
        ocr_fields: parsed.fields,
        created_at: d.uploaded_at,
      };
    }),
  };
}

export async function updateDoctorReview(
  visitId: string,
  notes: string,
  confirmed: boolean
): Promise<{ ok: boolean; error?: string }> {
  const { error } = await supabase
    .from('visits')
    .update({ doctor_notes: notes, doctor_confirmed: confirmed, status: confirmed ? 'reviewed' : 'submitted' })
    .eq('id', visitId);
  return { ok: !error, error: error?.message };
}
