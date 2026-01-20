import { useRef, useEffect } from 'react';
import { useStore } from '../../store/useStore';

interface WaveformProps {
  data: number[];
  height?: number;
  inPoint?: number;
  outPoint?: number;
}

export function Waveform({ data, height = 120, inPoint = 0, outPoint = 1 }: WaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { currentTheme } = useStore();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const h = canvas.height;
    const centerY = h / 2;

    // Clear
    ctx.clearRect(0, 0, width, h);

    // Draw waveform
    if (data.length === 0) {
      // Draw flat line if no data
      ctx.beginPath();
      ctx.strokeStyle = currentTheme.colors.waveform;
      ctx.lineWidth = 1;
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.stroke();
      return;
    }

    // Normalize and draw
    const step = Math.ceil(data.length / width);
    ctx.beginPath();
    ctx.strokeStyle = currentTheme.colors.waveform;
    ctx.lineWidth = 1.5;

    for (let i = 0; i < width; i++) {
      const idx = i * step;
      const sample = data[idx] || 0;
      const y = centerY + (sample * centerY * 0.9);

      if (i === 0) {
        ctx.moveTo(i, y);
      } else {
        ctx.lineTo(i, y);
      }
    }

    ctx.stroke();

    // Draw mirrored waveform (like classic display)
    ctx.beginPath();
    ctx.strokeStyle = currentTheme.colors.waveform;
    ctx.globalAlpha = 0.5;

    for (let i = 0; i < width; i++) {
      const idx = i * step;
      const sample = data[idx] || 0;
      const y = centerY - (sample * centerY * 0.9);

      if (i === 0) {
        ctx.moveTo(i, y);
      } else {
        ctx.lineTo(i, y);
      }
    }

    ctx.stroke();
    ctx.globalAlpha = 1;

    // Draw grid lines
    ctx.beginPath();
    ctx.strokeStyle = currentTheme.colors.textMuted;
    ctx.lineWidth = 0.5;
    ctx.globalAlpha = 0.3;

    // Horizontal center line
    ctx.moveTo(0, centerY);
    ctx.lineTo(width, centerY);

    // Vertical divisions (8 sections)
    for (let i = 1; i < 8; i++) {
      const x = (width / 8) * i;
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
    }

    ctx.stroke();
    ctx.globalAlpha = 1;
  }, [data, currentTheme, inPoint, outPoint]);

  return (
    <canvas
      ref={canvasRef}
      className="waveform-canvas"
      width={300}
      height={height}
      style={{ width: '100%', height: `${height}px` }}
    />
  );
}
