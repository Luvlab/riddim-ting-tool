import { useEffect, useState } from 'react';
import { DndContext, DragOverlay } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { useStore } from './store/useStore';
import { useKeyboardPads } from './hooks';
import { PadGrid } from './components/Pads';
import { Display } from './components/Display';
import { Library } from './components/Library';
import { ConnectionPanel, ProjectControls, MidiInputPanel } from './components/Controls';
import { CssPanel, CssPanelButton } from './components/CssPanel';
import { ResizableDivider } from './components/ResizableDivider';
import type { Sample, FullPadId } from './types';
import './App.css';

// Demo samples for testing
const DEMO_SAMPLES: Sample[] = [
  { id: 1, name: 'ARK KICK', category: 'kicks', duration: 0.5, size: 15000 },
  { id: 2, name: 'BAM KICK', category: 'kicks', duration: 0.4, size: 12000 },
  { id: 3, name: 'CLOSE KICK', category: 'kicks', duration: 0.3, size: 10000 },
  { id: 4, name: 'COLLIE KICK A', category: 'kicks', duration: 0.6, size: 18000 },
  { id: 5, name: 'CYMB KICK', category: 'kicks', duration: 0.5, size: 14000 },
  { id: 100, name: 'ALBAN SNARE', category: 'snares', duration: 0.3, size: 8000 },
  { id: 101, name: 'BELL SNARE', category: 'snares', duration: 0.4, size: 11000 },
  { id: 400, name: 'ALBAN BASS', category: 'bass', duration: 3.5, size: 160700 },
  { id: 401, name: 'BELL BASS', category: 'bass', duration: 2.8, size: 125000 },
  { id: 402, name: 'CS BASS A', category: 'bass', duration: 1.7, size: 90000 },
  { id: 420, name: 'AB_AP2_FANTASTIC', category: 'bass', duration: 1.7, size: 302400 },
  { id: 421, name: 'SS_3SE_LOG_DRUM', category: 'bass', duration: 2.1, size: 256000 },
  { id: 422, name: 'JAMMY BASS C 85', category: 'bass', duration: 2.8, size: 126700 },
];

function App() {
  const {
    setSampleLibrary,
    setPadSample,
    currentTheme,
    cssPanel,
    initBackgroundsFromStorage,
    startDrag,
    endDrag,
    dragOperation,
    moveSample,
    swapSamples,
    copySample,
    setDragOperation,
    setPadImage,
  } = useStore();

  // Enable keyboard pad triggering
  useKeyboardPads();

  // Resizable split state (pads % of width in bottom row)
  const [splitPercent, setSplitPercent] = useState(70);

  // Vertical split state (sample editor % of height)
  const [verticalSplitPercent, setVerticalSplitPercent] = useState(35);

  // Initialize demo data and backgrounds from storage
  useEffect(() => {
    setSampleLibrary(DEMO_SAMPLES);
    initBackgroundsFromStorage();

    // Set some demo pad assignments on Group A
    setPadSample('A-4', DEMO_SAMPLES.find((s) => s.id === 420) || null);
    setPadSample('A-5', DEMO_SAMPLES.find((s) => s.id === 421) || null);
    setPadSample('A-6', DEMO_SAMPLES.find((s) => s.id === 1) || null);
    setPadSample('A-7', DEMO_SAMPLES.find((s) => s.id === 100) || null);
    setPadSample('A-8', DEMO_SAMPLES.find((s) => s.id === 422) || null);
    setPadSample('A-9', DEMO_SAMPLES.find((s) => s.id === 402) || null);
  }, []);

  // Apply theme CSS variables
  useEffect(() => {
    const root = document.documentElement;
    const { colors, fonts } = currentTheme;

    root.style.setProperty('--background', colors.background);
    root.style.setProperty('--surface', colors.surface);
    root.style.setProperty('--primary', colors.primary);
    root.style.setProperty('--secondary', colors.secondary);
    root.style.setProperty('--accent', colors.accent);
    root.style.setProperty('--text', colors.text);
    root.style.setProperty('--text-muted', colors.textMuted);
    root.style.setProperty('--pad-empty', colors.padEmpty);
    root.style.setProperty('--pad-filled', colors.padFilled);
    root.style.setProperty('--pad-active', colors.padActive);
    root.style.setProperty('--pad-playing', colors.padPlaying);
    root.style.setProperty('--waveform', colors.waveform);
    root.style.setProperty('--font-primary', fonts.primary);
    root.style.setProperty('--font-mono', fonts.mono);
  }, [currentTheme]);

  const appStyle: React.CSSProperties = cssPanel.activeBackground
    ? {
        backgroundImage: `url(${cssPanel.activeBackground})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundAttachment: 'fixed',
      }
    : {};

  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    const data = active.data.current;

    if (data?.type === 'pad' && data.sample) {
      startDrag(data.padId as FullPadId, data.sample);
    } else if (data?.type === 'library' && data.sample) {
      startDrag('library', data.sample);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over) {
      endDrag();
      return;
    }

    const sourceData = active.data.current;
    const targetData = over.data.current;

    // Pad image to pad
    if (sourceData?.type === 'padImage' && targetData?.type === 'pad') {
      const toPad = targetData.padId as FullPadId;
      const imageUrl = sourceData.imageUrl as string;
      if (imageUrl) {
        setPadImage(toPad, imageUrl);
      }
    }
    // Library to pad
    else if (sourceData?.type === 'library' && targetData?.type === 'pad') {
      const toPad = targetData.padId as FullPadId;
      const sample = sourceData.sample as Sample;
      if (sample) {
        setPadSample(toPad, sample);
      }
    }
    // Pad to pad
    else if (sourceData?.type === 'pad' && targetData?.type === 'pad') {
      const fromPad = sourceData.padId as FullPadId;
      const toPad = targetData.padId as FullPadId;

      if (fromPad !== toPad) {
        switch (dragOperation) {
          case 'move':
            moveSample(fromPad, toPad);
            break;
          case 'swap':
            swapSamples(fromPad, toPad);
            break;
          case 'copy':
            copySample(fromPad, toPad);
            break;
        }
      }
    }

    endDrag();
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.altKey) {
      setDragOperation('copy');
    } else if (e.ctrlKey || e.metaKey) {
      setDragOperation('swap');
    }
  };

  const handleKeyUp = () => {
    setDragOperation('move');
  };

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
    <div className="app" style={appStyle}>
      {/* Header - Slim minimalist single row */}
      <header className="app-header">
        <div className="header-left">
          <img
            src={cssPanel.appLogo || "https://images.squarespace-cdn.com/content/v1/54de9768e4b0cc0f085d7d8b/1576774202701-1BXK048YAL8BKCC9OENZ/download.png?format=1000w"}
            alt="App Logo"
            className="logo-image"
          />
          {cssPanel.titleLogo ? (
            <img src={cssPanel.titleLogo} alt="Title" className="title-logo-image" />
          ) : (
            <span className="title-riddim">RIDDIM</span>
          )}
        </div>
        <div className="header-controls">
          <ProjectControls />
          <MidiInputPanel />
          <ConnectionPanel />
          <CssPanelButton />
        </div>
      </header>

      {/* Main content */}
      <main className="app-main">
        {/* Sound Edit Window - TOP */}
        <section
          className="sound-edit-section"
          style={{ height: `calc(${verticalSplitPercent}% - 4px)` }}
        >
          <Display />
        </section>

        {/* Vertical divider between sample editor and bottom sections */}
        <ResizableDivider
          onResize={setVerticalSplitPercent}
          initialPercent={verticalSplitPercent}
          orientation="vertical"
          containerSelector=".app-main"
          minPercent={15}
          maxPercent={50}
        />

        {/* Bottom row: Pad + Library side by side with resizable divider */}
        <div className="bottom-row" style={{ height: `calc(${100 - verticalSplitPercent}% - 4px)` }}>
          {/* Device section - left */}
          <section
            className={`device-section layout-${cssPanel.layoutPosition}`}
            style={{ width: `calc(${splitPercent}% - 4px)` }}
          >
            <PadGrid />
          </section>

          {/* Resizable divider */}
          <ResizableDivider onResize={setSplitPercent} initialPercent={splitPercent} />

          {/* Library section - right */}
          <section className="library-section" style={{ width: `calc(${100 - splitPercent}% - 4px)` }}>
            <Library />
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-help">
          <span>Keys: A=&lt;ZX... B=CVB... C=NM,... D=ÖÄ...</span>
          <span>Drag to move | Option+drag to copy</span>
        </div>
        <div className="footer-brand">
          <span>Powered by</span>
          <a href="https://breakinbread.com" target="_blank" rel="noopener noreferrer">
            Breakin Bread
          </a>
        </div>
      </footer>

      {/* CSS Panel */}
      <CssPanel />
      <DragOverlay />
    </div>
    </DndContext>
  );
}

export default App;
