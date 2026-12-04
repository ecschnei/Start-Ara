export type HomeAppId =
  | 'notes'
  | 'calculator'
  | 'search'
  | 'smarthome'
  | 'terminal'
  | 'media';

export interface KeyModifiers {
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  meta?: boolean;
}

export type MatchStrategy = 'symbol' | 'keycode';

export interface MacroStep {
  id: string;
  type: 'key' | 'app_tap' | 'home_switch' | 'symbol_tap';
  key: string;
  code: string;
  label: string;
  symbol?: string;
  semanticTarget?: string;
  matchStrategy?: MatchStrategy;
  modifiers?: KeyModifiers;
  delayMs: number;
  targetAppId?: HomeAppId;
}

export interface Macro {
  id: string;
  name: string;
  voicePrompt: string;
  switchHomeFirst: boolean;
  createdAt: string;
  updatedAt: string;
  runCount: number;
  steps: MacroStep[];
}

export type WorkspaceView = 'homescreen' | 'timeline' | 'export';

export type DevicePosture =
  | 'folded-portrait'
  | 'folded-landscape'
  | 'unfolded-portrait'
  | 'unfolded-landscape';
