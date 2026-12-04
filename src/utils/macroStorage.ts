import { Macro, MacroStep } from '../types/macro';

const STORAGE_KEY = 'macrodeck_macros_v2';

function textToSteps(text: string, baseDelay = 75): MacroStep[] {
  return Array.from(text).map((char, idx) => ({
    id: `step_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
    type: 'key',
    key: char,
    code: char === ' ' ? 'Space' : `Key${char.toUpperCase()}`,
    label: char === ' ' ? 'Space' : char,
    symbol: char === ' ' ? '␣' : char.toUpperCase(),
    semanticTarget: char === ' ' ? 'Space key' : `Character ${char}`,
    matchStrategy: 'keycode',
    delayMs: idx === 0 ? 280 : baseDelay,
  }));
}

export const DEFAULT_MACROS: Macro[] = [
  {
    id: 'macro_insert_prompt',
    name: 'Insert Prompt Demo',
    voicePrompt: 'insert prompt',
    switchHomeFirst: true,
    createdAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    runCount: 4,
    steps: [
      {
        id: 'ip_1',
        type: 'app_tap',
        key: 'search',
        code: 'AppSearch',
        label: 'Quick Search',
        symbol: '⌕',
        semanticTarget: 'Quick Search',
        matchStrategy: 'symbol',
        delayMs: 320,
        targetAppId: 'search',
      },
      ...textToSteps('hello world', 65),
      {
        id: 'ip_last',
        type: 'key',
        key: 'Enter',
        code: 'Enter',
        label: 'Enter',
        symbol: '⏎',
        semanticTarget: 'Submit / Enter',
        matchStrategy: 'symbol',
        delayMs: 180,
      },
    ],
  },
  {
    id: 'macro_morning_notes',
    name: 'Morning Notes',
    voicePrompt: 'morning notes',
    switchHomeFirst: true,
    createdAt: '2026-12-02T08:15:00.000Z',
    updatedAt: '2026-12-02T08:15:00.000Z',
    runCount: 11,
    steps: [
      {
        id: 'mn_1',
        type: 'app_tap',
        key: 'notes',
        code: 'AppNotes',
        label: 'Quick Notes',
        symbol: '✎',
        semanticTarget: 'Quick Notes',
        matchStrategy: 'symbol',
        delayMs: 300,
        targetAppId: 'notes',
      },
      ...textToSteps('Daily standup at 10am', 55),
      {
        id: 'mn_enter',
        type: 'key',
        key: 'Enter',
        code: 'Enter',
        label: 'Enter',
        symbol: '⏎',
        semanticTarget: 'Save Note / Enter',
        matchStrategy: 'symbol',
        delayMs: 160,
      },
    ],
  },
  {
    id: 'macro_quick_calc',
    name: 'Quick Calculation',
    voicePrompt: 'calculator',
    switchHomeFirst: true,
    createdAt: '2026-12-03T14:20:00.000Z',
    updatedAt: '2026-12-03T14:20:00.000Z',
    runCount: 7,
    steps: [
      {
        id: 'qc_1',
        type: 'app_tap',
        key: 'calculator',
        code: 'AppCalc',
        label: 'Calculator',
        symbol: '±',
        semanticTarget: 'Calculator',
        matchStrategy: 'symbol',
        delayMs: 300,
        targetAppId: 'calculator',
      },
      {
        id: 'qc_2',
        type: 'symbol_tap',
        key: '4',
        code: 'Digit4',
        label: '4',
        symbol: '4',
        semanticTarget: 'Button 4',
        matchStrategy: 'symbol',
        delayMs: 220,
      },
      {
        id: 'qc_3',
        type: 'symbol_tap',
        key: '2',
        code: 'Digit2',
        label: '2',
        symbol: '2',
        semanticTarget: 'Button 2',
        matchStrategy: 'symbol',
        delayMs: 160,
      },
      {
        id: 'qc_4',
        type: 'symbol_tap',
        key: '*',
        code: 'NumpadMultiply',
        label: '×',
        symbol: '×',
        semanticTarget: 'Multiply (×)',
        matchStrategy: 'symbol',
        delayMs: 200,
      },
      {
        id: 'qc_5',
        type: 'symbol_tap',
        key: '8',
        code: 'Digit8',
        label: '8',
        symbol: '8',
        semanticTarget: 'Button 8',
        matchStrategy: 'symbol',
        delayMs: 180,
      },
      {
        id: 'qc_6',
        type: 'symbol_tap',
        key: 'Enter',
        code: 'Enter',
        label: '=',
        symbol: '=',
        semanticTarget: 'Equals (=)',
        matchStrategy: 'symbol',
        delayMs: 220,
      },
    ],
  },
  {
    id: 'macro_smart_home',
    name: 'Toggle Desk Lamp',
    voicePrompt: 'desk lamp',
    switchHomeFirst: true,
    createdAt: '2026-12-03T21:05:00.000Z',
    updatedAt: '2026-12-03T21:05:00.000Z',
    runCount: 9,
    steps: [
      {
        id: 'sh_1',
        type: 'app_tap',
        key: 'smarthome',
        code: 'AppSmartHome',
        label: 'Smart Controls',
        symbol: '☼',
        semanticTarget: 'Smart Controls',
        matchStrategy: 'symbol',
        delayMs: 300,
        targetAppId: 'smarthome',
      },
      {
        id: 'sh_2',
        type: 'symbol_tap',
        key: '1',
        code: 'Digit1',
        label: 'Desk Lamp',
        symbol: '☼',
        semanticTarget: 'Desk Lamp',
        matchStrategy: 'symbol',
        delayMs: 260,
      },
    ],
  },
];

export function loadMacros(): Macro[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_MACROS));
      return DEFAULT_MACROS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return DEFAULT_MACROS;
    }
    return parsed;
  } catch {
    return DEFAULT_MACROS;
  }
}

export function saveMacros(macros: Macro[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(macros));
  } catch {
    // Ignore storage quota errors
  }
}

export function getMacroDurationMs(macro: Macro): number {
  return macro.steps.reduce((acc, step) => acc + step.delayMs, 0);
}

export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}
