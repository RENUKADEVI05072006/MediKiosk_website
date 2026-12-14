import type { Complaint, FollowUpQA, MedicalHistory, OcrField, PatientInfo } from './types';

export const COMPLAINT_CATALOG: { key: string; label: string; icon: string; followups: string[] }[] = [
  {
    key: 'fever',
    label: 'Fever',
    icon: 'thermometer',
    followups: [
      'Is the fever high, and does it come and go?',
      'Do you have chills, shivering, or sweating with it?',
      'Any rash on the body?',
    ],
  },
  {
    key: 'cough',
    label: 'Cough / Cold',
    icon: 'wind',
    followups: [
      'Is the cough dry, or with phlegm?',
      'Do you have difficulty breathing or wheezing?',
      'Is there blood in the phlegm?',
    ],
  },
  {
    key: 'stomach',
    label: 'Stomach / Digestion',
    icon: 'activity',
    followups: [
      'Is there loose motion or vomiting?',
      'Is there blood in the stool or black stools?',
      'Is there severe pain in one part of the belly?',
    ],
  },
  {
    key: 'headache',
    label: 'Headache',
    icon: 'brain',
    followups: [
      'Where does it hurt — front, sides, or back of the head?',
      'Do you have vision problems, vomiting, or neck stiffness with it?',
      'Did it start very suddenly today?',
    ],
  },
  {
    key: 'bp',
    label: 'Blood pressure',
    icon: 'heart-pulse',
    followups: [
      'Have you been told you have high or low BP?',
      'Are you taking BP medicines regularly?',
      'Any chest pain or breathlessness while walking?',
    ],
  },
  {
    key: 'sugar',
    label: 'Diabetes / Sugar',
    icon: 'droplets',
    followups: [
      'How much is your last sugar reading, if known?',
      'Any weight loss, excessive thirst, or frequent urination?',
      'Any wound that is not healing?',
    ],
  },
  {
    key: 'joint',
    label: 'Joint pain',
    icon: 'bone',
    followups: [
      'Which joints hurt, and both sides equally?',
      'Is there morning stiffness, and for how long?',
      'Any swelling or fever with joint pain?',
    ],
  },
  {
    key: 'skin',
    label: 'Skin problem',
    icon: 'hand',
    followups: [
      'Is there a rash, itching, or discharge?',
      'Is the patch spreading quickly?',
      'Any medicine taken for it so far?',
    ],
  },
  {
    key: 'pregnancy',
    label: 'Pregnancy related',
    icon: 'baby',
    followups: [
      'How many months pregnant are you?',
      'Any bleeding, spotting, or severe swelling of feet?',
      'Have you had a check-up (ANC) so far?',
    ],
  },
  {
    key: 'other',
    label: 'Something else',
    icon: 'message-circle',
    followups: [
      'Please describe the problem in your own words.',
      'Since when do you have this problem?',
      'Is it getting worse, better, or the same?',
    ],
  },
];

// ---------------------------------------------------------------------------
// Translations
//
// IMPORTANT: the English question text stays the canonical key. It is what gets
// stored in the database, what the red-flag rules match against, and what the
// doctor sees. Only the text shown to the PATIENT is translated, using
// localizedQuestion() / localizedComplaintLabel() below.
// To add another language, add one more map (e.g. QUESTION_HI) and register
// it in QUESTION_TRANSLATIONS / COMPLAINT_LABEL_TRANSLATIONS.
// ---------------------------------------------------------------------------

const COMPLAINT_LABEL_TA: Record<string, string> = {
  fever: 'காய்ச்சல்',
  cough: 'இருமல் / சளி',
  stomach: 'வயிறு / செரிமானம்',
  headache: 'தலைவலி',
  bp: 'இரத்த அழுத்தம்',
  sugar: 'சர்க்கரை நோய்',
  joint: 'மூட்டு வலி',
  skin: 'தோல் பிரச்சனை',
  pregnancy: 'கர்ப்பம் தொடர்பானது',
  other: 'வேறு ஏதாவது',
};

const QUESTION_TA: Record<string, string> = {
  // Universal safety questions
  'Do you have chest pain right now?': 'இப்போது உங்களுக்கு நெஞ்சு வலி இருக்கிறதா?',
  'Do you have difficulty breathing even while resting?':
    'ஓய்வில் இருக்கும்போதும் மூச்சு விடுவதில் சிரமம் இருக்கிறதா?',
  'Have you fainted or become unconscious in the last few days?':
    'கடந்த சில நாட்களில் நீங்கள் மயக்கம் அடைந்தீர்களா அல்லது சுயநினைவை இழந்தீர்களா?',
  'Have you had a seizure or fits?': 'உங்களுக்கு வலிப்பு ஏற்பட்டதா?',
  'Is there severe bleeding anywhere right now?': 'இப்போது உடலில் எங்காவது கடுமையான இரத்தப்போக்கு உள்ளதா?',

  // Fever
  'Is the fever high, and does it come and go?': 'காய்ச்சல் அதிகமாக உள்ளதா? அது வந்து வந்து போகிறதா?',
  'Do you have chills, shivering, or sweating with it?': 'காய்ச்சலுடன் குளிர், நடுக்கம் அல்லது வியர்வை உள்ளதா?',
  'Any rash on the body?': 'உடலில் தடிப்புகள் ஏதேனும் உள்ளதா?',

  // Cough / cold
  'Is the cough dry, or with phlegm?': 'இருமல் வறட்டு இருமலா, அல்லது சளியுடன் உள்ளதா?',
  'Do you have difficulty breathing or wheezing?': 'மூச்சு விடுவதில் சிரமம் அல்லது மூச்சிரைப்பு உள்ளதா?',
  'Is there blood in the phlegm?': 'சளியில் இரத்தம் உள்ளதா?',

  // Stomach
  'Is there loose motion or vomiting?': 'வயிற்றுப்போக்கு அல்லது வாந்தி உள்ளதா?',
  'Is there blood in the stool or black stools?': 'மலத்தில் இரத்தம் அல்லது கருப்பு நிற மலம் உள்ளதா?',
  'Is there severe pain in one part of the belly?': 'வயிற்றின் ஒரு பகுதியில் கடுமையான வலி உள்ளதா?',

  // Headache
  'Where does it hurt — front, sides, or back of the head?':
    'தலையில் எங்கு வலிக்கிறது — முன்புறம், பக்கவாட்டில், அல்லது பின்புறம்?',
  'Do you have vision problems, vomiting, or neck stiffness with it?':
    'தலைவலியுடன் பார்வைக் கோளாறு, வாந்தி அல்லது கழுத்து இறுக்கம் உள்ளதா?',
  'Did it start very suddenly today?': 'இது இன்று திடீரென்று தொடங்கியதா?',

  // Blood pressure
  'Have you been told you have high or low BP?':
    'உங்களுக்கு உயர் அல்லது குறைந்த இரத்த அழுத்தம் உள்ளதாக சொல்லப்பட்டுள்ளதா?',
  'Are you taking BP medicines regularly?': 'இரத்த அழுத்த மாத்திரைகளை தவறாமல் எடுத்துக்கொள்கிறீர்களா?',
  'Any chest pain or breathlessness while walking?': 'நடக்கும்போது நெஞ்சு வலி அல்லது மூச்சுத் திணறல் ஏற்படுகிறதா?',

  // Diabetes
  'How much is your last sugar reading, if known?': 'உங்கள் கடைசி சர்க்கரை அளவு தெரிந்தால், எவ்வளவு?',
  'Any weight loss, excessive thirst, or frequent urination?':
    'எடை குறைவு, அதிக தாகம் அல்லது அடிக்கடி சிறுநீர் கழித்தல் உள்ளதா?',
  'Any wound that is not healing?': 'ஆறாத புண் ஏதேனும் உள்ளதா?',

  // Joint pain
  'Which joints hurt, and both sides equally?': 'எந்த மூட்டுகளில் வலி உள்ளது? இரு பக்கமும் சமமாக உள்ளதா?',
  'Is there morning stiffness, and for how long?': 'காலையில் மூட்டு இறுக்கம் உள்ளதா? எவ்வளவு நேரம்?',
  'Any swelling or fever with joint pain?': 'மூட்டு வலியுடன் வீக்கம் அல்லது காய்ச்சல் உள்ளதா?',

  // Skin
  'Is there a rash, itching, or discharge?': 'தடிப்பு, அரிப்பு அல்லது நீர்/சீழ் வடிதல் உள்ளதா?',
  'Is the patch spreading quickly?': 'அந்த பகுதி வேகமாகப் பரவுகிறதா?',
  'Any medicine taken for it so far?': 'இதுவரை இதற்கு ஏதேனும் மருந்து எடுத்துள்ளீர்களா?',

  // Pregnancy
  'How many months pregnant are you?': 'நீங்கள் எத்தனை மாத கர்ப்பமாக உள்ளீர்கள்?',
  'Any bleeding, spotting, or severe swelling of feet?':
    'இரத்தப்போக்கு, சிறிய இரத்தக் கசிவு அல்லது கால்களில் கடுமையான வீக்கம் உள்ளதா?',
  'Have you had a check-up (ANC) so far?': 'இதுவரை கர்ப்பகால பரிசோதனை (ANC) செய்துள்ளீர்களா?',

  // Something else
  'Please describe the problem in your own words.': 'உங்கள் பிரச்சனையை உங்கள் சொற்களில் விவரிக்கவும்.',
  'Since when do you have this problem?': 'இந்தப் பிரச்சனை எப்போதிலிருந்து உள்ளது?',
  'Is it getting worse, better, or the same?': 'இது மோசமாகிறதா, சரியாகிறதா, அல்லது அப்படியே உள்ளதா?',

  // Contextual questions
  'Has the fever been more than 102°F / very high?': 'காய்ச்சல் 102°F-க்கு மேல் / மிக அதிகமாக உள்ளதா?',
  'Are you currently taking BP medicines regularly?':
    'தற்போது இரத்த அழுத்த மாத்திரைகளை தவறாமல் எடுத்துக்கொள்கிறீர்களா?',
  'Are you currently pregnant?': 'நீங்கள் தற்போது கர்ப்பமாக உள்ளீர்களா?',
  'Do you have a wound that is not healing, with high sugar?': 'அதிக சர்க்கரையுடன் ஆறாத புண் உள்ளதா?',
  'Have you had any hospital stay for the heart in the past year?':
    'கடந்த ஒரு ஆண்டில் இதய நோய்க்காக மருத்துவமனையில் தங்கி சிகிச்சை பெற்றுள்ளீர்களா?',
  'Have you fallen down or had a head injury recently?':
    'சமீபத்தில் நீங்கள் கீழே விழுந்தீர்களா அல்லது தலையில் காயம் ஏற்பட்டதா?',
};

const QUESTION_TRANSLATIONS: Record<string, Record<string, string>> = {
  ta: QUESTION_TA,
};

const COMPLAINT_LABEL_TRANSLATIONS: Record<string, Record<string, string>> = {
  ta: COMPLAINT_LABEL_TA,
};

function normalizeLang(lang?: string): string {
  return (lang || 'en').toLowerCase().trim().slice(0, 2);
}

/** Text to show the PATIENT. Falls back to English when no translation exists. */
export function localizedQuestion(q: string, lang?: string): string {
  const l = normalizeLang(lang);
  if (l === 'en') return q;
  return QUESTION_TRANSLATIONS[l]?.[q] ?? q;
}

/** Complaint button label to show the PATIENT. Falls back to the English label. */
export function localizedComplaintLabel(key: string, fallbackLabel: string, lang?: string): string {
  const l = normalizeLang(lang);
  if (l === 'en') return fallbackLabel;
  return COMPLAINT_LABEL_TRANSLATIONS[l]?.[key] ?? fallbackLabel;
}

// ---------------------------------------------------------------------------
// Yes / No detection
// Matches whole words only, so free text like "I have fever" or "nausea" is not
// mistaken for a Yes or a No.
// ---------------------------------------------------------------------------

const YES_WORDS = ['yes', 'haan', 'ha', 'jee', 'han', 'ok', 'yeah', 'हाँ', 'हां', 'ஆம்', 'అవును', 'হ্যাঁ', 'होय'];
const NO_WORDS = ['no', 'nahi', 'na', 'nat', 'nahin', 'nope', 'नहीं', 'இல்லை', 'కాదు', 'না', 'नाही'];

function tokenize(answer: string): string[] {
  return answer
    .toLowerCase()
    .trim()
    .split(/[\s,.;:!?()"'\-–—/]+/)
    .filter(Boolean);
}

export function isNo(answer: string): boolean {
  const t = tokenize(answer);
  return t.length > 0 && NO_WORDS.includes(t[0]);
}

export function isYes(answer: string): boolean {
  if (isNo(answer)) return false;
  return tokenize(answer).some((w) => YES_WORDS.includes(w));
}

// Red-flag rules: high-risk answers that get priority attention in the doctor view.
export const RED_FLAG_RULES: { id: string; label: string; advice: string }[] = [
  { id: 'chest_pain', label: 'Chest pain', advice: 'Possible cardiac event — prioritise ECG' },
  { id: 'breathless', label: 'Breathlessness at rest', advice: 'Needs urgent vitals & SpO2' },
  { id: 'blood_stool', label: 'Blood in stool / vomit', advice: 'Possible GI bleed — triage urgently' },
  { id: 'severe_bleeding', label: 'Severe bleeding', advice: 'Active bleeding — immediate care' },
  { id: 'unconscious', label: 'Fainting / unconsciousness', advice: 'Needs immediate vitals' },
  { id: 'seizure', label: 'Seizure / fits', advice: 'Needs urgent neurological review' },
  { id: 'high_fever_child', label: 'Very high fever', advice: 'Suspect infection — quick triage' },
  { id: 'pregnancy_bleeding', label: 'Pregnancy bleeding', advice: 'Obstetric emergency — prioritise' },
  { id: 'sugar_emergency', label: 'Very high sugar with symptoms', advice: 'Possible DKA — urgent review' },
];

export interface RedFlagTrigger {
  flag: string;
  match: (ctx: {
    complaintKeys: string[];
    followups: FollowUpQA[];
    history: MedicalHistory;
    age?: number;
    gender?: string;
  }) => boolean;
}

// NOTE: these rules match the ENGLISH question text stored in followups[].q.
// Always store the English question (not the translated one) in the answer record.
export const RED_FLAG_TRIGGERS: RedFlagTrigger[] = [
  { flag: 'chest_pain', match: (c) => c.followups.some((f) => /chest pain/i.test(f.q) && isYes(f.a)) },
  { flag: 'breathless', match: (c) => c.followups.some((f) => /difficulty breathing/i.test(f.q) && isYes(f.a)) },
  { flag: 'blood_stool', match: (c) => c.followups.some((f) => /blood in the (stool|phlegm)/i.test(f.q) && isYes(f.a)) },
  { flag: 'severe_bleeding', match: (c) => c.followups.some((f) => /bleeding/i.test(f.q) && isYes(f.a)) },
  { flag: 'unconscious', match: (c) => c.followups.some((f) => /faint/i.test(f.q) && isYes(f.a)) },
  { flag: 'seizure', match: (c) => c.followups.some((f) => /seizure|fits/i.test(f.q) && isYes(f.a)) },
  {
    flag: 'high_fever_child',
    match: (c) => c.complaintKeys.includes('fever') && c.age !== undefined && c.age < 5,
  },
  { flag: 'pregnancy_bleeding', match: (c) => c.followups.some((f) => /bleeding, spotting/i.test(f.q) && isYes(f.a)) },
  { flag: 'sugar_emergency', match: (c) => c.followups.some((f) => /wound that is not healing/i.test(f.q) && isYes(f.a)) },
];

export function detectRedFlags(args: {
  complaintKeys: string[];
  followups: FollowUpQA[];
  history: MedicalHistory;
  age?: number;
  gender?: string;
}): string[] {
  return RED_FLAG_TRIGGERS.filter((r) => r.match(args)).map((r) => r.flag);
}

// AI-style dynamic follow-up engine: builds the next questions based on what the
// patient selected and what they answered so far.
export function buildFollowUpQuestions(args: {
  complaintKeys: string[];
  followups: FollowUpQA[];
  history: MedicalHistory;
  age?: number;
  gender?: string;
}): { q: string; isFlagProbe?: boolean }[] {
  const { complaintKeys, followups, history, age, gender } = args;
  const out: { q: string; isFlagProbe?: boolean }[] = [];
  const answered = new Set(followups.map((f) => f.q));

  // Universal safety probes, asked of everyone.
  out.push({ q: 'Do you have chest pain right now?', isFlagProbe: true });
  out.push({ q: 'Do you have difficulty breathing even while resting?', isFlagProbe: true });
  out.push({ q: 'Have you fainted or become unconscious in the last few days?', isFlagProbe: true });
  out.push({ q: 'Have you had a seizure or fits?', isFlagProbe: true });
  out.push({ q: 'Is there severe bleeding anywhere right now?', isFlagProbe: true });

  // Complaint-specific follow-ups, driven by selections.
  for (const key of complaintKeys) {
    const c = COMPLAINT_CATALOG.find((x) => x.key === key);
    if (!c) continue;
    for (const q of c.followups) out.push({ q });
  }

  // Contextual, personalised probes.
  if (complaintKeys.includes('fever')) out.push({ q: 'Has the fever been more than 102°F / very high?' });
  if (complaintKeys.includes('bp')) out.push({ q: 'Are you currently taking BP medicines regularly?' });
  if (complaintKeys.includes('pregnancy') || gender?.toLowerCase().startsWith('f')) {
    out.push({ q: 'Are you currently pregnant?' });
  }
  if (history.conditions.includes('Diabetes') || complaintKeys.includes('sugar')) {
    out.push({ q: 'Do you have a wound that is not healing, with high sugar?' });
  }
  if (history.conditions.includes('Heart disease')) {
    out.push({ q: 'Have you had any hospital stay for the heart in the past year?' });
  }
  if (age !== undefined && age >= 60) out.push({ q: 'Have you fallen down or had a head injury recently?' });

  return out.filter((q) => !answered.has(q.q));
}

// Structured summary generator, mimicking what an LLM would produce for the doctor.
export function buildSummary(args: {
  patient: PatientInfo;
  complaints: Complaint[];
  followups: FollowUpQA[];
  history: MedicalHistory;
  ayush: { prakriti?: string; appetite?: string; sleep?: string; bowel?: string; priorAyush?: string; currentAyushMeds?: string };
}): { chief: string; hpi: string; meds: string; alerts: string } {
  const { patient, complaints, followups, history, ayush } = args;
  const name = patient.name || 'Patient';
  const age = patient.age ? `, ${patient.age}y` : '';
  const gender = patient.gender ? ` ${patient.gender.toLowerCase()}` : '';

  const complaintLabels = complaints.map((c) => {
    const cat = COMPLAINT_CATALOG.find((x) => x.key === c.key);
    const dur = c.duration ? ` for ${c.duration.toLowerCase()}` : '';
    const sev = c.severity ? ` (severity ${c.severity}/10)` : '';
    return `${cat ? cat.label : c.key}${dur}${sev}${c.detail ? ` — "${c.detail}"` : ''}`;
  });

  const positives = followups.filter((f) => isYes(f.a)).map((f) => f.q.replace(/\?$/, ''));
  const negatives = followups.filter((f) => isNo(f.a)).length;

  const hpi = [
    `Patient ${name}${age}${gender} reports ${complaintLabels.join('; ') || 'no specific complaint recorded'}.`,
    positives.length
      ? `Associated/relevant positives: ${positives.join('; ')}.`
      : 'No significant associated positives reported.',
    `Denied ${negatives} of the screening questions asked. History recorded in patient's preferred language before consultation.`,
  ].join(' ');

  const meds = history.medications?.trim() ? history.medications.trim() : 'None reported.';
  const alerts =
    history.allergies?.trim() && history.allergies.trim().toLowerCase() !== 'none'
      ? `Allergy: ${history.allergies.trim()}.`
      : '';

  void ayush;

  return {
    chief: complaintLabels.join('; ') || 'Not recorded',
    hpi,
    meds,
    alerts,
  };
}

// Simulated OCR: extracts common lab values from photographed prescriptions/reports.
const OCR_PATTERNS: { label: string; regex: RegExp }[] = [
  { label: 'Haemoglobin', regex: /h(?:a)?emoglobin[^\d]{0,10}([\d.]+)/i },
  { label: 'Blood sugar (random)', regex: /(?:random\s+)?(?:blood\s+)?sugar[^\d]{0,10}([\d.]+)/i },
  { label: 'HbA1c', regex: /hba1c[^\d]{0,10}([\d.]+)/i },
  { label: 'Blood pressure', regex: /(?:bp|blood pressure)[^\d]{0,6}(\d{2,3}\s*\/\s*\d{2,3})/i },
  { label: 'TSH', regex: /tsh[^\d]{0,10}([\d.]+)/i },
  { label: 'Creatinine', regex: /creatinine[^\d]{0,10}([\d.]+)/i },
  { label: 'Platelets', regex: /platelets?[^\d]{0,10}([\d,]+)/i },
  { label: 'Weight', regex: /weight[^\d]{0,10}([\d.]+)/i },
];

const DEMO_OCR_TEXTS = [
  'District Hospital Pathology Report\nPatient: R. Kumar    Age/Sex: 45/M\nHaemoglobin: 10.2 g/dL\nBlood sugar (random): 186 mg/dL\nBP: 150/96 mmHg\nPlatelets: 2,40,000 /µL\nAdvice: Tab Metformin 500mg BD, review 1 week',
  'Govt. PHC Prescription\nName: S. Devi    Age/Sex: 32/F\nC/O fever 5 days, body ache\nHb: 9.8 g/dL\nTSH: 3.4 mIU/L\nTab Paracetamol 650 TDS\nORS sachets, review 3 days',
  'SHC Lab Report\nCreatinine: 1.1 mg/dL\nHbA1c: 7.8 %\nWeight: 62 kg\nBP: 140/90 mmHg\nTab Amlodipine 5mg OD',
];

export function simulateOcr(fileName: string, index: number): { text: string; fields: OcrField[] } {
  const text = DEMO_OCR_TEXTS[index % DEMO_OCR_TEXTS.length];
  const fields: OcrField[] = [];
  for (const { label, regex } of OCR_PATTERNS) {
    const m = text.match(regex);
    if (m) fields.push({ label, value: m[1].trim() });
  }
  void fileName;
  return { text, fields };
}

export function documentLabel(doc: { file_name: string }): string {
  return doc.file_name || 'Document';
}
