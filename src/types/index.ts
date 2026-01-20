// Core types for the Riddim & Ting Tool

// Group selector (A, B, C, D) - each group has 12 pads (0-9 + two extra)
export type GroupId = 'A' | 'B' | 'C' | 'D';

// Pad numbers within a group (0-11, 12 pads per group)
export type PadNumber = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | '11';

// Full pad identifier: Group + Pad number (e.g., "A-0", "B-5", "C-9")
export type FullPadId = `${GroupId}-${PadNumber}`;

export interface Sample {
  id: number;           // Sample number 1-999
  name: string;
  category: SampleCategory;
  duration: number;     // in seconds
  size: number;         // in bytes
  audioData?: ArrayBuffer;
  audioUrl?: string;    // Object URL for playback
  waveformData?: number[];
  inPoint?: number;     // Start point (0-1)
  outPoint?: number;    // End point (0-1)
  reversed?: boolean;   // Whether sample is reversed
  pitch?: number;       // Pitch in semitones (-12 to +12)
  fineTune?: number;    // Fine tune in cents (-100 to +100)
}

export type SampleCategory =
  | 'kicks'    // 1-99
  | 'snares'   // 100-199
  | 'cymbals'  // 200-299
  | 'perc'     // 300-399
  | 'bass'     // 400-499
  | 'leads'    // 500-599
  | 'skanks'   // 600-699
  | 'vox_fx'   // 700-799
  | 'loops'    // 800-899
  | 'user';    // 900-999

export interface PadState {
  id: FullPadId;
  sample: Sample | null;
  isPlaying: boolean;
  isSelected: boolean;
  imageUrl?: string | null; // Custom image for this pad
}

// All pads organized by group
export interface GroupState {
  id: GroupId;
  pads: Record<PadNumber, PadState>;
}

export interface DeviceState {
  connected: boolean;
  deviceName: string | null;
  midiInput: MIDIInput | null;
  midiOutput: MIDIOutput | null;
}

export interface DragState {
  isDragging: boolean;
  sourceId: FullPadId | 'library' | null;
  sourceSample: Sample | null;
}

export type DragOperation = 'move' | 'swap' | 'copy';

export interface Theme {
  name: string;
  colors: {
    background: string;
    surface: string;
    primary: string;
    secondary: string;
    accent: string;
    text: string;
    textMuted: string;
    padEmpty: string;
    padFilled: string;
    padActive: string;
    padPlaying: string;
    waveform: string;
    displayBg: string;
    displayText: string;
  };
  fonts: {
    primary: string;
    mono: string;
  };
}

export interface ProjectTemplate {
  id: string;
  name: string;
  description: string;
  padAssignments: Record<FullPadId, number | null>; // sample IDs
  createdAt: Date;
}

// Project file structure for save/load
export interface ProjectFile {
  version: string;
  name: string;
  createdAt: string;
  lastModified: string;
  lastFolderPath?: string;
  padAssignments: Record<FullPadId, SerializedSample | null>;
  sampleLibrary: SerializedSample[];
}

// Serialized sample without ArrayBuffer (converted to base64)
export interface SerializedSample {
  id: number;
  name: string;
  category: SampleCategory;
  duration: number;
  size: number;
  audioDataBase64?: string;
  waveformData?: number[];
  inPoint?: number;
  outPoint?: number;
}

export type LayoutPosition = 'left' | 'center' | 'right';

// Pad background customization
export interface PadBackground {
  type: 'color' | 'image';
  value: string; // hex color or data URL
  opacity: number; // 0-1
}

export interface CssPanelState {
  isOpen: boolean;
  backgrounds: string[]; // base64 data URLs for app background
  activeBackground: string | null;
  layoutPosition: LayoutPosition;
  // Pad background customization
  padBackgrounds: PadBackground[];
  activePadBackground: PadBackground | null;
  // Custom logos
  appLogo: string | null; // data URL for app logo (replaces Breakin Bread logo)
  titleLogo: string | null; // data URL for title logo (replaces "RIDDIM" text)
  // Media asset library for pad images
  padImages: PadImageAsset[];
}

// Individual pad image - can be assigned per pad
export interface PadImageAsset {
  id: string;
  dataUrl: string;
  name: string;
}

// Library sort order type
export type LibrarySortOrder = 'name-asc' | 'name-desc' | 'newest' | 'oldest' | 'size-asc' | 'size-desc';

// MIDI SysEx message types for EP-40 communication
export interface SysExMessage {
  manufacturer: number[];  // Teenage Engineering: [0x00, 0x20, 0x76]
  command: number;
  data: Uint8Array;
}

// Category ranges (10 categories, 1-999)
export const CATEGORY_RANGES: Record<SampleCategory, [number, number]> = {
  kicks: [1, 99],
  snares: [100, 199],
  cymbals: [200, 299],
  perc: [300, 399],
  bass: [400, 499],
  leads: [500, 599],
  skanks: [600, 699],
  vox_fx: [700, 799],
  loops: [800, 899],
  user: [900, 999],
};

// Constants
export const GROUP_IDS: GroupId[] = ['A', 'B', 'C', 'D'];
export const PAD_NUMBERS: PadNumber[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];

// Helper to create full pad ID
export function createPadId(group: GroupId, pad: PadNumber): FullPadId {
  return `${group}-${pad}`;
}

// Helper to parse full pad ID
export function parsePadId(fullId: FullPadId): { group: GroupId; pad: PadNumber } {
  const [group, pad] = fullId.split('-') as [GroupId, PadNumber];
  return { group, pad };
}
