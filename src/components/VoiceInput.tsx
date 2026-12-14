import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2 } from 'lucide-react';
import { t } from '../lib/translations';
import type { LangCode } from '../lib/types';

const SPEECH_LOCALES: Record<LangCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  ta: 'ta-IN',
  te: 'te-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
};

interface VoiceInputProps {
  lang: LangCode;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  big?: boolean;
}

// Voice-first text entry with typed fallback, tuned for low-literacy kiosk use.
export function VoiceInput({ lang, value, onChange, placeholder, big }: VoiceInputProps) {
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(true);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) {
      setSupported(false);
      return;
    }
    const rec = new SR();
    rec.lang = SPEECH_LOCALES[lang] || 'en-IN';
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e: any) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      onChange(text);
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    return () => {
      try { rec.abort(); } catch { /* noop */ }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const toggle = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) return;
    if (listening) {
      rec.stop();
      setListening(false);
    } else {
      try {
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
      }
    }
  }, [listening]);

  return (
    <div className="w-full">
      <div className="flex gap-3 items-start">
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={big ? 3 : 2}
          className={`flex-1 rounded-2xl border-2 border-slate-200 bg-white px-5 py-4 text-slate-900 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-4 focus:ring-teal-100 transition ${big ? 'text-xl' : 'text-lg'}`}
        />
        <button
          type="button"
          onClick={toggle}
          aria-label={t(lang, 'tapToSpeak')}
          className={`shrink-0 rounded-2xl p-4 transition-all duration-200 active:scale-95 ${
            listening
              ? 'bg-rose-500 text-white shadow-lg shadow-rose-200 animate-pulse'
              : 'bg-teal-600 text-white shadow-md shadow-teal-100 hover:bg-teal-700'
          }`}
        >
          {listening ? <Square className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
        </button>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-500">
        {listening ? (
          <>
            <Volume2 className="h-4 w-4 text-rose-500" />
            <span className="text-rose-600 font-medium">{t(lang, 'listening')}</span>
          </>
        ) : supported ? (
          t(lang, 'tapToSpeak')
        ) : (
          t(lang, 'voiceNotSupported')
        )}
      </p>
    </div>
  );
}
