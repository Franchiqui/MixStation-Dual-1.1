'use client';

import { useEffect, useRef, useState } from 'react';
import WaveformVisualizer from '@/components/ui/waveform-visualizer/src';

interface AudioVisualizerProps {
  audioContext?: AudioContext;
  audioSource?: AudioNode;
  analyserNode?: AnalyserNode | null;
  isPlaying?: boolean;
  deckAActive?: boolean;
  deckBActive?: boolean;
  masterVolume?: number;
  trackTitle?: string;
  trackArtist?: string;
  trackBpm?: number;
  trackKey?: string;
  currentTime?: number;
  duration?: number;
  waveform?: number[];
  color?: string;
  height?: number;
  showInfo?: boolean;
  showWaveform?: boolean;
  showFrequency?: boolean;
  showSpectrum?: boolean;
}

export default function AudioVisualizer({
  audioContext,
  audioSource,
  analyserNode,
  isPlaying = false,
  deckAActive = false,
  deckBActive = false,
  masterVolume = 1,
  trackTitle = 'No Track Loaded',
  trackArtist = '',
  trackBpm = 0,
  trackKey = '',
  currentTime = 0,
  duration = 0,
  waveform = [],
  color = 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
  height = 200,
  showInfo = true,
  showWaveform = true,
  showFrequency = true,
  showSpectrum = true,
}: AudioVisualizerProps) {
  const resolvedContext = audioContext || (audioSource ? (audioSource.context as AudioContext) : undefined);
  const canvasRef = useRef < HTMLCanvasElement > (null);
  const containerRef = useRef < HTMLDivElement > (null);
  const animationRef = useRef < number | null > (null);
  const analyserRef = useRef < AnalyserNode | null > (null);
  const dataArrayRef = useRef < Uint8Array < ArrayBuffer > | null > (null);
  const [visualizerType, setVisualizerType] = useState < 'bars' | 'wave' | 'circle' | 'particles' | 'waveformVisualizer' > ('bars');
  const [intensity, setIntensity] = useState(0.7);
  const [smoothing, setSmoothing] = useState(0.8);
  const [isAnimating, setIsAnimating] = useState(isPlaying);
  const [visualizerWidth, setVisualizerWidth] = useState(800);
  const [externalAnalyser, setExternalAnalyser] = useState<AnalyserNode | null>(null);

  // Keep local animation state in sync with external playback state
  useEffect(() => {
    setIsAnimating(isPlaying);
  }, [isPlaying, visualizerType]);

  // Sync canvas width with container size
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateWidth = () => {
      const nextWidth = Math.floor(container.clientWidth);
      if (nextWidth > 0) {
        setVisualizerWidth(nextWidth);
      }
    };

    updateWidth();

    const resizeObserver = new ResizeObserver(() => updateWidth());
    resizeObserver.observe(container);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Ensure audio context is running when playback is requested
  useEffect(() => {
    const resumeContext = async () => {
      if (resolvedContext && resolvedContext.state === 'suspended' && isPlaying) {
        try {
          await resolvedContext.resume();
        } catch (err) {
          console.error('Failed to resume AudioContext', err);
        }
      }
    };

    resumeContext();
  }, [resolvedContext, isPlaying]);

  // Format time from seconds to MM:SS
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Initialize or adopt audio analyser
  useEffect(() => {
    if (analyserNode) {
      analyserRef.current = analyserNode;
      setExternalAnalyser(analyserNode);
      const bufferLength = analyserNode.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength) as Uint8Array<ArrayBuffer>;
      return () => {
        setExternalAnalyser((current) => (current === analyserNode ? null : current));
      };
    }

    if (!resolvedContext || !audioSource) return;

    const analyser = resolvedContext.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = smoothing;
    audioSource.connect(analyser);

    analyserRef.current = analyser;
    setExternalAnalyser(analyser);
    const bufferLength = analyser.frequencyBinCount;
    // Use an ArrayBuffer-backed typed array to satisfy getByteFrequencyData signature
    dataArrayRef.current = new Uint8Array(new ArrayBuffer(bufferLength)) as Uint8Array<ArrayBuffer>;

    return () => {
      if (analyserRef.current === analyser) {
        analyser.disconnect();
      }
      if (externalAnalyser === analyser) {
        setExternalAnalyser(null);
      }
    };
  }, [analyserNode, resolvedContext, audioSource, smoothing]);

  // Draw visualizer
  useEffect(() => {
    if (!analyserRef.current || !dataArrayRef.current) return;

    const analyser = analyserRef.current;
    const dataArray = dataArrayRef.current;

    // When using external waveform visualizer, we still update analyser data for stats but skip canvas drawing
    if (visualizerType === 'waveformVisualizer') {
      const updateData = () => {
        animationRef.current = requestAnimationFrame(updateData);
        analyser.getByteFrequencyData(dataArray);
      };

      if (isAnimating) {
        updateData();
      } else {
        analyser.getByteFrequencyData(dataArray);
      }

      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
      };
    }

    if (!canvasRef.current) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    const draw = () => {
      animationRef.current = requestAnimationFrame(draw);

      analyser.getByteFrequencyData(dataArray);
      ctx.clearRect(0, 0, width, height);

      // Draw background gradient
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, 'rgba(17, 24, 39, 0.8)');
      gradient.addColorStop(1, 'rgba(17, 24, 39, 0.4)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1;

      // Vertical lines
      for (let i = 0; i < width; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }

      // Horizontal lines
      for (let i = 0; i < height; i += 50) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
        ctx.stroke();
      }

      // Draw visualizer based on type
      switch (visualizerType) {
        case 'bars':
          drawBars(ctx, dataArray, width, height, intensity);
          break;
        case 'wave':
          drawWave(ctx, dataArray, width, height, intensity);
          break;
        case 'circle':
          drawCircle(ctx, dataArray, width, height, intensity);
          break;
        case 'particles':
          drawParticles(ctx, dataArray, width, height, intensity);
          break;
      }

      // Draw progress bar if duration is available
      if (duration > 0) {
        const progress = currentTime / duration;
        ctx.fillStyle = 'rgba(59, 130, 246, 0.5)';
        ctx.fillRect(0, height - 4, width * progress, 4);

        // Draw current time indicator
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(width * progress, height - 2, 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw waveform if available
      if (showWaveform && waveform.length > 0) {
        drawWaveform(ctx, waveform, width, height);
      }
    };

    if (isAnimating) {
      draw();
    } else {
      // Draw static visualization when paused
      ctx.clearRect(0, 0, width, height);

      // Draw idle state
      const gradient = ctx.createLinearGradient(0, 0, width, 0);
      gradient.addColorStop(0, 'rgba(17, 24, 39, 0.8)');
      gradient.addColorStop(1, 'rgba(17, 24, 39, 0.4)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, width, height);

      // Draw idle message
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.font = '16px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('▶ PLAY TRACK TO ACTIVATE VISUALIZER', width / 2, height / 2);
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating, visualizerType, intensity, currentTime, duration, waveform, showWaveform, smoothing]);

  const toggleAnimation = () => {
    setIsAnimating((prev) => {
      const next = !prev;

      if (!next && animationRef.current) {
        cancelAnimationFrame(animationRef.current);
        animationRef.current = null;
      }

      return next;
    });
  };

  // Drawing functions
  const drawBars = (
    ctx: CanvasRenderingContext2D,
    dataArray: Uint8Array,
    width: number,
    height: number,
    intensity: number
  ) => {
    const barWidth = (width / dataArray.length) * 2.5;
    let barHeight;
    let x = 0;

    for (let i = 0; i < dataArray.length; i++) {
      barHeight = (dataArray[i] / 255) * height * intensity;

      const gradient = ctx.createLinearGradient(x, height - barHeight, x, height);
      gradient.addColorStop(0, '#3b82f6');
      gradient.addColorStop(0.5, '#8b5cf6');
      gradient.addColorStop(1, '#ec4899');

      ctx.fillStyle = gradient;
      ctx.fillRect(x, height - barHeight, barWidth, barHeight);

      x += barWidth + 1;
    }
  };

  const calculateAverageFrequency = (data: Uint8Array | Uint8Array<ArrayBuffer>) => {
    if (!data.length) return 0;
    const total = data.reduce((sum, value) => sum + value, 0);
    return total / data.length;
  };

  const findPeakFrequency = (data: Uint8Array | Uint8Array<ArrayBuffer>) => {
    if (!data.length) return 0;
    return data.reduce((max, value) => Math.max(max, value), 0);
  };

  const calculateRMS = (data: Uint8Array | Uint8Array<ArrayBuffer>) => {
    if (!data.length) return 0;
    const squaredSum = data.reduce((sum, value) => sum + value * value, 0);
    return Math.sqrt(squaredSum / data.length) / 255;
  };

  const drawWave = (
    ctx: CanvasRenderingContext2D,
    dataArray: Uint8Array,
    width: number,
    height: number,
    intensity: number
  ) => {
    ctx.beginPath();
    ctx.lineWidth = 2;

    const sliceWidth = width / dataArray.length;
    let x = 0;

    for (let i = 0; i < dataArray.length; i++) {
      const v = dataArray[i] / 255;
      const y = (v * height * intensity) / 2 + height / 2;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

      x += sliceWidth;
    }

    const gradient = ctx.createLinearGradient(0, 0, width, 0);
    gradient.addColorStop(0, '#3b82f6');
    gradient.addColorStop(0.5, '#8b5cf6');
    gradient.addColorStop(1, '#ec4899');

    ctx.strokeStyle = gradient;
    ctx.stroke();
  };

  const drawCircle = (
    ctx: CanvasRenderingContext2D,
    dataArray: Uint8Array,
    width: number,
    height: number,
    intensity: number
  ) => {
    const centerX = width / 2;
    const centerY = height / 2;
    const radius = Math.min(width, height) * 0.3;

    ctx.beginPath();
    ctx.lineWidth = 2;

    for (let i = 0; i < dataArray.length; i++) {
      const angle = (i * Math.PI * 2) / dataArray.length;
      const dataValue = dataArray[i] / 255;
      const pointRadius = radius + dataValue * radius * intensity;

      const x = centerX + Math.cos(angle) * pointRadius;
      const y = centerY + Math.sin(angle) * pointRadius;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    }

    ctx.closePath();

    const gradient = ctx.createRadialGradient(centerX, centerY, radius, centerX, centerY, radius * 2);
    gradient.addColorStop(0, 'rgba(59, 130, 246, 0.8)');
    gradient.addColorStop(1, 'rgba(139, 92, 246, 0.4)');

    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = '#3b82f6';
    ctx.stroke();
  };

  const drawParticles = (
    ctx: CanvasRenderingContext2D,
    dataArray: Uint8Array,
    width: number,
    height: number,
    intensity: number
  ) => {
    const particleCount = Math.min(dataArray.length, 128);

    for (let i = 0; i < particleCount; i++) {
      const dataValue = dataArray[i] / 255;
      const x = (i / particleCount) * width;
      const y = height - dataValue * height * intensity;
      const size = 2 + dataValue * 6;

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, '#3b82f6');
      gradient.addColorStop(1, 'rgba(59, 130, 246, 0)');

      ctx.beginPath();
      ctx.fillStyle = gradient;
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      // Draw trail
      ctx.beginPath();
      ctx.strokeStyle = `rgba(59, 130, 246, ${dataValue * 0.5})`;
      ctx.lineWidth = 1;
      ctx.moveTo(x, y);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
  };

  const drawWaveform = (
    ctx: CanvasRenderingContext2D,
    waveform: number[],
    width: number,
    height: number
  ) => {
    if (waveform.length === 0) return;

    ctx.beginPath();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';

    const sliceWidth = width / waveform.length;
    let x = 0;

    for (let i = 0; i < waveform.length; i++) {
      const v = waveform[i];
      const y = (1 - v) * height;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }

      x += sliceWidth;
    }

    ctx.stroke();
  };

  const audioData = dataArrayRef.current
    ? { frequencyData: dataArrayRef.current, waveform }
    : null;

  return (
    <div className="w-full bg-gray-900/50 backdrop-blur-sm rounded-xl border border-gray-700 overflow-hidden">
      {/* Header with controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 border-b border-gray-700">
        <div className="mb-4 sm:mb-0">
          <h3 className="text-lg font-semibold text-gray-200">Audio Visualizer</h3>
          <p className="text-sm text-gray-400">Real-time audio visualization</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={visualizerType}
            onChange={(e) => setVisualizerType(e.target.value as any)}
            className="px-3 py-1.5 bg-gray-800 border border-gray-700 rounded-lg text-sm text-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="bars">Bars</option>
            <option value="wave">Wave</option>
            <option value="circle">Circle</option>
            <option value="particles">Particles</option>
            <option value="waveformVisualizer">Waveform Visualizer</option>
          </select>

          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-400">Intensity</span>
            <input
              type="range"
              min="0.1"
              max="1.5"
              step="0.1"
              value={intensity}
              onChange={(e) => setIntensity(parseFloat(e.target.value))}
              disabled={visualizerType === 'waveformVisualizer'}
              className="w-24 h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb

]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-blue-500"
            />
          </div>

          <button
            onClick={toggleAnimation}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${isAnimating
              ? 'bg-red-600 hover:bg-red-700 text-white'
              : 'bg-green-600 hover:bg-green-700 text-white'
              }`}
          >
            {isAnimating ? 'Pause' : 'Play'}
          </button>
        </div>
      </div>

      {/* Canvas container */}
      <div className="relative p-4">
        <div ref={containerRef} className="w-full">
          {visualizerType === 'waveformVisualizer' ? (
            <WaveformVisualizer
              analyser={externalAnalyser}
              width={visualizerWidth}
              height={300}
              lineColor="#3b82f6"
              backgroundColor="transparent"
              className="w-full h-48 rounded-lg bg-gradient-to-b from-gray-900 to-black"
            />
          ) : (
            <canvas
              ref={canvasRef}
              width={visualizerWidth}
              height={300}
              className="w-full h-48 rounded-lg bg-gradient-to-b from-gray-900 to-black"
            />
          )}
        </div>

        {/* Overlay info */}
        <div className="absolute bottom-4 left-4 flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-gradient-to-r from-blue-500 to-cyan-500 animate-pulse"></div>
            <span className="text-sm text-gray-300">
              {audioData ? `${audioData.frequencyData.length} bins` : 'No audio'}
            </span>
          </div>

          {audioData?.waveform && (
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-gradient-to-r from-purple-500 to-pink-500"></div>
              <span className="text-sm text-gray-300">Waveform</span>
            </div>
          )}

          <div className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full ${deckAActive ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`}
            ></div>
            <span className="text-sm text-gray-300">Deck A {deckAActive ? 'activo' : 'pausado'}</span>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`w-3 h-3 rounded-full ${deckBActive ? 'bg-green-500 animate-pulse' : 'bg-gray-600'}`}
            ></div>
            <span className="text-sm text-gray-300">Deck B {deckBActive ? 'activo' : 'pausado'}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
            <span className="text-sm text-gray-300">Master {Math.round(masterVolume * 100)}%</span>
          </div>
        </div>
      </div>

      {/* Frequency spectrum info */}
      {audioData && (
        <div className="px-4 pb-4 border-t border-gray-700 pt-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-1">
              <p className="text-xs text-gray-400">Avg Frequency</p>
              <p className="text-lg font-semibold text-blue-400">
                {calculateAverageFrequency(audioData.frequencyData).toFixed(1)} Hz
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-400">Peak</p>
              <p className="text-lg font-semibold text-green-400">
                {findPeakFrequency(audioData.frequencyData).toFixed(1)} Hz
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-400">RMS</p>
              <p className="text-lg font-semibold text-yellow-400">
                {calculateRMS(audioData.frequencyData).toFixed(3)}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs text-gray-400">Type</p>
              <p className="text-lg font-semibold text-purple-400 capitalize">
                {visualizerType}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};