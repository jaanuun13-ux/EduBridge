import { Mic, MicOff } from 'lucide-react';
import type { SupportedLanguage } from '../types/edu.ts';

interface VoiceInputButtonProps {
  isSupported: boolean;
  isListening: boolean;
  language: SupportedLanguage;
  disabled?: boolean;
  onToggle: () => void;
}

export function VoiceInputButton({
  isSupported,
  isListening,
  language,
  disabled = false,
  onToggle,
}: VoiceInputButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled || !isSupported}
      aria-pressed={isListening}
      aria-label={
        isListening
          ? `Stop voice input in ${language}`
          : `Start hands-free voice input in ${language}`
      }
      title={
        !isSupported
          ? 'Voice input is not supported in this browser'
          : isListening
            ? `Listening in ${language} — click to stop`
            : `Voice Input (${language}) for hands-free typing`
      }
      className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
        !isSupported
          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
          : isListening
            ? 'bg-rose-600 text-white border-rose-600 hover:bg-rose-700 shadow-sm'
            : 'bg-indigo-50 text-indigo-800 border-indigo-200 hover:bg-indigo-100'
      }`}
    >
      {isListening ? (
        <>
          <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Stop Voice</span>
        </>
      ) : (
        <>
          <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Voice Input</span>
        </>
      )}
    </button>
  );
}
