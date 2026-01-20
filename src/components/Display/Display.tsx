import { useState, useRef, useCallback } from 'react';
import { useStore } from '../../store/useStore';
import { Waveform } from './Waveform';
import { playSample, stopSample } from '../../utils/audio';
import { parsePadId } from '../../types';
import './Display.css';

export function Display() {
  const {
    selectedPad,
    groups,
    device,
    inPoint,
    outPoint,
    setInPoint,
    setOutPoint,
    pitch,
    fineTune,
    reversed,
    setPitch,
    setFineTune,
    toggleReversed,
  } = useStore();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isDraggingIn, setIsDraggingIn] = useState(false);
  const [isDraggingOut, setIsDraggingOut] = useState(false);
  const waveformRef = useRef<HTMLDivElement>(null);

  // Get current pad from groups structure
  const getCurrentPad = () => {
    if (!selectedPad) return null;
    const { group, pad } = parsePadId(selectedPad);
    return groups[group][pad];
  };

  const currentPad = getCurrentPad();
  const sample = currentPad?.sample;

  const handlePlayPreview = async () => {
    if (!sample || !sample.audioData) return;

    if (isPlaying) {
      stopSample('preview');
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      await playSample({ ...sample, inPoint, outPoint, reversed, pitch, fineTune }, 'preview');
      // Calculate actual play duration with pitch adjustment
      const pitchRate = Math.pow(2, ((pitch * 100) + fineTune) / 1200);
      const playDuration = ((outPoint - inPoint) * sample.duration * 1000) / pitchRate;
      setTimeout(() => setIsPlaying(false), playDuration);
    }
  };

  // Handle marker drag
  const handleMarkerDrag = useCallback((e: MouseEvent | React.MouseEvent, isShiftHeld: boolean) => {
    if (!waveformRef.current) return;

    const rect = waveformRef.current.getBoundingClientRect();
    const x = ('clientX' in e ? e.clientX : 0) - rect.left;
    let percent = Math.max(0, Math.min(1, x / rect.width));

    // Shift key for fine control (0.001 increments)
    if (isShiftHeld) {
      const step = 0.001;
      percent = Math.round(percent / step) * step;
    } else {
      // Normal step (0.01 increments)
      const step = 0.01;
      percent = Math.round(percent / step) * step;
    }

    return percent;
  }, []);

  const handleInMarkerMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingIn(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const percent = handleMarkerDrag(moveEvent, moveEvent.shiftKey);
      if (percent !== undefined) {
        setInPoint(percent);
      }
    };

    const handleMouseUp = () => {
      setIsDraggingIn(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  const handleOutMarkerMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDraggingOut(true);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const percent = handleMarkerDrag(moveEvent, moveEvent.shiftKey);
      if (percent !== undefined) {
        setOutPoint(percent);
      }
    };

    const handleMouseUp = () => {
      setIsDraggingOut(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Handle slider changes with shift for fine control
  const handlePitchChange = (e: React.ChangeEvent<HTMLInputElement>, isShift: boolean) => {
    const value = parseFloat(e.target.value);
    if (isShift) {
      // Fine control: 0.1 semitone steps
      const step = 0.1;
      setPitch(Math.round(value / step) * step);
    } else {
      setPitch(Math.round(value));
    }
  };

  const handleFineTuneChange = (e: React.ChangeEvent<HTMLInputElement>, isShift: boolean) => {
    const value = parseFloat(e.target.value);
    if (isShift) {
      // Fine control: 1 cent steps
      setPitch(Math.round(value));
    } else {
      // Normal: 5 cent steps
      const step = 5;
      setFineTune(Math.round(value / step) * step);
    }
  };

  const handleInSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const step = e.shiftKey ? 0.001 : 0.01;
    const value = parseFloat(e.target.value);
    setInPoint(Math.round(value / step) * step);
  };

  const handleOutSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const step = e.shiftKey ? 0.001 : 0.01;
    const value = parseFloat(e.target.value);
    setOutPoint(Math.round(value / step) * step);
  };

  return (
    <div className="display sound-edit-window">
      {/* Left: Waveform with draggable markers */}
      <div className="display-waveform-container">
        <div className="display-waveform" ref={waveformRef}>
          {sample ? (
            <>
              <Waveform
                data={sample.waveformData || []}
                inPoint={inPoint}
                outPoint={outPoint}
              />
              {/* IN/OUT markers overlay - draggable */}
              <div className="waveform-markers">
                <div
                  className={`marker in-marker ${isDraggingIn ? 'dragging' : ''}`}
                  style={{ left: `${inPoint * 100}%` }}
                  onMouseDown={handleInMarkerMouseDown}
                >
                  <div className="marker-handle">IN</div>
                </div>
                <div
                  className={`marker out-marker ${isDraggingOut ? 'dragging' : ''}`}
                  style={{ left: `${outPoint * 100}%` }}
                  onMouseDown={handleOutMarkerMouseDown}
                >
                  <div className="marker-handle">OUT</div>
                </div>
                <div
                  className="selection-region"
                  style={{
                    left: `${inPoint * 100}%`,
                    width: `${(outPoint - inPoint) * 100}%`
                  }}
                />
              </div>
            </>
          ) : (
            <div className="waveform-placeholder">
              {selectedPad ? 'Empty pad' : 'Select a pad to edit'}
            </div>
          )}
        </div>
      </div>

      {/* Right: Controls panel */}
      <div className="display-controls-panel">
        {/* Sample info */}
        <div className="display-info-row">
          <div className="info-section pad-info">
            <span className="info-label">PAD</span>
            <span className="info-value pad-indicator">{selectedPad || '--'}</span>
          </div>
          {sample && (
            <>
              <div className="info-section">
                <span className="info-label">NO.</span>
                <span className="info-value">{sample.id.toString().padStart(3, '0')}</span>
              </div>
              <div className="info-section sample-name-section">
                <span className="sample-name">{sample.name}</span>
              </div>
            </>
          )}
        </div>

        {/* IN/OUT Controls */}
        <div className="control-row">
          <div className="control-group">
            <label className="control-label">IN</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.001"
              value={inPoint}
              onChange={handleInSliderChange}
              className="control-slider"
              disabled={!sample}
            />
            <span className="control-value">{(inPoint * (sample?.duration || 0)).toFixed(3)}s</span>
          </div>

          <div className="control-group">
            <label className="control-label">OUT</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.001"
              value={outPoint}
              onChange={handleOutSliderChange}
              className="control-slider"
              disabled={!sample}
            />
            <span className="control-value">{(outPoint * (sample?.duration || 0)).toFixed(3)}s</span>
          </div>

          <div className="control-group length-display">
            <span className="control-label">LEN</span>
            <span className="control-value highlight">
              {sample ? ((outPoint - inPoint) * sample.duration).toFixed(3) : '0.000'}s
            </span>
          </div>
        </div>

        {/* Pitch Controls */}
        <div className="control-row">
          <div className="control-group pitch-control">
            <label className="control-label">PITCH</label>
            <input
              type="range"
              min="-12"
              max="12"
              step="0.1"
              value={pitch}
              onChange={(e) => handlePitchChange(e, false)}
              onMouseDown={(e) => e.shiftKey && handlePitchChange(e as any, true)}
              className="control-slider"
              disabled={!sample}
            />
            <span className="control-value">{pitch > 0 ? '+' : ''}{pitch.toFixed(1)} st</span>
          </div>

          <div className="control-group fine-tune-control">
            <label className="control-label">FINE</label>
            <input
              type="range"
              min="-100"
              max="100"
              step="1"
              value={fineTune}
              onChange={(e) => handleFineTuneChange(e, false)}
              onMouseDown={(e) => e.shiftKey && handleFineTuneChange(e as any, true)}
              className="control-slider"
              disabled={!sample}
            />
            <span className="control-value">{fineTune > 0 ? '+' : ''}{fineTune} ct</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="control-row actions-row">
          <button
            className={`action-btn reverse-btn ${reversed ? 'active' : ''}`}
            onClick={toggleReversed}
            disabled={!sample}
            title="Reverse sample"
          >
            {reversed ? 'REVERSED' : 'REVERSE'}
          </button>

          <button
            className={`action-btn preview-btn ${isPlaying ? 'playing' : ''}`}
            onClick={handlePlayPreview}
            disabled={!sample || !sample.audioData}
          >
            {isPlaying ? 'STOP' : 'PLAY'}
          </button>
        </div>

        {/* Device status */}
        <div className="device-status">
          {device.connected ? (
            <>
              <span className="status-dot connected" />
              {device.deviceName}
            </>
          ) : (
            <>
              <span className="status-dot disconnected" />
              Not connected
            </>
          )}
        </div>
      </div>
    </div>
  );
}
