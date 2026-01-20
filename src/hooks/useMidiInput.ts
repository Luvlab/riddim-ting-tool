import { useEffect, useCallback, useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import { playSample } from '../utils/audio';
import type { FullPadId, GroupId, PadNumber } from '../types';

// All pad IDs in order for mapping
const ALL_PADS: FullPadId[] = [
  // Group A (pads 1-12)
  'A-1', 'A-2', 'A-3', 'A-4', 'A-5', 'A-6', 'A-7', 'A-8', 'A-9', 'A-10', 'A-11', 'A-0',
  // Group B (pads 13-24)
  'B-1', 'B-2', 'B-3', 'B-4', 'B-5', 'B-6', 'B-7', 'B-8', 'B-9', 'B-10', 'B-11', 'B-0',
  // Group C (pads 25-36)
  'C-1', 'C-2', 'C-3', 'C-4', 'C-5', 'C-6', 'C-7', 'C-8', 'C-9', 'C-10', 'C-11', 'C-0',
  // Group D (pads 37-48)
  'D-1', 'D-2', 'D-3', 'D-4', 'D-5', 'D-6', 'D-7', 'D-8', 'D-9', 'D-10', 'D-11', 'D-0',
];

// EP-40 specific mapping: EP-40 sends notes 0-47 for its 48 pads
// Maps MIDI notes 0-47 directly to all 48 pads (A1-D12)
const EP40_NOTE_TO_PAD: Record<number, FullPadId> = {};
for (let i = 0; i < 48; i++) {
  EP40_NOTE_TO_PAD[i] = ALL_PADS[i];
}

// MIDI note to pad mapping for single octave (channel mode)
// Standard drum pad layout: notes 36-47 (C2-B2) for one octave
const NOTE_TO_PAD_NUMBER: Record<number, PadNumber> = {
  36: '1',   // C2
  37: '2',   // C#2
  38: '3',   // D2
  39: '4',   // D#2
  40: '5',   // E2
  41: '6',   // F2
  42: '7',   // F#2
  43: '8',   // G2
  44: '9',   // G#2
  45: '10',  // A2
  46: '11',  // A#2
  47: '0',   // B2 (pad 0/12)
};

// Extended mapping: notes 36-83 map directly to all 48 pads (for standard MIDI controllers)
const EXTENDED_NOTE_TO_PAD: Record<number, FullPadId> = {
  // Group A: Notes 36-47 (C2-B2)
  36: 'A-1', 37: 'A-2', 38: 'A-3', 39: 'A-4', 40: 'A-5', 41: 'A-6',
  42: 'A-7', 43: 'A-8', 44: 'A-9', 45: 'A-10', 46: 'A-11', 47: 'A-0',
  // Group B: Notes 48-59 (C3-B3)
  48: 'B-1', 49: 'B-2', 50: 'B-3', 51: 'B-4', 52: 'B-5', 53: 'B-6',
  54: 'B-7', 55: 'B-8', 56: 'B-9', 57: 'B-10', 58: 'B-11', 59: 'B-0',
  // Group C: Notes 60-71 (C4-B4)
  60: 'C-1', 61: 'C-2', 62: 'C-3', 63: 'C-4', 64: 'C-5', 65: 'C-6',
  66: 'C-7', 67: 'C-8', 68: 'C-9', 69: 'C-10', 70: 'C-11', 71: 'C-0',
  // Group D: Notes 72-83 (C5-B5)
  72: 'D-1', 73: 'D-2', 74: 'D-3', 75: 'D-4', 76: 'D-5', 77: 'D-6',
  78: 'D-7', 79: 'D-8', 80: 'D-9', 81: 'D-10', 82: 'D-11', 83: 'D-0',
};

// Universal mapping: any MIDI note 0-127 maps to pads (wraps around 48 pads)
const getUniversalPadFromNote = (note: number): FullPadId => {
  const padIndex = note % 48;
  return ALL_PADS[padIndex];
};

// MIDI channel to group mapping (channels 1-4 = groups A-D)
const CHANNEL_TO_GROUP: Record<number, GroupId> = {
  0: 'A', // Channel 1
  1: 'B', // Channel 2
  2: 'C', // Channel 3
  3: 'D', // Channel 4
};

export interface MidiInputDevice {
  id: string;
  name: string;
  manufacturer: string;
  input: MIDIInput;
}

export type MidiMappingMode = 'channel' | 'extended' | 'ep40';

export function useMidiInput() {
  const [midiAccess, setMidiAccess] = useState<MIDIAccess | null>(null);
  const [availableInputs, setAvailableInputs] = useState<MidiInputDevice[]>([]);
  const [selectedInputId, setSelectedInputId] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(true);
  const [lastNote, setLastNote] = useState<{ note: number; velocity: number; channel: number } | null>(null);
  const [mappingMode, setMappingMode] = useState<MidiMappingMode>('ep40');

  const { groups, setPadPlaying, selectPad, currentGroup } = useStore();
  const activeNotes = useRef<Set<number>>(new Set());

  // Initialize MIDI access
  useEffect(() => {
    if (!navigator.requestMIDIAccess) {
      setIsSupported(false);
      console.warn('Web MIDI API not supported in this browser');
      return;
    }

    navigator.requestMIDIAccess({ sysex: false })
      .then((access) => {
        setMidiAccess(access);
        updateInputList(access);

        // Listen for device changes (connect/disconnect)
        access.onstatechange = () => {
          updateInputList(access);
        };
      })
      .catch((err) => {
        console.error('MIDI access denied:', err);
        setIsSupported(false);
      });
  }, []);

  const updateInputList = useCallback((access: MIDIAccess) => {
    const inputs: MidiInputDevice[] = [];
    access.inputs.forEach((input) => {
      inputs.push({
        id: input.id,
        name: input.name || 'Unknown Device',
        manufacturer: input.manufacturer || 'Unknown',
        input,
      });
    });
    setAvailableInputs(inputs);

    // Auto-select EP-40 if found, or first available device
    const ep40 = inputs.find((d) =>
      d.name.toLowerCase().includes('ep-40') ||
      d.name.toLowerCase().includes('teenage')
    );

    if (ep40 && !selectedInputId) {
      setSelectedInputId(ep40.id);
    } else if (!selectedInputId && inputs.length > 0) {
      // Auto-select first device if no EP-40
      setSelectedInputId(inputs[0].id);
    }
  }, [selectedInputId]);

  // Trigger pad from MIDI note
  const triggerPad = useCallback(async (padId: FullPadId, velocity: number) => {
    const [groupId, padNum] = padId.split('-') as [GroupId, PadNumber];
    const pad = groups[groupId][padNum];

    if (pad.sample && pad.sample.audioData) {
      setPadPlaying(padId, true);
      selectPad(padId);

      // Play sample (velocity affects volume: 0-127 -> 0-1)
      const volume = velocity / 127;
      await playSample(pad.sample, padId, volume);

      // Reset playing state after sample duration
      const inPoint = pad.sample.inPoint ?? 0;
      const outPoint = pad.sample.outPoint ?? 1;
      const playDuration = (outPoint - inPoint) * pad.sample.duration * 1000;
      setTimeout(() => {
        setPadPlaying(padId, false);
      }, playDuration);
    }
  }, [groups, setPadPlaying, selectPad]);

  // Handle incoming MIDI messages
  const handleMidiMessage = useCallback((event: MIDIMessageEvent) => {
    const data = event.data;
    if (!data || data.length < 3) return;

    const status = data[0];
    const note = data[1];
    const velocity = data[2];

    const messageType = status >> 4;
    const channel = status & 0x0f;

    // Note On (0x9) with velocity > 0
    if (messageType === 0x9 && velocity > 0) {
      // Prevent re-triggering held notes
      if (activeNotes.current.has(note)) return;
      activeNotes.current.add(note);

      setLastNote({ note, velocity, channel });

      let padId: FullPadId | undefined;

      if (mappingMode === 'ep40') {
        // EP-40 mode: any MIDI note maps to pads (universal mapping)
        // Notes 0-47 map directly, higher notes wrap around
        padId = getUniversalPadFromNote(note);
      } else if (mappingMode === 'extended') {
        // Extended mode: notes 36-83 map to all 48 pads
        padId = EXTENDED_NOTE_TO_PAD[note];
      } else {
        // Channel mode: use MIDI channel for group, notes 36-47 for pad
        const padNumber = NOTE_TO_PAD_NUMBER[note];
        const group = CHANNEL_TO_GROUP[channel] || currentGroup;
        if (padNumber) {
          padId = `${group}-${padNumber}` as FullPadId;
        }
      }

      if (padId) {
        triggerPad(padId, velocity);
      }
    }
    // Note Off (0x8) or Note On with velocity 0
    else if (messageType === 0x8 || (messageType === 0x9 && velocity === 0)) {
      activeNotes.current.delete(note);
    }
  }, [currentGroup, mappingMode, triggerPad]);

  // Connect/disconnect MIDI input when selection changes
  useEffect(() => {
    if (!midiAccess) return;

    // Disconnect all first
    availableInputs.forEach((device) => {
      device.input.onmidimessage = null;
    });

    // Connect selected input
    if (selectedInputId) {
      const device = availableInputs.find((d) => d.id === selectedInputId);
      if (device) {
        device.input.onmidimessage = handleMidiMessage;
        console.log(`MIDI input connected: ${device.name}`);
      }
    }

    return () => {
      availableInputs.forEach((device) => {
        device.input.onmidimessage = null;
      });
    };
  }, [midiAccess, selectedInputId, availableInputs, handleMidiMessage]);

  const selectInput = useCallback((inputId: string | null) => {
    setSelectedInputId(inputId);
  }, []);

  const getSelectedDevice = useCallback(() => {
    return availableInputs.find((d) => d.id === selectedInputId) || null;
  }, [availableInputs, selectedInputId]);

  return {
    isSupported,
    availableInputs,
    selectedInputId,
    selectInput,
    lastNote,
    mappingMode,
    setMappingMode,
    getSelectedDevice,
  };
}
