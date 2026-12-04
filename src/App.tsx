import React, { useEffect, useRef, useState } from 'react';
import { Check, CircleDot, Pencil, Play, Plus, Search, Square, Trash2, X } from 'lucide-react';
import { DeviceExportPanel } from './components/DeviceExportPanel';
import { HomeScreenHandle, HomeScreenStage } from './components/HomeScreenStage';
import { MacroTimeline } from './components/MacroTimeline';
import { VoiceTriggerPanel } from './components/VoiceTriggerPanel';
import {
  DevicePosture,
  HomeAppId,
  KeyModifiers,
  Macro,
  MacroStep,
  WorkspaceView,
} from './types/macro';
import {
  formatDuration,
  getMacroDurationMs,
  loadMacros,
  saveMacros,
} from './utils/macroStorage';

export default function App() {
  const [macros, setMacros] = useState<Macro[]>(() => loadMacros());
  const [selectedMacroId, setSelectedMacroId] = useState<string>(() => loadMacros()[0]?.id ?? '');
  const [activeView, setActiveView] = useState<WorkspaceView>('homescreen');
  const [posture, setPosture] = useState<DevicePosture>('unfolded-portrait');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingMacroId, setEditingMacroId] = useState<string | null>(null);
  const [editNameDraft, setEditNameDraft] = useState('');
  const [editPromptDraft, setEditPromptDraft] = useState('');

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordedSteps, setRecordedSteps] = useState<MacroStep[]>([]);
  const lastCaptureTimeRef = useRef<number | null>(null);

  // Replay state
  const [isReplaying, setIsReplaying] = useState(false);
  const [activeReplayStepIndex, setActiveReplayStepIndex] = useState<number | null>(null);
  const [replayBannerText, setReplayBannerText] = useState<string>('');
  const replayTimersRef = useRef<number[]>([]);

  const homeRef = useRef<HomeScreenHandle | null>(null);

  const selectedMacro = macros.find((m) => m.id === selectedMacroId) ?? macros[0];

  useEffect(() => {
    saveMacros(macros);
  }, [macros]);

  useEffect(() => {
    return () => {
      replayTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearReplayTimers = () => {
    replayTimersRef.current.forEach((id) => window.clearTimeout(id));
    replayTimersRef.current = [];
  };

  const stopReplay = () => {
    clearReplayTimers();
    setIsReplaying(false);
    setActiveReplayStepIndex(null);
    setReplayBannerText('');
  };

  const updateMacro = (updated: Macro) => {
    setMacros((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
  };

  const handleCreateMacro = () => {
    if (isRecording || isReplaying) return;
    const count = macros.length + 1;
    const newMacro: Macro = {
      id: `macro_${Date.now()}`,
      name: `Custom Macro ${count}`,
      voicePrompt: `custom macro ${count}`,
      switchHomeFirst: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      runCount: 0,
      steps: [],
    };
    setMacros((prev) => [newMacro, ...prev]);
    setSelectedMacroId(newMacro.id);
    setActiveView('homescreen');
  };

  const handleDeleteMacro = (id: string) => {
    if (macros.length <= 1) return;
    const next = macros.filter((m) => m.id !== id);
    setMacros(next);
    if (selectedMacroId === id && next[0]) {
      setSelectedMacroId(next[0].id);
    }
  };

  const beginInlineEdit = (macro: Macro) => {
    setEditingMacroId(macro.id);
    setEditNameDraft(macro.name);
    setEditPromptDraft(macro.voicePrompt);
  };

  const saveInlineEdit = (macro: Macro) => {
    const nextName = editNameDraft.trim() || macro.name;
    const nextPrompt = editPromptDraft.trim() || macro.voicePrompt;
    updateMacro({
      ...macro,
      name: nextName,
      voicePrompt: nextPrompt,
      updatedAt: new Date().toISOString(),
    });
    setEditingMacroId(null);
  };

  const startRecording = () => {
    if (!selectedMacro) return;
    stopReplay();
    setActiveView('homescreen');
    setRecordedSteps([]);
    lastCaptureTimeRef.current = performance.now();
    setIsRecording(true);

    // Switch to Home Screen first when starting recording
    window.setTimeout(() => {
      if (selectedMacro.switchHomeFirst) {
        homeRef.current?.switchToHome();
      }
    }, 40);
  };

  const stopRecording = () => {
    if (!selectedMacro) return;
    setIsRecording(false);
    lastCaptureTimeRef.current = null;
    if (recordedSteps.length > 0) {
      updateMacro({
        ...selectedMacro,
        steps: recordedSteps,
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const computeDelayMs = (): number => {
    const now = performance.now();
    const prev = lastCaptureTimeRef.current ?? now;
    lastCaptureTimeRef.current = now;
    return Math.max(40, Math.min(4000, Math.round(now - prev)));
  };

  const handleCaptureKey = (
    key: string,
    code: string,
    label: string,
    modifiers?: KeyModifiers,
    symbol?: string,
    semanticTarget?: string
  ) => {
    if (!isRecording) return;
    const step: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'key',
      key,
      code,
      label,
      symbol: symbol || label,
      semanticTarget: semanticTarget || label,
      matchStrategy: key === 'Enter' || key === 'Escape' ? 'symbol' : 'keycode',
      modifiers,
      delayMs: computeDelayMs(),
    };
    setRecordedSteps((prev) => [...prev, step]);
  };

  const handleCaptureAppTap = (
    appId: HomeAppId,
    label: string,
    symbol: string,
    semanticTarget: string
  ) => {
    if (!isRecording) return;
    const step: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'app_tap',
      key: appId,
      code: `App_${appId}`,
      label,
      symbol,
      semanticTarget,
      matchStrategy: 'symbol',
      targetAppId: appId,
      delayMs: computeDelayMs(),
    };
    setRecordedSteps((prev) => [...prev, step]);
  };

  const handleCaptureSymbolTap = (
    key: string,
    code: string,
    label: string,
    symbol: string,
    semanticTarget: string
  ) => {
    if (!isRecording) return;
    const step: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'symbol_tap',
      key,
      code,
      label,
      symbol,
      semanticTarget,
      matchStrategy: 'symbol',
      delayMs: computeDelayMs(),
    };
    setRecordedSteps((prev) => [...prev, step]);
  };

  const handleCaptureHomeSwitch = () => {
    if (!isRecording) return;
    const step: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'home_switch',
      key: 'Home',
      code: 'Home',
      label: 'Switch to Home Screen',
      symbol: '⌂',
      semanticTarget: 'Home',
      matchStrategy: 'symbol',
      delayMs: computeDelayMs(),
    };
    setRecordedSteps((prev) => [...prev, step]);
  };

  const replayMacro = (macroToRun: Macro, spokenPhrase?: string) => {
    if (isRecording || macroToRun.steps.length === 0) return;
    clearReplayTimers();

    setSelectedMacroId(macroToRun.id);
    setActiveView('homescreen');
    setIsReplaying(true);
    setActiveReplayStepIndex(null);

    const prefix = spokenPhrase
      ? `Voice matched "${macroToRun.name}"`
      : `Replaying "${macroToRun.name}"`;
    setReplayBannerText(`${prefix} — switching to Home Screen`);

    // Increment run count
    setMacros((prev) =>
      prev.map((m) => (m.id === macroToRun.id ? { ...m, runCount: m.runCount + 1 } : m))
    );

    let elapsed = 120;

    if (macroToRun.switchHomeFirst) {
      const homeTimer = window.setTimeout(() => {
        homeRef.current?.switchToHome();
      }, elapsed);
      replayTimersRef.current.push(homeTimer);
      elapsed += 280;
    }

    macroToRun.steps.forEach((step, idx) => {
      elapsed += step.delayMs;
      const timerId = window.setTimeout(() => {
        setActiveReplayStepIndex(idx);
        setReplayBannerText(
          `${prefix} — Step ${idx + 1}/${macroToRun.steps.length}: [${step.symbol || step.label}] ${step.semanticTarget || step.label}`
        );
        homeRef.current?.applyStep(step);
      }, elapsed);
      replayTimersRef.current.push(timerId);
    });

    const endTimer = window.setTimeout(() => {
      setIsReplaying(false);
      setActiveReplayStepIndex(null);
      setReplayBannerText('');
    }, elapsed + 450);
    replayTimersRef.current.push(endTimer);
  };

  const filteredMacros = macros.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) || m.voicePrompt.toLowerCase().includes(q)
    );
  });

  if (!selectedMacro) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-8 sticky top-0 z-30">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveView('homescreen');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          MacroDeck
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveView('homescreen')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 ${
              activeView === 'homescreen' ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600' : ''
            }`}
          >
            Home Screen
          </button>
          <button
            type="button"
            onClick={() => setActiveView('timeline')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 ${
              activeView === 'timeline' ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600' : ''
            }`}
          >
            Macro Sequence
          </button>
          <button
            type="button"
            onClick={() => setActiveView('export')}
            className={`transition-colors whitespace-nowrap shrink-0 hover:text-slate-900 ${
              activeView === 'export' ? 'text-slate-900 underline underline-offset-8 decoration-2 decoration-blue-600' : ''
            }`}
          >
            Device Export
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="shrink-0">
          {isRecording ? (
            <button
              type="button"
              onClick={stopRecording}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop &amp; Save ({recordedSteps.length})
            </button>
          ) : (
            <button
              type="button"
              disabled={isReplaying}
              onClick={startRecording}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              <CircleDot className="w-3.5 h-3.5 text-red-400" />
              Record Macro
            </button>
          )}
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-6 items-start">
        {/* Left Sidebar: Macro Library */}
        <aside className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-sm font-semibold text-slate-900">Saved Macros</h1>
            <button
              type="button"
              disabled={isRecording || isReplaying}
              onClick={handleCreateMacro}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              New Macro
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter macros or prompts..."
              aria-label="Filter saved macros"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>

          <div className="space-y-1.5">
            {filteredMacros.map((macro) => {
              const isSelected = macro.id === selectedMacro.id;
              const isEditingThis = editingMacroId === macro.id;
              const duration = formatDuration(getMacroDurationMs(macro));
              return (
                <div
                  key={macro.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-200'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {isEditingThis ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveInlineEdit(macro);
                      }}
                      className="space-y-2"
                    >
                      <input
                        type="text"
                        value={editNameDraft}
                        onChange={(e) => setEditNameDraft(e.target.value)}
                        aria-label="Edit macro name"
                        placeholder="Macro name"
                        className="w-full px-2.5 py-1 text-xs font-semibold bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <input
                        type="text"
                        value={editPromptDraft}
                        onChange={(e) => setEditPromptDraft(e.target.value)}
                        aria-label="Edit prompt name"
                        placeholder="Prompt phrase"
                        className="w-full px-2.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded-md text-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingMacroId(null)}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-600 hover:bg-slate-200/70"
                        >
                          <X className="w-3 h-3" />
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700"
                        >
                          <Check className="w-3 h-3" />
                          Save
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!isRecording && !isReplaying) {
                              setSelectedMacroId(macro.id);
                            }
                          }}
                          className="text-left flex-1 min-w-0"
                        >
                          <div className="text-sm font-semibold text-slate-900 truncate">
                            {macro.name}
                          </div>
                          <div className="text-xs font-mono text-blue-700 truncate mt-0.5">
                            start &lsquo;{macro.voicePrompt}&rsquo;
                          </div>
                        </button>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={isRecording || isReplaying}
                            onClick={() => beginInlineEdit(macro)}
                            title={`Edit ${macro.name} prompt`}
                            aria-label={`Edit ${macro.name} prompt`}
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-35 transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isRecording || isReplaying || macro.steps.length === 0}
                            onClick={() => replayMacro(macro)}
                            title={`Replay ${macro.name}`}
                            aria-label={`Replay ${macro.name}`}
                            className="p-1.5 rounded-md text-slate-600 hover:text-blue-700 hover:bg-blue-100/70 disabled:opacity-35 transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          {macros.length > 1 && (
                            <button
                              type="button"
                              disabled={isRecording || isReplaying}
                              onClick={() => handleDeleteMacro(macro.id)}
                              title={`Delete ${macro.name}`}
                              aria-label={`Delete ${macro.name}`}
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-35 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Zero-pill metadata */}
                      <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 tabular-nums">
                        <span>{macro.steps.length} steps</span>
                        <span aria-hidden="true">·</span>
                        <span>{duration}</span>
                        <span aria-hidden="true">·</span>
                        <span>{macro.switchHomeFirst ? 'Home first' : 'In-place'}</span>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Primary Viewport */}
        <main className="space-y-4 min-w-0">
          {/* Voice Wake-Phrase Listener */}
          <VoiceTriggerPanel
            macros={macros}
            selectedMacro={selectedMacro}
            isReplaying={isReplaying}
            onTriggerMacro={(macro, phrase) => replayMacro(macro, phrase)}
            onUpdateMacro={updateMacro}
          />

          {/* Live Recording Banner */}
          {isRecording && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-red-800">
                  Recording onto &ldquo;{selectedMacro.name}&rdquo; ({recordedSteps.length} steps captured)
                </div>
                <div className="text-xs text-red-700">
                  Tap app icons, symbols, or type keys on your keyboard. Symbols are matched independently of fold or rotation.
                </div>
              </div>
              <button
                type="button"
                onClick={stopRecording}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap shrink-0"
              >
                Stop &amp; Save
              </button>
            </div>
          )}

          {/* Live Replay Banner */}
          {isReplaying && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-emerald-900 font-mono">
                {replayBannerText}
              </div>
              <button
                type="button"
                onClick={stopReplay}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
              >
                Stop Replay
              </button>
            </div>
          )}

          {/* Mobile View Tabs (visible below md where top nav hides) */}
          <div className="flex md:hidden items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveView('homescreen')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                activeView === 'homescreen' ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              Home Screen
            </button>
            <button
              type="button"
              onClick={() => setActiveView('timeline')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                activeView === 'timeline' ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              Sequence
            </button>
            <button
              type="button"
              onClick={() => setActiveView('export')}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md ${
                activeView === 'export' ? 'bg-white text-slate-900' : 'text-slate-600'
              }`}
            >
              Export
            </button>
          </div>

          {/* Active Stage */}
          {activeView === 'homescreen' && (
            <HomeScreenStage
              ref={homeRef}
              posture={posture}
              onPostureChange={setPosture}
              isRecording={isRecording}
              isReplaying={isReplaying}
              onCaptureKey={handleCaptureKey}
              onCaptureAppTap={handleCaptureAppTap}
              onCaptureSymbolTap={handleCaptureSymbolTap}
              onCaptureHomeSwitch={handleCaptureHomeSwitch}
            />
          )}

          {activeView === 'timeline' && (
            <MacroTimeline
              macro={selectedMacro}
              activeReplayStepIndex={activeReplayStepIndex}
              isRecording={isRecording}
              isReplaying={isReplaying}
              onUpdateMacro={updateMacro}
              onReplayMacro={(m) => replayMacro(m)}
            />
          )}

          {activeView === 'export' && <DeviceExportPanel macro={selectedMacro} />}
        </main>
      </div>
    </div>
  );
}
