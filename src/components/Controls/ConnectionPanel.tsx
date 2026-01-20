import { useMidi } from '../../hooks/useMidi';
import './Controls.css';

export function ConnectionPanel() {
  const { connect, disconnect, isConnected, deviceName, error } = useMidi();

  return (
    <div className="connection-panel">
      <div className="connection-status">
        <span className={`status-indicator ${isConnected ? 'connected' : 'disconnected'}`} />
        <span className="status-text">
          {isConnected ? deviceName : 'Not connected'}
        </span>
      </div>

      {error && <div className="connection-error">{error}</div>}

      <button
        className={`connect-btn ${isConnected ? 'disconnect' : ''}`}
        onClick={isConnected ? disconnect : connect}
      >
        {isConnected ? 'Disconnect' : 'Connect EP-40'}
      </button>
    </div>
  );
}
