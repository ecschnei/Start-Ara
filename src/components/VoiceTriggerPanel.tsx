import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Play, Volume2 } from 'lucide-react';
import { Macro } from '../types/macro';
import { parseVoiceCommand, VoiceParseResult } from '../utils/voiceParser';

interface VoiceTriggerPanelProps {
  macros: Macro[];
  selectedMacro: Macro;
  isReplaying: boolean;
  onTriggerMacro: (macro: Macro, spokenPhrase: string) => void;
  onUpdateMacro: (updated: Macro) => void;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecognitionCtor(): (new () => SpeechRecognitionInstance) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionInstance;
    webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export const VoiceTriggerPanel: React.FC<VoiceTriggerPanelProps> = ({
  macros,
  selectedMacro,
  isReplaying,
  onTriggerMacro,
  onUpdateMacro,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [commandInput, setCommandInput] = useState(
    `Hey Google, start '${selectedMacro.voicePrompt}'`
  );
  const [lastResult, setLastResult] = useState<VoiceParseResult | null>(null);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const isListeningRef = useRef(false);
  const macrosRef = useRef(macros);
  const onTriggerRef = useRef(onTriggerMacro);

  useEffect(() => {
    macrosRef.current = macros;
  }, [macros]);

  useEffect(() => {
    onTriggerRef.current = onTriggerMacro;
  }, [onTriggerMacro]);

  useEffect(() => {
    setCommandInput(`Hey Google, start '${selectedMacro.voicePrompt}'`);
  }, [selectedMacro.id, selectedMacro.voicePrompt]);

  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      recognitionRef.current?.stop();
    };
  }, []);

  const speechSupported = Boolean(getSpeechRecognitionCtor());

  const evaluateCommand = (phrase: string) => {
    const parsed = parseVoiceCommand(phrase, macrosRef.current);
    setLastResult(parsed);
    if (parsed.matched && parsed.macro) {
      onTriggerRef.current(parsed.macro, phrase);
    }
  };

  const toggleListening = () => {
    if (isListening) {
      isListeningRef.current = false;
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError(
        'Live microphone recognition is unavailable in this browser. Use the voice command bar below to test triggers.'
      );
      return;
    }

    setSpeechError(null);
    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';

    recognition.onresult = (event) => {
      let latest = '';
      let isFinal = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        latest += event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          isFinal = true;
        }
      }
      const cleaned = latest.trim();
      setTranscript(cleaned);
      if (isFinal && cleaned) {
        evaluateCommand(cleaned);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setSpeechError(
          'Microphone access was blocked. Allow microphone permission or test commands using the input bar below.'
        );
        isListeningRef.current = false;
        setIsListening(false);
      } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
        setSpeechError(`Speech recognition error: ${event.error}`);
      }
    };

    recognition.onend = () => {
      if (isListeningRef.current) {
        try {
          recognition.start();
        } catch {
          isListeningRef.current = false;
          setIsListening(false);
        }
      } else {
        setIsListening(false);
      }
    };

    try {
      recognition.start();
      recognitionRef.current = recognition;
      isListeningRef.current = true;
      setIsListening(true);
    } catch {
      setSpeechError('Could not start microphone listener. Check browser audio permissions.');
    }
  };

  const handleSubmitCommand = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commandInput.trim()) return;
    setTranscript(commandInput.trim());
    evaluateCommand(commandInput.trim());
  };

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Voice Wake-Phrase Listener
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Say or run &ldquo;Hey Google, start &lsquo;{selectedMacro.voicePrompt}&rsquo;&rdquo; to switch to Home Screen and replay
          </p>
        </div>

        <button
          type="button"
          onClick={toggleListening}
          disabled={!speechSupported && !isListening}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isListening
              ? 'bg-red-600 text-white hover:bg-red-700'
              : 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500'
          }`}
        >
          {isListening ? (
            <>
              <MicOff className="w-3.5 h-3.5" />
              Stop Voice Listener
            </>
          ) : (
            <>
              <Mic className="w-3.5 h-3.5" />
              Start Voice Listener
            </>
          )}
        </button>
      </div>

      {speechError && (
        <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
          {speechError}
        </div>
      )}

      {/* Editable Macro & Voice Prompt Name */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
        <div>
          <label
            htmlFor="voice-panel-macro-name"
            className="block text-[11px] font-medium text-slate-500 mb-1"
          >
            Selected Macro Name
          </label>
          <input
            id="voice-panel-macro-name"
            type="text"
            value={selectedMacro.name}
            onChange={(e) =>
              onUpdateMacro({
                ...selectedMacro,
                name: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            placeholder="Macro name"
            className="w-full px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>

        <div>
          <label
            htmlFor="voice-panel-prompt-name"
            className="block text-[11px] font-medium text-slate-500 mb-1"
          >
            Trigger Prompt Name (&ldquo;Hey Google, start &hellip;&rdquo;)
          </label>
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 focus-within:ring-2 focus-within:ring-blue-500 focus-within:bg-white">
            <span className="text-xs font-mono text-slate-400 shrink-0 mr-1.5">
              start &lsquo;
            </span>
            <input
              id="voice-panel-prompt-name"
              type="text"
              value={selectedMacro.voicePrompt}
              onChange={(e) =>
                onUpdateMacro({
                  ...selectedMacro,
                  voicePrompt: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="insert prompt"
              className="w-full text-xs font-mono text-blue-700 bg-transparent focus:outline-none"
            />
            <span className="text-xs font-mono text-slate-400 shrink-0 ml-1">&rsquo;</span>
          </div>
        </div>
      </div>

      {/* Voice Command Input / Test Bar */}
      <form onSubmit={handleSubmitCommand} className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Volume2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={commandInput}
            onChange={(e) => setCommandInput(e.target.value)}
            placeholder="Hey Google, start 'insert prompt'"
            aria-label="Voice command phrase"
            className="w-full pl-9 pr-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />
        </div>
        <button
          type="submit"
          disabled={isReplaying}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Play className="w-3.5 h-3.5" />
          Run Voice Command
        </button>
      </form>

      {/* Quick Phrase Triggers */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-1 border-t border-slate-100 text-xs">
        <span className="text-slate-500 font-medium">Quick test phrases:</span>
        {macros.slice(0, 4).map((m) => (
          <button
            key={m.id}
            type="button"
            disabled={isReplaying}
            onClick={() => {
              const phrase = `Hey Google, start '${m.voicePrompt}'`;
              setCommandInput(phrase);
              setTranscript(phrase);
              evaluateCommand(phrase);
            }}
            className="text-blue-600 hover:text-blue-800 hover:underline font-mono disabled:opacity-50 whitespace-nowrap"
          >
            &ldquo;Hey Google, start &lsquo;{m.voicePrompt}&rsquo;&rdquo;
          </button>
        ))}
      </div>

      {/* Live Transcript & Match Outcome */}
      {(isListening || transcript || lastResult) && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5 min-w-0">
            <div className="text-slate-500">
              {isListening ? 'Microphone listening — speak now' : 'Last recognized command'}
            </div>
            <div className="font-mono text-slate-900 truncate">
              {transcript || 'Waiting for speech...'}
            </div>
          </div>
          {lastResult && (
            <div
              className={`font-medium shrink-0 ${
                lastResult.matched ? 'text-emerald-700' : 'text-amber-700'
              }`}
            >
              {lastResult.matched && lastResult.macro
                ? `Matched "${lastResult.macro.name}" (${lastResult.confidence})`
                : lastResult.extractedPrompt
                  ? `No macro matches "${lastResult.extractedPrompt}"`
                  : 'Say "Hey Google, start <prompt>"'}
            </div>
          )}
        </div>
      )}
    </section>
  );
};
