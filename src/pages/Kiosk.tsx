import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, AlertTriangle, BadgeCheck, Building2, Camera, FileText,
  HeartPulse, Loader2, Lock, MessageCircle, Send, Sparkles, Stethoscope, Trash2, User,
} from 'lucide-react';
import { KioskButton, KioskShell, FooterNav, OptionCard } from '../components/kiosk-ui';
import { VoiceInput } from '../components/VoiceInput';
import { LANGS, t } from '../lib/translations';
import {
  COMPLAINT_CATALOG, buildFollowUpQuestions, buildSummary, detectRedFlags,
  isNo, isYes, simulateOcr,
} from '../lib/clinical';
import type { Complaint, FollowUpQA, KioskDocument, LangCode, MedicalHistory, OcrField, PatientInfo } from '../lib/types';
import { saveKioskSubmission } from '../lib/visits';

const DURATIONS = ['hours', 'days', 'weeks', 'months', 'years'] as const;
const CONDITIONS = ['Diabetes', 'High BP', 'Heart disease', 'Asthma', 'Thyroid', 'TB', 'Kidney disease', 'Cancer'];
const HABITS = ['Tobacco (chewing)', 'Smoking', 'Alcohol', 'Areca nut'];

type KioskState = {
  lang: LangCode;
  patient: PatientInfo;
  complaints: Complaint[];
  followups: FollowUpQA[];
  history: MedicalHistory;
  ayush: { prakriti?: string; appetite?: string; sleep?: string; bowel?: string; priorAyush?: string; currentAyushMeds?: string };
};

const INITIAL: KioskState = {
  lang: 'en',
  patient: {},
  complaints: [],
  followups: [],
  history: { conditions: [], habits: [] },
  ayush: {},
};

// English -> user language label mapping for chips whose values come from clinical.ts (which is English-only).
const COMPLAINT_LABELS_I18N: Record<string, Record<LangCode, string>> = {
  fever: { en: 'Fever', hi: 'बुखार', ta: 'காய்ச்சல்', te: 'జ్వరం', bn: 'জ্বর', mr: 'ताप' },
  cough: { en: 'Cough / Cold', hi: 'खांसी / जुकाम', ta: 'இருமல் / சளி', te: 'దగ్గు / జలుబు', bn: 'কাশি / সর্দি', mr: 'खोकला / सर्दी' },
  stomach: { en: 'Stomach / Digestion', hi: 'पेट / पाचन', ta: 'வயிறு / செரிமானம்', te: 'కడుపు / జీర్ణక్రియ', bn: 'পেট / হজম', mr: 'पोट / पचन' },
  headache: { en: 'Headache', hi: 'सिरदर्द', ta: 'தலைவலி', te: 'తలనొప్పి', bn: 'মাথা ব্যথা', mr: 'डोकेदुखी' },
  bp: { en: 'Blood pressure', hi: 'रक्तचाप', ta: 'ரத்த அழுத்தம்', te: 'రక్తపోటు', bn: 'রক্তচাপ', mr: 'रक्तदाब' },
  sugar: { en: 'Diabetes / Sugar', hi: 'मधुमेह / शुगर', ta: 'நீரிழிவு / சர்க்கரை', te: 'షుగర్', bn: 'ডায়াবেটিস', mr: 'मधुमेह' },
  joint: { en: 'Joint pain', hi: 'जोड़ों का दर्द', ta: 'மூட்டு வலி', te: 'కీళ్ల నొప్పి', bn: 'জয়েন্ট ব্যথা', mr: 'सांधेदुखी' },
  skin: { en: 'Skin problem', hi: 'त्वचा समस्या', ta: 'தோல் பிரச்சினை', te: 'చర్మ సమస్య', bn: 'চর্ম সমস্যা', mr: 'त्वचेचा आजार' },
  pregnancy: { en: 'Pregnancy related', hi: 'गर्भावस्था संबंधी', ta: 'கர்ப்பம் தொடர்பான', te: 'గర్భధారణ సంబంధిత', bn: 'গর্ভাবস্থা সংক্রান্ত', mr: 'गर्भधारणा संबंधी' },
  other: { en: 'Something else', hi: 'अन्य कुछ', ta: 'வேறு எதையும்', te: 'వేరేదైనా', bn: 'অন্য কিছু', mr: 'अन्य काही' },
};

function complaintLabel(key: string, lang: LangCode): string {
  return COMPLAINT_LABELS_I18N[key]?.[lang] ?? key;
}

// Step indices
const STEP_LANGUAGE = 0;
const STEP_CONSENT = 1;
const STEP_PROFILE = 2;
const STEP_COMPLAINTS = 3;
const STEP_FOLLOWUPS = 4;
const STEP_HISTORY = 5;
const STEP_AYUSH = 6;
const STEP_DOCS = 7;
const STEP_REVIEW = 8;
const STEP_DONE = 9;
const TOTAL_STEPS = 8; // language + consent + 8 content steps shown in the progress bar

export function Kiosk({ onExit }: { onExit: () => void }) {
  const [step, setStep] = useState(STEP_LANGUAGE);
  const [state, setState] = useState<KioskState>(INITIAL);
  const [docs, setDocs] = useState<KioskDocument[]>([]);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const ocrIndex = useRef(0);

  const lang = state.lang;
  const ageNum = useMemo(() => {
    const n = parseInt(state.patient.age || '', 10);
    return Number.isFinite(n) ? n : undefined;
  }, [state.patient.age]);

  const redFlags = useMemo(
    () =>
      detectRedFlags({
        complaintKeys: state.complaints.map((c) => c.key),
        followups: state.followups,
        history: state.history,
        age: ageNum,
        gender: state.patient.gender,
      }),
    [state.complaints, state.followups, state.history, ageNum, state.patient.gender]
  );

  const followUpQueue = useMemo(
    () =>
      buildFollowUpQuestions({
        complaintKeys: state.complaints.map((c) => c.key),
        followups: [],
        history: state.history,
        age: ageNum,
        gender: state.patient.gender,
      }),
    [state.complaints, state.history, ageNum, state.patient.gender]
  );

  const patch = useCallback((p: Partial<KioskState>) => setState((s) => ({ ...s, ...p })), []);
  const go = (n: number) => { setError(null); setStep(n); window.scrollTo({ top: 0 }); };

  const handleFile = useCallback(async (file: File) => {
    setOcrBusy(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('read failed'));
        reader.readAsDataURL(file);
      });
      const { text, fields } = simulateOcr(file.name, ocrIndex.current++);
      // Kept locally; linked to the visit row when the form is submitted.
      setDocs((d) => [
        ...d,
        {
          id: crypto.randomUUID(),
          file_name: file.name,
          file_type: file.type,
          file_size: file.size,
          data_url: dataUrl,
          ocr_text: text,
          ocr_fields: fields,
          created_at: new Date().toISOString(),
        },
      ]);
    } catch {
      setError('Could not read that file. Please try again.');
    } finally {
      setOcrBusy(false);
    }
  }, []);

  const submit = useCallback(async () => {
    setSending(true);
    setError(null);
    const result = await saveKioskSubmission({
      language: state.lang,
      patient: state.patient,
      complaints: state.complaints,
      followups: state.followups,
      history: state.history,
      ayush: state.ayush,
      docs,
    });
    setSending(false);
    if (!result.ok) {
      setError(result.error ?? 'Could not send your answers. Please try again.');
      return;
    }
    setToken(result.token ?? null);
    go(STEP_DONE);
  }, [state, docs]);

  // ------- Steps -------
  if (step === STEP_LANGUAGE) {
    return (
      <KioskShell lang={lang} title={t(lang, 'chooseLanguage')} subtitle={t(lang, 'subtitle')}>
        <div className="grid gap-4 sm:grid-cols-2">
          {LANGS.map((l) => (
            <OptionCard
              key={l.code}
              label={`${l.native}`}
              selected={state.lang === l.code}
              onClick={() => patch({ lang: l.code })}
            />
          ))}
        </div>
        <div className="mt-10 flex justify-end">
          <KioskButton onClick={() => go(STEP_CONSENT)} disabled={!state.lang}>
            {t(lang, 'continue')}
          </KioskButton>
        </div>
        <div className="mt-16 text-center">
          <button type="button" onClick={onExit} className="text-sm font-medium text-slate-400 underline hover:text-slate-600">
            {t('en', 'doctorMode')} →
          </button>
        </div>
      </KioskShell>
    );
  }

  if (step === STEP_CONSENT) {
    return (
      <KioskShell lang={lang} step={1} total={TOTAL_STEPS} title={t(lang, 'consentTitle')} onBack={() => go(STEP_LANGUAGE)}>
        <div className="rounded-3xl border-2 border-teal-100 bg-white p-8 shadow-sm">
          <Lock className="h-10 w-10 text-teal-600" />
          <p className="mt-4 text-xl leading-relaxed text-slate-700">{t(lang, 'consentBody')}</p>
        </div>
        <div className="mt-8 flex flex-wrap gap-4">
          <KioskButton onClick={() => go(STEP_PROFILE)}>{t(lang, 'consentAgree')}</KioskButton>
          <KioskButton variant="ghost" onClick={() => go(STEP_LANGUAGE)}>{t(lang, 'consentDecline')}</KioskButton>
        </div>
      </KioskShell>
    );
  }

  if (step === STEP_PROFILE) {
    const p = state.patient;
    const setP = (u: Partial<PatientInfo>) => patch({ patient: { ...p, ...u } });
    const valid = p.name?.trim() && p.age?.trim();
    return (
      <KioskShell lang={lang} step={2} total={TOTAL_STEPS} title={t(lang, 'aboutYou')} onBack={() => go(STEP_CONSENT)}>
        <div className="space-y-6">
          <Field label={t(lang, 'fullName')} required icon={<User className="h-5 w-5" />}>
            <input
              value={p.name || ''}
              onChange={(e) => setP({ name: e.target.value })}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-xl text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100"
              placeholder={t(lang, 'fullName')}
            />
          </Field>
          <div className="grid gap-6 sm:grid-cols-2">
            <Field label={t(lang, 'age')} required>
              <input
                type="number"
                inputMode="numeric"
                value={p.age || ''}
                onChange={(e) => setP({ age: e.target.value })}
                className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-xl focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100"
              />
            </Field>
            <Field label={t(lang, 'gender')}>
              <div className="flex gap-3">
                {([['male', 'male'], ['female', 'female'], ['other', 'other']] as const).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setP({ gender: lbl })}
                    className={`flex-1 rounded-2xl border-2 px-4 py-4 text-lg font-medium transition ${
                      p.gender === lbl ? 'border-teal-600 bg-teal-50 text-teal-900' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300'
                    }`}
                  >
                    {t(lang, lbl)}
                  </button>
                ))}
              </div>
            </Field>
          </div>
          <Field label={t(lang, 'phone')}>
            <input
              type="tel"
              value={p.phone || ''}
              onChange={(e) => setP({ phone: e.target.value })}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-xl focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100"
            />
          </Field>
          <Field label={t(lang, 'abha')} hint={t(lang, 'abhaHint')} icon={<BadgeCheck className="h-5 w-5" />}>
            <input
              value={p.abhaId || ''}
              onChange={(e) => setP({ abhaId: e.target.value })}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-xl focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100"
              placeholder="12-3456-7890-1234"
            />
          </Field>
          <Field label={t(lang, 'village')} icon={<Building2 className="h-5 w-5" />}>
            <input
              value={p.village || ''}
              onChange={(e) => setP({ village: e.target.value })}
              className="w-full rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-xl focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100"
            />
          </Field>
        </div>
        <FooterNav lang={lang} onBack={() => go(STEP_CONSENT)} onNext={() => go(STEP_COMPLAINTS)} nextDisabled={!valid} />
        {!valid && <p className="mt-4 text-rose-600">{t(lang, 'required')}</p>}
      </KioskShell>
    );
  }

  if (step === STEP_COMPLAINTS) {
    const toggle = (key: string) => {
      const exists = state.complaints.some((c) => c.key === key);
      patch({ complaints: exists ? state.complaints.filter((c) => c.key !== key) : [...state.complaints, { key }] });
    };
    return (
      <KioskShell lang={lang} step={3} total={TOTAL_STEPS} title={t(lang, 'chiefComplaint')} subtitle={t(lang, 'chiefComplaintHint')} onBack={() => go(STEP_PROFILE)}>
        <div className="grid gap-4 sm:grid-cols-2">
          {COMPLAINT_CATALOG.map((c) => {
            const selected = state.complaints.some((x) => x.key === c.key);
            const Icon = {
              thermometer: Activity, wind: Activity, activity: Activity, brain: MessageCircle,
              'heart-pulse': HeartPulse, droplets: Activity, bone: Activity, hand: Activity,
              baby: User, 'message-circle': MessageCircle,
            }[c.icon] ?? Activity;
            return (
              <OptionCard
                key={c.key}
                label={complaintLabel(c.key, lang)}
                icon={<Icon className="h-7 w-7" />}
                selected={selected}
                onClick={() => toggle(c.key)}
              />
            );
          })}
        </div>

        {state.complaints.length > 0 && (
          <div className="mt-10 space-y-8">
            {state.complaints.map((c, i) => (
              <div key={c.key} className="rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
                <p className="text-xl font-semibold text-slate-900">{complaintLabel(c.key, lang)}</p>
                <p className="mt-1 text-base text-slate-500">{t(lang, 'duration')}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        const next = [...state.complaints];
                        next[i] = { ...next[i], duration: d };
                        patch({ complaints: next });
                      }}
                      className={`rounded-full border-2 px-5 py-2 text-base font-medium transition ${
                        c.duration === d ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-600 hover:border-teal-300'
                      }`}
                    >
                      {t(lang, d)}
                    </button>
                  ))}
                </div>
                <p className="mt-4 text-base text-slate-500">{t(lang, 'severity')}</p>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={c.severity ?? 5}
                  onChange={(e) => {
                    const next = [...state.complaints];
                    next[i] = { ...next[i], severity: Number(e.target.value) };
                    patch({ complaints: next });
                  }}
                  className="mt-2 w-full accent-teal-600"
                />
                <div className="mt-1 flex justify-between text-xs text-slate-400">
                  <span>{t(lang, 'mild')}</span><span>{t(lang, 'severe')}</span>
                </div>
                <p className="mt-4 text-base text-slate-500">{t(lang, 'addDetail')}</p>
                <VoiceInput
                  lang={lang}
                  value={c.detail || ''}
                  onChange={(v) => {
                    const next = [...state.complaints];
                    next[i] = { ...next[i], detail: v };
                    patch({ complaints: next });
                  }}
                  placeholder={t(lang, 'addDetail')}
                  big
                />
              </div>
            ))}
          </div>
        )}

        <FooterNav
          lang={lang}
          onBack={() => go(STEP_PROFILE)}
          onNext={() => go(STEP_FOLLOWUPS)}
          nextDisabled={state.complaints.length === 0}
        />
        {state.complaints.length === 0 && <p className="mt-4 text-rose-600">{t(lang, 'selectOne')}</p>}
      </KioskShell>
    );
  }

  if (step === STEP_FOLLOWUPS) {
    return (
      <KioskShell lang={lang} step={4} total={TOTAL_STEPS} title={t(lang, 'followUps')} subtitle={t(lang, 'followUpsHint')} onBack={() => go(STEP_COMPLAINTS)}>
        <div className="space-y-6">
          {followUpQueue.map((item) => {
            const answer = state.followups.find((f) => f.q === item.q)?.a ?? '';
            const setAns = (a: string) => {
              const others = state.followups.filter((f) => f.q !== item.q);
              patch({ followups: a ? [...others, { q: item.q, a }] : others });
            };
            return (
              <div
                key={t(lang, item.q)}
                className={`rounded-3xl border-2 p-6 shadow-sm transition ${item.isFlagProbe ? 'border-rose-100 bg-rose-50/40' : 'border-teal-100 bg-white'}`}
              >
                <p className="flex items-start gap-3 text-xl font-medium leading-relaxed text-slate-900">
                  {item.isFlagProbe && <AlertTriangle className="mt-1 h-6 w-6 shrink-0 text-rose-500" />}
                  {t(lang, item.q)}
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <ChoiceChip label={t(lang, 'yes')} active={isYes(answer)} onClick={() => setAns(t(lang, 'yes'))} />
                  <ChoiceChip label={t(lang, 'no')} active={isNo(answer)} onClick={() => setAns(t(lang, 'no'))} />
                  <ChoiceChip label={t(lang, 'notSure')} active={answer === t(lang, 'notSure')} onClick={() => setAns(t(lang, 'notSure'))} />
                </div>
                <div className="mt-4">
                  <VoiceInput lang={lang} value={answer} onChange={setAns} placeholder={t(lang, 'addDetail')} />
                </div>
              </div>
            );
          })}
        </div>
        <FooterNav lang={lang} onBack={() => go(STEP_COMPLAINTS)} onNext={() => go(STEP_HISTORY)} />
      </KioskShell>
    );
  }

  if (step === STEP_HISTORY) {
    const h = state.history;
    const setH = (u: Partial<MedicalHistory>) => patch({ history: { ...h, ...u } });
    const toggleIn = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
    return (
      <KioskShell lang={lang} step={5} total={TOTAL_STEPS} title={t(lang, 'historyTitle')} onBack={() => go(STEP_FOLLOWUPS)}>
        <div className="space-y-8">
          <section className="rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
            <p className="text-xl font-semibold text-slate-900">{t(lang, 'conditions')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {CONDITIONS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setH({ conditions: toggleIn(h.conditions, c) })}
                  className={`rounded-full border-2 px-5 py-2 text-base font-medium transition ${
                    h.conditions.includes(c) ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-600 hover:border-teal-300'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </section>
          <section className="space-y-6 rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
            <Field label={t(lang, 'meds')}>
              <VoiceInput lang={lang} value={h.medications || ''} onChange={(v) => setH({ medications: v })} placeholder={t(lang, 'meds')} big />
            </Field>
            <Field label={t(lang, 'allergies')}>
              <VoiceInput lang={lang} value={h.allergies || ''} onChange={(v) => setH({ allergies: v })} placeholder={t(lang, 'allergies')} big />
            </Field>
            <Field label={t(lang, 'familyHistory')}>
              <VoiceInput lang={lang} value={h.familyHistory || ''} onChange={(v) => setH({ familyHistory: v })} placeholder={t(lang, 'familyHistory')} big />
            </Field>
          </section>
          <section className="rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
            <p className="text-xl font-semibold text-slate-900">{t(lang, 'habits')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {HABITS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setH({ habits: toggleIn(h.habits, c) })}
                  className={`rounded-full border-2 px-5 py-2 text-base font-medium transition ${
                    h.habits.includes(c) ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-600 hover:border-teal-300'
                  }`}
                >
                  {c}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setH({ habits: [] })}
                className={`rounded-full border-2 px-5 py-2 text-base font-medium transition ${
                  h.habits.length === 0 ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 text-slate-600 hover:border-teal-300'
                }`}
              >
                {t(lang, 'none')}
              </button>
            </div>
          </section>
        </div>
        <FooterNav lang={lang} onBack={() => go(STEP_FOLLOWUPS)} onNext={() => go(STEP_AYUSH)} />
      </KioskShell>
    );
  }

  if (step === STEP_AYUSH) {
    const a = state.ayush;
    const setA = (u: Partial<typeof a>) => patch({ ayush: { ...a, ...u } });
    const chip = (v: string, active: boolean, onClick: () => void) => (
      <button
        key={v}
        type="button"
        onClick={onClick}
        className={`rounded-2xl border-2 px-5 py-3 text-base font-medium transition ${
          active ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300'
        }`}
      >
        {v}
      </button>
    );
    return (
      <KioskShell lang={lang} step={6} total={TOTAL_STEPS} title={t(lang, 'ayushTitle')} subtitle={t(lang, 'ayushIntro')} onBack={() => go(STEP_HISTORY)}>
        <div className="space-y-6">
          <section className="rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
            <p className="text-xl font-semibold text-slate-900">{t(lang, 'prakriti')}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(['prakritiVata', 'prakritiPitta', 'prakritiKapha', 'prakritiNotSure'] as const).map((k) =>
                chip(t(lang, k), a.prakriti === t(lang, k), () => setA({ prakriti: t(lang, k) }))
              )}
            </div>
          </section>
          <section className="grid gap-6 rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm sm:grid-cols-3">
            <div>
              <p className="text-lg font-semibold text-slate-800">{t(lang, 'appetite')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['appetiteGood', 'appetiteLow', 'appetiteVariable'] as const).map((k) =>
                  chip(t(lang, k), a.appetite === t(lang, k), () => setA({ appetite: t(lang, k) }))
                )}
              </div>
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-800">{t(lang, 'sleep')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['sleepGood', 'sleepDifficult', 'sleepWakes'] as const).map((k) =>
                  chip(t(lang, k), a.sleep === t(lang, k), () => setA({ sleep: t(lang, k) }))
                )}
              </div>
            </div>
            <div>
              <p className="text-lg font-semibold text-slate-800">{t(lang, 'bowel')}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {(['bowelRegular', 'bowelConstipation', 'bowelLoose'] as const).map((k) =>
                  chip(t(lang, k), a.bowel === t(lang, k), () => setA({ bowel: t(lang, k) }))
                )}
              </div>
            </div>
          </section>
          <section className="rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
            <p className="text-xl font-semibold text-slate-900">{t(lang, 'priorAyush')}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {(['takenAyush', 'takenNo', 'takenNever'] as const).map((k) =>
                chip(t(lang, k), a.priorAyush === t(lang, k), () => setA({ priorAyush: t(lang, k) }))
              )}
            </div>
          </section>
          <section className="rounded-3xl border-2 border-teal-100 bg-white p-6 shadow-sm">
            <p className="text-xl font-semibold text-slate-900">{t(lang, 'currentAyushMeds')}</p>
            <div className="mt-4">
              <VoiceInput lang={lang} value={a.currentAyushMeds || ''} onChange={(v) => setA({ currentAyushMeds: v })} placeholder={t(lang, 'currentAyushMeds')} big />
            </div>
          </section>
        </div>
        <FooterNav lang={lang} onBack={() => go(STEP_HISTORY)} onNext={() => go(STEP_DOCS)} />
      </KioskShell>
    );
  }

  if (step === STEP_DOCS) {
    return (
      <KioskShell lang={lang} step={7} total={TOTAL_STEPS} title={t(lang, 'documents')} subtitle={t(lang, 'documentsHint')} onBack={() => go(STEP_AYUSH)}>
        <input
          ref={fileRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={ocrBusy}
          className="flex w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-teal-300 bg-teal-50/50 px-8 py-14 text-teal-700 transition hover:border-teal-500 hover:bg-teal-50 active:scale-[0.99] disabled:opacity-60"
        >
          {ocrBusy ? <Loader2 className="h-10 w-10 animate-spin" /> : <Camera className="h-10 w-10" />}
          <span className="text-xl font-semibold">{ocrBusy ? t(lang, 'reading') : t(lang, 'addDocument')}</span>
        </button>

        {error && <p className="mt-4 rounded-2xl bg-rose-50 px-5 py-4 text-rose-700">{error}</p>}

        <div className="mt-6 space-y-4">
          {docs.length === 0 && !ocrBusy && (
            <p className="text-center text-lg text-slate-400">{t(lang, 'noDocuments')}</p>
          )}
          {docs.map((d) => (
            <div key={d.id} className="rounded-3xl border-2 border-teal-100 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-4">
                <img src={d.data_url} alt={d.file_name} className="h-20 w-20 rounded-2xl object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 truncate text-lg font-medium text-slate-900">
                    <FileText className="h-5 w-5 text-teal-600" /> {d.file_name}
                  </p>
                  <p className="mt-0.5 text-sm font-medium text-emerald-600">{t(lang, 'documentRead')}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setDocs((ds) => ds.filter((x) => x.id !== d.id))}
                  className="rounded-xl p-2 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                  aria-label={t(lang, 'remove')}
                >
                  <Trash2 className="h-5 w-5" />
                </button>
              </div>
              {(d.ocr_fields?.length ?? 0) > 0 && (
                <div className="mt-4">
                  <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">{t(lang, 'foundValues')}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {d.ocr_fields!.map((f: OcrField) => (
                      <span key={f.label} className="rounded-full bg-teal-50 px-4 py-1.5 text-base font-medium text-teal-800">
                        {f.label}: {f.value}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        <FooterNav lang={lang} onBack={() => go(STEP_AYUSH)} onNext={() => go(STEP_REVIEW)} />
      </KioskShell>
    );
  }

  if (step === STEP_REVIEW) {
    const summary = buildSummary({
      patient: state.patient,
      complaints: state.complaints,
      followups: state.followups,
      history: state.history,
      ayush: state.ayush,
    });
    return (
      <KioskShell lang={lang} step={8} total={TOTAL_STEPS} title={t(lang, 'review')} subtitle={t(lang, 'reviewHint')} onBack={() => go(STEP_DOCS)} maxWidth="max-w-4xl">
        {redFlags.length > 0 && (
          <div className="mb-6 flex items-start gap-3 rounded-3xl border-2 border-rose-200 bg-rose-50 p-6">
            <AlertTriangle className="mt-1 h-7 w-7 shrink-0 text-rose-500" />
            <p className="text-lg leading-relaxed text-rose-800">{t(lang, 'redFlagNotice')}</p>
          </div>
        )}
        <div className="space-y-4">
          <ReviewSection icon={<User className="h-6 w-6" />} title={t(lang, 'aboutYou')} onEdit={() => go(STEP_PROFILE)}>
            <p className="font-medium">{state.patient.name}, {state.patient.age} {t(lang, 'years')} · {state.patient.gender ? t(lang, state.patient.gender as 'male' | 'female' | 'other') : ''}</p>
            {state.patient.phone && <p className="mt-1">{state.patient.phone}</p>}
            {state.patient.abhaId && <p className="mt-1">ABHA: {state.patient.abhaId}</p>}
            {state.patient.village && <p className="mt-1">{state.patient.village}</p>}
          </ReviewSection>
          <ReviewSection icon={<Stethoscope className="h-6 w-6" />} title={t(lang, 'chiefComplaint')} onEdit={() => go(STEP_COMPLAINTS)}>
            <p>{summary.chief}</p>
          </ReviewSection>
          <ReviewSection icon={<Sparkles className="h-6 w-6" />} title={t(lang, 'followUps')} onEdit={() => go(STEP_FOLLOWUPS)}>
            <ul className="space-y-2">
              {state.followups.map((f) => (
                <li key={f.q} className="flex items-start gap-2">
                  <span className={`mt-1 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${isYes(f.a) ? 'bg-rose-500' : 'bg-slate-300'}`} />
                  <span><span className="font-medium">{t(lang, f.q)}</span> — {f.a}</span>
                </li>
              ))}
            </ul>
          </ReviewSection>
          <ReviewSection icon={<FileText className="h-6 w-6" />} title={t(lang, 'historyTitle')} onEdit={() => go(STEP_HISTORY)}>
            <p><span className="font-medium">{t(lang, 'conditions')}:</span> {state.history.conditions.join(', ') || t(lang, 'none')}</p>
            {state.history.medications && <p className="mt-1"><span className="font-medium">{t(lang, 'meds')}:</span> {state.history.medications}</p>}
            {state.history.allergies && <p className="mt-1"><span className="font-medium">{t(lang, 'allergies')}:</span> {state.history.allergies}</p>}
            {state.history.familyHistory && <p className="mt-1"><span className="font-medium">{t(lang, 'familyHistory')}:</span> {state.history.familyHistory}</p>}
            {state.history.habits.length > 0 && <p className="mt-1"><span className="font-medium">{t(lang, 'habits')}:</span> {state.history.habits.join(', ')}</p>}
          </ReviewSection>
          <ReviewSection icon={<HeartPulse className="h-6 w-6" />} title={t(lang, 'ayushTitle')} onEdit={() => go(STEP_AYUSH)}>
            <p>{[state.ayush.prakriti, state.ayush.appetite, state.ayush.sleep, state.ayush.bowel, state.ayush.priorAyush].filter(Boolean).join(' · ') || t(lang, 'none')}</p>
            {state.ayush.currentAyushMeds && <p className="mt-1">{state.ayush.currentAyushMeds}</p>}
          </ReviewSection>
          <ReviewSection icon={<Camera className="h-6 w-6" />} title={t(lang, 'documents')} onEdit={() => go(STEP_DOCS)}>
            {docs.length === 0 ? (
              <p>{t(lang, 'noDocuments')}</p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {docs.map((d) => (
                  <div key={d.id} className="w-24">
                    <img src={d.data_url} alt={d.file_name} className="h-24 w-24 rounded-xl object-cover" />
                    <p className="mt-1 truncate text-xs text-slate-500">{d.file_name}</p>
                  </div>
                ))}
              </div>
            )}
          </ReviewSection>
        </div>

        {error && <p className="mt-4 rounded-2xl bg-rose-50 px-5 py-4 text-rose-700">{error}</p>}

        <div className="mt-10 flex justify-end pb-24">
          <KioskButton onClick={submit} disabled={sending}>
            {sending ? (
              <><Loader2 className="h-5 w-5 animate-spin" /> {t(lang, 'sending')}</>
            ) : (
              <><Send className="h-5 w-5" /> {t(lang, 'everythingCorrect')}</>
            )}
          </KioskButton>
        </div>
      </KioskShell>
    );
  }

  // STEP_DONE
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-teal-50 to-white px-6">
      <div className="w-full max-w-xl rounded-3xl border-2 border-teal-100 bg-white p-10 text-center shadow-xl shadow-teal-100/60">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
          <BadgeCheck className="h-11 w-11 text-emerald-600" />
        </div>
        <h1 className="mt-6 text-4xl font-bold text-slate-900">{t(lang, 'done')}</h1>
        <p className="mt-3 text-lg leading-relaxed text-slate-600">{t(lang, 'doneBody')}</p>
        <div className="mt-8 rounded-3xl bg-slate-900 px-8 py-8">
          <p className="text-sm font-medium uppercase tracking-widest text-slate-400">{t(lang, 'yourCode')}</p>
          <p className="mt-2 font-mono text-5xl font-bold tracking-[0.3em] text-teal-300">{token}</p>
        </div>
        {redFlags.length > 0 && (
          <p className="mt-6 flex items-start gap-2 rounded-2xl bg-rose-50 px-5 py-4 text-left text-rose-800">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
            {t(lang, 'redFlagNotice')}
          </p>
        )}
        <div className="mt-8 flex justify-center">
          <KioskButton onClick={() => { setState(INITIAL); setDocs([]); setToken(null); ocrIndex.current = 0; go(STEP_LANGUAGE); }}>
            {t(lang, 'startAgain')}
          </KioskButton>
        </div>
      </div>
    </div>
  );
}

function Field({ label, hint, icon, required, children }: { label: string; hint?: string; icon?: React.ReactNode; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center gap-2 text-lg font-semibold text-slate-800">
        {icon}
        {label}
        {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1.5 block text-sm text-slate-400">{hint}</span>}
    </label>
  );
}

function ChoiceChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-2xl border-2 px-7 py-3 text-lg font-semibold transition active:scale-95 ${
        active ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300'
      }`}
    >
      {label}
    </button>
  );
}

function ReviewSection({ icon, title, children, onEdit }: { icon: React.ReactNode; title: string; children: React.ReactNode; onEdit: () => void }) {
  return (
    <div className="rounded-3xl border-2 border-slate-100 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-3 text-lg font-bold text-slate-900">
          <span className="text-teal-600">{icon}</span> {title}
        </p>
        <button type="button" onClick={onEdit} className="rounded-xl px-4 py-2 text-base font-semibold text-teal-700 transition hover:bg-teal-50">
          {t('en', 'edit')}
        </button>
      </div>
      <div className="mt-3 text-lg leading-relaxed text-slate-600">{children}</div>
    </div>
  );
}
