import { useEffect, useRef } from 'react';
import { useStore } from '../../store/useStore';
import './MidiPanel.css';

export function MidiPanel() {
  const {
    midiDevices,
    activeDeviceIds,
    midiLog,
    toggleMidiDevice,
    clearMidiLog,
  } = useStore();

  const logRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [midiLog]);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    });
  };

  const getMidiTypeName = (type: string) => {
    switch (type) {
      case 'noteon': return 'NOTE ON';
      case 'noteoff': return 'NOTE OFF';
      case 'cc': return 'CC';
      case 'pitchbend': return 'PITCH';
      case 'programchange': return 'PGM';
      default: return type.toUpperCase();
    }
  };

  const getDirectionClass = (direction: 'in' | 'out') => {
    return direction === 'in' ? 'midi-in' : 'midi-out';
  };

  return (
    <div className="midi-panel">
      {/* Device Selector */}
      <div className="midi-devices-section">
        <div className="section-header">
          <span className="section-title">MIDI DEVICES</span>
          <span className="device-count">{activeDeviceIds.length} active</span>
        </div>
        <div className="midi-device-list">
          {midiDevices.length === 0 ? (
            <div className="no-devices">No MIDI devices detected</div>
          ) : (
            midiDevices.map((device) => (
              <label key={device.id} className="midi-device-item">
                <input
                  type="checkbox"
                  checked={activeDeviceIds.includes(device.id)}
                  onChange={() => toggleMidiDevice(device.id)}
                />
                <span className="device-info">
                  <span className="device-name">{device.name}</span>
                  <span className="device-manufacturer">{device.manufacturer || 'Unknown'}</span>
                </span>
                <span className={`device-type ${device.type}`}>{device.type}</span>
              </label>
            ))
          )}
        </div>
      </div>

      {/* MIDI Log */}
      <div className="midi-log-section">
        <div className="section-header">
          <span className="section-title">MIDI LOG</span>
          <button className="clear-log-btn" onClick={clearMidiLog}>
            CLEAR
          </button>
        </div>
        <div className="midi-log" ref={logRef}>
          {midiLog.length === 0 ? (
            <div className="log-empty">Waiting for MIDI messages...</div>
          ) : (
            midiLog.map((entry, index) => (
              <div key={index} className={`log-entry ${getDirectionClass(entry.direction)}`}>
                <span className="log-time">{formatTime(entry.timestamp)}</span>
                <span className={`log-direction ${entry.direction}`}>
                  {entry.direction === 'in' ? '>' : '<'}
                </span>
                <span className="log-type">{getMidiTypeName(entry.type)}</span>
                <span className="log-channel">CH{entry.channel}</span>
                {entry.note !== undefined && (
                  <span className="log-note">N{entry.note}</span>
                )}
                {entry.velocity !== undefined && (
                  <span className="log-velocity">V{entry.velocity}</span>
                )}
                {entry.value !== undefined && entry.note === undefined && (
                  <span className="log-value">V{entry.value}</span>
                )}
                <span className="log-device">{entry.deviceName}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
