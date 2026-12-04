import { Macro } from '../types/macro';

export interface VoiceParseResult {
  matched: boolean;
  hasWakePhrase: boolean;
  extractedPrompt: string;
  macro: Macro | null;
  confidence: 'exact' | 'fuzzy' | 'none';
}

function normalizePhrase(input: string): string {
  return input
    .toLowerCase()
    .replace(/['"`“”‘’.,!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseVoiceCommand(rawTranscript: string, macros: Macro[]): VoiceParseResult {
  const normalized = normalizePhrase(rawTranscript);
  if (!normalized) {
    return {
      matched: false,
      hasWakePhrase: false,
      extractedPrompt: '',
      macro: null,
      confidence: 'none',
    };
  }

  // Matches:
  // "hey google start <prompt>"
  // "ok google start <prompt>"
  // "hey google run <prompt>"
  // "hey google launch <prompt>"
  const wakeRegex = /^(?:hey|ok|okay)\s+google\s+(?:start|run|launch|play|execute)\s+(.+)$/i;
  const wakeMatch = normalized.match(wakeRegex);

  const hasWakePhrase = Boolean(wakeMatch) || /^(?:hey|ok|okay)\s+google\b/i.test(normalized);
  let extractedPrompt = wakeMatch ? wakeMatch[1].trim() : '';

  if (!extractedPrompt && /^start\s+(.+)$/i.test(normalized)) {
    extractedPrompt = normalized.replace(/^start\s+/i, '').trim();
  }

  if (!extractedPrompt) {
    return {
      matched: false,
      hasWakePhrase,
      extractedPrompt: '',
      macro: null,
      confidence: 'none',
    };
  }

  // 1. Exact prompt match
  const exact = macros.find(
    (m) =>
      normalizePhrase(m.voicePrompt) === extractedPrompt ||
      normalizePhrase(m.name) === extractedPrompt
  );
  if (exact) {
    return {
      matched: true,
      hasWakePhrase,
      extractedPrompt,
      macro: exact,
      confidence: 'exact',
    };
  }

  // 2. Partial / containment match
  const fuzzy = macros.find((m) => {
    const promptNorm = normalizePhrase(m.voicePrompt);
    const nameNorm = normalizePhrase(m.name);
    return (
      (promptNorm.length > 0 &&
        (extractedPrompt.includes(promptNorm) || promptNorm.includes(extractedPrompt))) ||
      (nameNorm.length > 0 &&
        (extractedPrompt.includes(nameNorm) || nameNorm.includes(extractedPrompt)))
    );
  });

  if (fuzzy) {
    return {
      matched: true,
      hasWakePhrase,
      extractedPrompt,
      macro: fuzzy,
      confidence: 'fuzzy',
    };
  }

  return {
    matched: false,
    hasWakePhrase,
    extractedPrompt,
    macro: null,
    confidence: 'none',
  };
}
