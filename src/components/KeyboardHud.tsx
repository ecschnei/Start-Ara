import React from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CornerDownLeft, Delete, Home } from 'lucide-react';

interface KeyboardHudProps {
  activeKeyCode: string | null;
  onVirtualKeyPress: (key: string, code: string, label: string) => void;
  isRecording: boolean;
  isReplaying: boolean;
}

interface KeyDef {
  key: string;
  code: string;
  label: string;
  wide?: boolean;
  icon?: React.ReactNode;
}

const ROW_1: KeyDef[] = [
  { key: '1', code: 'Digit1', label: '1' },
  { key: '2', code: 'Digit2', label: '2' },
  { key: '3', code: 'Digit3', label: '3' },
  { key: '4', code: 'Digit4', label: '4' },
  { key: '5', code: 'Digit5', label: '5' },
  { key: '6', code: 'Digit6', label: '6' },
  { key: '7', code: 'Digit7', label: '7' },
  { key: '8', code: 'Digit8', label: '8' },
  { key: '9', code: 'Digit9', label: '9' },
  { key: '0', code: 'Digit0', label: '0' },
  { key: '*', code: 'NumpadMultiply', label: '*' },
  { key: 'Backspace', code: 'Backspace', label: 'Del', wide: true, icon: <Delete className="w-3.5 h-3.5" /> },
];

const ROW_2: KeyDef[] = [
  { key: 'q', code: 'KeyQ', label: 'Q' },
  { key: 'w', code: 'KeyW', label: 'W' },
  { key: 'e', code: 'KeyE', label: 'E' },
  { key: 'r', code: 'KeyR', label: 'R' },
  { key: 't', code: 'KeyT', label: 'T' },
  { key: 'y', code: 'KeyY', label: 'Y' },
  { key: 'u', code: 'KeyU', label: 'U' },
  { key: 'i', code: 'KeyI', label: 'I' },
  { key: 'o', code: 'KeyO', label: 'O' },
  { key: 'p', code: 'KeyP', label: 'P' },
  { key: '+', code: 'NumpadAdd', label: '+' },
  { key: '-', code: 'Minus', label: '-' },
];

const ROW_3: KeyDef[] = [
  { key: 'Tab', code: 'Tab', label: 'Tab', wide: true },
  { key: 'a', code: 'KeyA', label: 'A' },
  { key: 's', code: 'KeyS', label: 'S' },
  { key: 'd', code: 'KeyD', label: 'D' },
  { key: 'f', code: 'KeyF', label: 'F' },
  { key: 'g', code: 'KeyG', label: 'G' },
  { key: 'h', code: 'KeyH', label: 'H' },
  { key: 'j', code: 'KeyJ', label: 'J' },
  { key: 'k', code: 'KeyK', label: 'K' },
  { key: 'l', code: 'KeyL', label: 'L' },
  { key: 'Enter', code: 'Enter', label: 'Enter', wide: true, icon: <CornerDownLeft className="w-3.5 h-3.5" /> },
];

const ROW_4: KeyDef[] = [
  { key: 'Escape', code: 'Escape', label: 'Esc', wide: true },
  { key: 'z', code: 'KeyZ', label: 'Z' },
  { key: 'x', code: 'KeyX', label: 'X' },
  { key: 'c', code: 'KeyC', label: 'C' },
  { key: 'v', code: 'KeyV', label: 'V' },
  { key: 'b', code: 'KeyB', label: 'B' },
  { key: 'n', code: 'KeyN', label: 'N' },
  { key: 'm', code: 'KeyM', label: 'M' },
  { key: ' ', code: 'Space', label: 'Space', wide: true },
  { key: 'Home', code: 'Home', label: 'Home', wide: true, icon: <Home className="w-3.5 h-3.5" /> },
];

const NAV_KEYS: KeyDef[] = [
  { key: 'ArrowLeft', code: 'ArrowLeft', label: 'Left', icon: <ArrowLeft className="w-3.5 h-3.5" /> },
  { key: 'ArrowUp', code: 'ArrowUp', label: 'Up', icon: <ArrowUp className="w-3.5 h-3.5" /> },
  { key: 'ArrowDown', code: 'ArrowDown', label: 'Down', icon: <ArrowDown className="w-3.5 h-3.5" /> },
  { key: 'ArrowRight', code: 'ArrowRight', label: 'Right', icon: <ArrowRight className="w-3.5 h-3.5" /> },
];

export const KeyboardHud: React.FC<KeyboardHudProps> = ({
  activeKeyCode,
  onVirtualKeyPress,
  isRecording,
  isReplaying,
}) => {
  const renderKey = (k: KeyDef) => {
    const isActive =
      activeKeyCode === k.code ||
      (activeKeyCode === 'Space' && k.code === 'Space') ||
      (activeKeyCode?.toLowerCase() === k.key.toLowerCase() && k.key.length === 1);

    let activeClass = 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 hover:border-slate-300';
    if (isActive) {
      if (isRecording) {
        activeClass = 'bg-red-600 text-white border-red-700 translate-y-px';
      } else if (isReplaying) {
        activeClass = 'bg-emerald-600 text-white border-emerald-700 translate-y-px';
      } else {
        activeClass = 'bg-blue-600 text-white border-blue-700 translate-y-px';
      }
    }

    return (
      <button
        key={k.code}
        type="button"
        onClick={() => onVirtualKeyPress(k.key, k.code, k.label)}
        className={`h-8 ${k.wide ? 'px-2.5 min-w-[48px]' : 'flex-1 min-w-[28px]'} rounded-md border text-xs font-mono font-medium flex items-center justify-center gap-1 transition-all duration-100 select-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${activeClass}`}
        title={`Press ${k.label}`}
      >
        {k.icon}
        {(!k.icon || k.wide) && <span>{k.label}</span>}
      </button>
    );
  };

  return (
    <div className="bg-slate-100 border border-slate-200 rounded-xl p-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-slate-600">
          Interactive Key Surface — type on your physical keyboard or tap keys below
        </span>
        <span className="text-xs font-mono text-slate-500 tabular-nums">
          {activeKeyCode ? `Key: ${activeKeyCode}` : 'Idle'}
        </span>
      </div>
      <div className="space-y-1.5">
        <div className="flex gap-1.5">{ROW_1.map(renderKey)}</div>
        <div className="flex gap-1.5">{ROW_2.map(renderKey)}</div>
        <div className="flex gap-1.5">{ROW_3.map(renderKey)}</div>
        <div className="flex gap-1.5">
          {ROW_4.map(renderKey)}
          <div className="flex gap-1 pl-1 border-l border-slate-200">
            {NAV_KEYS.map(renderKey)}
          </div>
        </div>
      </div>
    </div>
  );
};
