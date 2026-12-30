import { useEffect, useRef, useState } from 'react';
import bwipjs from 'bwip-js/browser';

interface DataMatrixCodeProps {
  value: string;
  size?: number;
  scale?: number;
  alt?: string;
  className?: string;
}

/**
 * Generates a real, scannable ISO/IEC 16022 ECC 200 DataMatrix image
 * using bwip-js onto an HTML canvas and exposes a crisp downloadable PNG data URL.
 */
export function DataMatrixCode({
  value,
  size = 96,
  scale = 4,
  alt,
  className = '',
}: DataMatrixCodeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !value) return;
    try {
      bwipjs.toCanvas(canvas, {
        bcid: 'datamatrix',
        text: value,
        scale,
        paddingwidth: 2,
        paddingheight: 2,
        backgroundcolor: 'ffffff',
      });
      setError(false);
    } catch {
      setError(true);
    }
  }, [value, scale]);

  if (error) {
    return (
      <div
        className={`flex items-center justify-center bg-[#F3F7F4] border border-[#D5E0D9] rounded text-[10px] font-mono text-[#5E736A] ${className}`}
        style={{ width: size, height: size }}
      >
        {value}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label={alt ?? `DataMatrix ${value}`}
      role="img"
      style={{ width: size, height: size, imageRendering: 'pixelated' }}
      className={`bg-white rounded border border-[#D5E0D9] p-1 ${className}`}
    />
  );
}

/** Helper to download a real high-res PNG DataMatrix file */
export function downloadDataMatrixPng(value: string, filename?: string): void {
  const canvas = document.createElement('canvas');
  try {
    bwipjs.toCanvas(canvas, {
      bcid: 'datamatrix',
      text: value,
      scale: 8,
      paddingwidth: 4,
      paddingheight: 4,
      backgroundcolor: 'ffffff',
    });
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = filename ?? `datamatrix-${value}.png`;
    a.click();
  } catch {
    // ignore encoding failure
  }
}
