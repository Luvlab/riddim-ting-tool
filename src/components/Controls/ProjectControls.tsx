import { useState } from 'react';
import { useStore } from '../../store/useStore';
import './ProjectControls.css';

export function ProjectControls() {
  const {
    projectName,
    setProjectName,
    saveProject,
    saveProjectAs,
    loadProject,
    newProject,
  } = useStore();

  const [isEditing, setIsEditing] = useState(false);
  const [editingName, setEditingName] = useState(projectName);

  const handleNameClick = () => {
    setEditingName(projectName);
    setIsEditing(true);
  };

  const handleNameSubmit = () => {
    if (editingName.trim()) {
      setProjectName(editingName.trim());
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleNameSubmit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const handleSave = async () => {
    try {
      await saveProject();
    } catch (err) {
      console.error('Failed to save project:', err);
    }
  };

  const handleSaveAs = async () => {
    try {
      await saveProjectAs();
    } catch (err) {
      console.error('Failed to save project:', err);
    }
  };

  const handleLoad = async () => {
    try {
      console.log('Load button clicked');
      await loadProject();
      console.log('Load completed');
    } catch (err) {
      console.error('Failed to load project:', err);
      alert(`Failed to load project: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleNew = () => {
    if (window.confirm('Create new project? Unsaved changes will be lost.')) {
      newProject();
    }
  };

  return (
    <div className="project-controls">
      <div className="project-name-section">
        {isEditing ? (
          <input
            type="text"
            className="project-name-input"
            value={editingName}
            onChange={(e) => setEditingName(e.target.value)}
            onBlur={handleNameSubmit}
            onKeyDown={handleKeyDown}
            autoFocus
          />
        ) : (
          <span className="project-name" onClick={handleNameClick} title="Click to edit">
            {projectName}
          </span>
        )}
      </div>
      <div className="project-buttons">
        <button className="project-btn" onClick={handleNew} title="New Project">
          NEW
        </button>
        <button className="project-btn" onClick={handleLoad} title="Load Project">
          LOAD
        </button>
        <button className="project-btn" onClick={handleSave} title="Save Project">
          SAVE
        </button>
        <button className="project-btn" onClick={handleSaveAs} title="Save Project As">
          SAVE AS
        </button>
      </div>
    </div>
  );
}
