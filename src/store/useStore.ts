import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import type {
  GroupId,
  PadNumber,
  FullPadId,
  Sample,
  PadState,
  DeviceState,
  DragState,
  DragOperation,
  Theme,
  SampleCategory,
  CssPanelState,
  LayoutPosition,
  PadBackground,
  PadImageAsset
} from '../types';

// MIDI types
export interface MidiDevice {
  id: string;
  name: string;
  manufacturer: string;
  type: 'input' | 'output';
}

export interface MidiLogEntry {
  timestamp: number;
  direction: 'in' | 'out';
  type: string;
  channel: number;
  note?: number;
  velocity?: number;
  value?: number;
  deviceName: string;
}

// Mixer types
export interface ChannelState {
  volume: number;
  pan: number;
  mute: boolean;
  solo: boolean;
  eqLow: number;
  eqHigh: number;
}

export interface MixerState {
  channels: Record<FullPadId, ChannelState>;
  masterVolume: number;
  masterPan: number;
}
import { GROUP_IDS, PAD_NUMBERS, createPadId } from '../types';
import {
  createProjectFile,
  saveProjectToFile,
  loadProjectFromFile,
  parseProjectFile,
  saveProjectName,
  getStoredProjectName,
  saveLastFolderPath,
  getStoredLastFolderPath,
} from '../utils/project';

interface AppState {
  // Device connection
  device: DeviceState;
  setDevice: (device: Partial<DeviceState>) => void;

  // Current group selection (A, B, C, D)
  currentGroup: GroupId;
  setCurrentGroup: (group: GroupId) => void;

  // Pads state - organized by group
  groups: Record<GroupId, Record<PadNumber, PadState>>;
  setPadSample: (padId: FullPadId, sample: Sample | null) => void;
  setPadPlaying: (padId: FullPadId, isPlaying: boolean) => void;
  selectPad: (padId: FullPadId | null) => void;
  selectedPad: FullPadId | null;

  // Sound edit - IN/OUT points
  inPoint: number;
  outPoint: number;
  setInPoint: (point: number) => void;
  setOutPoint: (point: number) => void;
  // Sound edit - Pitch and reverse
  pitch: number;
  fineTune: number;
  reversed: boolean;
  setPitch: (pitch: number) => void;
  setFineTune: (cents: number) => void;
  setReversed: (reversed: boolean) => void;
  toggleReversed: () => void;

  // Drag and drop
  drag: DragState;
  startDrag: (sourceId: FullPadId | 'library', sample: Sample) => void;
  endDrag: () => void;
  dragOperation: DragOperation;
  setDragOperation: (op: DragOperation) => void;

  // Sample operations
  moveSample: (fromPad: FullPadId, toPad: FullPadId) => void;
  swapSamples: (pad1: FullPadId, pad2: FullPadId) => void;
  copySample: (fromPad: FullPadId, toPad: FullPadId) => void;
  clearPad: (padId: FullPadId) => void;

  // Library
  sampleLibrary: Sample[];
  setSampleLibrary: (samples: Sample[]) => void;
  addSamplesToLibrary: (samples: Sample[]) => void;
  selectedCategory: SampleCategory;
  setSelectedCategory: (category: SampleCategory) => void;
  librarySelection: number | null;
  setLibrarySelection: (id: number | null) => void;
  localFolderConnected: boolean;
  setLocalFolderConnected: (connected: boolean) => void;

  // Theme
  currentTheme: Theme;
  setTheme: (theme: Theme) => void;

  // Batch selection
  batchSelection: Set<FullPadId>;
  toggleBatchSelect: (padId: FullPadId) => void;
  clearBatchSelection: () => void;

  // CSS Panel
  cssPanel: CssPanelState;
  toggleCssPanel: () => void;
  addBackground: (dataUrl: string) => void;
  removeBackground: (index: number) => void;
  setActiveBackground: (dataUrl: string | null) => void;
  initBackgroundsFromStorage: () => void;
  clearAllBackgrounds: () => void;
  setLayoutPosition: (position: LayoutPosition) => void;
  // Pad background actions
  addPadBackground: (bg: PadBackground) => void;
  removePadBackground: (index: number) => void;
  setActivePadBackground: (bg: PadBackground | null) => void;
  updatePadBackgroundOpacity: (index: number, opacity: number) => void;
  clearAllPadBackgrounds: () => void;
  // Logo customization
  setAppLogo: (dataUrl: string | null) => void;
  setTitleLogo: (dataUrl: string | null) => void;
  // Pad image assets
  addPadImage: (image: PadImageAsset) => void;
  removePadImage: (id: string) => void;
  clearAllPadImages: () => void;
  // Set image on individual pad
  setPadImage: (padId: FullPadId, imageUrl: string | null) => void;

  // Project management
  projectName: string;
  lastFolderPath: string | null;
  setProjectName: (name: string) => void;
  setLastFolderPath: (path: string | null) => void;
  saveProject: () => Promise<void>;
  saveProjectAs: () => Promise<void>;
  loadProject: () => Promise<void>;
  newProject: () => void;

  // MIDI devices and logging
  midiDevices: MidiDevice[];
  activeDeviceIds: string[];
  midiLog: MidiLogEntry[];
  setMidiDevices: (devices: MidiDevice[]) => void;
  toggleMidiDevice: (deviceId: string) => void;
  addMidiLogEntry: (entry: MidiLogEntry) => void;
  clearMidiLog: () => void;

  // Mixer
  mixer: MixerState;
  setChannelVolume: (padId: FullPadId, volume: number) => void;
  setChannelPan: (padId: FullPadId, pan: number) => void;
  toggleChannelMute: (padId: FullPadId) => void;
  toggleChannelSolo: (padId: FullPadId) => void;
  setChannelEq: (padId: FullPadId, band: 'low' | 'high', value: number) => void;
  setMasterVolume: (volume: number) => void;
  setMasterPan: (pan: number) => void;

  // Active tab
  activeTab: 'sampler' | 'midi' | 'mixer';
  setActiveTab: (tab: 'sampler' | 'midi' | 'mixer') => void;

  // Pad display mode
  padDisplayMode: 4 | 12 | 24 | 36 | 48;
  setPadDisplayMode: (mode: 4 | 12 | 24 | 36 | 48) => void;
}

// Helper to get pad from groups
function getPad(groups: Record<GroupId, Record<PadNumber, PadState>>, padId: FullPadId): PadState {
  const [group, pad] = padId.split('-') as [GroupId, PadNumber];
  return groups[group][pad];
}

// Initialize all 4 groups with 10 pads each (40 total pads)
function initializeGroups(): Record<GroupId, Record<PadNumber, PadState>> {
  const groups = {} as Record<GroupId, Record<PadNumber, PadState>>;

  for (const groupId of GROUP_IDS) {
    groups[groupId] = {} as Record<PadNumber, PadState>;
    for (const padNum of PAD_NUMBERS) {
      const fullId = createPadId(groupId, padNum);
      groups[groupId][padNum] = {
        id: fullId,
        sample: null,
        isPlaying: false,
        isSelected: false,
      };
    }
  }

  return groups;
}

// Default theme - TE-inspired with Breakin Bread clean aesthetic
const defaultTheme: Theme = {
  name: 'Riddim Classic',
  colors: {
    background: '#e8e4dc',      // Warm beige (like TE grid paper)
    surface: '#f5f2eb',
    primary: '#1a1a1a',         // Deep black
    secondary: '#d35400',       // TE orange
    accent: '#2d5a4a',          // Deep green (display color)
    text: '#1a1a1a',
    textMuted: '#666666',
    padEmpty: '#d4d0c8',
    padFilled: '#d35400',
    padActive: '#e67e22',
    padPlaying: '#27ae60',
    waveform: '#2d5a4a',
    displayBg: '#1a3d2e',
    displayText: '#4ade80',
  },
  fonts: {
    primary: '"Inter", "Helvetica Neue", sans-serif',
    mono: '"JetBrains Mono", "Monaco", monospace',
  },
};

export const useStore = create<AppState>()(
  devtools(
    (set, get) => ({
      // Device
      device: {
        connected: false,
        deviceName: null,
        midiInput: null,
        midiOutput: null,
      },
      setDevice: (device) =>
        set((state) => ({ device: { ...state.device, ...device } })),

      // Current group
      currentGroup: 'A',
      setCurrentGroup: (group) => set({ currentGroup: group }),

      // Groups/Pads
      groups: initializeGroups(),
      selectedPad: null,

      setPadSample: (padId, sample) => {
        const [group, pad] = padId.split('-') as [GroupId, PadNumber];
        set((state) => ({
          groups: {
            ...state.groups,
            [group]: {
              ...state.groups[group],
              [pad]: { ...state.groups[group][pad], sample },
            },
          },
        }));
      },

      setPadPlaying: (padId, isPlaying) => {
        const [group, pad] = padId.split('-') as [GroupId, PadNumber];
        set((state) => ({
          groups: {
            ...state.groups,
            [group]: {
              ...state.groups[group],
              [pad]: { ...state.groups[group][pad], isPlaying },
            },
          },
        }));
      },

      selectPad: (padId) => {
        set((state) => {
          // First, deselect all pads in all groups
          const newGroups = { ...state.groups };
          for (const groupId of GROUP_IDS) {
            newGroups[groupId] = { ...newGroups[groupId] };
            for (const padNum of PAD_NUMBERS) {
              newGroups[groupId][padNum] = {
                ...newGroups[groupId][padNum],
                isSelected: false
              };
            }
          }

          // Select the target pad if provided and load its sample parameters
          let inPoint = 0;
          let outPoint = 1;
          let pitch = 0;
          let fineTune = 0;
          let reversed = false;

          if (padId) {
            const [group, pad] = padId.split('-') as [GroupId, PadNumber];
            newGroups[group][pad] = {
              ...newGroups[group][pad],
              isSelected: true
            };

            // Load sample parameters from the selected pad
            const sample = newGroups[group][pad].sample;
            if (sample) {
              inPoint = sample.inPoint ?? 0;
              outPoint = sample.outPoint ?? 1;
              pitch = sample.pitch ?? 0;
              fineTune = sample.fineTune ?? 0;
              reversed = sample.reversed ?? false;
            }
          }

          return {
            groups: newGroups,
            selectedPad: padId,
            inPoint,
            outPoint,
            pitch,
            fineTune,
            reversed
          };
        });
      },

      // Sound edit IN/OUT - also updates the selected pad's sample
      inPoint: 0,
      outPoint: 1,
      setInPoint: (point) => {
        const state = get();
        const newInPoint = Math.max(0, Math.min(point, state.outPoint - 0.01));

        // Update the selected pad's sample if there is one
        if (state.selectedPad) {
          const [group, pad] = state.selectedPad.split('-') as [GroupId, PadNumber];
          const sample = state.groups[group][pad].sample;
          if (sample) {
            set((s) => ({
              inPoint: newInPoint,
              groups: {
                ...s.groups,
                [group]: {
                  ...s.groups[group],
                  [pad]: {
                    ...s.groups[group][pad],
                    sample: { ...sample, inPoint: newInPoint }
                  }
                }
              }
            }));
            return;
          }
        }
        set({ inPoint: newInPoint });
      },
      setOutPoint: (point) => {
        const state = get();
        const newOutPoint = Math.max(state.inPoint + 0.01, Math.min(point, 1));

        // Update the selected pad's sample if there is one
        if (state.selectedPad) {
          const [group, pad] = state.selectedPad.split('-') as [GroupId, PadNumber];
          const sample = state.groups[group][pad].sample;
          if (sample) {
            set((s) => ({
              outPoint: newOutPoint,
              groups: {
                ...s.groups,
                [group]: {
                  ...s.groups[group],
                  [pad]: {
                    ...s.groups[group][pad],
                    sample: { ...sample, outPoint: newOutPoint }
                  }
                }
              }
            }));
            return;
          }
        }
        set({ outPoint: newOutPoint });
      },

      // Sound edit - Pitch and reverse - also updates the selected pad's sample
      pitch: 0,
      fineTune: 0,
      reversed: false,
      setPitch: (pitch) => {
        const state = get();
        const newPitch = Math.max(-12, Math.min(12, pitch));

        if (state.selectedPad) {
          const [group, pad] = state.selectedPad.split('-') as [GroupId, PadNumber];
          const sample = state.groups[group][pad].sample;
          if (sample) {
            set((s) => ({
              pitch: newPitch,
              groups: {
                ...s.groups,
                [group]: {
                  ...s.groups[group],
                  [pad]: {
                    ...s.groups[group][pad],
                    sample: { ...sample, pitch: newPitch }
                  }
                }
              }
            }));
            return;
          }
        }
        set({ pitch: newPitch });
      },
      setFineTune: (cents) => {
        const state = get();
        const newFineTune = Math.max(-100, Math.min(100, cents));

        if (state.selectedPad) {
          const [group, pad] = state.selectedPad.split('-') as [GroupId, PadNumber];
          const sample = state.groups[group][pad].sample;
          if (sample) {
            set((s) => ({
              fineTune: newFineTune,
              groups: {
                ...s.groups,
                [group]: {
                  ...s.groups[group],
                  [pad]: {
                    ...s.groups[group][pad],
                    sample: { ...sample, fineTune: newFineTune }
                  }
                }
              }
            }));
            return;
          }
        }
        set({ fineTune: newFineTune });
      },
      setReversed: (reversed) => {
        const state = get();

        if (state.selectedPad) {
          const [group, pad] = state.selectedPad.split('-') as [GroupId, PadNumber];
          const sample = state.groups[group][pad].sample;
          if (sample) {
            set((s) => ({
              reversed,
              groups: {
                ...s.groups,
                [group]: {
                  ...s.groups[group],
                  [pad]: {
                    ...s.groups[group][pad],
                    sample: { ...sample, reversed }
                  }
                }
              }
            }));
            return;
          }
        }
        set({ reversed });
      },
      toggleReversed: () => {
        const state = get();
        const newReversed = !state.reversed;

        if (state.selectedPad) {
          const [group, pad] = state.selectedPad.split('-') as [GroupId, PadNumber];
          const sample = state.groups[group][pad].sample;
          if (sample) {
            set((s) => ({
              reversed: newReversed,
              groups: {
                ...s.groups,
                [group]: {
                  ...s.groups[group],
                  [pad]: {
                    ...s.groups[group][pad],
                    sample: { ...sample, reversed: newReversed }
                  }
                }
              }
            }));
            return;
          }
        }
        set({ reversed: newReversed });
      },

      // Drag and drop
      drag: {
        isDragging: false,
        sourceId: null,
        sourceSample: null,
      },
      dragOperation: 'move',

      startDrag: (sourceId, sample) =>
        set({
          drag: {
            isDragging: true,
            sourceId,
            sourceSample: sample,
          },
        }),

      endDrag: () =>
        set({
          drag: {
            isDragging: false,
            sourceId: null,
            sourceSample: null,
          },
        }),

      setDragOperation: (op) => set({ dragOperation: op }),

      // Sample operations
      moveSample: (fromPad, toPad) => {
        const state = get();
        const sample = getPad(state.groups, fromPad).sample;
        if (!sample) return;

        const [fromGroup, fromNum] = fromPad.split('-') as [GroupId, PadNumber];
        const [toGroup, toNum] = toPad.split('-') as [GroupId, PadNumber];

        set((state) => {
          const newGroups = { ...state.groups };

          // Clear source
          newGroups[fromGroup] = {
            ...newGroups[fromGroup],
            [fromNum]: { ...newGroups[fromGroup][fromNum], sample: null },
          };

          // Set destination
          newGroups[toGroup] = {
            ...newGroups[toGroup],
            [toNum]: { ...newGroups[toGroup][toNum], sample },
          };

          return { groups: newGroups };
        });
      },

      swapSamples: (pad1, pad2) => {
        const state = get();
        const sample1 = getPad(state.groups, pad1).sample;
        const sample2 = getPad(state.groups, pad2).sample;

        const [group1, num1] = pad1.split('-') as [GroupId, PadNumber];
        const [group2, num2] = pad2.split('-') as [GroupId, PadNumber];

        set((state) => {
          const newGroups = { ...state.groups };

          newGroups[group1] = {
            ...newGroups[group1],
            [num1]: { ...newGroups[group1][num1], sample: sample2 },
          };

          newGroups[group2] = {
            ...newGroups[group2],
            [num2]: { ...newGroups[group2][num2], sample: sample1 },
          };

          return { groups: newGroups };
        });
      },

      copySample: (fromPad, toPad) => {
        const state = get();
        const sample = getPad(state.groups, fromPad).sample;
        if (!sample) return;

        const [toGroup, toNum] = toPad.split('-') as [GroupId, PadNumber];

        set((state) => ({
          groups: {
            ...state.groups,
            [toGroup]: {
              ...state.groups[toGroup],
              [toNum]: { ...state.groups[toGroup][toNum], sample: { ...sample } },
            },
          },
        }));
      },

      clearPad: (padId) => {
        const [group, pad] = padId.split('-') as [GroupId, PadNumber];
        set((state) => ({
          groups: {
            ...state.groups,
            [group]: {
              ...state.groups[group],
              [pad]: { ...state.groups[group][pad], sample: null },
            },
          },
        }));
      },

      // Library
      sampleLibrary: [],
      setSampleLibrary: (samples) => set({ sampleLibrary: samples }),
      addSamplesToLibrary: (samples) => set((state) => ({
        sampleLibrary: [...state.sampleLibrary, ...samples]
      })),
      selectedCategory: 'kicks',
      setSelectedCategory: (category) => set({ selectedCategory: category }),
      librarySelection: null,
      setLibrarySelection: (id) => set({ librarySelection: id }),
      localFolderConnected: false,
      setLocalFolderConnected: (connected) => set({ localFolderConnected: connected }),

      // Theme
      currentTheme: defaultTheme,
      setTheme: (theme) => set({ currentTheme: theme }),

      // Batch selection
      batchSelection: new Set(),
      toggleBatchSelect: (padId) =>
        set((state) => {
          const newSelection = new Set(state.batchSelection);
          if (newSelection.has(padId)) {
            newSelection.delete(padId);
          } else {
            newSelection.add(padId);
          }
          return { batchSelection: newSelection };
        }),
      clearBatchSelection: () => set({ batchSelection: new Set() }),

      // CSS Panel
      cssPanel: {
        isOpen: false,
        backgrounds: [],
        activeBackground: null,
        layoutPosition: 'center' as LayoutPosition,
        padBackgrounds: [],
        activePadBackground: null,
        appLogo: null,
        titleLogo: null,
        padImages: [],
      },
      toggleCssPanel: () =>
        set((state) => ({
          cssPanel: { ...state.cssPanel, isOpen: !state.cssPanel.isOpen },
        })),
      addBackground: (dataUrl) =>
        set((state) => {
          const newBackgrounds = [...state.cssPanel.backgrounds, dataUrl];
          localStorage.setItem('riddim-backgrounds', JSON.stringify(newBackgrounds));
          return {
            cssPanel: { ...state.cssPanel, backgrounds: newBackgrounds },
          };
        }),
      removeBackground: (index) =>
        set((state) => {
          const newBackgrounds = state.cssPanel.backgrounds.filter((_, i) => i !== index);
          localStorage.setItem('riddim-backgrounds', JSON.stringify(newBackgrounds));
          const activeBackground =
            state.cssPanel.activeBackground === state.cssPanel.backgrounds[index]
              ? null
              : state.cssPanel.activeBackground;
          if (activeBackground === null) {
            localStorage.removeItem('riddim-active-background');
          }
          return {
            cssPanel: { ...state.cssPanel, backgrounds: newBackgrounds, activeBackground },
          };
        }),
      setActiveBackground: (dataUrl) =>
        set((state) => {
          if (dataUrl) {
            localStorage.setItem('riddim-active-background', dataUrl);
          } else {
            localStorage.removeItem('riddim-active-background');
          }
          return {
            cssPanel: { ...state.cssPanel, activeBackground: dataUrl },
          };
        }),
      initBackgroundsFromStorage: () => {
        const stored = localStorage.getItem('riddim-backgrounds');
        const activeStored = localStorage.getItem('riddim-active-background');
        const layoutStored = localStorage.getItem('riddim-layout-position');
        const padBgStored = localStorage.getItem('riddim-pad-backgrounds');
        const activePadBgStored = localStorage.getItem('riddim-active-pad-background');
        const appLogoStored = localStorage.getItem('riddim-app-logo');
        const titleLogoStored = localStorage.getItem('riddim-title-logo');
        const padImagesStored = localStorage.getItem('riddim-pad-images');
        const backgrounds = stored ? JSON.parse(stored) : [];
        const activeBackground = activeStored || null;
        const layoutPosition = (layoutStored as LayoutPosition) || 'center';
        const padBackgrounds = padBgStored ? JSON.parse(padBgStored) : [];
        const activePadBackground = activePadBgStored ? JSON.parse(activePadBgStored) : null;
        const appLogo = appLogoStored || null;
        const titleLogo = titleLogoStored || null;
        const padImages = padImagesStored ? JSON.parse(padImagesStored) : [];
        set((state) => ({
          cssPanel: { ...state.cssPanel, backgrounds, activeBackground, layoutPosition, padBackgrounds, activePadBackground, appLogo, titleLogo, padImages },
        }));
      },
      clearAllBackgrounds: () => {
        localStorage.removeItem('riddim-backgrounds');
        localStorage.removeItem('riddim-active-background');
        set((state) => ({
          cssPanel: { ...state.cssPanel, backgrounds: [], activeBackground: null },
        }));
      },
      setLayoutPosition: (position) => {
        localStorage.setItem('riddim-layout-position', position);
        set((state) => ({
          cssPanel: { ...state.cssPanel, layoutPosition: position },
        }));
      },

      // Pad background actions
      addPadBackground: (bg) =>
        set((state) => {
          const newPadBackgrounds = [...state.cssPanel.padBackgrounds, bg];
          localStorage.setItem('riddim-pad-backgrounds', JSON.stringify(newPadBackgrounds));
          return {
            cssPanel: { ...state.cssPanel, padBackgrounds: newPadBackgrounds },
          };
        }),

      removePadBackground: (index) =>
        set((state) => {
          const removedBg = state.cssPanel.padBackgrounds[index];
          const newPadBackgrounds = state.cssPanel.padBackgrounds.filter((_, i) => i !== index);
          localStorage.setItem('riddim-pad-backgrounds', JSON.stringify(newPadBackgrounds));
          // Clear active if it was the removed one
          const activePadBackground =
            state.cssPanel.activePadBackground &&
            state.cssPanel.activePadBackground.value === removedBg?.value
              ? null
              : state.cssPanel.activePadBackground;
          if (activePadBackground === null) {
            localStorage.removeItem('riddim-active-pad-background');
          }
          return {
            cssPanel: { ...state.cssPanel, padBackgrounds: newPadBackgrounds, activePadBackground },
          };
        }),

      setActivePadBackground: (bg) =>
        set((state) => {
          if (bg) {
            localStorage.setItem('riddim-active-pad-background', JSON.stringify(bg));
          } else {
            localStorage.removeItem('riddim-active-pad-background');
          }
          return {
            cssPanel: { ...state.cssPanel, activePadBackground: bg },
          };
        }),

      updatePadBackgroundOpacity: (index, opacity) =>
        set((state) => {
          const newPadBackgrounds = [...state.cssPanel.padBackgrounds];
          if (newPadBackgrounds[index]) {
            newPadBackgrounds[index] = { ...newPadBackgrounds[index], opacity };
            localStorage.setItem('riddim-pad-backgrounds', JSON.stringify(newPadBackgrounds));
            // Also update active if it matches
            const activePadBackground =
              state.cssPanel.activePadBackground?.value === newPadBackgrounds[index].value
                ? { ...state.cssPanel.activePadBackground, opacity }
                : state.cssPanel.activePadBackground;
            if (activePadBackground) {
              localStorage.setItem('riddim-active-pad-background', JSON.stringify(activePadBackground));
            }
            return {
              cssPanel: { ...state.cssPanel, padBackgrounds: newPadBackgrounds, activePadBackground },
            };
          }
          return state;
        }),

      clearAllPadBackgrounds: () => {
        localStorage.removeItem('riddim-pad-backgrounds');
        localStorage.removeItem('riddim-active-pad-background');
        set((state) => ({
          cssPanel: { ...state.cssPanel, padBackgrounds: [], activePadBackground: null },
        }));
      },

      // Logo customization
      setAppLogo: (dataUrl) => {
        if (dataUrl) {
          localStorage.setItem('riddim-app-logo', dataUrl);
        } else {
          localStorage.removeItem('riddim-app-logo');
        }
        set((state) => ({
          cssPanel: { ...state.cssPanel, appLogo: dataUrl },
        }));
      },

      setTitleLogo: (dataUrl) => {
        if (dataUrl) {
          localStorage.setItem('riddim-title-logo', dataUrl);
        } else {
          localStorage.removeItem('riddim-title-logo');
        }
        set((state) => ({
          cssPanel: { ...state.cssPanel, titleLogo: dataUrl },
        }));
      },

      // Pad image assets for drag-drop to pads
      addPadImage: (image) =>
        set((state) => {
          const newPadImages = [...state.cssPanel.padImages, image];
          localStorage.setItem('riddim-pad-images', JSON.stringify(newPadImages));
          return {
            cssPanel: { ...state.cssPanel, padImages: newPadImages },
          };
        }),

      removePadImage: (id) =>
        set((state) => {
          const newPadImages = state.cssPanel.padImages.filter((img) => img.id !== id);
          localStorage.setItem('riddim-pad-images', JSON.stringify(newPadImages));
          return {
            cssPanel: { ...state.cssPanel, padImages: newPadImages },
          };
        }),

      clearAllPadImages: () => {
        localStorage.removeItem('riddim-pad-images');
        set((state) => ({
          cssPanel: { ...state.cssPanel, padImages: [] },
        }));
      },

      // Set image on individual pad
      setPadImage: (padId, imageUrl) => {
        const [group, pad] = padId.split('-') as [GroupId, PadNumber];
        set((state) => ({
          groups: {
            ...state.groups,
            [group]: {
              ...state.groups[group],
              [pad]: { ...state.groups[group][pad], imageUrl },
            },
          },
        }));
      },

      // Project management
      projectName: getStoredProjectName() || 'Untitled Project',
      lastFolderPath: getStoredLastFolderPath(),

      setProjectName: (name) => {
        saveProjectName(name);
        set({ projectName: name });
      },

      setLastFolderPath: (path) => {
        if (path) {
          saveLastFolderPath(path);
        }
        set({ lastFolderPath: path });
      },

      saveProject: async () => {
        const state = get();
        console.log('Saving project:', state.projectName);
        console.log('Sample library size:', state.sampleLibrary.length);
        console.log('Groups:', Object.keys(state.groups));

        const project = createProjectFile(
          state.projectName,
          state.groups,
          state.sampleLibrary,
          state.lastFolderPath || undefined
        );
        console.log('Project created, pad assignments:', Object.keys(project.padAssignments).length);
        await saveProjectToFile(project);
        console.log('Project saved');
      },

      saveProjectAs: async () => {
        const state = get();
        // Prompt for new name could be added here, for now use current name
        const project = createProjectFile(
          state.projectName,
          state.groups,
          state.sampleLibrary,
          state.lastFolderPath || undefined
        );
        await saveProjectToFile(project);
      },

      loadProject: async () => {
        try {
          console.log('Loading project...');
          const projectFile = await loadProjectFromFile();
          if (projectFile) {
            console.log('Project file loaded:', projectFile.name);
            console.log('Pad assignments:', Object.keys(projectFile.padAssignments).length);
            console.log('Sample library:', projectFile.sampleLibrary.length);

            const { groups, sampleLibrary, lastFolderPath } = await parseProjectFile(projectFile);
            console.log('Parsed groups:', Object.keys(groups).length);
            console.log('Parsed samples:', sampleLibrary.length);

            set({
              groups,
              sampleLibrary,
              projectName: projectFile.name,
              lastFolderPath: lastFolderPath || null,
              selectedPad: null,
              localFolderConnected: sampleLibrary.length > 0,
              selectedCategory: sampleLibrary.length > 0 ? sampleLibrary[0].category : 'user',
            });
            saveProjectName(projectFile.name);
            if (lastFolderPath) {
              saveLastFolderPath(lastFolderPath);
            }
            console.log('Project loaded successfully');
          } else {
            console.log('No project file selected');
          }
        } catch (err) {
          console.error('Error loading project:', err);
          throw err;
        }
      },

      newProject: () => {
        set({
          groups: initializeGroups(),
          sampleLibrary: [],
          projectName: 'Untitled Project',
          selectedPad: null,
          localFolderConnected: false,
        });
        saveProjectName('Untitled Project');
      },

      // MIDI devices and logging
      midiDevices: [],
      activeDeviceIds: [],
      midiLog: [],

      setMidiDevices: (devices) => set({ midiDevices: devices }),

      toggleMidiDevice: (deviceId) => set((state) => {
        const isActive = state.activeDeviceIds.includes(deviceId);
        return {
          activeDeviceIds: isActive
            ? state.activeDeviceIds.filter(id => id !== deviceId)
            : [...state.activeDeviceIds, deviceId]
        };
      }),

      addMidiLogEntry: (entry) => set((state) => ({
        midiLog: [...state.midiLog.slice(-499), entry] // Keep last 500 entries
      })),

      clearMidiLog: () => set({ midiLog: [] }),

      // Mixer
      mixer: {
        channels: {} as Record<FullPadId, ChannelState>,
        masterVolume: 0.8,
        masterPan: 0,
      },

      setChannelVolume: (padId, volume) => set((state) => ({
        mixer: {
          ...state.mixer,
          channels: {
            ...state.mixer.channels,
            [padId]: {
              ...(state.mixer.channels[padId] || { volume: 0.8, pan: 0, mute: false, solo: false, eqLow: 0, eqHigh: 0 }),
              volume,
            },
          },
        },
      })),

      setChannelPan: (padId, pan) => set((state) => ({
        mixer: {
          ...state.mixer,
          channels: {
            ...state.mixer.channels,
            [padId]: {
              ...(state.mixer.channels[padId] || { volume: 0.8, pan: 0, mute: false, solo: false, eqLow: 0, eqHigh: 0 }),
              pan,
            },
          },
        },
      })),

      toggleChannelMute: (padId) => set((state) => {
        const current = state.mixer.channels[padId] || { volume: 0.8, pan: 0, mute: false, solo: false, eqLow: 0, eqHigh: 0 };
        return {
          mixer: {
            ...state.mixer,
            channels: {
              ...state.mixer.channels,
              [padId]: { ...current, mute: !current.mute },
            },
          },
        };
      }),

      toggleChannelSolo: (padId) => set((state) => {
        const current = state.mixer.channels[padId] || { volume: 0.8, pan: 0, mute: false, solo: false, eqLow: 0, eqHigh: 0 };
        return {
          mixer: {
            ...state.mixer,
            channels: {
              ...state.mixer.channels,
              [padId]: { ...current, solo: !current.solo },
            },
          },
        };
      }),

      setChannelEq: (padId, band, value) => set((state) => {
        const current = state.mixer.channels[padId] || { volume: 0.8, pan: 0, mute: false, solo: false, eqLow: 0, eqHigh: 0 };
        return {
          mixer: {
            ...state.mixer,
            channels: {
              ...state.mixer.channels,
              [padId]: {
                ...current,
                [band === 'low' ? 'eqLow' : 'eqHigh']: value,
              },
            },
          },
        };
      }),

      setMasterVolume: (volume) => set((state) => ({
        mixer: { ...state.mixer, masterVolume: volume },
      })),

      setMasterPan: (pan) => set((state) => ({
        mixer: { ...state.mixer, masterPan: pan },
      })),

      // Active tab
      activeTab: 'sampler',
      setActiveTab: (tab) => set({ activeTab: tab }),

      // Pad display mode
      padDisplayMode: 48,
      setPadDisplayMode: (mode) => set({ padDisplayMode: mode }),
    }),
    { name: 'RiddimTingStore' }
  )
);
