import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { Macro } from '../types/macro';
import {
  generateAndroidAdbScript,
  generateAppleScript,
  generateAssistantSetupSteps,
  generateAutoHotkeyScript,
} from '../utils/scriptExporters';

interface DeviceExportPanelProps {
  macro: Macro;
}

type ExportTarget = 'assistant' | 'adb' | 'ahk' | 'applescript';

export const DeviceExportPanel: React.FC<DeviceExportPanelProps> = ({ macro }) => {
  const [target, setTarget] = useState<ExportTarget>('assistant');
  const [copied, setCopied] = useState(false);

  const scriptMap: Record<Exclude<ExportTarget, 'assistant'>, { filename: string; content: string }> = {
    adb: {
      filename: `${macro.voicePrompt.replace(/\s+/g, '_') || 'macro'}_android.sh`,
      content: generateAndroidAdbScript(macro),
    },
    ahk: {
      filename: `${macro.voicePrompt.replace(/\s+/g, '_') || 'macro'}_windows.ahk`,
      content: generateAutoHotkeyScript(macro),
    },
    applescript: {
      filename: `${macro.voicePrompt.replace(/\s+/g, '_') || 'macro'}_macos.scpt`,
      content: generateAppleScript(macro),
    },
  };

  const assistantSteps = generateAssistantSetupSteps(macro);

  const handleCopy = async () => {
    const textToCopy =
      target === 'assistant' ? assistantSteps.join('\n') : scriptMap[target].content;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  const handleDownload = () => {
    if (target === 'assistant') return;
    const { filename, content } = scriptMap[target];
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="space-y-1">
        <h2 className="text-base font-semibold text-slate-900">
          Layout-Independent Device Export (Foldable &amp; Orientation Safe)
        </h2>
        <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
          Because fixed screen coordinates break when you fold/unfold your phone or rotate into landscape, these exports target button symbols and accessibility labels dynamically instead of pixel X/Y coordinates.
        </p>
      </div>

      {/* Segmented Target Selector */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTarget('assistant')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              target === 'assistant'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Google Assistant + AutoInput
          </button>
          <button
            type="button"
            onClick={() => setTarget('adb')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              target === 'adb'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Android ADB (UI Symbol Lookup)
          </button>
          <button
            type="button"
            onClick={() => setTarget('ahk')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              target === 'ahk'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Windows AutoHotkey
          </button>
          <button
            type="button"
            onClick={() => setTarget('applescript')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              target === 'applescript'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            macOS AppleScript
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          {target !== 'assistant' && (
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download File
            </button>
          )}
        </div>
      </div>

      {target === 'assistant' ? (
        <ol className="space-y-2.5 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700">
          {assistantSteps.map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="font-mono font-semibold text-slate-400 tabular-nums shrink-0">
                0{i + 1}.
              </span>
              <span className="leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      ) : (
        <pre className="bg-slate-950 text-slate-100 rounded-xl p-4 text-xs font-mono overflow-x-auto leading-relaxed">
          <code>{scriptMap[target].content}</code>
        </pre>
      )}
    </div>
  );
};
