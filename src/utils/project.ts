// Project save/load utilities
import type {
  Sample,
  SerializedSample,
  ProjectFile,
  FullPadId,
  GroupId,
  PadNumber,
  PadState,
} from '../types';
import { GROUP_IDS, PAD_NUMBERS, createPadId } from '../types';
import { generateWaveformData } from './audio';

const PROJECT_VERSION = '1.0';

// Convert ArrayBuffer to base64 string
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Convert base64 string to ArrayBuffer
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

// Serialize a sample (convert ArrayBuffer to base64)
function serializeSample(sample: Sample): SerializedSample {
  return {
    id: sample.id,
    name: sample.name,
    category: sample.category,
    duration: sample.duration,
    size: sample.size,
    audioDataBase64: sample.audioData ? arrayBufferToBase64(sample.audioData) : undefined,
    waveformData: sample.waveformData,
    inPoint: sample.inPoint,
    outPoint: sample.outPoint,
  };
}

// Deserialize a sample (convert base64 back to ArrayBuffer)
async function deserializeSample(serialized: SerializedSample): Promise<Sample> {
  const sample: Sample = {
    id: serialized.id,
    name: serialized.name,
    category: serialized.category,
    duration: serialized.duration,
    size: serialized.size,
    waveformData: serialized.waveformData,
    inPoint: serialized.inPoint,
    outPoint: serialized.outPoint,
  };

  if (serialized.audioDataBase64) {
    sample.audioData = base64ToArrayBuffer(serialized.audioDataBase64);
    // Regenerate waveform if missing
    if (!sample.waveformData) {
      sample.waveformData = await generateWaveformData(sample.audioData);
    }
  }

  return sample;
}

// Create a project file from current state
export function createProjectFile(
  projectName: string,
  groups: Record<GroupId, Record<PadNumber, PadState>>,
  sampleLibrary: Sample[],
  lastFolderPath?: string
): ProjectFile {
  const padAssignments: Record<FullPadId, SerializedSample | null> = {} as Record<FullPadId, SerializedSample | null>;

  // Serialize all pad assignments
  for (const groupId of GROUP_IDS) {
    for (const padNum of PAD_NUMBERS) {
      const fullId = createPadId(groupId, padNum);
      const pad = groups[groupId][padNum];
      padAssignments[fullId] = pad.sample ? serializeSample(pad.sample) : null;
    }
  }

  // Serialize sample library
  const serializedLibrary = sampleLibrary.map(serializeSample);

  return {
    version: PROJECT_VERSION,
    name: projectName,
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    lastFolderPath,
    padAssignments,
    sampleLibrary: serializedLibrary,
  };
}

// Save project to a file
export async function saveProjectToFile(project: ProjectFile): Promise<void> {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: 'application/json' });

  if ('showSaveFilePicker' in window) {
    try {
      const handle = await (window as any).showSaveFilePicker({
        suggestedName: `${project.name}.riddim`,
        types: [
          {
            description: 'Riddim Project',
            accept: { 'application/json': ['.riddim'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        throw err;
      }
    }
  } else {
    // Fallback for browsers without File System Access API
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}.riddim`;
    a.click();
    URL.revokeObjectURL(url);
  }
}

// Load project from a file
export async function loadProjectFromFile(): Promise<ProjectFile | null> {
  if ('showOpenFilePicker' in window) {
    try {
      const [handle] = await (window as any).showOpenFilePicker({
        types: [
          {
            description: 'Riddim Project',
            accept: { 'application/json': ['.riddim'] },
          },
        ],
      });
      const file = await handle.getFile();
      const text = await file.text();
      return JSON.parse(text) as ProjectFile;
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        throw err;
      }
      return null;
    }
  } else {
    // Fallback using file input
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.riddim,application/json';
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const text = await file.text();
          resolve(JSON.parse(text) as ProjectFile);
        } else {
          resolve(null);
        }
      };
      input.click();
    });
  }
}

// Parse loaded project and restore state
export async function parseProjectFile(project: ProjectFile): Promise<{
  groups: Record<GroupId, Record<PadNumber, PadState>>;
  sampleLibrary: Sample[];
  lastFolderPath?: string;
}> {
  // Deserialize sample library
  const sampleLibrary = await Promise.all(
    project.sampleLibrary.map(deserializeSample)
  );

  // Initialize groups
  const groups = {} as Record<GroupId, Record<PadNumber, PadState>>;
  for (const groupId of GROUP_IDS) {
    groups[groupId] = {} as Record<PadNumber, PadState>;
    for (const padNum of PAD_NUMBERS) {
      const fullId = createPadId(groupId, padNum);
      const serializedSample = project.padAssignments[fullId];
      const sample = serializedSample ? await deserializeSample(serializedSample) : null;

      groups[groupId][padNum] = {
        id: fullId,
        sample,
        isPlaying: false,
        isSelected: false,
      };
    }
  }

  return {
    groups,
    sampleLibrary,
    lastFolderPath: project.lastFolderPath,
  };
}

// Store project name in localStorage
export function saveProjectName(name: string): void {
  localStorage.setItem('riddim-project-name', name);
}

export function getStoredProjectName(): string | null {
  return localStorage.getItem('riddim-project-name');
}

// Store last folder path
export function saveLastFolderPath(path: string): void {
  localStorage.setItem('riddim-last-folder', path);
}

export function getStoredLastFolderPath(): string | null {
  return localStorage.getItem('riddim-last-folder');
}
