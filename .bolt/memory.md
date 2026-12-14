# Project memory

## Product intent & audience

- **MediKiosk** (SIH26047, Ministry of Ayush): AI-assisted, multilingual clinical history platform used in Indian hospital outpatient departments before consultation.
- Two-sided app:
  - **Patient kiosk**: guided tablet flow — consent → details (with simulated ABHA field) → chief complaints (duration, severity, voice or touch input) → AI-style follow-up questions incl. yes/no safety probes (chest pain, breathlessness, fits, bleeding) → medical history → Ayush-specific assessment (body nature, appetite, sleep, digestion, prior Ayush care) → document upload with simulated OCR (extracts lab values: haemoglobin, sugar, BP) → editable review → submission with a short token code.
  - **Doctor dashboard**: live queue split into "Needs priority" vs standard via automatic red-flag detection (e.g. chest pain, pregnancy bleeding, non-healing wound + sugar); per-visit structured summary, full Q&A, documents with extracted values, doctor notes, confirm/correct action.
- Six supported languages: English, Hindi, Tamil, Telugu, Bengali, Marathi; UI switches language instantly.
- All diagnosis/treatment decisions remain with the doctor; ABHA and hospital integration are simulated in the prototype.

## Brand personality & voice

- Calm, clinical, trustworthy; patient-friendly and reassuring for low-tech-literacy users in crowded OPD settings.
- Simple, jargon-free copy for patients; precise, structured clinical language for the doctor view.

## Visual design & UX direction

- Kiosk-first design: large touch targets, big kiosk buttons, prominent language picker, step-machine wizard flow (consent → … → submission).
- Voice input via browser speech recognition with typed fallback everywhere; mic capture is a known unverified point in live preview.
- Section-by-section editable patient review screen before submit.
- Stack: Vite + React (JSX), Tailwind, lucide-react icons, `@/` path alias; Supabase persistence for visits.

## Decisions, constraints & rationale

- No-auth, shared-device setup: database grants/RLS policies intentionally open (documented in migration) since kiosk patients don't sign in.
- OCR is simulated client-side (parses lab values from text), not a real OCR service.
- AI follow-ups and red-flag detection are rule-based logic in a clinical engine module (complaint catalog, follow-up logic, red flags, summary builder).
- Speech recognition requires mic-enabled browser; typed input is universal fallback.
- Typecheck and production build pass.

## Open questions & assumptions

- Real (non-simulated) ABHA / hospital HIS integration via standard interfaces — deferred to post-prototype.
- Whether real OCR and clinical NLP services should replace rule-based simulation.
- Mic availability on actual kiosk hardware in hospitals.
- Doctor authentication/audit requirements for production.