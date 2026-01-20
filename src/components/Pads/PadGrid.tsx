import { useState } from 'react';
import { useStore } from '../../store/useStore';
import { Pad } from './Pad';
import type { PadNumber, Sample, FullPadId, SampleCategory } from '../../types';
import { GROUP_IDS, CATEGORY_RANGES } from '../../types';
import './PadGrid.css';

type SortOrder = 'name-asc' | 'name-desc' | 'newest' | 'oldest' | 'size-asc' | 'size-desc';

const PAD_FILL_ORDER: PadNumber[] = ['10', '11', '0', '7', '8', '9', '4', '5', '6', '1', '2', '3'];

function sortSamples(samples: Sample[], order: SortOrder): Sample[] {
  const sorted = [...samples];
  switch (order) {
    case 'name-asc':
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case 'name-desc':
      return sorted.sort((a, b) => b.name.localeCompare(a.name));
    case 'newest':
      return sorted.sort((a, b) => b.id - a.id);
    case 'oldest':
      return sorted.sort((a, b) => a.id - b.id);
    case 'size-asc':
      return sorted.sort((a, b) => a.size - b.size);
    case 'size-desc':
      return sorted.sort((a, b) => b.size - a.size);
    default:
      return sorted;
  }
}

function filterSamplesByCategory(samples: Sample[], category: SampleCategory): Sample[] {
  const [min, max] = CATEGORY_RANGES[category];
  return samples.filter((s) => s.id >= min && s.id <= max);
}

export function PadGrid() {
  const { dragOperation, sampleLibrary, selectedCategory, setPadSample, groups, clearPad } = useStore();
  const [sortOrder, setSortOrder] = useState<SortOrder>('name-asc');

  const handleFillAllPads = () => {
    // Filter by selected category first, then sort
    const filteredSamples = filterSamplesByCategory(sampleLibrary, selectedCategory);
    const sortedSamples = sortSamples(filteredSamples, sortOrder);
    let sampleIndex = 0;

    for (const groupId of GROUP_IDS) {
      for (const padNum of PAD_FILL_ORDER) {
        if (sampleIndex < sortedSamples.length) {
          setPadSample(`${groupId}-${padNum}` as FullPadId, sortedSamples[sampleIndex]);
          sampleIndex++;
        }
      }
    }
  };

  const handleClearAllPads = () => {
    if (window.confirm('Clear all pads? This cannot be undone.')) {
      for (const groupId of GROUP_IDS) {
        for (const padNum of PAD_FILL_ORDER) {
          clearPad(`${groupId}-${padNum}` as FullPadId);
        }
      }
    }
  };

  const filledPadCount = GROUP_IDS.reduce((total, groupId) => {
    return total + Object.values(groups[groupId]).filter(p => p.sample).length;
  }, 0);

  return (
    <div className="pad-grid-container" tabIndex={0}>
        {/* Pad controls header */}
        <div className="pad-controls-header">
          <div className="pad-fill-controls">
            <button className="fill-btn" onClick={handleFillAllPads} title="Fill all pads with library samples">
              FILL
            </button>
            <select
              className="sort-select"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as SortOrder)}
              title="Sort order for filling"
            >
              <option value="name-asc">A → Z</option>
              <option value="name-desc">Z → A</option>
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="size-asc">Smallest</option>
              <option value="size-desc">Largest</option>
            </select>
            <button className="clear-btn" onClick={handleClearAllPads} title="Clear all pads">
              CLEAR
            </button>
          </div>
          <div className="pad-stats">
            {filledPadCount}/48
          </div>
        </div>

        {/* Key commands and drag mode */}
        <div className="drag-mode-indicator">
          <span className="key-commands">
            Drag: Move | ⌥+Drag: Copy | ⌘+Drag: Swap
          </span>
          <span className="current-mode">
            {dragOperation === 'move' && '● Move'}
            {dragOperation === 'copy' && '● Copy'}
            {dragOperation === 'swap' && '● Swap'}
          </span>
        </div>

        {/* All 4 groups displayed side by side */}
        <div className="all-groups">
          {GROUP_IDS.map((groupId) => (
            <div
              key={groupId}
              className="group-section active"
            >
              <div className="group-header">{groupId}</div>
              <div className="pad-grid">
                {/* 3x4 grid: 12 pads all same size */}
                {/* Row 1: 10, 11, 0 */}
                {(['10', '11', '0'] as PadNumber[]).map((padNum) => (
                  <Pad key={`${groupId}-${padNum}`} groupId={groupId} padNumber={padNum} />
                ))}
                {/* Row 2: 7, 8, 9 */}
                {(['7', '8', '9'] as PadNumber[]).map((padNum) => (
                  <Pad key={`${groupId}-${padNum}`} groupId={groupId} padNumber={padNum} />
                ))}
                {/* Row 3: 4, 5, 6 */}
                {(['4', '5', '6'] as PadNumber[]).map((padNum) => (
                  <Pad key={`${groupId}-${padNum}`} groupId={groupId} padNumber={padNum} />
                ))}
                {/* Row 4: 1, 2, 3 */}
                {(['1', '2', '3'] as PadNumber[]).map((padNum) => (
                  <Pad key={`${groupId}-${padNum}`} groupId={groupId} padNumber={padNum} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
  );
}
