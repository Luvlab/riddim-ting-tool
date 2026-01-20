import { useRef, useState, useCallback } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { useStore } from '../../store/useStore';
import type { PadBackground, PadImageAsset } from '../../types';
import './CssPanel.css';

const BREAKIN_BREAD_LOGO = 'https://images.squarespace-cdn.com/content/v1/54de9768e4b0cc0f085d7d8b/1576774202701-1BXK048YAL8BKCC9OENZ/download.png';

// Supported image formats including animated
const IMAGE_ACCEPT = 'image/png,image/jpeg,image/gif,image/webp,image/svg+xml,image/bmp,image/avif,image/apng';

// Generate unique ID
const generateId = () => `img-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

// Draggable pad image component
function DraggablePadImage({ image, onRemove }: { image: PadImageAsset; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `pad-image-${image.id}`,
    data: {
      type: 'padImage',
      imageUrl: image.dataUrl,
    },
  });

  return (
    <div className={`pad-image-item ${isDragging ? 'dragging' : ''}`}>
      <div
        ref={setNodeRef}
        className="pad-image-thumb"
        style={{ backgroundImage: `url(${image.dataUrl})` }}
        title={image.name}
        {...attributes}
        {...listeners}
      />
      <button
        className="pad-image-remove"
        onClick={(e) => {
          e.stopPropagation();
          onRemove();
        }}
      >
        ×
      </button>
    </div>
  );
}

export function CssPanel() {
  const {
    cssPanel,
    toggleCssPanel,
    addBackground,
    removeBackground,
    setActiveBackground,
    clearAllBackgrounds,
    addPadBackground,
    removePadBackground,
    setActivePadBackground,
    updatePadBackgroundOpacity,
    clearAllPadBackgrounds,
    setAppLogo,
    setTitleLogo,
    addPadImage,
    removePadImage,
  } = useStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const padImageInputRef = useRef<HTMLInputElement>(null);
  const appLogoInputRef = useRef<HTMLInputElement>(null);
  const titleLogoInputRef = useRef<HTMLInputElement>(null);
  const padMediaInputRef = useRef<HTMLInputElement>(null);
  const [padColor, setPadColor] = useState('#d35400');
  const [padColorOpacity, setPadColorOpacity] = useState(1);
  const [appLogoUrl, setAppLogoUrl] = useState('');
  const [titleLogoUrl, setTitleLogoUrl] = useState('');
  const [showAppLogoUrl, setShowAppLogoUrl] = useState(false);
  const [showTitleLogoUrl, setShowTitleLogoUrl] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  // Handle adding images to the pad media library
  const handleAddPadMediaImage = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const newImage: PadImageAsset = {
        id: generateId(),
        dataUrl,
        name: file.name.replace(/\.[^/.]+$/, ''),
      };
      addPadImage(newImage);
    };
    reader.readAsDataURL(file);
  }, [addPadImage]);

  // Handle file input change for pad media
  const handlePadMediaFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(handleAddPadMediaImage);

    if (padMediaInputRef.current) {
      padMediaInputRef.current.value = '';
    }
  };

  // Handle drag and drop for pad media
  const handlePadMediaDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      Array.from(files).forEach(handleAddPadMediaImage);
    }
  }, [handleAddPadMediaImage]);

  const handlePadMediaDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handlePadMediaDragLeave = () => {
    setIsDragOver(false);
  };

  // Handle paste for pad media
  const handlePadMediaPaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          handleAddPadMediaImage(file);
        }
      }
    }
  }, [handleAddPadMediaImage]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      addBackground(dataUrl);
    };
    reader.readAsDataURL(file);

    // Reset input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleBackgroundClick = (dataUrl: string) => {
    if (cssPanel.activeBackground === dataUrl) {
      setActiveBackground(null);
    } else {
      setActiveBackground(dataUrl);
    }
  };

  // Pad background handlers
  const handlePadImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      const newBg: PadBackground = {
        type: 'image',
        value: dataUrl,
        opacity: 1,
      };
      addPadBackground(newBg);
    };
    reader.readAsDataURL(file);

    if (padImageInputRef.current) {
      padImageInputRef.current.value = '';
    }
  };

  const handleAddPadColor = () => {
    const newBg: PadBackground = {
      type: 'color',
      value: padColor,
      opacity: padColorOpacity,
    };
    addPadBackground(newBg);
  };

  const handlePadBackgroundClick = (bg: PadBackground) => {
    if (cssPanel.activePadBackground?.value === bg.value) {
      setActivePadBackground(null);
    } else {
      setActivePadBackground(bg);
    }
  };

  const handlePadOpacityChange = (index: number, opacity: number) => {
    updatePadBackgroundOpacity(index, opacity);
  };

  // Logo upload handlers
  const handleAppLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setAppLogo(dataUrl);
    };
    reader.readAsDataURL(file);

    if (appLogoInputRef.current) {
      appLogoInputRef.current.value = '';
    }
  };

  const handleTitleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setTitleLogo(dataUrl);
    };
    reader.readAsDataURL(file);

    if (titleLogoInputRef.current) {
      titleLogoInputRef.current.value = '';
    }
  };

  // URL handlers for logos
  const handleAppLogoUrlSubmit = () => {
    if (appLogoUrl.trim()) {
      setAppLogo(appLogoUrl.trim());
      setAppLogoUrl('');
      setShowAppLogoUrl(false);
    }
  };

  const handleTitleLogoUrlSubmit = () => {
    if (titleLogoUrl.trim()) {
      setTitleLogo(titleLogoUrl.trim());
      setTitleLogoUrl('');
      setShowTitleLogoUrl(false);
    }
  };

  return (
    <>
      <div
        className={`css-panel-overlay ${cssPanel.isOpen ? 'open' : ''}`}
        onClick={toggleCssPanel}
      />
      <div className={`css-panel ${cssPanel.isOpen ? 'open' : ''}`}>
        <div className="css-panel-header">
          <h3>Customize</h3>
          <button className="css-panel-close" onClick={toggleCssPanel}>
            ×
          </button>
        </div>

        <div className="css-panel-content">
          {/* Logo Customization Section */}
          <div className="css-panel-section css-panel-divider">
            <label className="css-panel-label">App Logo</label>
            <div className="logo-upload-row">
              {cssPanel.appLogo ? (
                <div className="logo-preview-container">
                  <img src={cssPanel.appLogo} alt="App Logo" className="logo-preview" />
                  <button className="logo-remove-btn" onClick={() => setAppLogo(null)} title="Remove logo">
                    ×
                  </button>
                </div>
              ) : (
                <span className="logo-default-text">Default: Breakin Bread</span>
              )}
              <input
                ref={appLogoInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={handleAppLogoChange}
                className="css-panel-file-input"
                id="app-logo-upload"
              />
              <label htmlFor="app-logo-upload" className="logo-upload-btn">
                File
              </label>
              <button
                className="logo-upload-btn"
                onClick={() => setShowAppLogoUrl(!showAppLogoUrl)}
              >
                URL
              </button>
            </div>
            {showAppLogoUrl && (
              <div className="logo-url-row">
                <input
                  type="text"
                  value={appLogoUrl}
                  onChange={(e) => setAppLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="logo-url-input"
                  onKeyDown={(e) => e.key === 'Enter' && handleAppLogoUrlSubmit()}
                />
                <button className="logo-url-submit" onClick={handleAppLogoUrlSubmit}>
                  Set
                </button>
              </div>
            )}
          </div>

          <div className="css-panel-section">
            <label className="css-panel-label">Title Logo (replaces "RIDDIM")</label>
            <div className="logo-upload-row">
              {cssPanel.titleLogo ? (
                <div className="logo-preview-container">
                  <img src={cssPanel.titleLogo} alt="Title Logo" className="logo-preview" />
                  <button className="logo-remove-btn" onClick={() => setTitleLogo(null)} title="Remove logo">
                    ×
                  </button>
                </div>
              ) : (
                <span className="logo-default-text">Default: "RIDDIM" text</span>
              )}
              <input
                ref={titleLogoInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                onChange={handleTitleLogoChange}
                className="css-panel-file-input"
                id="title-logo-upload"
              />
              <label htmlFor="title-logo-upload" className="logo-upload-btn">
                File
              </label>
              <button
                className="logo-upload-btn"
                onClick={() => setShowTitleLogoUrl(!showTitleLogoUrl)}
              >
                URL
              </button>
            </div>
            {showTitleLogoUrl && (
              <div className="logo-url-row">
                <input
                  type="text"
                  value={titleLogoUrl}
                  onChange={(e) => setTitleLogoUrl(e.target.value)}
                  placeholder="https://example.com/logo.png"
                  className="logo-url-input"
                  onKeyDown={(e) => e.key === 'Enter' && handleTitleLogoUrlSubmit()}
                />
                <button className="logo-url-submit" onClick={handleTitleLogoUrlSubmit}>
                  Set
                </button>
              </div>
            )}
          </div>

          <div className="css-panel-section css-panel-divider">
            <label className="css-panel-label">Background Image</label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="css-panel-file-input"
              id="bg-upload"
            />
            <label htmlFor="bg-upload" className="css-panel-upload-btn">
              + Upload Background
            </label>
          </div>

          {cssPanel.backgrounds.length > 0 && (
            <div className="css-panel-section">
              <label className="css-panel-label">Saved Backgrounds</label>
              <div className="css-panel-backgrounds">
                <button
                  className={`css-panel-bg-thumb ${cssPanel.activeBackground === null ? 'active' : ''}`}
                  onClick={() => setActiveBackground(null)}
                >
                  <span className="bg-none">None</span>
                </button>
                {cssPanel.backgrounds.map((bg, index) => (
                  <div key={index} className="css-panel-bg-item">
                    <button
                      className={`css-panel-bg-thumb ${cssPanel.activeBackground === bg ? 'active' : ''}`}
                      onClick={() => handleBackgroundClick(bg)}
                      style={{ backgroundImage: `url(${bg})` }}
                    />
                    <button
                      className="css-panel-bg-remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeBackground(index);
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button className="css-panel-restore-btn" onClick={clearAllBackgrounds}>
                Restore Default
              </button>
            </div>
          )}

          {/* Pad Background Section */}
          <div className="css-panel-section css-panel-divider">
            <label className="css-panel-label">Pad Background</label>

            {/* Color picker */}
            <div className="pad-bg-color-row">
              <input
                type="color"
                value={padColor}
                onChange={(e) => setPadColor(e.target.value)}
                className="pad-bg-color-input"
                title="Choose pad color"
              />
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={padColorOpacity}
                onChange={(e) => setPadColorOpacity(parseFloat(e.target.value))}
                className="pad-bg-opacity-slider"
                title={`Opacity: ${Math.round(padColorOpacity * 100)}%`}
              />
              <span className="pad-bg-opacity-value">{Math.round(padColorOpacity * 100)}%</span>
              <button className="pad-bg-add-btn" onClick={handleAddPadColor} title="Add color">
                +
              </button>
            </div>

            {/* Image upload */}
            <input
              ref={padImageInputRef}
              type="file"
              accept={IMAGE_ACCEPT}
              onChange={handlePadImageChange}
              className="css-panel-file-input"
              id="pad-bg-upload"
            />
            <label htmlFor="pad-bg-upload" className="css-panel-upload-btn pad-bg-upload">
              + Upload Pad Image (PNG, GIF, WebP...)
            </label>
          </div>

          {/* Saved Pad Backgrounds */}
          {cssPanel.padBackgrounds.length > 0 && (
            <div className="css-panel-section">
              <label className="css-panel-label">Saved Pad Backgrounds</label>
              <div className="css-panel-backgrounds">
                <button
                  className={`css-panel-bg-thumb ${cssPanel.activePadBackground === null ? 'active' : ''}`}
                  onClick={() => setActivePadBackground(null)}
                >
                  <span className="bg-none">None</span>
                </button>
                {cssPanel.padBackgrounds.map((bg, index) => (
                  <div key={index} className="css-panel-bg-item pad-bg-item">
                    <button
                      className={`css-panel-bg-thumb ${cssPanel.activePadBackground?.value === bg.value ? 'active' : ''}`}
                      onClick={() => handlePadBackgroundClick(bg)}
                      style={
                        bg.type === 'color'
                          ? { backgroundColor: bg.value, opacity: bg.opacity }
                          : { backgroundImage: `url(${bg.value})`, opacity: bg.opacity }
                      }
                    />
                    <button
                      className="css-panel-bg-remove"
                      onClick={(e) => {
                        e.stopPropagation();
                        removePadBackground(index);
                      }}
                    >
                      ×
                    </button>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={bg.opacity}
                      onChange={(e) => handlePadOpacityChange(index, parseFloat(e.target.value))}
                      className="pad-bg-item-opacity"
                      title={`Opacity: ${Math.round(bg.opacity * 100)}%`}
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>
                ))}
              </div>
              <button className="css-panel-restore-btn" onClick={clearAllPadBackgrounds}>
                Clear All Pad Backgrounds
              </button>
            </div>
          )}

          {/* Pad Media Library - Drag images to pads */}
          <div className="css-panel-section css-panel-divider">
            <label className="css-panel-label">Pad Image Library</label>
            <p className="css-panel-hint">Drag images to individual pads</p>

            {/* Drop zone for adding images */}
            <div
              className={`pad-media-dropzone ${isDragOver ? 'drag-over' : ''}`}
              onDrop={handlePadMediaDrop}
              onDragOver={handlePadMediaDragOver}
              onDragLeave={handlePadMediaDragLeave}
              onPaste={handlePadMediaPaste}
              tabIndex={0}
            >
              <span>Drop images here, paste, or</span>
              <input
                ref={padMediaInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                multiple
                onChange={handlePadMediaFileChange}
                className="css-panel-file-input"
                id="pad-media-upload"
              />
              <label htmlFor="pad-media-upload" className="pad-media-browse-btn">
                Browse
              </label>
            </div>

            {/* Grid of draggable images */}
            {cssPanel.padImages.length > 0 && (
              <div className="pad-media-grid">
                {cssPanel.padImages.map((image) => (
                  <DraggablePadImage
                    key={image.id}
                    image={image}
                    onRemove={() => removePadImage(image.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="css-panel-footer">
          <a href="https://breakinbread.com" target="_blank" rel="noopener noreferrer">
            <img src={BREAKIN_BREAD_LOGO} alt="Breakin Bread" className="css-panel-logo" />
          </a>
        </div>
      </div>
    </>
  );
}
