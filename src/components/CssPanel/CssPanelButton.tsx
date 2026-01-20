import { useStore } from '../../store/useStore';
import './CssPanelButton.css';

export function CssPanelButton() {
  const { toggleCssPanel } = useStore();

  return (
    <button className="css-panel-trigger" onClick={toggleCssPanel} title="Customize">
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
      </svg>
    </button>
  );
}
