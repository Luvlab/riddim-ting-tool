import { useStore } from '../../store/useStore';
import type { FullPadId, PadNumber } from '../../types';
import { GROUP_IDS } from '../../types';
import './Mixer.css';

const PAD_NUMBERS: PadNumber[] = ['10', '11', '0', '7', '8', '9', '4', '5', '6', '1', '2', '3'];

interface ChannelStripProps {
  padId: FullPadId;
  label: string;
  hasContent: boolean;
}

function ChannelStrip({ padId, label, hasContent }: ChannelStripProps) {
  const { mixer, setChannelVolume, setChannelPan, toggleChannelMute, toggleChannelSolo, setChannelEq } = useStore();
  const channel = mixer.channels[padId] || { volume: 0.8, pan: 0, mute: false, solo: false, eqLow: 0, eqHigh: 0 };

  return (
    <div className={`channel-strip ${hasContent ? 'has-content' : 'empty'}`}>
      <div className="channel-label">{label}</div>

      {/* EQ Section */}
      <div className="eq-section">
        <div className="eq-control">
          <span className="eq-label">HI</span>
          <input
            type="range"
            min="-12"
            max="12"
            value={channel.eqHigh}
            onChange={(e) => setChannelEq(padId, 'high', Number(e.target.value))}
            className="eq-knob"
          />
          <span className="eq-value">{channel.eqHigh > 0 ? '+' : ''}{channel.eqHigh}</span>
        </div>
        <div className="eq-control">
          <span className="eq-label">LO</span>
          <input
            type="range"
            min="-12"
            max="12"
            value={channel.eqLow}
            onChange={(e) => setChannelEq(padId, 'low', Number(e.target.value))}
            className="eq-knob"
          />
          <span className="eq-value">{channel.eqLow > 0 ? '+' : ''}{channel.eqLow}</span>
        </div>
      </div>

      {/* Pan */}
      <div className="pan-section">
        <span className="pan-label">PAN</span>
        <input
          type="range"
          min="-1"
          max="1"
          step="0.1"
          value={channel.pan}
          onChange={(e) => setChannelPan(padId, Number(e.target.value))}
          className="pan-slider"
        />
        <span className="pan-value">{channel.pan === 0 ? 'C' : channel.pan < 0 ? `L${Math.abs(Math.round(channel.pan * 100))}` : `R${Math.round(channel.pan * 100)}`}</span>
      </div>

      {/* Volume Fader */}
      <div className="fader-section">
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={channel.volume}
          onChange={(e) => setChannelVolume(padId, Number(e.target.value))}
          className="volume-fader"
        />
        <span className="volume-value">{Math.round(channel.volume * 100)}</span>
      </div>

      {/* Mute/Solo */}
      <div className="button-section">
        <button
          className={`mute-btn ${channel.mute ? 'active' : ''}`}
          onClick={() => toggleChannelMute(padId)}
        >
          M
        </button>
        <button
          className={`solo-btn ${channel.solo ? 'active' : ''}`}
          onClick={() => toggleChannelSolo(padId)}
        >
          S
        </button>
      </div>
    </div>
  );
}

function MasterStrip() {
  const { mixer, setMasterVolume, setMasterPan } = useStore();

  return (
    <div className="channel-strip master">
      <div className="channel-label">MASTER</div>

      {/* Pan */}
      <div className="pan-section">
        <span className="pan-label">PAN</span>
        <input
          type="range"
          min="-1"
          max="1"
          step="0.1"
          value={mixer.masterPan}
          onChange={(e) => setMasterPan(Number(e.target.value))}
          className="pan-slider"
        />
        <span className="pan-value">{mixer.masterPan === 0 ? 'C' : mixer.masterPan < 0 ? `L${Math.abs(Math.round(mixer.masterPan * 100))}` : `R${Math.round(mixer.masterPan * 100)}`}</span>
      </div>

      {/* Volume Fader */}
      <div className="fader-section">
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          value={mixer.masterVolume}
          onChange={(e) => setMasterVolume(Number(e.target.value))}
          className="volume-fader master-fader"
        />
        <span className="volume-value">{Math.round(mixer.masterVolume * 100)}</span>
      </div>
    </div>
  );
}

export function Mixer() {
  const { groups } = useStore();

  return (
    <div className="mixer">
      <div className="mixer-channels">
        {GROUP_IDS.map((groupId) => (
          <div key={groupId} className="mixer-group">
            <div className="mixer-group-label">{groupId}</div>
            <div className="mixer-group-channels">
              {PAD_NUMBERS.map((padNum) => {
                const padId = `${groupId}-${padNum}` as FullPadId;
                const pad = groups[groupId]?.[padNum];
                const hasContent = !!pad?.sample;
                return (
                  <ChannelStrip
                    key={padId}
                    padId={padId}
                    label={`${groupId}${padNum}`}
                    hasContent={hasContent}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mixer-master">
        <MasterStrip />
      </div>
    </div>
  );
}
