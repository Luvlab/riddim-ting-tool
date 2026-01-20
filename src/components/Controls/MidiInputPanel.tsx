import { useMidiInput } from '../../hooks';
import type { MidiMappingMode } from '../../hooks';
import './MidiInputPanel.css';

export function MidiInputPanel() {
  const {
    isSupported,
    availableInputs,
    selectedInputId,
    selectInput,
    lastNote,
    mappingMode,
    setMappingMode,
    getSelectedDevice,
  } = useMidiInput();

  const selectedDevice = getSelectedDevice();

  if (!isSupported) {
    return (
      <div className="midi-input-panel">
        <div className="midi-not-supported">
          MIDI not supported in this browser
        </div>
      </div>
    );
  }

  return (
    <div className="midi-input-panel">
      <div className="midi-header">
        <span className="midi-label">MIDI IN</span>
        {selectedDevice && (
          <span className={`midi-status ${selectedInputId ? 'connected' : ''}`}>
            {selectedInputId ? '●' : '○'}
          </span>
        )}
      </div>

      <select
        className="midi-select"
        value={selectedInputId || ''}
        onChange={(e) => selectInput(e.target.value || null)}
      >
        <option value="">-- Select MIDI Input --</option>
        {availableInputs.map((device) => (
          <option key={device.id} value={device.id}>
            {device.name}
          </option>
        ))}
      </select>

      {availableInputs.length === 0 && (
        <div className="midi-no-devices">
          No MIDI devices detected
        </div>
      )}

      <div className="midi-options">
        <label className="midi-mode-label">Map:</label>
        <select
          className="midi-mode-select"
          value={mappingMode}
          onChange={(e) => setMappingMode(e.target.value as MidiMappingMode)}
        >
          <option value="ep40">EP-40 (All Notes)</option>
          <option value="extended">Extended (36-83)</option>
          <option value="channel">Channel (1-4)</option>
        </select>
      </div>

      {lastNote && (
        <div className="midi-last-note">
          <span className="note-label">Last:</span>
          <span className="note-value">
            N{lastNote.note} V{lastNote.velocity} Ch{lastNote.channel + 1}
          </span>
        </div>
      )}
    </div>
  );
}
