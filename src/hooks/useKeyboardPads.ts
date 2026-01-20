import { useEffect, useCallback, useRef } from 'react';
import { useStore } from '../store/useStore';
import { playSample } from '../utils/audio';
import type { FullPadId, GroupId, PadNumber } from '../types';

// Keyboard mapping for all 4 groups (48 pads total)
// Layout matches the 3x4 grid visual order (top to bottom, left to right)
// Row 1 (top): pads 10, 11, 0
// Row 2: pads 7, 8, 9
// Row 3: pads 4, 5, 6
// Row 4 (bottom): pads 1, 2, 3

// Swedish keyboard layout
const KEY_TO_PAD: Record<string, FullPadId> = {
  // Group A - Left side
  // Row 1 (top): 1, 2, 3 -> pads 10, 11, 0
  '1': 'A-10', '2': 'A-11', '3': 'A-0',
  // Row 2: Q, W, E -> pads 7, 8, 9
  'q': 'A-7', 'w': 'A-8', 'e': 'A-9',
  // Row 3: A, S, D -> pads 4, 5, 6
  'a': 'A-4', 's': 'A-5', 'd': 'A-6',
  // Row 4 (bottom): <, Z, X -> pads 1, 2, 3
  '<': 'A-1', 'z': 'A-2', 'x': 'A-3',

  // Group B - Middle-left
  // Row 1: 4, 5, 6 -> pads 10, 11, 0
  '4': 'B-10', '5': 'B-11', '6': 'B-0',
  // Row 2: R, T, Y -> pads 7, 8, 9
  'r': 'B-7', 't': 'B-8', 'y': 'B-9',
  // Row 3: F, G, H -> pads 4, 5, 6
  'f': 'B-4', 'g': 'B-5', 'h': 'B-6',
  // Row 4: C, V, B -> pads 1, 2, 3
  'c': 'B-1', 'v': 'B-2', 'b': 'B-3',

  // Group C - Middle-right
  // Row 1: 7, 8, 9 -> pads 10, 11, 0
  '7': 'C-10', '8': 'C-11', '9': 'C-0',
  // Row 2: U, I, O -> pads 7, 8, 9
  'u': 'C-7', 'i': 'C-8', 'o': 'C-9',
  // Row 3: J, K, L -> pads 4, 5, 6
  'j': 'C-4', 'k': 'C-5', 'l': 'C-6',
  // Row 4: N, M, , -> pads 1, 2, 3
  'n': 'C-1', 'm': 'C-2', ',': 'C-3',

  // Group D - Right side (Swedish specific keys)
  // Row 1: P, Å, ¨ -> pads 10, 11, 0
  'p': 'D-10', 'å': 'D-11', 'dead': 'D-0',
  // Row 2: Ö, Ä, ' -> pads 7, 8, 9
  'ö': 'D-7', 'ä': 'D-8', "'": 'D-9',
  // Row 3: ., -, § -> pads 4, 5, 6
  '.': 'D-4', '-': 'D-5', '§': 'D-6',
};

export function useKeyboardPads() {
  const { groups, setPadPlaying, selectPad } = useStore();
  const activeKeys = useRef<Set<string>>(new Set());

  const triggerPad = useCallback(async (padId: FullPadId) => {
    const [groupId, padNum] = padId.split('-') as [GroupId, PadNumber];
    const pad = groups[groupId][padNum];

    if (pad.sample && pad.sample.audioData) {
      setPadPlaying(padId, true);
      selectPad(padId);
      await playSample(pad.sample, padId);

      // Reset playing state after sample duration (accounting for pitch)
      const inPoint = pad.sample.inPoint ?? 0;
      const outPoint = pad.sample.outPoint ?? 1;
      const pitch = pad.sample.pitch ?? 0;
      const fineTune = pad.sample.fineTune ?? 0;
      const totalCents = (pitch * 100) + fineTune;
      const playbackRate = Math.pow(2, totalCents / 1200);
      const playDuration = ((outPoint - inPoint) * pad.sample.duration * 1000) / playbackRate;
      setTimeout(() => {
        setPadPlaying(padId, false);
      }, playDuration);
    }
  }, [groups, setPadPlaying, selectPad]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input field
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Ignore modifier keys alone
      if (e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta' || e.key === 'Shift') {
        return;
      }

      const key = e.key.toLowerCase();
      const padId = KEY_TO_PAD[key];

      if (padId && !activeKeys.current.has(key)) {
        e.preventDefault();
        activeKeys.current.add(key);
        triggerPad(padId);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      activeKeys.current.delete(key);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [triggerPad]);

  return KEY_TO_PAD;
}
