import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle, BadgeCheck, CheckCircle2, ChevronLeft, ClipboardList, FileText,
  Languages, Loader2, MessageSquare, RefreshCw, Stethoscope, User, XCircle,
} from 'lucide-react';
import { t } from '../lib/translations';
import { COMPLAINT_CATALOG, RED_FLAG_RULES, isYes } from '../lib/clinical';
import type { LangCode, VisitDocument } from '../lib/types';
import type { VisitView } from '../lib/visits';
import { fetchDoctorVisits, fetchVisitDocuments, updateDoctorReview } from '../lib/visits';

export function Doctor({ onExit }: { onExit: () => void }) {
  const [visits, setVisits] = useState<VisitView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<VisitView | null>(null);
  const [docs, setDocs] = useState<VisitDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const { visits: rows, error: err } = await fetchDoctorVisits();
    if (err) setError(err);
    setVisits(rows);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openVisit = useCallback(async (v: VisitView) => {
    setSelected(v);
    setNotes(v.doctor_notes ?? '');
    setDocsLoading(true);
    const { docs: rows, error: err } = await fetchVisitDocuments(v.id);
    if (!err) setDocs(rows);
    setDocsLoading(false);
  }, []);

  const save = useCallback(
    async (confirmed: boolean) => {
      if (!selected) return;
      setSaving(true);
      const { ok, error: err } = await updateDoctorReview(selected.id, notes, confirmed);
      if (ok) {
        const updated: VisitView = { ...selected, doctor_notes: notes, doctor_confirmed: confirmed, status: confirmed ? 'reviewed' : 'submitted' };
        setSelected(updated);
        setVisits((vs) => vs.map((v) => (v.id === updated.id ? updated : v)));
      } else {
        setError(err ?? 'Could not save your review.');
      }
      setSaving(false);
    },
    [selected, notes]
  );

  const flagged = useMemo(() => visits.filter((v) => (v.red_flags?.length ?? 0) > 0), [visits]);
  const normal = useMemo(() => visits.filter((v) => (v.red_flags?.length ?? 0) === 0), [visits]);

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onExit} className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100" aria-label="back">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <Stethoscope className="h-7 w-7 text-teal-700" />
            <div>
              <p className="text-lg font-bold tracking-tight text-slate-900">Doctor Review</p>
              <p className="text-xs text-slate-400">MediKiosk consultation queue</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:border-teal-400 hover:text-teal-700"
          >
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {loading ? (
          <div className="flex items-center justify-center gap-3 py-24 text-slate-500">
            <Loader2 className="h-6 w-6 animate-spin" /> Loading queue…
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-rose-50 px-6 py-4 text-rose-700">{error}</div>
        ) : visits.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-white px-8 py-20 text-center">
            <ClipboardList className="mx-auto h-12 w-12 text-slate-300" />
            <p className="mt-4 text-lg text-slate-500">No patient histories submitted yet. Completed kiosk sessions will appear here.</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
            {/* Queue */}
            <div className="space-y-6">
              {flagged.length > 0 && (
                <QueueGroup title="Needs priority" icon={<AlertTriangle className="h-5 w-5 text-rose-500" />} count={flagged.length}>
                  {flagged.map((v) => <VisitCard key={v.id} v={v} onClick={() => void openVisit(v)} active={selected?.id === v.id} />)}
                </QueueGroup>
              )}
              <QueueGroup title="Standard queue" icon={<ClipboardList className="h-5 w-5 text-teal-600" />} count={normal.length}>
                {normal.map((v) => <VisitCard key={v.id} v={v} onClick={() => void openVisit(v)} active={selected?.id === v.id} />)}
              </QueueGroup>
            </div>

            {/* Detail */}
            {selected ? (
              <VisitDetail
                key={selected.id}
                v={selected}
                docs={docs}
                docsLoading={docsLoading}
                notes={notes}
                setNotes={setNotes}
                saving={saving}
                onSave={save}
              />
            ) : (
              <div className="hidden items-center justify-center rounded-3xl border-2 border-dashed border-slate-200 bg-white text-slate-400 lg:flex">
                <p>Select a patient from the queue to review their history.</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function QueueGroup({ title, icon, count, children }: { title: string; icon: React.ReactNode; count: number; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="flex items-center gap-2 px-2 pb-3 text-sm font-bold uppercase tracking-wide text-slate-500">
        {icon} {title}
        <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">{count}</span>
      </p>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function VisitCard({ v, onClick, active }: { v: VisitView; onClick: () => void; active: boolean }) {
  const name = v.patient?.name || 'Unnamed patient';
  const flagged = (v.red_flags?.length ?? 0) > 0;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border-2 p-4 text-left transition active:scale-[0.99] ${
        active ? 'border-teal-600 bg-teal-50' : 'border-slate-100 bg-slate-50 hover:border-teal-300'
      }`}
    >
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${flagged ? 'bg-rose-100 text-rose-600' : 'bg-teal-100 text-teal-700'}`}>
          <User className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold text-slate-900">{name}</p>
          <p className="text-sm text-slate-500">
            {v.patient?.age ? `${v.patient.age}y` : ''} {v.patient?.gender ? `· ${v.patient.gender}` : ''} · {v.token}
          </p>
        </div>
        {v.doctor_confirmed ? (
          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
        ) : flagged ? (
          <AlertTriangle className="h-5 w-5 text-rose-500" />
        ) : null}
      </div>
      <p className="mt-2 line-clamp-1 text-sm text-slate-500">{v.summary?.chief || '—'}</p>
      {flagged && (
        <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-xs font-bold text-rose-700">
          <AlertTriangle className="h-3.5 w-3.5" /> {v.red_flags!.length} red flag{v.red_flags!.length > 1 ? 's' : ''}
        </span>
      )}
    </button>
  );
}

function VisitDetail({
  v, docs, docsLoading, notes, setNotes, saving, onSave,
}: {
  v: VisitView;
  docs: VisitDocument[];
  docsLoading: boolean;
  notes: string;
  setNotes: (n: string) => void;
  saving: boolean;
  onSave: (confirmed: boolean) => void;
}) {
  const flaggedRules = (v.red_flags ?? []).map((f) => RED_FLAG_RULES.find((r) => r.id === f)).filter(Boolean);
  return (
    <div className="space-y-6">
      {/* Patient header */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{v.patient?.name || 'Unnamed patient'}</h2>
            <p className="mt-1 text-slate-500">
              {v.patient?.age ? `${v.patient.age} years` : ''} {v.patient?.gender ? `· ${v.patient.gender}` : ''}
              {v.patient?.village ? ` · ${v.patient.village}` : ''}
            </p>
          </div>
          <div className="text-right">
            <p className="font-mono text-xl font-bold tracking-widest text-teal-700">{v.token}</p>
            <p className="flex items-center justify-end gap-1 text-xs text-slate-400">
              <Languages className="h-3.5 w-3.5" /> {v.language.toUpperCase()}
              {v.patient?.abhaId ? ` · ABHA ${v.patient.abhaId}` : ''}
            </p>
          </div>
        </div>
        {flaggedRules.length > 0 && (
          <div className="mt-4 rounded-2xl border-2 border-rose-200 bg-rose-50 p-4">
            <p className="flex items-center gap-2 font-bold text-rose-800">
              <AlertTriangle className="h-5 w-5" /> Red flags — priority attention
            </p>
            <ul className="mt-2 space-y-1">
              {flaggedRules.map((r) => (
                <li key={r!.id} className="text-rose-700">
                  <span className="font-semibold">{r!.label}</span> — {r!.advice}
                </li>
              ))}
            </ul>
          </div>
        )}
        {v.summary?.alerts && (
          <p className="mt-3 rounded-2xl bg-amber-50 px-4 py-3 text-amber-800">{v.summary.alerts}</p>
        )}
      </section>

      {/* Summary */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <ClipboardList className="h-5 w-5 text-teal-600" /> Structured summary
        </h3>
        <div className="mt-4 space-y-4">
          <SummaryRow label="Chief complaint" value={v.summary?.chief} />
          <SummaryRow label="History of present illness" value={v.summary?.hpi} />
          <SummaryRow label="Current medications" value={v.summary?.meds} />
          {(v.complaints?.length ?? 0) > 0 && (
            <SummaryRow
              label="Complaint details"
              value={v.complaints!
                .map((c) => {
                  const cat = COMPLAINT_CATALOG.find((x) => x.key === c.key);
                  return `${cat?.label ?? c.key}${c.duration ? ` (${c.duration})` : ''}${c.severity ? ` sev ${c.severity}/10` : ''}${c.detail ? `: ${c.detail}` : ''}`;
                })
                .join(' | ')}
            />
          )}
          {v.history?.conditions?.length ? <SummaryRow label="Past conditions" value={v.history.conditions.join(', ')} /> : null}
          {v.history?.allergies ? <SummaryRow label="Allergies" value={v.history.allergies} /> : null}
          {v.history?.familyHistory ? <SummaryRow label="Family history" value={v.history.familyHistory} /> : null}
          {v.history?.habits?.length ? <SummaryRow label="Habits" value={v.history.habits.join(', ')} /> : null}
          {(v.ayush?.prakriti || v.ayush?.appetite || v.ayush?.sleep || v.ayush?.bowel) && (
            <SummaryRow
              label="Ayush assessment"
              value={[v.ayush.prakriti, v.ayush.appetite, v.ayush.sleep, v.ayush.bowel, v.ayush.priorAyush].filter(Boolean).join(' · ')}
            />
          )}
          {v.ayush?.currentAyushMeds ? <SummaryRow label="Current Ayush medicines" value={v.ayush.currentAyushMeds} /> : null}
        </div>
      </section>

      {/* Q&A */}
      {(v.followups?.length ?? 0) > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <MessageSquare className="h-5 w-5 text-teal-600" /> Kiosk questions & answers
          </h3>
          <ul className="mt-4 space-y-2">
            {v.followups!.map((f) => (
              <li key={f.q} className="flex items-start gap-2 text-slate-600">
                <span className={`mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full ${isYes(f.a) ? 'bg-rose-500' : 'bg-slate-300'}`} />
                <span><span className="font-medium text-slate-800">{f.q}</span> — {f.a}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Documents */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <FileText className="h-5 w-5 text-teal-600" /> Documents ({docs.length})
        </h3>
        {docsLoading ? (
          <p className="mt-4 flex items-center gap-2 text-slate-400"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</p>
        ) : docs.length === 0 ? (
          <p className="mt-4 text-slate-400">No documents uploaded.</p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {docs.map((d) => (
              <div key={d.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <img src={d.data_url} alt={d.file_name} className="h-40 w-full rounded-xl object-cover" />
                <p className="mt-2 truncate text-sm font-medium text-slate-700">{d.file_name}</p>
                {(d.ocr_fields?.length ?? 0) > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {d.ocr_fields!.map((f, i) => (
                      <span key={`${f.label}-${i}`} className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-teal-800 ring-1 ring-teal-100">
                        {f.label}: {f.value}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Doctor actions */}
      <section className="sticky bottom-4 rounded-3xl border-2 border-teal-200 bg-white p-6 shadow-lg shadow-teal-100">
        <label className="block text-sm font-bold uppercase tracking-wide text-slate-500">Doctor notes / corrections</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          placeholder="Correct anything the patient missed, add observations…"
          className="mt-2 w-full rounded-2xl border-2 border-slate-200 px-5 py-3 text-slate-900 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100"
        />
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onSave(true)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-6 py-3 font-semibold text-white transition hover:bg-teal-700 active:scale-95 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-5 w-5 animate-spin" /> : <BadgeCheck className="h-5 w-5" />}
            Confirm summary
          </button>
          <button
            type="button"
            onClick={() => onSave(false)}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 px-6 py-3 font-semibold text-slate-600 transition hover:border-slate-300 active:scale-95 disabled:opacity-60"
          >
            <XCircle className="h-5 w-5" /> Save notes only
          </button>
          {v.doctor_confirmed && (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600">
              <CheckCircle2 className="h-4 w-4" /> Confirmed
            </span>
          )}
        </div>
      </section>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-1 leading-relaxed text-slate-700">{value}</p>
    </div>
  );
}
