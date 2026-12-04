import { Macro, MacroStep } from '../types/macro';

const ANDROID_KEYCODES: Record<string, string> = {
  Enter: 'KEYCODE_ENTER',
  Tab: 'KEYCODE_TAB',
  Escape: 'KEYCODE_ESCAPE',
  Backspace: 'KEYCODE_DEL',
  Delete: 'KEYCODE_FORWARD_DEL',
  ArrowUp: 'KEYCODE_DPAD_UP',
  ArrowDown: 'KEYCODE_DPAD_DOWN',
  ArrowLeft: 'KEYCODE_DPAD_LEFT',
  ArrowRight: 'KEYCODE_DPAD_RIGHT',
  Home: 'KEYCODE_HOME',
  ' ': 'KEYCODE_SPACE',
};

const AHK_KEYS: Record<string, string> = {
  Enter: '{Enter}',
  Tab: '{Tab}',
  Escape: '{Esc}',
  Backspace: '{Backspace}',
  Delete: '{Delete}',
  ArrowUp: '{Up}',
  ArrowDown: '{Down}',
  ArrowLeft: '{Left}',
  ArrowRight: '{Right}',
  Home: '{Home}',
  ' ': '{Space}',
};

const APPLESCRIPT_KEYCODES: Record<string, number> = {
  Enter: 36,
  Tab: 48,
  Escape: 53,
  Backspace: 51,
  Delete: 117,
  ArrowUp: 126,
  ArrowDown: 125,
  ArrowLeft: 123,
  ArrowRight: 124,
  Home: 115,
  ' ': 49,
};

function formatDelaySec(ms: number): string {
  return (Math.max(ms, 50) / 1000).toFixed(2);
}

export function generateAndroidAdbScript(macro: Macro): string {
  const lines: string[] = [
    '#!/usr/bin/env bash',
    `# MacroDeck Posture-Independent Export: ${macro.name}`,
    `# Voice Trigger: "Hey Google, start '${macro.voicePrompt}'"`,
    '# Resolves button symbols & labels dynamically via uiautomator so it works folded, unfolded, portrait, or landscape.',
    '',
    'tap_by_symbol() {',
    '  local query="$1"',
    '  adb shell uiautomator dump /sdcard/ui_dump.xml >/dev/null',
    '  local coords',
    '  coords=$(adb shell cat /sdcard/ui_dump.xml | python3 -c "',
    'import re, sys, xml.etree.ElementTree as ET',
    'xml_data = sys.stdin.read()',
    'root = ET.fromstring(xml_data)',
    'q = sys.argv[1].lower()',
    'for node in root.iter(\\"node\\"):',
    '    txt = (node.attrib.get(\\"text\\") or \\"\\").lower()',
    '    desc = (node.attrib.get(\\"content-desc\\") or \\"\\").lower()',
    '    if q == txt or q == desc or q in txt or q in desc:',
    '        m = re.findall(r\\"\\\\d+\\", node.attrib.get(\\"bounds\\", \\"\\"))',
    '        if len(m) == 4:',
    '            cx = (int(m[0]) + int(m[2])) // 2',
    '            cy = (int(m[1]) + int(m[3])) // 2',
    '            print(f\\"{cx} {cy}\\")',
    '            break',
    '" "$query")',
    '  if [ -n "$coords" ]; then',
    '    adb shell input tap $coords',
    '  else',
    '    echo "Symbol/label not found on screen: $query" >&2',
    '  fi',
    '}',
    '',
  ];

  if (macro.switchHomeFirst) {
    lines.push('# 1. Switch to Android Home Screen');
    lines.push('adb shell input keyevent KEYCODE_HOME');
    lines.push('sleep 0.40');
    lines.push('');
  }

  lines.push('# 2. Replay sequence using layout-independent symbol matching & keycodes');
  for (const step of macro.steps) {
    lines.push(`sleep ${formatDelaySec(step.delayMs)}`);
    if (step.type === 'app_tap' || step.type === 'symbol_tap') {
      const target = (step.semanticTarget || step.label).replace(/"/g, '\\"');
      lines.push(`# Match symbol "${step.symbol || step.label}" regardless of fold/rotation`);
      lines.push(`tap_by_symbol "${target}"`);
    } else if (step.type === 'home_switch') {
      lines.push('adb shell input keyevent KEYCODE_HOME');
    } else if (ANDROID_KEYCODES[step.key]) {
      lines.push(`adb shell input keyevent ${ANDROID_KEYCODES[step.key]}`);
    } else if (step.key.length === 1) {
      const safe = step.key.replace(/(["\\$`])/g, '\\$1');
      lines.push(`adb shell input text "${safe}"`);
    } else {
      lines.push(`# Unmapped key: ${step.label}`);
    }
  }

  return lines.join('\n');
}

export function generateAutoHotkeyScript(macro: Macro): string {
  const lines: string[] = [
    '#Requires AutoHotkey v2.0',
    `; MacroDeck Export: ${macro.name}`,
    `; Voice Trigger: "Hey Google, start '${macro.voicePrompt}'"`,
    '',
  ];

  if (macro.switchHomeFirst) {
    lines.push('; 1. Show Desktop / Home Screen');
    lines.push('Send("#d")');
    lines.push('Sleep(350)');
    lines.push('');
  }

  lines.push('; 2. Replay recorded key presses');
  for (const step of macro.steps) {
    lines.push(`Sleep(${Math.max(step.delayMs, 30)})`);
    if (step.type === 'app_tap' || step.type === 'symbol_tap') {
      lines.push(`; Symbol target: ${step.symbol || ''} (${step.semanticTarget || step.label})`);
      if (step.key && AHK_KEYS[step.key]) {
        lines.push(`Send("${AHK_KEYS[step.key]}")`);
      } else if (step.key && step.key.length === 1) {
        lines.push(`SendText("${step.key}")`);
      }
    } else if (step.type === 'home_switch') {
      lines.push('Send("#d")');
    } else {
      const modPrefix = buildAhkModifiers(step);
      if (AHK_KEYS[step.key]) {
        lines.push(`Send("${modPrefix}${AHK_KEYS[step.key]}")`);
      } else if (step.key.length === 1) {
        if (modPrefix) {
          lines.push(`Send("${modPrefix}${step.key}")`);
        } else {
          const escaped = step.key.replace(/"/g, '`"');
          lines.push(`SendText("${escaped}")`);
        }
      }
    }
  }

  return lines.join('\n');
}

function buildAhkModifiers(step: MacroStep): string {
  if (!step.modifiers) return '';
  let prefix = '';
  if (step.modifiers.ctrl) prefix += '^';
  if (step.modifiers.alt) prefix += '!';
  if (step.modifiers.shift) prefix += '+';
  if (step.modifiers.meta) prefix += '#';
  return prefix;
}

export function generateAppleScript(macro: Macro): string {
  const lines: string[] = [
    `-- MacroDeck Export: ${macro.name}`,
    `-- Voice Trigger: "Hey Google, start '${macro.voicePrompt}'"`,
    '',
    'tell application "System Events"',
  ];

  if (macro.switchHomeFirst) {
    lines.push('  -- Switch to Desktop / Finder');
    lines.push('  tell application "Finder" to activate');
    lines.push('  delay 0.35');
  }

  for (const step of macro.steps) {
    lines.push(`  delay ${formatDelaySec(step.delayMs)}`);
    if (step.type === 'app_tap' || step.type === 'symbol_tap') {
      lines.push(`  -- Symbol target: ${step.symbol || ''} (${step.semanticTarget || step.label})`);
      if (step.key && APPLESCRIPT_KEYCODES[step.key] !== undefined) {
        lines.push(`  key code ${APPLESCRIPT_KEYCODES[step.key]}`);
      } else if (step.key && step.key.length === 1) {
        lines.push(`  keystroke "${step.key}"`);
      }
    } else if (step.type === 'home_switch') {
      lines.push('  tell application "Finder" to activate');
    } else if (APPLESCRIPT_KEYCODES[step.key] !== undefined) {
      lines.push(`  key code ${APPLESCRIPT_KEYCODES[step.key]}`);
    } else if (step.key.length === 1) {
      const safe = step.key.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
      lines.push(`  keystroke "${safe}"`);
    }
  }

  lines.push('end tell');
  return lines.join('\n');
}

export function generateAssistantSetupSteps(macro: Macro): string[] {
  const symbolSteps = macro.steps
    .filter((s) => s.type === 'app_tap' || s.type === 'symbol_tap')
    .map((s) => `${s.symbol || ''} "${s.semanticTarget || s.label}"`)
    .join(', ');

  return [
    `Open Google Assistant / Google Home -> Routines -> New -> Personal and set the voice trigger phrase to "start ${macro.voicePrompt}" (so "Hey Google, start ${macro.voicePrompt}" fires it).`,
    `In Tasker + AutoInput (or MacroDroid), enable Accessibility Service so your macro inspects live UI symbols and content descriptions instead of fixed X/Y screen coordinates.`,
    `Add Action 1: Global Action -> Home (returns to your phone's Home Screen regardless of folded cover screen or unfolded landscape orientation).`,
    symbolSteps
      ? `Configure UI Click actions by Text / Content-Description (NOT screen coordinates) for your recorded symbols: ${symbolSteps}.`
      : `Add your ${macro.steps.length} recorded key-press actions with millisecond wait steps between them.`,
    `Because AutoInput / MacroDroid matches the button symbol and label dynamically via the Android accessibility tree, the macro stays accurate whether your foldable is closed, open, portrait, or landscape.`,
  ];
}
