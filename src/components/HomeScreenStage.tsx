import React, { useEffect, useImperativeHandle, useState } from 'react';
import {
  Calculator,
  ChevronLeft,
  Circle,
  Columns2,
  Home,
  Lamp,
  Music,
  NotebookPen,
  Pause,
  Play,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Smartphone,
  Square,
  Tablet,
  Terminal,
  Volume2,
} from 'lucide-react';
import {
  DevicePosture,
  HomeAppId,
  KeyModifiers,
  MacroStep,
} from '../types/macro';
import { KeyboardHud } from './KeyboardHud';

export interface HomeScreenHandle {
  switchToHome: () => void;
  applyStep: (step: MacroStep) => void;
  resetApps: () => void;
}

interface HomeScreenStageProps {
  posture: DevicePosture;
  onPostureChange: (posture: DevicePosture) => void;
  isRecording: boolean;
  isReplaying: boolean;
  onCaptureKey: (
    key: string,
    code: string,
    label: string,
    modifiers?: KeyModifiers,
    symbol?: string,
    semanticTarget?: string
  ) => void;
  onCaptureAppTap: (
    appId: HomeAppId,
    label: string,
    symbol: string,
    semanticTarget: string
  ) => void;
  onCaptureSymbolTap: (
    key: string,
    code: string,
    label: string,
    symbol: string,
    semanticTarget: string
  ) => void;
  onCaptureHomeSwitch: () => void;
}

interface AppTile {
  id: HomeAppId;
  name: string;
  subtitle: string;
  symbol: string;
  accentBg: string;
  accentText: string;
  icon: React.ReactNode;
}

const HOME_APPS: AppTile[] = [
  {
    id: 'notes',
    name: 'Quick Notes',
    subtitle: 'Type & save',
    symbol: '✎',
    accentBg: 'bg-amber-50 border-amber-200',
    accentText: 'text-amber-700',
    icon: <NotebookPen className="w-5 h-5" />,
  },
  {
    id: 'calculator',
    name: 'Calculator',
    subtitle: 'Math symbols',
    symbol: '±',
    accentBg: 'bg-blue-50 border-blue-200',
    accentText: 'text-blue-700',
    icon: <Calculator className="w-5 h-5" />,
  },
  {
    id: 'search',
    name: 'Quick Search',
    subtitle: 'Prompt bar',
    symbol: '⌕',
    accentBg: 'bg-emerald-50 border-emerald-200',
    accentText: 'text-emerald-700',
    icon: <Search className="w-5 h-5" />,
  },
  {
    id: 'smarthome',
    name: 'Smart Controls',
    subtitle: 'Device toggles',
    symbol: '☼',
    accentBg: 'bg-slate-100 border-slate-200',
    accentText: 'text-slate-700',
    icon: <Lamp className="w-5 h-5" />,
  },
  {
    id: 'terminal',
    name: 'Terminal',
    subtitle: 'CLI buffer',
    symbol: '>_',
    accentBg: 'bg-slate-900 border-slate-800',
    accentText: 'text-slate-100',
    icon: <Terminal className="w-5 h-5" />,
  },
  {
    id: 'media',
    name: 'Media Deck',
    subtitle: 'Audio controls',
    symbol: '♫',
    accentBg: 'bg-rose-50 border-rose-200',
    accentText: 'text-rose-700',
    icon: <Music className="w-5 h-5" />,
  },
];

function safeEvalCalc(expr: string): string {
  const cleaned = expr.replace(/[^0-9+\-*/.()]/g, '');
  if (!cleaned) return '0';
  try {
    const fn = new Function(`"use strict"; return (${cleaned});`);
    const result = fn();
    if (typeof result === 'number' && Number.isFinite(result)) {
      return String(Math.round(result * 100000) / 100000);
    }
    return 'Error';
  } catch {
    return 'Error';
  }
}

export const HomeScreenStage = React.forwardRef<HomeScreenHandle, HomeScreenStageProps>(
  (
    {
      posture,
      onPostureChange,
      isRecording,
      isReplaying,
      onCaptureKey,
      onCaptureAppTap,
      onCaptureSymbolTap,
      onCaptureHomeSwitch,
    },
    ref
  ) => {
    const [activeApp, setActiveApp] = useState<HomeAppId | null>(null);
    const [selectedGridIndex, setSelectedGridIndex] = useState<number>(0);
    const [activeKeyCode, setActiveKeyCode] = useState<string | null>(null);
    const [highlightedSymbol, setHighlightedSymbol] = useState<string | null>(null);
    const [lastActionNote, setLastActionNote] = useState<string>('On Home Screen');

    // App states
    const [noteDraft, setNoteDraft] = useState<string>('');
    const [savedNotes, setSavedNotes] = useState<string[]>([
      'Review Q4 sprint priorities',
      'Pick up espresso beans',
    ]);
    const [calcExpr, setCalcExpr] = useState<string>('');
    const [calcResult, setCalcResult] = useState<string>('0');
    const [searchDraft, setSearchDraft] = useState<string>('');
    const [searchHistory, setSearchHistory] = useState<string[]>(['weather forecast today']);
    const [devices, setDevices] = useState<Array<{ id: string; name: string; symbol: string; on: boolean }>>([
      { id: '1', name: 'Desk Lamp', symbol: '☼', on: false },
      { id: '2', name: 'Studio AC', symbol: '❄', on: true },
      { id: '3', name: 'Office Blinds', symbol: '▤', on: true },
      { id: '4', name: 'Audio Monitor', symbol: '♫', on: false },
    ]);
    const [termDraft, setTermDraft] = useState<string>('');
    const [termLines, setTermLines] = useState<string[]>(['macrodeck@home:~$ ready']);
    const [mediaPlaying, setMediaPlaying] = useState<boolean>(false);
    const [mediaTrackIdx, setMediaTrackIdx] = useState<number>(0);
    const [mediaVolume, setMediaVolume] = useState<number>(65);

    const tracks = [
      'Midnight Focus — Ambient Loop',
      'Analog Morning — Studio Mix',
      'Rain on Glass — Instrumental',
    ];

    const isLandscape = posture.endsWith('landscape');
    const isUnfolded = posture.startsWith('unfolded');

    // Notice how apps reorder or reflow across fold + landscape!
    // Symbol matching ensures taps always find the right button despite layout shift.
    const displayedApps = isLandscape
      ? [HOME_APPS[2], HOME_APPS[0], HOME_APPS[1], HOME_APPS[3], HOME_APPS[4], HOME_APPS[5]]
      : HOME_APPS;

    const flashKey = (code: string, symbol?: string) => {
      setActiveKeyCode(code);
      if (symbol) {
        setHighlightedSymbol(symbol);
      }
      window.setTimeout(() => {
        setActiveKeyCode((prev) => (prev === code ? null : prev));
        if (symbol) {
          setHighlightedSymbol((prev) => (prev === symbol ? null : prev));
        }
      }, 280);
    };

    const resolveAppBySymbolOrTarget = (step: MacroStep): AppTile | undefined => {
      if (step.targetAppId) {
        return HOME_APPS.find((a) => a.id === step.targetAppId);
      }
      const query = (step.semanticTarget || step.symbol || step.label).toLowerCase();
      return HOME_APPS.find(
        (a) =>
          a.symbol.toLowerCase() === query ||
          a.name.toLowerCase() === query ||
          a.id === query
      );
    };

    const executeKeyOnScreen = (key: string, code: string, symbolBadge?: string) => {
      flashKey(code, symbolBadge);

      if (key === 'Home') {
        setActiveApp(null);
        setLastActionNote('Switched to Home Screen');
        return;
      }

      if (!activeApp) {
        if (key === 'ArrowRight') {
          setSelectedGridIndex((i) => (i + 1) % displayedApps.length);
          setLastActionNote('Moved Home selection right');
          return;
        }
        if (key === 'ArrowLeft') {
          setSelectedGridIndex((i) => (i - 1 + displayedApps.length) % displayedApps.length);
          setLastActionNote('Moved Home selection left');
          return;
        }
        if (key === 'ArrowDown') {
          setSelectedGridIndex((i) => (i + 3) % displayedApps.length);
          setLastActionNote('Moved Home selection down');
          return;
        }
        if (key === 'ArrowUp') {
          setSelectedGridIndex((i) => (i - 3 + displayedApps.length) % displayedApps.length);
          setLastActionNote('Moved Home selection up');
          return;
        }
        if (key === 'Enter') {
          const chosen = displayedApps[selectedGridIndex];
          setActiveApp(chosen.id);
          setLastActionNote(`Opened symbol [${chosen.symbol} ${chosen.name}]`);
          return;
        }
        if (['1', '2', '3', '4', '5', '6'].includes(key)) {
          const chosen = HOME_APPS[Number(key) - 1];
          if (chosen) {
            setActiveApp(chosen.id);
            setLastActionNote(`Opened symbol [${chosen.symbol} ${chosen.name}]`);
          }
          return;
        }
        if (key.length === 1) {
          setActiveApp('search');
          setSearchDraft((prev) => prev + key);
          setLastActionNote(`Quick Search: "${key}"`);
        }
        return;
      }

      if (key === 'Escape') {
        setActiveApp(null);
        setLastActionNote('Returned to Home Screen');
        return;
      }

      if (activeApp === 'notes') {
        if (key === 'Enter') {
          setNoteDraft((draft) => {
            if (draft.trim()) {
              setSavedNotes((prev) => [draft.trim(), ...prev]);
              setLastActionNote(`Saved note: "${draft.trim()}"`);
            }
            return '';
          });
        } else if (key === 'Backspace') {
          setNoteDraft((d) => d.slice(0, -1));
        } else if (key.length === 1) {
          setNoteDraft((d) => d + key);
        }
      } else if (activeApp === 'calculator') {
        if (key === 'Enter' || key === '=') {
          setCalcExpr((expr) => {
            const res = safeEvalCalc(expr);
            setCalcResult(res);
            setLastActionNote(`Matched symbol [=] -> ${res}`);
            return expr;
          });
        } else if (key === 'Backspace') {
          setCalcExpr((e) => e.slice(0, -1));
        } else if (key === 'c' || key === 'C') {
          setCalcExpr('');
          setCalcResult('0');
        } else if (/^[0-9+\-*/.()]$/.test(key)) {
          setCalcExpr((e) => e + key);
          setLastActionNote(`Matched symbol [${key === '*' ? '×' : key}]`);
        }
      } else if (activeApp === 'search') {
        if (key === 'Enter') {
          setSearchDraft((q) => {
            if (q.trim()) {
              setSearchHistory((prev) => [q.trim(), ...prev.slice(0, 4)]);
              setLastActionNote(`Executed search: "${q.trim()}"`);
            }
            return '';
          });
        } else if (key === 'Backspace') {
          setSearchDraft((q) => q.slice(0, -1));
        } else if (key.length === 1) {
          setSearchDraft((q) => q + key);
        }
      } else if (activeApp === 'smarthome') {
        if (['1', '2', '3', '4'].includes(key)) {
          setDevices((prev) =>
            prev.map((d) => {
              if (d.id === key) {
                const nextState = !d.on;
                setLastActionNote(
                  `Matched symbol [${d.symbol} ${d.name}] -> ${nextState ? 'ON' : 'OFF'}`
                );
                return { ...d, on: nextState };
              }
              return d;
            })
          );
        }
      } else if (activeApp === 'terminal') {
        if (key === 'Enter') {
          setTermDraft((cmd) => {
            const trimmed = cmd.trim();
            if (trimmed === 'clear') {
              setTermLines(['macrodeck@home:~$']);
            } else if (trimmed === 'home') {
              setActiveApp(null);
              setLastActionNote('Returned to Home Screen');
            } else if (trimmed) {
              setTermLines((prev) => [
                ...prev.slice(-5),
                `$ ${trimmed}`,
                `> executed "${trimmed}"`,
              ]);
              setLastActionNote(`Terminal ran: ${trimmed}`);
            }
            return '';
          });
        } else if (key === 'Backspace') {
          setTermDraft((c) => c.slice(0, -1));
        } else if (key.length === 1) {
          setTermDraft((c) => c + key);
        }
      } else if (activeApp === 'media') {
        if (key === ' ') {
          setMediaPlaying((p) => {
            setLastActionNote(!p ? 'Matched symbol [▶] Playing' : 'Matched symbol [⏸] Paused');
            return !p;
          });
        } else if (key === 'ArrowRight') {
          setMediaTrackIdx((i) => (i + 1) % tracks.length);
          setLastActionNote('Matched symbol [⏭] Next track');
        } else if (key === 'ArrowLeft') {
          setMediaTrackIdx((i) => (i - 1 + tracks.length) % tracks.length);
          setLastActionNote('Matched symbol [⏮] Previous track');
        } else if (key === 'ArrowUp') {
          setMediaVolume((v) => Math.min(100, v + 10));
        } else if (key === 'ArrowDown') {
          setMediaVolume((v) => Math.max(0, v - 10));
        }
      }
    };

    useImperativeHandle(ref, () => ({
      switchToHome: () => {
        setActiveApp(null);
        setLastActionNote('Switched to Home Screen');
        flashKey('Home', '⌂');
      },
      applyStep: (step: MacroStep) => {
        if (step.type === 'home_switch') {
          setActiveApp(null);
          setLastActionNote('Switched to Home Screen');
          flashKey('Home', '⌂');
        } else if (step.type === 'app_tap') {
          const matchedApp = resolveAppBySymbolOrTarget(step);
          if (matchedApp) {
            setActiveApp(matchedApp.id);
            setLastActionNote(
              `Matched symbol [${matchedApp.symbol} ${matchedApp.name}] in ${posture}`
            );
            flashKey(step.code, matchedApp.symbol);
          }
        } else if (step.type === 'symbol_tap') {
          const sym = step.symbol || step.label;
          executeKeyOnScreen(step.key, step.code, sym);
        } else {
          executeKeyOnScreen(step.key, step.code, step.symbol);
        }
      },
      resetApps: () => {
        setActiveApp(null);
        setNoteDraft('');
        setCalcExpr('');
        setCalcResult('0');
        setSearchDraft('');
        setTermDraft('');
        setLastActionNote('Reset Home Screen state');
      },
    }));

    useEffect(() => {
      const handleKeyDown = (e: KeyboardEvent) => {
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.isContentEditable)
        ) {
          return;
        }
        if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) {
          return;
        }
        if (
          isRecording ||
          activeApp !== null ||
          ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Home', 'Enter'].includes(e.key)
        ) {
          if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.key)) {
            e.preventDefault();
          }
          executeKeyOnScreen(e.key, e.code);
          if (isRecording) {
            const label = e.key === ' ' ? 'Space' : e.key;
            const sym =
              e.key === 'Enter'
                ? '⏎'
                : e.key === ' '
                  ? '␣'
                  : e.key === 'Escape'
                    ? '⎋'
                    : e.key === 'Home'
                      ? '⌂'
                      : e.key.length === 1
                        ? e.key.toUpperCase()
                        : e.key;
            onCaptureKey(
              e.key,
              e.code,
              label,
              {
                ctrl: e.ctrlKey || undefined,
                alt: e.altKey || undefined,
                shift: e.shiftKey || undefined,
                meta: e.metaKey || undefined,
              },
              sym,
              label
            );
          }
        }
      };

      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    });

    const handleVirtualKey = (key: string, code: string, label: string) => {
      const sym =
        key === 'Enter'
          ? '⏎'
          : key === ' '
            ? '␣'
            : key === 'Escape'
              ? '⎋'
              : key === 'Home'
                ? '⌂'
                : label;
      executeKeyOnScreen(key, code, sym);
      if (isRecording) {
        if (key === 'Home') {
          onCaptureHomeSwitch();
        } else {
          onCaptureKey(key, code, label, undefined, sym, label);
        }
      }
    };

    const handleSymbolButtonTap = (
      key: string,
      code: string,
      label: string,
      symbol: string,
      semanticTarget: string
    ) => {
      executeKeyOnScreen(key, code, symbol);
      if (isRecording) {
        onCaptureSymbolTap(key, code, label, symbol, semanticTarget);
      }
    };

    const handleOpenApp = (app: AppTile, index: number) => {
      setSelectedGridIndex(index);
      setActiveApp(app.id);
      setLastActionNote(`Tapped symbol [${app.symbol} ${app.name}]`);
      if (isRecording) {
        onCaptureAppTap(app.id, app.name, app.symbol, app.name);
      }
    };

    const handleHomeButton = () => {
      setActiveApp(null);
      setLastActionNote('Switched to Home Screen');
      flashKey('Home', '⌂');
      if (isRecording) {
        onCaptureHomeSwitch();
      }
    };

    const now = new Date();
    const timeLabel = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateLabel = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });

    const frameMaxWidthClass =
      posture === 'folded-portrait'
        ? 'max-w-[360px]'
        : posture === 'folded-landscape'
          ? 'max-w-[660px]'
          : posture === 'unfolded-portrait'
            ? 'max-w-[540px]'
            : 'w-full';

    const gridColumnsClass =
      posture === 'folded-portrait'
        ? 'grid-cols-3'
        : posture === 'folded-landscape'
          ? 'grid-cols-6'
          : posture === 'unfolded-portrait'
            ? 'grid-cols-3'
            : 'grid-cols-6';

    const renderOpenAppContent = () => {
      if (activeApp === 'notes') {
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-sm font-semibold text-slate-900">Quick Notes</span>
              <span className="text-xs text-slate-500">Type text + ⏎ Save</span>
            </div>
            <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3 min-h-[56px] font-mono text-sm text-slate-900">
              {noteDraft ? (
                <span>{noteDraft}</span>
              ) : (
                <span className="text-slate-400">Start typing on keyboard or HUD...</span>
              )}
              <span className="inline-block w-1.5 h-4 bg-amber-600 align-middle ml-0.5" />
            </div>
            <div className="space-y-1.5 max-h-[130px] overflow-y-auto">
              {savedNotes.map((n, idx) => (
                <div
                  key={`${n}-${idx}`}
                  className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 flex items-center justify-between"
                >
                  <span className="truncate">{n}</span>
                  <span className="text-slate-400 font-mono shrink-0 ml-2">#{idx + 1}</span>
                </div>
              ))}
            </div>
          </div>
        );
      }

      if (activeApp === 'calculator') {
        const calcRows = isLandscape
          ? ['7', '8', '9', '/', '*', 'C', '4', '5', '6', '+', '-', '=', '1', '2', '3', '0', '.']
          : ['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'];

        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-sm font-semibold text-slate-900">Calculator</span>
              <span className="text-xs text-slate-500">
                Symbol-matched buttons ({isLandscape ? 'Landscape layout' : 'Portrait layout'})
              </span>
            </div>
            <div className="bg-slate-900 text-white rounded-lg p-4 text-right font-mono">
              <div className="text-xs text-slate-400 min-h-[18px]">{calcExpr || '0'}</div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums mt-1">
                {calcResult}
              </div>
            </div>
            <div className={`grid gap-1.5 ${isLandscape ? 'grid-cols-6' : 'grid-cols-4'}`}>
              {calcRows.map((btn) => {
                const displaySym = btn === '*' ? '×' : btn;
                const isSymHighlighted = highlightedSymbol === displaySym;
                return (
                  <button
                    key={btn}
                    type="button"
                    data-symbol={displaySym}
                    onClick={() =>
                      handleSymbolButtonTap(
                        btn === '=' ? 'Enter' : btn,
                        btn === '=' ? 'Enter' : btn === '*' ? 'NumpadMultiply' : `Key${btn}`,
                        displaySym,
                        displaySym,
                        btn === '='
                          ? 'Equals (=)'
                          : btn === '*'
                            ? 'Multiply (×)'
                            : `Button ${displaySym}`
                      )
                    }
                    className={`py-2 rounded-md text-xs font-mono font-medium border transition-colors ${
                      isSymHighlighted
                        ? 'bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-200'
                        : btn === '='
                          ? 'bg-blue-600 text-white border-blue-700 hover:bg-blue-700'
                          : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {displaySym}
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      if (activeApp === 'search') {
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-sm font-semibold text-slate-900">Quick Search</span>
              <span className="text-xs text-slate-500">Type query + ⏎ Enter</span>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-lg px-3 py-2.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="font-mono text-sm text-slate-900 flex-1 min-h-[20px]">
                {searchDraft || <span className="text-slate-400">Type prompt or search query...</span>}
              </span>
            </div>
            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Recent Prompts</div>
              {searchHistory.map((item, idx) => (
                <div
                  key={`${item}-${idx}`}
                  className="text-xs font-mono text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-1.5"
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        );
      }

      if (activeApp === 'smarthome') {
        return (
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-sm font-semibold text-slate-900">Smart Controls</span>
              <span className="text-xs text-slate-500">Matched by device symbol &amp; name</span>
            </div>
            <div className={`grid gap-2.5 ${isLandscape ? 'grid-cols-4' : 'grid-cols-2'}`}>
              {devices.map((dev) => {
                const isSymHighlighted = highlightedSymbol === dev.symbol;
                return (
                  <button
                    key={dev.id}
                    type="button"
                    data-symbol={dev.symbol}
                    onClick={() =>
                      handleSymbolButtonTap(
                        dev.id,
                        `Digit${dev.id}`,
                        dev.name,
                        dev.symbol,
                        dev.name
                      )
                    }
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      isSymHighlighted
                        ? 'ring-2 ring-emerald-400 border-emerald-600'
                        : ''
                    } ${
                      dev.on
                        ? 'bg-blue-600 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-800 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-mono">{dev.symbol}</span>
                      <span className="text-xs font-semibold">{dev.on ? 'ON' : 'OFF'}</span>
                    </div>
                    <div className="text-sm font-medium mt-1">{dev.name}</div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      }

      if (activeApp === 'terminal') {
        return (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="text-sm font-semibold text-slate-900">Terminal</span>
              <span className="text-xs text-slate-500">Type command + ⏎ Enter</span>
            </div>
            <div className="bg-slate-950 text-slate-100 rounded-lg p-3 font-mono text-xs space-y-1 min-h-[150px]">
              {termLines.map((line, idx) => (
                <div key={idx} className="text-slate-300">
                  {line}
                </div>
              ))}
              <div className="text-emerald-400">
                $ {termDraft}
                <span className="inline-block w-1.5 h-3.5 bg-emerald-400 align-middle ml-0.5" />
              </div>
            </div>
          </div>
        );
      }

      return (
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-sm font-semibold text-slate-900">Media Deck</span>
            <span className="text-xs text-slate-500">Symbol-matched transport controls</span>
          </div>
          <div className="bg-slate-900 text-white rounded-lg p-4 space-y-3">
            <div className="text-xs text-slate-400">Now Playing</div>
            <div className="text-sm font-semibold">{tracks[mediaTrackIdx]}</div>
            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-symbol="⏮"
                  onClick={() =>
                    handleSymbolButtonTap('ArrowLeft', 'ArrowLeft', 'Previous', '⏮', 'Previous track')
                  }
                  className="p-2 rounded-md bg-slate-800 hover:bg-slate-700"
                  aria-label="Previous track"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  data-symbol={mediaPlaying ? '⏸' : '▶'}
                  onClick={() =>
                    handleSymbolButtonTap(
                      ' ',
                      'Space',
                      mediaPlaying ? 'Pause' : 'Play',
                      mediaPlaying ? '⏸' : '▶',
                      'Play or Pause'
                    )
                  }
                  className="p-2.5 rounded-md bg-blue-600 hover:bg-blue-500"
                  aria-label={mediaPlaying ? 'Pause' : 'Play'}
                >
                  {mediaPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  data-symbol="⏭"
                  onClick={() =>
                    handleSymbolButtonTap('ArrowRight', 'ArrowRight', 'Next', '⏭', 'Next track')
                  }
                  className="p-2 rounded-md bg-slate-800 hover:bg-slate-700"
                  aria-label="Next track"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono text-slate-300 tabular-nums">
                <Volume2 className="w-4 h-4" />
                <span>{mediaVolume}%</span>
              </div>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div className="space-y-4">
        {/* Stage Toolbar: Home Switch + Foldable/Orientation Posture Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleHomeButton}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Home className="w-3.5 h-3.5" />
              Switch to Home Screen
            </button>
            <span className="text-xs text-slate-500">{lastActionNote}</span>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onPostureChange('folded-portrait')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                posture === 'folded-portrait'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              Folded Portrait
            </button>
            <button
              type="button"
              onClick={() => onPostureChange('folded-landscape')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                posture === 'folded-landscape'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              Folded Landscape
            </button>
            <button
              type="button"
              onClick={() => onPostureChange('unfolded-portrait')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                posture === 'unfolded-portrait'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Tablet className="w-3.5 h-3.5" />
              Unfolded Portrait
            </button>
            <button
              type="button"
              onClick={() => onPostureChange('unfolded-landscape')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                posture === 'unfolded-landscape'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" />
              Unfolded Landscape
            </button>
          </div>
        </div>

        {/* Interactive Home Screen Frame */}
        <div className={`mx-auto transition-all duration-200 ${frameMaxWidthClass}`}>
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            {/* Launcher Top Status Header */}
            <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                <span className="font-semibold">{timeLabel}</span>
                <span className="text-slate-400">{dateLabel}</span>
              </div>
              <div className="text-xs font-medium text-slate-300 truncate">
                {activeApp
                  ? `${HOME_APPS.find((a) => a.id === activeApp)?.name}`
                  : isUnfolded
                    ? isLandscape
                      ? 'Unfolded · Landscape (Symbol Match Active)'
                      : 'Unfolded · Portrait (Symbol Match Active)'
                    : isLandscape
                      ? 'Folded · Landscape (Symbol Match Active)'
                      : 'Folded · Portrait (Symbol Match Active)'}
              </div>
            </div>

            {/* Wallpaper & Adaptive Grid (with center hinge divider when unfolded) */}
            <div
              className={`relative p-5 flex flex-col justify-between ${
                isLandscape ? 'min-h-[250px]' : 'min-h-[340px]'
              }`}
              style={{
                background: 'linear-gradient(155deg, #f8fafc 0%, #eff6ff 55%, #f1f5f9 100%)',
              }}
            >
              {isUnfolded && activeApp === null && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-4 left-1/2 w-px bg-slate-300/60"
                />
              )}

              {activeApp === null ? (
                <div className="space-y-4 my-auto relative">
                  {/* Launcher Search Bar Widget */}
                  <button
                    type="button"
                    data-symbol="⌕"
                    onClick={() => handleOpenApp(HOME_APPS[2], 0)}
                    className={`w-full bg-white border rounded-xl px-4 py-3 flex items-center justify-between text-left transition-colors ${
                      highlightedSymbol === '⌕'
                        ? 'border-emerald-500 ring-2 ring-emerald-200'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-sm text-slate-500">
                      <Search className="w-4 h-4 text-blue-600" />
                      <span>Tap or start typing to search...</span>
                    </div>
                    <span className="text-xs font-mono text-slate-400">⌕ Hey Google</span>
                  </button>

                  {/* Adaptive App Grid (reorders in landscape to prove symbol recognition beats XY) */}
                  <div className={`grid gap-3 ${gridColumnsClass}`}>
                    {displayedApps.map((app, index) => {
                      const isFocused = selectedGridIndex === index;
                      const isSymActive = highlightedSymbol === app.symbol;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          data-symbol={app.symbol}
                          onClick={() => handleOpenApp(app, index)}
                          className={`group relative flex flex-col items-center text-center p-3 rounded-xl bg-white border transition-all duration-150 ${
                            isSymActive
                              ? 'border-emerald-500 ring-2 ring-emerald-200'
                              : isFocused
                                ? 'border-blue-500 ring-2 ring-blue-100'
                                : 'border-slate-200 hover:border-slate-300'
                          }`}
                        >
                          <span className="absolute top-1.5 right-2 text-[10px] font-mono text-slate-400">
                            {app.symbol}
                          </span>
                          <div
                            className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-2 transition-transform group-hover:scale-105 ${app.accentBg} ${app.accentText}`}
                          >
                            {app.icon}
                          </div>
                          <span className="text-xs font-semibold text-slate-900 leading-tight">
                            {app.name}
                          </span>
                          <span className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                            {app.subtitle}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 rounded-xl p-4 my-auto relative">
                  {renderOpenAppContent()}
                </div>
              )}
            </div>

            {/* System Navigation Bar (Back / Home / Recents) */}
            <div className="bg-slate-50 border-t border-slate-200 px-6 py-2.5 flex items-center justify-around">
              <button
                type="button"
                data-symbol="⎋"
                onClick={() => handleVirtualKey('Escape', 'Escape', 'Escape')}
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                title="Back (Escape)"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                data-symbol="⌂"
                onClick={handleHomeButton}
                className="px-4 py-1.5 rounded-lg text-slate-800 hover:bg-slate-200/70 transition-colors inline-flex items-center gap-1.5 text-xs font-medium"
                title="Switch to Home Screen (Home)"
              >
                <Circle className="w-3.5 h-3.5" />
                Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveApp(null);
                  setSelectedGridIndex(0);
                }}
                className="p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
                title="Reset Grid Focus"
              >
                <Square className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Live Keyboard Visualizer & Touch Input */}
        <KeyboardHud
          activeKeyCode={activeKeyCode}
          onVirtualKeyPress={handleVirtualKey}
          isRecording={isRecording}
          isReplaying={isReplaying}
        />
      </div>
    );
  }
);

HomeScreenStage.displayName = 'HomeScreenStage';
