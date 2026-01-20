import { useDraggable, useDroppable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useStore } from '../../store/useStore';
import { playSample } from '../../utils/audio';
import type { FullPadId, PadNumber, GroupId, PadBackground } from '../../types';
import './Pad.css';

// Keyboard shortcuts for each pad (Swedish keyboard layout)
const PAD_KEYS: Record<GroupId, Record<PadNumber, string>> = {
  A: { '10': '1', '11': '2', '0': '3', '7': 'Q', '8': 'W', '9': 'E', '4': 'A', '5': 'S', '6': 'D', '1': '<', '2': 'Z', '3': 'X' },
  B: { '10': '4', '11': '5', '0': '6', '7': 'R', '8': 'T', '9': 'Y', '4': 'F', '5': 'G', '6': 'H', '1': 'C', '2': 'V', '3': 'B' },
  C: { '10': '7', '11': '8', '0': '9', '7': 'U', '8': 'I', '9': 'O', '4': 'J', '5': 'K', '6': 'L', '1': 'N', '2': 'M', '3': ',' },
  D: { '10': 'P', '11': 'Å', '0': '¨', '7': 'Ö', '8': 'Ä', '9': "'", '4': '.', '5': '-', '6': '§', '1': '', '2': '', '3': '' },
};

interface PadProps {
  groupId: GroupId;
  padNumber: PadNumber;
}

export function Pad({ groupId, padNumber }: PadProps) {
  const fullPadId: FullPadId = `${groupId}-${padNumber}`;
  const { groups, selectPad, dragOperation, currentTheme, batchSelection, toggleBatchSelect, setPadPlaying, cssPanel } = useStore();
  const pad = groups[groupId][padNumber];
  const isInBatch = batchSelection.has(fullPadId);
  const activePadBg: PadBackground | null = cssPanel.activePadBackground;

  // Make pad draggable if it has a sample
  const {
    attributes: dragAttributes,
    listeners: dragListeners,
    setNodeRef: setDragRef,
    transform,
    isDragging,
  } = useDraggable({
    id: `pad-${fullPadId}`,
    data: {
      type: 'pad',
      padId: fullPadId,
      sample: pad.sample,
    },
    disabled: !pad.sample,
  });

  // Make pad a drop target
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `drop-${fullPadId}`,
    data: {
      type: 'pad',
      padId: fullPadId,
    },
  });

  // Combine refs
  const setRefs = (node: HTMLElement | null) => {
    setDragRef(node);
    setDropRef(node);
  };

  const handleClick = (e: React.MouseEvent) => {
    if (e.shiftKey) {
      toggleBatchSelect(fullPadId);
    } else {
      selectPad(fullPadId);
    }
  };

  // Calculate actual play duration accounting for pitch
  const getPlayDuration = () => {
    if (!pad.sample) return 0;
    const inPoint = pad.sample.inPoint ?? 0;
    const outPoint = pad.sample.outPoint ?? 1;
    const pitch = pad.sample.pitch ?? 0;
    const fineTune = pad.sample.fineTune ?? 0;
    const totalCents = (pitch * 100) + fineTune;
    const playbackRate = Math.pow(2, totalCents / 1200);
    return ((outPoint - inPoint) * pad.sample.duration * 1000) / playbackRate;
  };

  const handleDoubleClick = async () => {
    if (pad.sample && pad.sample.audioData) {
      setPadPlaying(fullPadId, true);
      await playSample(pad.sample, fullPadId);
      setTimeout(() => {
        setPadPlaying(fullPadId, false);
      }, getPlayDuration());
    }
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    // Play on mouse down (like MPC pads)
    if (e.button === 0 && !e.shiftKey && pad.sample && pad.sample.audioData) {
      setPadPlaying(fullPadId, true);
      playSample(pad.sample, fullPadId);
    }
  };

  const handleMouseUp = () => {
    if (pad.sample) {
      // For one-shot samples, let them play through
      setTimeout(() => {
        setPadPlaying(fullPadId, false);
      }, getPlayDuration());
    }
  };

  // Compute base background color
  const baseColor = pad.sample
    ? pad.isPlaying
      ? currentTheme.colors.padPlaying
      : isOver
      ? currentTheme.colors.padActive
      : currentTheme.colors.padFilled
    : isOver
    ? currentTheme.colors.padActive
    : currentTheme.colors.padEmpty;

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
    backgroundColor: baseColor,
  };

  // Custom background overlay style (global for all pads)
  const bgOverlayStyle: React.CSSProperties | null = activePadBg
    ? activePadBg.type === 'color'
      ? {
          backgroundColor: activePadBg.value,
          opacity: activePadBg.opacity,
        }
      : {
          backgroundImage: `url(${activePadBg.value})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          opacity: activePadBg.opacity,
        }
    : null;

  // Individual pad image (from drag-drop) - takes precedence over global
  const padImageUrl = pad.imageUrl;

  const keyHint = PAD_KEYS[groupId][padNumber];

  return (
    <div
      ref={setRefs}
      className={`pad ${pad.isSelected ? 'selected' : ''} ${isInBatch ? 'batch-selected' : ''} ${isDragging ? 'dragging' : ''} ${pad.isPlaying ? 'playing' : ''} ${pad.sample ? 'has-sample' : ''} ${activePadBg || padImageUrl ? 'has-custom-bg' : ''}`}
      style={style}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      {...dragAttributes}
      {...dragListeners}
    >
      {/* Custom background overlay (global) - only if no individual pad image */}
      {bgOverlayStyle && !padImageUrl && (
        <div className="pad-bg-overlay" style={bgOverlayStyle} />
      )}

      {/* Individual pad image (takes precedence over global bg) */}
      {padImageUrl && (
        <div className="pad-image-overlay" style={{ backgroundImage: `url(${padImageUrl})` }} />
      )}

      {/* Top row: Group + Pad number and keyboard hint */}
      <div className="pad-header">
        <span className="pad-id">{groupId}{padNumber}</span>
        {keyHint && <span className="pad-key-hint">{keyHint}</span>}
      </div>

      {/* Center: Sample number (big) */}
      {pad.sample ? (
        <div className="pad-sample-number">
          {pad.sample.id.toString().padStart(3, '0')}
        </div>
      ) : (
        <div className="pad-empty-indicator">—</div>
      )}

      {/* Bottom: Sample name (truncated) */}
      {pad.sample && (
        <div className="pad-sample-name">
          {pad.sample.name.length > 8 ? pad.sample.name.slice(0, 8) : pad.sample.name}
        </div>
      )}

      {isOver && (
        <div className="drop-indicator">
          {dragOperation === 'move' && '→'}
          {dragOperation === 'swap' && '⇄'}
          {dragOperation === 'copy' && '+'}
        </div>
      )}
    </div>
  );
}
