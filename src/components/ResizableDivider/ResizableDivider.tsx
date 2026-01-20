import { useCallback, useEffect, useRef } from 'react';
import './ResizableDivider.css';

interface ResizableDividerProps {
  onResize: (percent: number) => void;
  initialPercent?: number;
  orientation?: 'horizontal' | 'vertical';
  containerSelector?: string;
  minPercent?: number;
  maxPercent?: number;
}

export function ResizableDivider({
  onResize,
  initialPercent: _initialPercent = 70,
  orientation = 'horizontal',
  containerSelector = '.bottom-row',
  minPercent = 20,
  maxPercent = 80,
}: ResizableDividerProps) {
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = orientation === 'horizontal' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
  }, [orientation]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current) return;

    const container = document.querySelector(containerSelector) as HTMLElement;
    if (!container) return;

    const rect = container.getBoundingClientRect();

    let percent: number;
    if (orientation === 'horizontal') {
      const x = e.clientX - rect.left;
      percent = (x / rect.width) * 100;
    } else {
      const y = e.clientY - rect.top;
      percent = (y / rect.height) * 100;
    }

    percent = Math.min(Math.max(percent, minPercent), maxPercent);
    onResize(percent);
  }, [onResize, orientation, containerSelector, minPercent, maxPercent]);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  useEffect(() => {
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [handleMouseMove, handleMouseUp]);

  return (
    <div
      ref={containerRef}
      className={`resizable-divider ${orientation}`}
      onMouseDown={handleMouseDown}
    >
      <div className="divider-handle" />
    </div>
  );
}
