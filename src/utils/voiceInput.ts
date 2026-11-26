import { useCallback, useEffect, useRef, useState } from 'react';
import type { SupportedLanguage } from '../types/edu.ts';

interface SpeechRecognitionResultAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionResultAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function getSpeechLangCode(language: SupportedLanguage): string {
  if (language === 'Telugu') return 'te-IN';
  if (language === 'Hindi') return 'hi-IN';
  return 'en-US';
}

export function useVoiceInput(options: {
  language: SupportedLanguage;
  onFinalTranscript: (text: string) => void;
  onInterimTranscript?: (text: string) => void;
}) {
  const { language, onFinalTranscript, onInterimTranscript } = options;
  const isSupported = getSpeechRecognitionConstructor() !== null;
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  const onInterimRef = useRef(onInterimTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
    onInterimRef.current = onInterimTranscript;
  }, [onFinalTranscript, onInterimTranscript]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    onInterimRef.current?.('');
  }, []);

  const startListening = useCallback(() => {
    const RecognitionCtor = getSpeechRecognitionConstructor();
    if (!RecognitionCtor) {
      setVoiceError(
        'Voice input is not supported in this browser. Please try Chrome, Edge, or Safari.'
      );
      return;
    }

    setVoiceError(null);
    if (recognitionRef.current) {
      stopListening();
      return;
    }

    try {
      const recognition = new RecognitionCtor();
      recognition.lang = getSpeechLangCode(language);
      recognition.continuous = false;
      recognition.interimResults = true;

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalChunk += transcript;
          } else {
            interimChunk += transcript;
          }
        }

        if (interimChunk) {
          onInterimRef.current?.(interimChunk.trim());
        }
        if (finalChunk.trim()) {
          onInterimRef.current?.('');
          onFinalRef.current(finalChunk.trim());
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError(
            'Microphone access was denied. Please allow microphone permissions in your browser settings.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech was detected. Please click Voice Input and speak clearly.');
        } else if (event.error === 'audio-capture') {
          setVoiceError('No microphone was found on this device.');
        } else if (event.error !== 'aborted') {
          setVoiceError('Could not capture voice input. Please try again.');
        }
        setIsListening(false);
        recognitionRef.current = null;
        onInterimRef.current?.('');
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
        onInterimRef.current?.('');
      };

      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setVoiceError('Unable to start microphone dictation. Please try again.');
      setIsListening(false);
      recognitionRef.current = null;
    }
  }, [language, stopListening]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup abort errors
        }
      }
    };
  }, []);

  return {
    isSupported,
    isListening,
    voiceError,
    clearVoiceError: () => setVoiceError(null),
    toggleListening,
    stopListening,
  };
}
