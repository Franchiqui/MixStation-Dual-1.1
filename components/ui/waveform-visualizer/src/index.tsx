import { useEffect, useRef } from 'react';
interface WaveformVisualizerProps {
  /**
   * The AnalyserNode to visualize
   */
  analyser: AnalyserNode | null;

  /**
   * Width of the visualization in pixels
   * @default 800
   */
  width?: number;

  /**
   * Height of the visualization in pixels
   * @default 128
   */
  height?: number;

  /**
   * Color of the waveform line
   * @default "#00ffaa"
   */
  lineColor?: string;

  /**
   * Width of the waveform line in pixels
   * @default 2
   */
  lineWidth?: number;

  /**
   * CSS class name for the container div
   */
  className?: string;

  /**
   * Background color of the visualization
   * @default "transparent"
   */
  backgroundColor?: string;

  /**
   * Controls whether the waveform animates
   * @default true
   */
  isAnimating?: boolean;
}

/**
 * A reusable audio waveform visualization component for React applications.
 * 
 * @example
 * ```tsx
 * import { useRef, useEffect } from 'react';
 * import { WaveformVisualizer } from '@your-username/waveform-visualizer';
 * 
 * function AudioPlayer({ audioContext, audioBuffer }) {
 *   const analyserRef = useRef<AnalyserNode | null>(null);
 *   
 *   useEffect(() => {
 *     const analyser = audioContext.createAnalyser();
 *     analyser.fftSize = 2048;
 *     analyserRef.current = analyser;
 *     
 *     // Connect your audio source to the analyser
 *     const source = audioContext.createBufferSource();
 *     source.buffer = audioBuffer;
 *     source.connect(analyser);
 *     source.start();
 *     
 *     return () => {
 *       source.disconnect();
 *     };
 *   }, [audioContext, audioBuffer]);
 *   
 *   return (
 *     <div>
 *       <WaveformVisualizer
 *         analyser={analyserRef.current}
 *         width={600}
 *         height={100}
 *         lineColor="#4287f5"
 *         backgroundColor="#1a1a1a"
 *       />
 *     </div>
 *   );
 * }
 * ```
 */
export function WaveformVisualizer({
  analyser,
  width = 800,
  height = 128,
  lineColor = '#3b82f6',
  lineWidth = 2,
  backgroundColor = 'transparent',
  className = '',
  isAnimating = true
}: WaveformVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameId = useRef<number>();
  useEffect(() => {
    if (!analyser) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const renderFrame = (scheduleNext: boolean) => {
      if (!analyser) return;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);
      analyser.getByteTimeDomainData(dataArray);

      // Clear previous frame before drawing again to avoid trails when the background is transparent
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Apply background color only when provided so the waveform can overlay transparency cleanly
      if (backgroundColor && backgroundColor !== 'transparent') {
        ctx.fillStyle = backgroundColor;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Draw waveform
      ctx.lineWidth = lineWidth;
      ctx.strokeStyle = lineColor;
      ctx.beginPath();
      const sliceWidth = canvas.width / bufferLength;
      let x = 0;
      for (let i = 0; i < bufferLength; i++) {
        const v = dataArray[i] / 128.0;
        const y = v * (canvas.height / 2);
        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
        x += sliceWidth;
      }
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();
      if (scheduleNext) {
        animationFrameId.current = requestAnimationFrame(() => renderFrame(true));
      }
    };

    // Render the waveform once when paused, loop when animating
    renderFrame(isAnimating);
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [analyser, lineColor, lineWidth, backgroundColor, isAnimating]);
  return <div className={className} style={{
    width,
    height
  }} data-zeus-id="Z-index-1">
      <canvas ref={canvasRef} width={width} height={height} style={{
      display: 'block',
      width: '100%',
      height: '100%',
      backgroundColor
    }} data-zeus-id="Z-index-2" />
    </div>;
}
export default WaveformVisualizer;