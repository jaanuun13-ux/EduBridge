import { Square, Volume2 } from 'lucide-react';

interface SpeakButtonProps {
  isSupported: boolean;
  isSpeaking: boolean;
  onToggle: () => void;
  label?: string;
}

export function SpeakButton({
  isSupported,
  isSpeaking,
  onToggle,
  label = 'Read aloud',
}: SpeakButtonProps) {
  if (!isSupported) return null;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={isSpeaking}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 border ${
        isSpeaking
          ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800'
          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      {isSpeaking ? (
        <>
          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
          <span>Stop reading</span>
        </>
      ) : (
        <>
          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
