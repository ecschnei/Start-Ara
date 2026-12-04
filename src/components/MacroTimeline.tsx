import React, { useState } from 'react';
import { Home, Play, Plus, Trash2 } from 'lucide-react';
import { Macro, MacroStep } from '../types/macro';
import { formatDuration, getMacroDurationMs } from '../utils/macroStorage';

interface MacroTimelineProps {
  macro: Macro;
  activeReplayStepIndex: number | null;
  isRecording: boolean;
  isReplaying: boolean;
  onUpdateMacro: (updated: Macro) => void;
  onReplayMacro: (macro: Macro) => void;
}

export const MacroTimeline: React.FC<MacroTimelineProps> = ({
  macro,
  activeReplayStepIndex,
  isRecording,
  isReplaying,
  onUpdateMacro,
  onReplayMacro,
}) => {
  const [newKeyInput, setNewKeyInput] = useState('Enter');
  const [newDelayInput, setNewDelayInput] = useState(200);

  const totalMs = getMacroDurationMs(macro);

  const handleDelayChange = (stepId: string, delayMs: number) => {
    const clamped = Math.max(20, Math.min(10000, Number.isFinite(delayMs) ? delayMs : 150));
    onUpdateMacro({
      ...macro,
      updatedAt: new Date().toISOString(),
      steps: macro.steps.map((s) => (s.id === stepId ? { ...s, delayMs: clamped } : s)),
    });
  };

  const handleDeleteStep = (stepId: string) => {
    onUpdateMacro({
      ...macro,
      updatedAt: new Date().toISOString(),
      steps: macro.steps.filter((s) => s.id !== stepId),
    });
  };

  const handleAddManualKey = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = newKeyInput.trim() || 'Enter';
    const isSingle = raw.length === 1;
    const sym =
      raw === 'Enter' ? '⏎' : raw === 'Space' ? '␣' : raw === 'Escape' ? '⎋' : raw.toUpperCase();
    const step: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: raw === 'Home' ? 'home_switch' : 'key',
      key: raw === 'Space' ? ' ' : raw,
      code: raw === 'Space' ? 'Space' : isSingle ? `Key${raw.toUpperCase()}` : raw,
      label: raw === 'Home' ? 'Switch to Home Screen' : raw,
      symbol: sym,
      semanticTarget: raw,
      matchStrategy: raw === 'Enter' || raw === 'Escape' ? 'symbol' : 'keycode',
      delayMs: Math.max(20, newDelayInput),
    };
    onUpdateMacro({
      ...macro,
      updatedAt: new Date().toISOString(),
      steps: [...macro.steps, step],
    });
  };

  const handleAddHomeSwitch = () => {
    const step: MacroStep = {
      id: `step_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: 'home_switch',
      key: 'Home',
      code: 'Home',
      label: 'Switch to Home Screen',
      symbol: '⌂',
      semanticTarget: 'Home',
      matchStrategy: 'symbol',
      delayMs: 250,
    };
    onUpdateMacro({
      ...macro,
      updatedAt: new Date().toISOString(),
      steps: [...macro.steps, step],
    });
  };

  return (
    <div className="space-y-4">
      {/* Macro Settings Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold text-slate-900">
              Macro Configuration &amp; Symbol Sequence
            </h2>
            <div className="flex items-center gap-2 text-xs text-slate-500 tabular-nums">
              <span>{macro.steps.length} recorded steps</span>
              <span aria-hidden="true">·</span>
              <span>{formatDuration(totalMs)} total duration</span>
              <span aria-hidden="true">·</span>
              <span>{macro.runCount} runs</span>
            </div>
          </div>

          <button
            type="button"
            disabled={isRecording || isReplaying || macro.steps.length === 0}
            onClick={() => onReplayMacro(macro)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5" />
            {isReplaying ? 'Replaying on Home Screen...' : 'Replay on Home Screen'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          <div>
            <label
              htmlFor="macro-name-input"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Macro Name
            </label>
            <input
              id="macro-name-input"
              type="text"
              value={macro.name}
              onChange={(e) =>
                onUpdateMacro({
                  ...macro,
                  name: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="macro-prompt-input"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Voice Prompt (&ldquo;Hey Google, start &hellip;&rdquo;)
            </label>
            <input
              id="macro-prompt-input"
              type="text"
              value={macro.voicePrompt}
              onChange={(e) =>
                onUpdateMacro({
                  ...macro,
                  voicePrompt: e.target.value,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="insert prompt"
              className="w-full px-3 py-2 text-sm font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={macro.switchHomeFirst}
              onChange={(e) =>
                onUpdateMacro({
                  ...macro,
                  switchHomeFirst: e.target.checked,
                  updatedAt: new Date().toISOString(),
                })
              }
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Automatically switch to Home Screen before recording &amp; replaying
          </label>

          {macro.steps.length > 0 && (
            <button
              type="button"
              disabled={isRecording || isReplaying}
              onClick={() =>
                onUpdateMacro({
                  ...macro,
                  steps: [],
                  updatedAt: new Date().toISOString(),
                })
              }
              className="text-xs font-medium text-red-600 hover:text-red-700 disabled:opacity-40"
            >
              Clear All Steps
            </button>
          )}
        </div>
      </div>

      {/* Step Sequence Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Recorded Symbols &amp; Key Presses
          </h3>

          <form onSubmit={handleAddManualKey} className="flex items-center gap-2">
            <select
              value={newKeyInput}
              onChange={(e) => setNewKeyInput(e.target.value)}
              aria-label="Insert key press"
              className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
            >
              <option value="Enter">Enter</option>
              <option value="Tab">Tab</option>
              <option value="Space">Space</option>
              <option value="Escape">Escape</option>
              <option value="ArrowRight">ArrowRight</option>
              <option value="ArrowLeft">ArrowLeft</option>
              <option value="ArrowUp">ArrowUp</option>
              <option value="ArrowDown">ArrowDown</option>
              <option value="1">Digit 1</option>
              <option value="2">Digit 2</option>
              <option value="a">Key A</option>
            </select>
            <input
              type="number"
              min={20}
              max={5000}
              step={20}
              value={newDelayInput}
              onChange={(e) => setNewDelayInput(Number(e.target.value))}
              aria-label="Delay in milliseconds"
              className="w-20 px-2.5 py-1.5 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-800 tabular-nums"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Key
            </button>
            <button
              type="button"
              onClick={handleAddHomeSwitch}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <Home className="w-3.5 h-3.5" />
              Add Home
            </button>
          </form>
        </div>

        {macro.steps.length === 0 ? (
          <div className="px-6 py-12 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700">No key presses or symbols recorded yet</p>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Click &ldquo;Record Macro&rdquo; in the top bar to switch to your Home Screen and capture button symbols and key presses that work in any fold state or rotation.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-4 w-12">#</th>
                  <th className="py-2.5 px-4">Symbol</th>
                  <th className="py-2.5 px-4">Target / Key</th>
                  <th className="py-2.5 px-4">Match Mode</th>
                  <th className="py-2.5 px-4 text-right w-32">Delay (ms)</th>
                  <th className="py-2.5 px-4 text-right w-16">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {macro.steps.map((step, idx) => {
                  const isActive = activeReplayStepIndex === idx;
                  const strategyLabel =
                    step.matchStrategy === 'symbol' ||
                    step.type === 'app_tap' ||
                    step.type === 'symbol_tap'
                      ? 'Symbol Match (Fold/Rotate Safe)'
                      : 'Keycode';

                  return (
                    <tr
                      key={step.id}
                      className={`transition-colors ${
                        isActive ? 'bg-emerald-50 text-emerald-950' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2.5 px-4 font-mono text-slate-400 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-sm text-slate-900">
                        {step.symbol || step.label}
                      </td>
                      <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                        {step.modifiers?.ctrl ? 'Ctrl+' : ''}
                        {step.modifiers?.alt ? 'Alt+' : ''}
                        {step.modifiers?.shift && step.key.length > 1 ? 'Shift+' : ''}
                        {step.semanticTarget || step.label}
                      </td>
                      <td className="py-2.5 px-4 text-slate-600">{strategyLabel}</td>
                      <td className="py-2.5 px-4 text-right">
                        <input
                          type="number"
                          min={20}
                          max={10000}
                          step={20}
                          value={step.delayMs}
                          onChange={(e) => handleDelayChange(step.id, Number(e.target.value))}
                          aria-label={`Step ${idx + 1} delay`}
                          className="w-20 text-right px-2 py-1 font-mono bg-white border border-slate-200 rounded text-slate-800 tabular-nums"
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleDeleteStep(step.id)}
                          aria-label={`Delete step ${idx + 1}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
