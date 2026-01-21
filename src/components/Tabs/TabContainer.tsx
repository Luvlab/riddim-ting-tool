import type { ReactNode } from 'react';
import './TabContainer.css';

export type TabId = 'sampler' | 'midi' | 'mixer';

interface Tab {
  id: TabId;
  label: string;
  icon?: string;
}

const TABS: Tab[] = [
  { id: 'sampler', label: 'SAMPLER', icon: '~' },
  { id: 'midi', label: 'MIDI', icon: '>' },
  { id: 'mixer', label: 'MIXER', icon: '=' },
];

interface TabContainerProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  children: ReactNode;
}

export function TabContainer({ activeTab, onTabChange, children }: TabContainerProps) {
  return (
    <div className="tab-container">
      <div className="tab-bar">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => onTabChange(tab.id)}
          >
            {tab.icon && <span className="tab-icon">{tab.icon}</span>}
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>
      <div className="tab-content">
        {children}
      </div>
    </div>
  );
}

export function TabPanel({ id, activeTab, children }: { id: TabId; activeTab: TabId; children: ReactNode }) {
  if (id !== activeTab) return null;
  return <div className="tab-panel">{children}</div>;
}
