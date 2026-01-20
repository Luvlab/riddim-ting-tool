import { useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { useStore } from '../../store/useStore';
import { playSample, getAudioDuration, generateWaveformData } from '../../utils/audio';
import type { Sample, SampleCategory } from '../../types';
import { CATEGORY_RANGES } from '../../types';
import './Library.css';

// All web-friendly audio formats
const AUDIO_FORMATS = ['wav', 'mp3', 'ogg', 'flac', 'm4a', 'aac', 'webm', 'aiff', 'opus'];
const AUDIO_ACCEPT = `audio/*,${AUDIO_FORMATS.map(f => `.${f}`).join(',')}`;
const AUDIO_REGEX = new RegExp(`\\.(${AUDIO_FORMATS.join('|')})$`, 'i');

const CATEGORIES: { id: SampleCategory; label: string; range: string }[] = [
  { id: 'kicks', label: 'KICKS', range: '1-99' },
  { id: 'snares', label: 'SNARES', range: '100-199' },
  { id: 'cymbals', label: 'CYMBALS', range: '200-299' },
  { id: 'perc', label: 'PERC', range: '300-399' },
  { id: 'bass', label: 'BASS', range: '400-499' },
  { id: 'leads', label: 'LEADS', range: '500-599' },
  { id: 'skanks', label: 'SKANKS', range: '600-699' },
  { id: 'vox_fx', label: 'VOX & FX', range: '700-799' },
  { id: 'loops', label: 'LOOPS', range: '800-899' },
  { id: 'user', label: 'USER', range: '900-999' },
];

export function Library() {
  const {
    sampleLibrary,
    selectedCategory,
    setSelectedCategory,
    librarySelection,
    setLibrarySelection,
    addSamplesToLibrary,
    localFolderConnected,
    setLocalFolderConnected,
  } = useStore();

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter samples by current category
  const [min, max] = CATEGORY_RANGES[selectedCategory];
  const filteredSamples = sampleLibrary.filter(
    (s) => s.id >= min && s.id <= max
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!librarySelection) return;

    const currentIndex = filteredSamples.findIndex((s) => s.id === librarySelection);
    if (currentIndex === -1) return;

    if (e.key === 'ArrowUp' && currentIndex > 0) {
      setLibrarySelection(filteredSamples[currentIndex - 1].id);
    } else if (e.key === 'ArrowDown' && currentIndex < filteredSamples.length - 1) {
      setLibrarySelection(filteredSamples[currentIndex + 1].id);
    } else if (e.key === ' ') {
      e.preventDefault();
      const sample = filteredSamples.find((s) => s.id === librarySelection);
      if (sample) {
        playSample(sample, `library-${sample.id}`);
      }
    }
  };

  const handleConnectFolder = async () => {
    // Use File System Access API if available
    if ('showDirectoryPicker' in window) {
      try {
        const dirHandle = await (window as any).showDirectoryPicker();
        await loadSamplesFromDirectory(dirHandle);
        setLocalFolderConnected(true);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          console.error('Failed to open folder:', err);
        }
      }
    } else {
      // Fallback to file input
      fileInputRef.current?.click();
    }
  };

  const loadSamplesFromDirectory = async (dirHandle: FileSystemDirectoryHandle) => {
    const samples: Sample[] = [];
    let nextId = 900; // Start in user category

    // @ts-expect-error - FileSystemDirectoryHandle.values() is not fully typed yet
    for await (const entry of dirHandle.values()) {
      if (entry.kind === 'file') {
        const file = await entry.getFile();
        if (file.type.startsWith('audio/') || AUDIO_REGEX.test(file.name)) {
          const arrayBuffer = await file.arrayBuffer();
          const [duration, waveformData] = await Promise.all([
            getAudioDuration(arrayBuffer),
            generateWaveformData(arrayBuffer),
          ]);

          samples.push({
            id: nextId++,
            name: file.name.replace(/\.[^/.]+$/, '').toUpperCase(),
            category: 'user',
            duration,
            size: file.size,
            audioData: arrayBuffer,
            waveformData,
          });
        }
      }
    }

    if (samples.length > 0) {
      addSamplesToLibrary(samples);
      setSelectedCategory('user');
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const samples: Sample[] = [];
    let nextId = 900;

    for (const file of Array.from(files)) {
      if (file.type.startsWith('audio/') || AUDIO_REGEX.test(file.name)) {
        const arrayBuffer = await file.arrayBuffer();
        const [duration, waveformData] = await Promise.all([
          getAudioDuration(arrayBuffer),
          generateWaveformData(arrayBuffer),
        ]);

        samples.push({
          id: nextId++,
          name: file.name.replace(/\.[^/.]+$/, '').toUpperCase(),
          category: 'user',
          duration,
          size: file.size,
          audioData: arrayBuffer,
          waveformData,
        });
      }
    }

    if (samples.length > 0) {
      addSamplesToLibrary(samples);
      setLocalFolderConnected(true);
      setSelectedCategory('user');
    }

    // Reset input
    e.target.value = '';
  };

  return (
    <div className="library" onKeyDown={handleKeyDown} tabIndex={0}>
      <div className="library-header">
        <h3>SAMPLE LIBRARY</h3>
        <div className="library-source-toggle">
          <button
            className={`source-btn ${!localFolderConnected ? 'active' : ''}`}
            onClick={() => setLocalFolderConnected(false)}
            title="EP-40 Device"
          >
            EP-40
          </button>
          <button
            className={`source-btn ${localFolderConnected ? 'active' : ''}`}
            onClick={handleConnectFolder}
            title="Load from local folder"
          >
            LOCAL
          </button>
        </div>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={AUDIO_ACCEPT}
        onChange={handleFileInputChange}
        style={{ display: 'none' }}
        // @ts-ignore - webkitdirectory is a valid attribute
        webkitdirectory=""
      />

      <div className="library-content">
        {/* Sample list */}
        <div className="library-list">
          {filteredSamples.length === 0 ? (
            <div className="library-empty">No samples in this category</div>
          ) : (
            filteredSamples.map((sample) => (
              <LibraryItem
                key={sample.id}
                sample={sample}
                isSelected={librarySelection === sample.id}
                onSelect={() => setLibrarySelection(sample.id)}
              />
            ))
          )}
        </div>

        {/* Category tabs */}
        <div className="library-categories">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              className={`category-btn ${selectedCategory === cat.id ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              <span className="category-label">{cat.label}</span>
              <span className="category-range">{cat.range}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="library-footer">
        <span>↑↓ Navigate</span>
        <span>SPACE Preview</span>
        <span>Drag to assign</span>
      </div>
      <div className="library-formats">
        <span>Formats: {AUDIO_FORMATS.map(f => f.toUpperCase()).join(', ')}</span>
      </div>
    </div>
  );
}

interface LibraryItemProps {
  sample: Sample;
  isSelected: boolean;
  onSelect: () => void;
}

function LibraryItem({ sample, isSelected, onSelect }: LibraryItemProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `library-${sample.id}`,
    data: {
      type: 'library',
      sample,
    },
  });

  const handleDoubleClick = () => {
    playSample(sample, `library-${sample.id}`);
  };

  return (
    <div
      ref={setNodeRef}
      className={`library-item ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''}`}
      onClick={onSelect}
      onDoubleClick={handleDoubleClick}
      {...attributes}
      {...listeners}
    >
      <span className="item-number">{sample.id.toString().padStart(3, '0')}</span>
      <span className="item-name">{sample.name}</span>
      <span className="item-duration">{sample.duration.toFixed(1)}s</span>
      <span className="item-size">{(sample.size / 1024).toFixed(1)}KB</span>
    </div>
  );
}
