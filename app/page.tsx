'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import Footer from '@/components/layout/footer';
import type { Track } from '@/components/tracks/TrackLibrary';
import { trackService, type TrackRecord, type TrackUploadRecord, getPocketBaseUrl } from '@/lib/pocketbase';

// Dynamic imports for performance
const AudioVisualizer = dynamic(() => import('@/components/audio/AudioVisualizer'), { ssr: false });
const TrackLibrary = dynamic(() => import('@/components/tracks/TrackLibrary'), { ssr: false });
const MixRecorder = dynamic(() => import('@/components/recorder/MixRecorder'), { ssr: false });

interface DeckState {
  isPlaying: boolean;
  currentTime: number;
  volume: number;
  low: number;
  mid: number;
  high: number;
  pitch: number;
  keyLock: boolean;
  activeEffect?: 'delay' | 'echo' | 'flanger';
  effectIntensity: number;
}

const INITIAL_DECK_STATE: DeckState = {
  isPlaying: false,
  currentTime: 0,
  volume: 0.8,
  low: 0.5,
  mid: 0.5,
  high: 0.5,
  pitch: 0,
  keyLock: false,
  effectIntensity: 0.5,
};

const PAD_SLOT_COUNT = 3;

const SOUND_PADS = [
  { id: 'sirena', label: 'Sirena', border: 'border-red-400', bg: '#ef4444' },
  { id: 'scratch', label: 'Scratch', border: 'border-blue-400', bg: '#3b82f6' },
  { id: 'riser', label: 'Riser', border: 'border-purple-400', bg: '#a855f7' },
  { id: 'drop', label: 'Drop', border: 'border-green-400', bg: '#22c55e' },
  { id: 'clap', label: 'Clap', border: 'border-yellow-400', bg: '#facc15' },
  { id: 'kick', label: 'Kick', border: 'border-orange-400', bg: '#fb923c' },
  { id: 'hihat', label: 'Hi-Hat', border: 'border-cyan-400', bg: '#22d3ee' },
  { id: 'fx1', label: 'FX 1', border: 'border-pink-400', bg: '#ec4899' },
];

const KNOB_SLIDER_CLASSES = [
  'w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer',
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full',
  '[&::-webkit-slider-thumb]:bg-[#28e96b]',
  '[&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(40,233,107,0.65)]',
  '[&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-5 [&::-moz-range-thumb]:w-5 [&::-moz-range-thumb]:rounded-full',
  '[&::-moz-range-thumb]:bg-[#28e96b]',
  '[&::-moz-range-thumb]:shadow-[0_0_10px_rgba(40,233,107,0.65)]',
].join(' ');

const MASTER_KNOB_SLIDER_CLASSES = [
  'w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer',
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:rounded-full',
  '[&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-yellow-500 [&::-webkit-slider-thumb]:to-orange-500',
  '[&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-6 [&::-moz-range-thumb]:w-6 [&::-moz-range-thumb]:rounded-full',
  '[&::-moz-range-thumb]:bg-gradient-to-r [&::-moz-range-thumb]:from-yellow-500 [&::-moz-range-thumb]:to-orange-500',
].join(' ');

type DeckId = 'A' | 'B';

// Deck Panel Component
interface DeckPanelProps {
  deckId: string;
  state: DeckState;
  track?: Track | null;
  onPlayPause: () => void;
  onLoadTrack: (track: Track) => void;
  onUpdate: (updates: Partial<DeckState>) => void;
  onCue: () => void;
  onFileUpload: (deck: 'A' | 'B') => void;
}

function DeckPanel({ deckId, state, track, onPlayPause, onLoadTrack, onUpdate, onCue, onFileUpload }: DeckPanelProps) {
  const handleEffectChange = (effect: DeckState['activeEffect']) => {
    onUpdate({ activeEffect: effect });
  };

  const handleFileUploadClick = () => {
    onFileUpload(deckId as 'A' | 'B');
  };

  return (
    <div className="space-y-6">
      {/* Deck Header */}
      <div className="flex items-center">
        <div className="flex w-full flex-wrap gap-3">
          <button
            onClick={handleFileUploadClick}
            className="flex-1 min-w-[120px] px-3 py-1.5 border-2 border-blue-400 rounded-lg text-sm flex items-center gap-1 text-white transition-all hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl"
            style={{ backgroundImage: 'linear-gradient(135deg, rgba(37,99,235,0.35), rgba(59,130,246,0.15))', minHeight: '38px' }}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" />
            </svg>
            <span className="hidden sm:inline">Cargar Audio</span>
          </button>
          <button
            onClick={() => onUpdate({ keyLock: !state.keyLock })}
            className={`flex-1 min-w-[120px] px-3 py-1.5 border-2 rounded-lg text-sm transition-all hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl ${state.keyLock ? 'border-green-400 text-white' : 'border-gray-500 text-white'}`}
            style={{ backgroundImage: state.keyLock ? 'linear-gradient(135deg, rgba(34,197,94,0.35), rgba(52,211,153,0.15))' : 'linear-gradient(135deg, rgba(107,114,128,0.35), rgba(156,163,175,0.15))', minHeight: '38px' }}
          >
            <span className="hidden sm:inline">Key Lock:</span>
            <span>{state.keyLock ? 'ON' : 'OFF'}</span>
          </button>
          <button
            onClick={() => onUpdate({ activeEffect: undefined })}
            className="flex-1 min-w-[120px] px-3 py-1.5 border-2 border-cyan-400 rounded-lg text-sm text-white transition-all hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl"
            style={{ backgroundImage: 'linear-gradient(135deg, rgba(6,182,212,0.35), rgba(34,211,238,0.15))', minHeight: '38px' }}
          >
            <span className="hidden sm:inline">Clear FX</span>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 sm:hidden" viewBox="0 0 20 20" fill="currentColor">
              <path d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Virtual Vinyl */}
      <div className="relative h-80 bg-gray-900 rounded-xl border border-gray-700 overflow-visible">
        <div className="absolute inset-0 flex items-start justify-between px-4 py-3 text-gray-300 text-base pointer-events-none">
          <span className="uppercase tracking-wide font-semibold">Plato</span>
          <span className="uppercase tracking-wide font-bold text-lg">{deckId}</span>
        </div>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4">
          <div className="relative w-52 h-52">
            {state.isPlaying && (
              <div className="absolute inset-0 rounded-full pointer-events-none vinyl-glow"></div>
            )}
            <div
              className={`relative w-full h-full rounded-full border-4 ${state.isPlaying ? 'border-electric-blue neon-glow animate-spin' : 'border-gray-600'}`}
              style={{ animationDuration: `${track ? 60000 / (track.bpm * (1 + state.pitch / 100)) : 60000}ms`, willChange: 'transform' }}
            >
              <div className="absolute inset-4 bg-gradient-to-br from-gray-800 to-black rounded-full"></div>
              <div className="absolute inset-8 bg-gray-900 rounded-full"></div>
              <div className="absolute inset-12 bg-gradient-to-tr from-red-900/30 to-transparent rounded-full"></div>
            </div>
          </div>
          <div className="w-full text-center text-sm text-gray-300">
            <span className="font-medium block truncate" title={track?.title || 'Sin pista'}>{track?.title || 'Sin pista'}</span>
            <span className="text-gray-400">{track?.bpm ? `${track.bpm} BPM` : 'Carga una pista'}</span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Play/Pause */}
        <button
          onClick={onPlayPause}
          className={`col-span-2 md:col-span-1 py-3 rounded-lg font-medium transition-all shadow-lg hover:shadow-xl ${state.isPlaying ? 'text-white' : 'text-white'}`}
          style={{
            backgroundImage: state.isPlaying
              ? 'linear-gradient(135deg, rgba(220,38,38,0.9), rgba(248,113,113,0.8))'
              : 'linear-gradient(135deg, rgba(22,163,74,0.9), rgba(52,211,153,0.8))'
          }}
        >
          {state.isPlaying ? 'PAUSE' : 'PLAY'}
        </button>

        {/* Cue */}
        <button
          onClick={onCue}
          className="py-3 rounded-lg font-medium transition-all text-white shadow-lg hover:shadow-xl"
          style={{
            backgroundImage: 'linear-gradient(135deg, rgba(37,99,235,0.9), rgba(59,130,246,0.8))'
          }}
        >
          CUE
        </button>

        {/* Pitch Control */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">Pitch (+/-10%)</label>
          <input
            type="range"
            min="-10"
            max="10"
            step="0.1"
            value={state.pitch}
            onChange={(e) => onUpdate({ pitch: parseFloat(e.target.value) })}
            className={KNOB_SLIDER_CLASSES}
          />
        </div>

        {/* Volume */}
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">Volume</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={state.volume}
            onChange={(e) => onUpdate({ volume: parseFloat(e.target.value) })}
            className={KNOB_SLIDER_CLASSES}
          />
        </div>
      </div>

      {/* EQ Controls */}
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">Low</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={state.low}
            onChange={(e) => onUpdate({ low: parseFloat(e.target.value) })}
            className={KNOB_SLIDER_CLASSES}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">Mid</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={state.mid}
            onChange={(e) => onUpdate({ mid: parseFloat(e.target.value) })}
            className={KNOB_SLIDER_CLASSES}
          />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-gray-300">High</label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={state.high}
            onChange={(e) => onUpdate({ high: parseFloat(e.target.value) })}
            className={KNOB_SLIDER_CLASSES}
          />
        </div>
      </div>

      {/* Effects */}
      <div className="space-y-2">
        <label className="block text-sm font-medium text-gray-300">Effects</label>
        <div className="flex space-x-2">
          <button
            onClick={() => handleEffectChange('delay')}
            className={`px-3 py-1 rounded text-sm transition-colors ${state.activeEffect === 'delay' ? 'bg-purple-600 text-white' : 'bg-gray-800 text-gray-100'} hover:bg-purple-700`}
          >
            Delay
          </button>
          <button
            onClick={() => handleEffectChange('echo')}
            className={`px-3 py-1 rounded text-sm transition-colors ${state.activeEffect === 'echo' ? 'bg-indigo-600 text-white' : 'bg-gray-800 text-gray-100'} hover:bg-indigo-700`}
          >
            Echo
          </button>
          <button
            onClick={() => handleEffectChange('flanger')}
            className={`px-3 py-1 rounded text-sm transition-colors ${state.activeEffect === 'flanger' ? 'bg-teal-600 text-white' : 'bg-gray-800 text-gray-100'} hover:bg-teal-700`}
          >
            Flanger
          </button>
        </div>
        {state.activeEffect && (
          <div className="mt-2">
            <label className="block text-sm font-medium text-gray-300">Intensity</label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.01"
              value={state.effectIntensity}
              onChange={(e) => onUpdate({ effectIntensity: parseFloat(e.target.value) })}
              className={MASTER_KNOB_SLIDER_CLASSES}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default function MixStationDual() {
  const [deckA, setDeckA] = useState < DeckState > (INITIAL_DECK_STATE);
  const [deckB, setDeckB] = useState < DeckState > (INITIAL_DECK_STATE);
  const [crossfader, setCrossfader] = useState < number > (0.5);
  const [isRecording, setIsRecording] = useState < boolean > (false);
  const [masterVolume, setMasterVolume] = useState < number > (0.7);
  const [masterVizWidths, setMasterVizWidths] = useState<number[]>([40, 60, 50]);
  const [loadedTracks, setLoadedTracks] = useState < { deckA?: Track | null; deckB?: Track | null } > ({
  });
  const [isLibraryOpen, setIsLibraryOpen] = useState < boolean > (false);
  const [isMixRecorderOpen, setIsMixRecorderOpen] = useState < boolean > (false);
  const [selectedTrackForEdit, setSelectedTrackForEdit] = useState<Track | null>(null);
  const [userTracks, setUserTracks] = useState<Track[]>(() => {
  // Inicializar con logs para depurar
  console.log('🔄 Inicializando userTracks');
  return [];
});
const [libraryPath, setLibraryPath] = useState('');
const [savedTrackIds, setSavedTrackIds] = useState<Set<string>>(new Set()); // Track IDs ya guardados
const [isUpdatingUrls, setIsUpdatingUrls] = useState(false); // Para evitar bucles infinitos
const uploadInputRef = useRef<HTMLInputElement | null>(null);
const videoRef = useRef<HTMLVideoElement | null>(null);
const [isSoundConfigOpen, setIsSoundConfigOpen] = useState(false);
const [soundFiles, setSoundFiles] = useState<Record<string, File | null>>({
  sirena: null,
  scratch: null,
  riser: null,
  drop: null,
  clap: null,
  kick: null,
  hihat: null,
  fx1: null,
});
const [padSounds, setPadSounds] = useState<Record<string, string>>({});
const [padSoundNames, setPadSoundNames] = useState<Record<string, string>>({});
const [activeSoundId, setActiveSoundId] = useState<string | null>(null);
const padAudioRefs = useRef<Record<string, HTMLAudioElement | null>>({});
const [padSlotAssignments, setPadSlotAssignments] = useState<(string | null)[]>(() => Array(PAD_SLOT_COUNT).fill(null));
const [padSlotVolumes, setPadSlotVolumes] = useState<number[]>(() => Array(PAD_SLOT_COUNT).fill(1));

const audioContextRef = useRef < AudioContext | null > (null);
const masterGainRef = useRef < GainNode | null > (null);
const masterAnalyserRef = useRef < AnalyserNode | null > (null);
const [visualizerAudioContext, setVisualizerAudioContext] = useState<AudioContext | null>(null);
const [visualizerAnalyserNode, setVisualizerAnalyserNode] = useState<AnalyserNode | null>(null);
const deckAudioRefs = useRef<Record<DeckId, HTMLAudioElement | null>>({ A: null, B: null });
const deckSourceRefs = useRef<Record<DeckId, MediaElementAudioSourceNode | null>>({ A: null, B: null });
const deckGainRefs = useRef<Record<DeckId, GainNode | null>>({ A: null, B: null });
const deckFiltersRef = useRef<Record<DeckId, { low: BiquadFilterNode | null; mid: BiquadFilterNode | null; high: BiquadFilterNode | null }>>({
  A: { low: null, mid: null, high: null },
  B: { low: null, mid: null, high: null },
});
const deckEffectsRef = useRef<Record<DeckId, { delay: DelayNode | null; feedback: GainNode | null; wet: GainNode | null }>>({
  A: { delay: null, feedback: null, wet: null },
  B: { delay: null, feedback: null, wet: null },
});

// Wrapper para setUserTracks con logs
const setUserTracksWithLog = (updater: React.SetStateAction<Track[]>) => {
  console.log('🔄 setUserTracks llamado con:', typeof updater === 'function' ? 'function' : updater);
  setUserTracks(prev => {
    const result = typeof updater === 'function' ? updater(prev) : updater;
    console.log('🔄 setUserTracks result:', result.length, 'pistas');
    if (result.length === 0) {
      console.trace('🚨 setUserTracks llamado con array vacío - stack trace');
    }
    return result;
  });
};

// Función para limpiar todo el sistema
const resetSystem = async () => {
  console.log('🔄 Reiniciando el sistema...');
  
  // Limpiar estado local
  setUserTracks([]);
  setSavedTrackIds(new Set());
  
  // Limpiar PocketBase
  const cleared = await trackService.clearAllTracks();
  if (cleared) {
    console.log('✅ Sistema reiniciado correctamente');
  } else {
    console.error('❌ Error al reiniciar el sistema');
  }
};

// Función para probar conexión y mostrar estado
const testSystem = async () => {
  console.log('🔍 Probando el sistema...');
  
  const connected = await trackService.testConnection();
  const count = await trackService.getTrackCount();
  
  console.log('📊 Estado del sistema:');
  console.log('- Conexión PocketBase:', connected ? '✅' : '❌');
  console.log('- Registros en PocketBase:', count);
  console.log('- Pistas en userTracks:', userTracks.length);
  console.log('- IDs guardados:', savedTrackIds.size);
};
const addSingleTrack = (newTrack: Track) => {
  setUserTracks(prev => {
    // Verificar si la pista ya existe por ID
    if (prev.some(t => t.id === newTrack.id)) {
      console.log('🔄 La pista ya existe, no se añade:', newTrack.id);
      return prev;
    }
    
    console.log('➕ Añadiendo nueva pista:', newTrack.title);
    return [newTrack, ...prev];
  });
};

  useEffect(() => {
    // Cargar userTracks desde PocketBase al iniciar
    const loadTracksFromDatabase = async () => {
      try {
        console.log('� Cargando pistas desde PocketBase...');
        const tracks = await trackService.getTracks();
        
        // Convertir TrackRecord a Track
        const convertedTracks: Track[] = tracks.map(record => ({
          id: record.id || '',
          title: record.titulo,
          artist: record.artista,
          bpm: record.BPM,
          key: record.key,
          duration: 0, // No está en el esquema actual
          url: record.file_path,
          waveform: undefined, // No está en el esquema actual
          genre: record.genre,
          energy: 50, // Valor por defecto
          addedDate: record.created || new Date().toISOString(),
          plays: 0 // No está en el esquema actual
        }));
        
        console.log('✅ Cargadas', convertedTracks.length, 'pistas desde PocketBase');
        console.log('🎵 Títulos cargados:', convertedTracks.map(t => t.title));
        
        setUserTracksWithLog(convertedTracks);
      } catch (error) {
        console.error('❌ Error al cargar pistas desde PocketBase:', error);
      }
    };

    loadTracksFromDatabase();
  }, []);

  const isAnyDeckPlaying = deckA.isPlaying || deckB.isPlaying;

  useEffect(() => {
    if (!isAnyDeckPlaying) {
      setMasterVizWidths([30, 50, 35]);
      return;
    }

    const interval = setInterval(() => {
      const scale = 0.6 + masterVolume * 0.4;
      setMasterVizWidths([
        Math.max(18, Math.min(100, (Math.random() * 70 + 20) * scale)),
        Math.max(18, Math.min(100, (Math.random() * 70 + 20) * scale)),
        Math.max(18, Math.min(100, (Math.random() * 70 + 20) * scale))
      ]);
    }, 260);
    return () => clearInterval(interval);
  }, [isAnyDeckPlaying, masterVolume]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (libraryPath) {
        localStorage.setItem('mixstation_library_path', libraryPath);
        console.log('💾 Guardada ruta de biblioteca:', libraryPath);
      }
    }
  }, [libraryPath]);

  useEffect(() => {
    // Guardar userTracks en PocketBase cuando cambian (solo los nuevos)
    const saveTracksToDatabase = async () => {
      if (userTracks.length === 0) {
        console.log('📭 No hay pistas para guardar (userTracks está vacío)');
        return;
      }

      try {
        console.log('💾 Verificando pistas para guardar en PocketBase...');

        // Solo guardar las pistas que no han sido guardadas antes
        const newTracks = userTracks.filter(track => !savedTrackIds.has(track.id));

        if (newTracks.length === 0) {
          console.log('📭 No hay pistas nuevas para guardar');
          return;
        }

        console.log('🆕 Guardando', newTracks.length, 'pistas nuevas...');

        // Guardar cada pista nueva en PocketBase
        for (const track of newTracks) {
          console.log('🎵 Procesando pista nueva:', track.title);

          // Solo guardar si tiene archivo real (no solo blob URL)
          if (!track.file) {
            console.log('⚠️ La pista no tiene archivo real, omitiendo:', track.title);
            continue;
          }

          const trackRecord: TrackUploadRecord = {
            titulo: track.title,
            artista: track.artist,
            BPM: track.bpm,
            key: track.key,
            genre: track.genre,
            file_path: track.file?.name || '', // evitar blob, usar nombre de archivo
            file: track.file // Archivo real para subir
          };

          console.log('📝 TrackRecord a guardar:', trackRecord);

          const result = await trackService.addTrack(trackRecord);

          if (result) {
            console.log('✅ Pista guardada exitosamente:', result.id);
            console.log('🔗 URL real del archivo:', result.file_path);

            // Actualizar la URL de la pista con la URL real de PocketBase
            setUserTracks(prev => prev.map(t =>
              t.id === track.id ? { ...t, url: result.file_path, file_path: result.file_path } : t
            ));
            // Marcar como guardado
            setSavedTrackIds(prev => new Set(prev).add(track.id));
          } else {
            console.log('❌ Error al guardar pista:', track.title);
          }
        }

        console.log('✅ Proceso completado. Guardadas', newTracks.length, 'pistas nuevas en PocketBase');
      } catch (err) {
        console.error('❌ Error general al guardar pistas en PocketBase:', err);
        console.error('📋 Detalles del error:', err);
      }
    };

    saveTracksToDatabase();
  }, [userTracks, savedTrackIds]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    const audioCtx = audioContextRef.current ?? new AudioContextClass();
    audioContextRef.current = audioCtx;

    if (!masterGainRef.current) {
      masterGainRef.current = audioCtx.createGain();
    }

    // Asegurar nodos de ganancia por deck conectados al master
    (['A', 'B'] as DeckId[]).forEach((deck) => {
      if (!deckGainRefs.current[deck]) {
        deckGainRefs.current[deck] = audioCtx.createGain();
      }
      deckGainRefs.current[deck]!.disconnect();
      deckGainRefs.current[deck]!.connect(masterGainRef.current!);
    });

    if (!masterAnalyserRef.current) {
      masterAnalyserRef.current = audioCtx.createAnalyser();
      masterAnalyserRef.current.fftSize = 2048;
      masterAnalyserRef.current.smoothingTimeConstant = 0.85;
    }

    // Reconectar master gain -> analyser -> destination para asegurar el tap del visualizador
    try {
      masterGainRef.current.disconnect();
    } catch (err) {
      console.warn('Master gain disconnect warning:', err);
    }
    masterGainRef.current.connect(masterAnalyserRef.current);
    masterAnalyserRef.current.connect(audioCtx.destination);

    setVisualizerAudioContext(audioCtx);
    setVisualizerAnalyserNode(masterAnalyserRef.current);
  }, []);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  // Crear o reutilizar MediaElementAudioSource para cada deck
  const attachSourceIfNeeded = useCallback((deck: DeckId) => {
    const audio = deckAudioRefs.current[deck];
    if (!audio || !audioContextRef.current || !deckGainRefs.current[deck]) return;

    // Si ya existe un source para este elemento, mantenerlo
    if (deckSourceRefs.current[deck]) return;

    const source = audioContextRef.current.createMediaElementSource(audio);

    // Crear filtros
    const low = audioContextRef.current.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 200;

    const mid = audioContextRef.current.createBiquadFilter();
    mid.type = 'peaking';
    mid.frequency.value = 1000;
    mid.Q.value = 1;

    const high = audioContextRef.current.createBiquadFilter();
    high.type = 'highshelf';
    high.frequency.value = 8000;

    source.connect(low);
    low.connect(mid);
    mid.connect(high);
    high.connect(deckGainRefs.current[deck]!);

    deckSourceRefs.current[deck] = source;
    deckFiltersRef.current[deck] = { low, mid, high };

    // Inicializar efectos (send) conexiones desde high -> wet path
    if (!deckEffectsRef.current[deck].delay) {
      const delay = audioContextRef.current.createDelay(1.0);
      const feedback = audioContextRef.current.createGain();
      const wet = audioContextRef.current.createGain();
      wet.gain.value = 0; // apagado por defecto
      delay.delayTime.value = 0.25;
      feedback.gain.value = 0.25;

      // send
      high.connect(wet);
      wet.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay); // feedback loop
      delay.connect(deckGainRefs.current[deck]!); // retorno al mix

      deckEffectsRef.current[deck] = { delay, feedback, wet };
    }
  }, []);

  // Sincronizar ganancia con volúmenes y crossfader
  useEffect(() => {
    const updateGains = () => {
      const master = masterGainRef.current;
      if (!master) return;
      master.gain.value = masterVolume;

      const leftMix = 1 - crossfader; // Deck A
      const rightMix = crossfader; // Deck B

      const gains: Record<DeckId, number> = {
        A: deckA.volume * leftMix,
        B: deckB.volume * rightMix,
      };

      (['A', 'B'] as DeckId[]).forEach((deck) => {
        const gainNode = deckGainRefs.current[deck];
        if (gainNode) {
          gainNode.gain.value = gains[deck];
        }
      });
    };

    updateGains();
  }, [deckA.volume, deckB.volume, crossfader, masterVolume]);

  // Actualizar pitch -> playbackRate
  useEffect(() => {
    const audio = deckAudioRefs.current.A;
    if (audio) {
      audio.playbackRate = 1 + deckA.pitch / 100;
    }
  }, [deckA.pitch]);

  useEffect(() => {
    const audio = deckAudioRefs.current.B;
    if (audio) {
      audio.playbackRate = 1 + deckB.pitch / 100;
    }
  }, [deckB.pitch]);

  const updateEQ = useCallback((deck: DeckId, values: { low: number; mid: number; high: number }) => {
    const filters = deckFiltersRef.current[deck];
    if (!filters.low || !filters.mid || !filters.high) return;
    const toDb = (v: number) => (v - 0.5) * 24; // +/-12dB
    filters.low.gain.value = toDb(values.low);
    filters.mid.gain.value = toDb(values.mid);
    filters.high.gain.value = toDb(values.high);
  }, []);

  useEffect(() => {
    updateEQ('A', { low: deckA.low, mid: deckA.mid, high: deckA.high });
  }, [deckA.low, deckA.mid, deckA.high, updateEQ]);

  useEffect(() => {
    updateEQ('B', { low: deckB.low, mid: deckB.mid, high: deckB.high });
  }, [deckB.low, deckB.mid, deckB.high, updateEQ]);

  const applyEffect = useCallback((deck: DeckId, state: DeckState) => {
    const effects = deckEffectsRef.current[deck];
    if (!effects.delay || !effects.feedback || !effects.wet) return;

    if (!state.activeEffect) {
      effects.wet.gain.value = 0;
      return;
    }

    const intensity = state.effectIntensity;
    effects.wet.gain.value = intensity * 0.6; // wet level

    switch (state.activeEffect) {
      case 'delay':
        effects.delay.delayTime.value = 0.25;
        effects.feedback.gain.value = 0.25 + intensity * 0.25;
        break;
      case 'echo':
        effects.delay.delayTime.value = 0.4;
        effects.feedback.gain.value = 0.2 + intensity * 0.3;
        break;
      case 'flanger':
        effects.delay.delayTime.value = 0.01;
        effects.feedback.gain.value = 0.1 + intensity * 0.2;
        break;
      default:
        break;
    }
  }, []);

  useEffect(() => {
    applyEffect('A', deckA);
  }, [deckA.activeEffect, deckA.effectIntensity, applyEffect, deckA]);

  useEffect(() => {
    applyEffect('B', deckB);
  }, [deckB.activeEffect, deckB.effectIntensity, applyEffect, deckB]);

  // Control video playback based on deck states
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const shouldPlay = deckA.isPlaying || deckB.isPlaying;
    
    if (shouldPlay && video.paused) {
      video.play().catch(err => console.error('Error playing video:', err));
    } else if (!shouldPlay && !video.paused) {
      video.pause();
      video.currentTime = 0;
    }
  }, [deckA.isPlaying, deckB.isPlaying]);

  const handleDeckPlayPause = useCallback((deck: 'A' | 'B') => {
    const audio = deckAudioRefs.current[deck];
    if (!audio) return;

    const toggleState = (prev: DeckState) => ({ ...prev, isPlaying: !prev.isPlaying });

    const resumeContext = async () => {
      if (audioContextRef.current?.state === 'suspended') {
        await audioContextRef.current.resume();
      }
    };

    resumeContext().catch((err) => console.error('No se pudo reanudar el AudioContext', err));
    attachSourceIfNeeded(deck);

    if (audio.paused) {
      audio.play().catch((err) => console.error('Error al reproducir audio', err));
      deck === 'A' ? setDeckA(toggleState) : setDeckB(toggleState);
    } else {
      audio.pause();
      deck === 'A' ? setDeckA(toggleState) : setDeckB(toggleState);
    }
  }, [attachSourceIfNeeded]);

  const handleDeckCue = useCallback((deck: 'A' | 'B') => {
    const audio = deckAudioRefs.current[deck];
    if (!audio) return;
    audio.currentTime = 0;
    audio.pause();
    if (deck === 'A') {
      setDeckA(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
    } else {
      setDeckB(prev => ({ ...prev, isPlaying: false, currentTime: 0 }));
    }
  }, []);

  const handleDeckSync = useCallback(() => {
    const targetBPM = loadedTracks.deckA?.bpm || loadedTracks.deckB?.bpm || 128;
    setDeckA(prev => ({ ...prev, pitch: calculatePitchForBPM(targetBPM, loadedTracks.deckA?.bpm) }));
    setDeckB(prev => ({ ...prev, pitch: calculatePitchForBPM(targetBPM, loadedTracks.deckB?.bpm) }));
  }, [loadedTracks]);

  const calculatePitchForBPM = (targetBPM: number, trackBPM?: number): number => {
    if (!trackBPM) return 0;
    return ((targetBPM - trackBPM) / trackBPM) * 100;
  };

  const handleLoadTrack = useCallback((track: Track, deck: 'A' | 'B') => {
    setLoadedTracks(prev => ({
      ...prev,
      [deck === 'A' ? 'deckA' : 'deckB']: track,
    }));

    if (deck === 'A') {
      setDeckA(INITIAL_DECK_STATE);
    } else {
      setDeckB(INITIAL_DECK_STATE);
    }

    // Asignar fuente al elemento de audio
    const audioEl = deckAudioRefs.current[deck];
    if (audioEl) {
      audioEl.src = track.url;
      audioEl.currentTime = 0;
      audioEl.pause();
      deck === 'A' ? setDeckA(prev => ({ ...prev, isPlaying: false })) : setDeckB(prev => ({ ...prev, isPlaying: false }));
      attachSourceIfNeeded(deck);
    }
  }, []);

  const handleSoundPadClick = useCallback(async (soundId: string) => {
    const url = padSounds[soundId];
    if (!url) {
      console.warn('No hay URL para el sonido', soundId);
      return;
    }

    if (audioContextRef.current?.state === 'suspended') {
      try {
        await audioContextRef.current.resume();
      } catch (err) {
        console.error('No se pudo reanudar AudioContext para pad', err);
      }
    }

    let audioEl = padAudioRefs.current[soundId];
    if (!audioEl) {
      audioEl = new Audio(url);
      audioEl.crossOrigin = 'anonymous';
      audioEl.preload = 'auto';
      audioEl.loop = true;
      padAudioRefs.current[soundId] = audioEl;
    }

    if (audioEl.src !== url) {
      audioEl.src = url;
      audioEl.loop = true;
    }

    const isCurrentlyPlaying = !audioEl.paused && !audioEl.ended && audioEl.currentTime > 0;

    if (isCurrentlyPlaying) {
      audioEl.pause();
      if (activeSoundId === soundId) {
        setActiveSoundId(null);
      }
      setPadSlotAssignments(prev => {
        const next = [...prev];
        const idx = next.findIndex(id => id === soundId);
        if (idx !== -1) {
          next[idx] = null;
        }
        return next;
      });
      return;
    }

    let slotIndex = padSlotAssignments.findIndex(id => id === soundId);
    let padToStop: string | null = null;
    if (slotIndex === -1) {
      slotIndex = padSlotAssignments.findIndex(id => id === null);
      if (slotIndex === -1) {
        slotIndex = 0;
        padToStop = padSlotAssignments[slotIndex];
      }
    }

    if (padToStop && padToStop !== soundId) {
      const toStopEl = padAudioRefs.current[padToStop];
      if (toStopEl) {
        toStopEl.pause();
      }
    }

    setPadSlotAssignments(prev => {
      const next = [...prev];
      next[slotIndex] = soundId;
      return next;
    });

    audioEl.volume = padSlotVolumes[slotIndex] ?? 1;

    try {
      audioEl.currentTime = 0;
      await audioEl.play();
      setActiveSoundId(soundId);
    } catch (err) {
      console.error('Error reproduciendo pad', soundId, err);
    }
  }, [padSounds, activeSoundId, padSlotAssignments, padSlotVolumes]);

  const handlePadSlotVolumeChange = useCallback((slotIndex: number, value: number) => {
    setPadSlotVolumes(prev => {
      const next = [...prev];
      next[slotIndex] = value;
      return next;
    });

    const padId = padSlotAssignments[slotIndex];
    if (padId) {
      const audioEl = padAudioRefs.current[padId];
      if (audioEl) {
        audioEl.volume = value;
      }
    }
  }, [padSlotAssignments]);

  const derivePadSoundName = (item: any) => {
    const source = item?.file_path || (Array.isArray(item?.file) ? item.file[0] : item?.file);
    if (typeof source === 'string') {
      const raw = source.split('/').pop() || source;
      try {
        return decodeURIComponent(raw);
      } catch {
        return raw;
      }
    }
    return '';
  };

  useEffect(() => {
    // Cargar sonidos desde PocketBase (colección "sonidos") y mapear por nombre
    const loadPadSounds = async () => {
      try {
        const res = await fetch(`${getPocketBaseUrl()}/api/collections/sonidos/records`);
        const data = await res.json();
        if (data?.items) {
          const map: Record<string, string> = {};
          const names: Record<string, string> = {};
          data.items.forEach((item: any) => {
            const name = item.nombre?.toLowerCase();
            if (name && item.file) {
              const fileName = Array.isArray(item.file) ? item.file[0] : item.file;
              const url = `${getPocketBaseUrl()}/api/files/${item.collectionId || 'sonidos'}/${item.id}/${fileName}`;
              map[name] = url;
              const displayName = derivePadSoundName(item);
              if (displayName) {
                names[name] = displayName;
              }
            }
          });
          setPadSounds(map);
          setPadSoundNames(names);
        }
      } catch (err) {
        console.error('Error cargando sonidos de PocketBase:', err);
      }
    };

    loadPadSounds();
  }, []);

  const handleRecordToggle = useCallback(() => {
    setIsRecording(prev => !prev);
    // Implementation would start/stop recording
  }, []);

  const estimateBPM = useCallback(async (arrayBuffer: ArrayBuffer): Promise<number | null> => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const audioBuffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
      const channel = audioBuffer.getChannelData(0);
      const sampleRate = audioBuffer.sampleRate;
      // Downsample to ~44 samples per second
      const step = Math.max(1, Math.floor(sampleRate / 44100));
      const filtered = new Float32Array(Math.floor(channel.length / step));
      for (let i = 0, j = 0; i < channel.length; i += step, j++) {
        filtered[j] = channel[i];
      }

      const autocorr: number[] = new Array(12000).fill(0);
      const maxLag = Math.min(autocorr.length, filtered.length);
      for (let lag = 0; lag < maxLag; lag++) {
        let sum = 0;
        for (let i = 0; i + lag < filtered.length; i++) {
          sum += filtered[i] * filtered[i + lag];
        }
        autocorr[lag] = sum;
      }

      // Ignore lags below 0.3s (~200 BPM upper bound)
      const minLag = Math.floor(sampleRate * 0.3 / step);
      let peakLag = minLag;
      let peakVal = -Infinity;
      for (let lag = minLag; lag < maxLag; lag++) {
        if (autocorr[lag] > peakVal) {
          peakVal = autocorr[lag];
          peakLag = lag;
        }
      }

      if (peakLag === 0) return null;
      const bpm = 60 / (peakLag * step / sampleRate);
      return Math.round(bpm);
    } catch (err) {
      console.error('No se pudo estimar BPM', err);
      return null;
    }
  }, []);

  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('📁 File uploaded from library:', file.name);

    try {
      // Crear un objeto Track con la información del archivo
      const track: Track = {
        id: `library-${Date.now()}`,
        title: file.name.replace(/\.[^/.]+$/, ''), // Remover extensión
        artist: 'Archivo local',
        bpm: Math.floor(Math.random() * (180 - 80 + 1)) + 80, // BPM aleatorio entre 80-180
        key: ['Am', 'Cm', 'Em', 'Gm', 'Fm'][Math.floor(Math.random() * 5)],
        duration: 0, // Se calculará después
        url: URL.createObjectURL(file),
        waveform: Array.from({ length: 15 }, () => Math.random() * 0.8 + 0.2), // Waveform aleatorio
        genre: 'Local Upload',
        energy: Math.floor(Math.random() * 50) + 50, // 50-99
        addedDate: new Date().toISOString(),
        plays: 0
      };

      console.log('🎵 Adding track to library:', track.title);

      // Añadir a userTracks para que se guarde en PocketBase
      addSingleTrack(track);

      // Estimar duración del archivo
      const audio = new Audio();
      audio.src = track.url;
      audio.addEventListener('loadedmetadata', () => {
        const duration = Math.floor(audio.duration || 0);
        if (duration > 0) {
          setUserTracks(prev => prev.map(t => 
            t.id === track.id ? { ...t, duration } : t
          ));
        }
      });

    } catch (error) {
      console.error('❌ Error processing uploaded file:', error);
    }

    // Reset input
    event.target.value = '';
  }, []);

  const handleDeckFileUpload = useCallback((deck: 'A' | 'B') => {
    // Crear un input de archivo oculto
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'audio/*,.mp3,.wav,.ogg,.m4a,.aac';
    input.multiple = true;

    input.onchange = async (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (!files || files.length === 0) return;

      // Procesar cada archivo
      Array.from(files).forEach((file, index) => {
        // Crear un objeto Track temporal con la información del archivo
        const track: Track = {
          id: `uploaded-${Date.now()}-${index}`,
          title: file.name.replace(/\.[^/.]+$/, ''), // Remover extensión
          artist: 'Archivo local',
          bpm: Math.floor(Math.random() * (180 - 80 + 1)) + 80, // BPM aleatorio entre 80-180
          key: ['Am', 'Cm', 'Em', 'Gm', 'Fm'][Math.floor(Math.random() * 5)],
          duration: Math.floor(Math.random() * (300 - 120 + 1)) + 120, // Duración aleatoria 120-300s
          url: URL.createObjectURL(file),
          waveform: Array.from({ length: 15 }, () => Math.random() * 0.8 + 0.2), // Waveform aleatorio
          genre: 'Local Upload',
          energy: Math.floor(Math.random() * 50) + 50, // 50-99
          addedDate: new Date().toISOString(),
          plays: 0
        };

        // Añadir a userTracks para que se guarde en la biblioteca
        addSingleTrack(track);

        // Cargar la pista en el deck seleccionado
        handleLoadTrack(track, deck);

        // Mostrar notificación
        console.log(`Pista "${track.title}" cargada en Plato ${deck}`);
      });
    };

    // Disparar el diálogo de selección de archivos
    input.click();
  }, [handleLoadTrack]);

  return (
    <>
      <Head>
        <title>MixStation Dual Zeus - Technological DJ Studio for Music.</title>
        <meta name="description" content="Mezcla, crea y guarda tus sesiones de DJ directamente en tu navegador con MixStation Dual Zeus." />
        <meta name="keywords" content="DJ, mezcla, música, producción, estudio virtual" />
        <meta property="og:title" content="MixStation Dual Zeus" />
        <meta property="og:description" content="Technological DJ Studio for Music." />
        <meta property="og:type" content="website" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="min-h-screen pb-24 bg-gradient-to-br from-gray-900 via-gray-900 to-blue-900 text-white">
        {/* Header */}
        <header className="container mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="text-center md:text-left mb-4 md:mb-0">
              <h1 className="text-4xl font-bold bg-gradient-to-r from-red-500 to-blue-500 bg-clip-text text-transparent">
                MixStation Dual Zeus
              </h1>
              <p className="text-gray-300 mt-2">Technological DJ Studio for Music.</p>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setIsLibraryOpen(!isLibraryOpen)}
                className="px-6 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
              >
                {isLibraryOpen ? 'Cerrar Biblioteca' : 'Abrir Biblioteca'}
              </button>

              <button
                onClick={() => setIsMixRecorderOpen(!isMixRecorderOpen)}
                className={`px-6 py-2 rounded-lg transition-colors ${isMixRecorderOpen ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-800 hover:bg-gray-700'}`}
              >
                {isMixRecorderOpen ? 'Cerrar Grabador' : 'Abrir Grabador'}
              </button>
            </div>
          </div>
        </header>

        {/* Master Visualizer */}
        <section className="container mx-auto px-4 mb-8">
          <div className="bg-gray-800/50 backdrop-blur-sm rounded-xl p-4 border border-gray-700">
            <AudioVisualizer
              audioContext={visualizerAudioContext ?? undefined}
              analyserNode={visualizerAnalyserNode ?? undefined}
              isPlaying={deckA.isPlaying || deckB.isPlaying}
              deckAActive={deckA.isPlaying}
              deckBActive={deckB.isPlaying}
              masterVolume={masterVolume}
            />
          </div>
        </section>

        {/* Mix Recorder Modal */}
        {isMixRecorderOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="relative w-full max-w-2xl mx-4">
              <button
                onClick={() => setIsMixRecorderOpen(false)}
                className="absolute -top-10 right-0 text-gray-300 hover:text-white"
              >
                ✕ Cerrar
              </button>
              <MixRecorder
              />
            </div>
          </div>
        )}

        {/* Track Edit Modal */}
        {selectedTrackForEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
            <div className="relative w-full max-w-lg mx-4 bg-gray-900 rounded-xl border border-gray-700 p-6">
              <button
                onClick={() => setSelectedTrackForEdit(null)}
                className="absolute -top-10 right-0 text-gray-300 hover:text-white"
              >
                ✕ Cerrar
              </button>
              <h3 className="text-2xl font-semibold text-white mb-4">Editar canción</h3>
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="block text-sm text-gray-400">Carpeta local para guardar uploads</label>
                  <input
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                    placeholder="Ej: C:/Users/tu/Music/MixStation"
                    value={libraryPath}
                    onChange={(e) => setLibraryPath(e.target.value)}
                  />
                  <p className="text-xs text-gray-500">Si hay Electron, se guarda ahí; en web se descargará.</p>
                  <div className="flex justify-end">
                    <button
                      onClick={() => uploadInputRef.current?.click()}
                      className="px-3 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm text-white"
                    >
                      Subir pista
                    </button>
                  </div>
                  <input
                    ref={uploadInputRef}
                    type="file"
                    accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const filePath = (file as any).path as string | undefined;
                      if (filePath) {
                        const dir = filePath.replace(/[\\/][^\\/]+$/, '');
                        if (dir) setLibraryPath(dir);
                      }
                      const arrayBuffer = await file.arrayBuffer();
                      const filename = file.name;
                      let fileUrl = '';
                      const saveWithElectron = async () => {
                        const api = (window as any).electronAPI;
                        if (api?.saveFile) {
                          const savedPath = await api.saveFile({ buffer: arrayBuffer, filename, directory: libraryPath || undefined });
                          const normalized = savedPath.replace(/\\/g, '/');
                          fileUrl = `file:///${normalized.replace(/^\//, '')}`;
                          return true;
                        }
                        return false;
                      };
                      await saveWithElectron();
                      if (!fileUrl) {
                        // Web fallback: solo URL en memoria, sin abrir más diálogos
                        fileUrl = URL.createObjectURL(file);
                      }

                      if (fileUrl) {
                        setUserTracksWithLog((prev) => {
                          const base = selectedTrackForEdit;
                          const updated: Track = {
                            ...(base || {
                              id: `user-${Date.now()}`,
                              key: '',
                              duration: 0,
                              genre: 'Local',
                              energy: 50,
                              addedDate: new Date().toISOString(),
                              plays: 0,
                            }),
                            id: base ? `user-${base.id}` : `user-${Date.now()}`,
                            title: filename.replace(/\.[^/.]+$/, ''),
                            artist: 'Archivo local',
                            url: fileUrl,
                            bpm: base?.bpm ?? 0,
                          };
                          const withoutOld = prev.filter((t) => t.id !== updated.id);
                          return [updated, ...withoutOld];
                        });

                        // Estimar BPM en segundo plano para no bloquear UI
                        setTimeout(async () => {
                          const bpmEstimate = await estimateBPM(arrayBuffer);
                          if (bpmEstimate) {
                            setUserTracksWithLog((prev) => prev.map((t) => t.url === fileUrl ? { ...t, bpm: bpmEstimate } : t));
                          }
                        }, 0);

                        // Obtener duración desde metadata
                        const audioMeta = new Audio();
                        audioMeta.src = fileUrl;
                        audioMeta.addEventListener('loadedmetadata', () => {
                          const dur = Math.floor(audioMeta.duration || 0);
                          if (dur > 0) {
                            setUserTracksWithLog((prev) => {
                              const updatedList = prev.map((t) =>
                                t.url === fileUrl ? { ...t, duration: dur } : t
                              );
                              return updatedList;
                            });
                          }
                        });
                      }
                      e.target.value = '';
                    }}
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Título</label>
                  <input
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                    value={selectedTrackForEdit.title}
                    readOnly
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Artista</label>
                    <input
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                      value={selectedTrackForEdit.artist}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Género</label>
                    <input
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                      value={selectedTrackForEdit.genre}
                      readOnly
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">BPM</label>
                    <input
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                      value={selectedTrackForEdit.bpm}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Key</label>
                    <input
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                      value={selectedTrackForEdit.key}
                      readOnly
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-400 mb-1">Duración (s)</label>
                    <input
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                      value={selectedTrackForEdit.duration}
                      readOnly
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-3 mt-4">
                  <button
                    onClick={() => {
                      setSelectedTrackForEdit(null);
                    }}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Mixer Section */}
        <section className="container mx-auto px-4 mb-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Deck A */}
            <div className="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700">
              <DeckPanel
                deckId="A"
                state={deckA}
                track={loadedTracks.deckA}
                onPlayPause={() => handleDeckPlayPause('A')}
                onLoadTrack={(track) => handleLoadTrack(track, 'A')}
                onUpdate={(updates) => setDeckA(prev => ({ ...prev, ...updates }))}
                onCue={() => handleDeckCue('A')}
                onFileUpload={handleDeckFileUpload}
              />
            </div>

            {/* Mixer Controls */}
            <div className="bg-gray-900/50 backdrop-blur-sm rounded-xl p-6 border border-gray-700 flex flex-col items-center justify-center">
              <h3 className="text-xl font-semibold mb-6 text-gray-300">Mesa de Mezcla</h3>

              {/* Crossfader */}
              <div className="w-full mb-8">
                <label className="block text-sm font-medium text-gray-400 mb-2">Crossfader</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={crossfader}
                  onChange={(e) => setCrossfader(parseFloat(e.target.value))}
                  className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:w-3 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-red-500 [&::-webkit-slider-thumb]:to-blue-500"
                />
                <div className="flex justify-between text-xs text-gray-400 mt-1">
                  <span>Deck A</span>
                  <span>Deck B</span>
                </div>
              </div>

              {/* Sync Button */}
              <button
                onClick={handleDeckSync}
                className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-700 hover:to-cyan-700 rounded-lg font-medium transition-all transform hover:scale-105 mb-4"
              >
                SYNC
              </button>

              {/* DJ Video */}
              <div className="w-48 h-48 mt-6 mb-8 rounded-lg overflow-hidden mx-auto">
                <video
                  ref={videoRef}
                  src="/Mi video-DJ.mp4"
                  loop
                  muted
                  playsInline
                  className="w-full h-full object-cover"
                />
              </div>

              {/* Master Volume */}
              <div className="w-full mt-auto">
                <div className="flex flex-col gap-3 mb-5">
                  {masterVizWidths.map((w, idx) => (
                    <div key={idx} className="h-2 rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className="h-full transition-[width] duration-200"
                        style={{
                          width: `${w}%`,
                          background: 'linear-gradient(90deg, #fff3b0 0%, #ffd166 35%, #ff9f1c 65%, #ff7300 100%)',
                          boxShadow: '0 0 18px rgba(255,223,120,0.8), 0 0 32px rgba(255,111,0,0.6)',
                          filter: 'drop-shadow(0 0 6px rgba(255,160,0,0.75))'
                        }}
                      />
                    </div>
                  ))}
                </div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Volumen Master</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={masterVolume}
                  onChange={(e) => setMasterVolume(parseFloat(e.target.value))}
                  className={MASTER_KNOB_SLIDER_CLASSES}
                />
              </div>
            </div>

            {/* Deck B */}
            <div className="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700">
              <DeckPanel
                deckId="B"
                state={deckB}
                track={loadedTracks.deckB}
                onPlayPause={() => handleDeckPlayPause('B')}
                onLoadTrack={(track) => handleLoadTrack(track, 'B')}
                onUpdate={(updates) => setDeckB(prev => ({ ...prev, ...updates }))}
                onCue={() => handleDeckCue('B')}
                onFileUpload={handleDeckFileUpload}
              />
            </div>
          </div>
        </section>

        {/* Sound Pads */}
        <section className="container mx-auto px-4 mb-8">
          <div className="bg-gray-800/30 backdrop-blur-sm rounded-xl p-6 border border-gray-700">
            <div className="flex flex-col gap-3 mb-6">
              <div className="flex flex-wrap items-center gap-4">
                <h3 className="text-xl font-semibold text-gray-300">Banco de Sonidos</h3>
                <div className="flex-1 flex gap-4">
                  {padSlotAssignments.map((padId, idx) => {
                    const label = padId ? (SOUND_PADS.find(p => p.id === padId)?.label ?? padId) : 'Libre';
                    const volume = padSlotVolumes[idx];
                    return (
                      <div key={`pad-slot-${idx}`} className="flex-1 min-w-[160px]">
                        <div className="flex items-center justify-between text-xs mb-2">
                          <span className={padId ? 'text-yellow-300 font-semibold' : 'text-gray-400'}>
                            Canal {idx + 1}
                          </span>
                          <span className={`${padId ? 'text-yellow-200' : 'text-gray-300'} font-semibold truncate max-w-[120px] text-right`}>
                            {label}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.01"
                          value={volume}
                          onChange={(e) => handlePadSlotVolumeChange(idx, parseFloat(e.target.value))}
                          className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gradient-to-r [&::-webkit-slider-thumb]:from-sky-400 [&::-webkit-slider-thumb]:to-pink-500 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-gradient-to-r [&::-moz-range-thumb]:from-sky-400 [&::-moz-range-thumb]:to-pink-500"
                        />
                      </div>
                    );
                  })}
                </div>
                <button
                  onClick={() => setIsSoundConfigOpen(true)}
                  className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm flex items-center justify-center flex-shrink-0"
                  title="Configurar sonidos"
                >
                  <span role="img" aria-label="settings">⚙️</span>
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-8 gap-4">
              {SOUND_PADS.map((pad) => (
                <button
                  key={pad.id}
                  onClick={() => handleSoundPadClick(pad.id)}
                  className={`${pad.border} border-2 rounded-xl flex flex-col items-center justify-center p-1 transition-all transform hover:scale-105 active:scale-95 shadow-lg hover:shadow-xl bg-transparent`}
                  style={{
                    height: '5rem',
                    boxShadow: padSlotAssignments.includes(pad.id)
                      ? `0 0 50px 28px ${pad.bg}22, 0 0 18px 8px ${pad.bg}2e`
                      : 'none'
                  }}
                >
                  <div
                    className="w-full h-full rounded-lg flex items-center justify-center"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.05)',
                      backgroundImage: 'linear-gradient(135deg, rgba(255,255,255,0.4), rgba(255,255,255,0))',
                    }}
                  >
                    <span className={`text-sm font-medium drop-shadow-sm ${padSlotAssignments.includes(pad.id) ? 'text-red-400' : 'text-white'}`}>
                      {pad.label}
                      {!padSounds[pad.id] && <span className="block text-[10px] text-yellow-200/80">Sin sonido</span>}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {isSoundConfigOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className="bg-gray-900 w-full max-w-2xl rounded-xl border border-gray-700 p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-semibold text-white">Configurar Sonidos</h4>
                <button
                  onClick={() => setIsSoundConfigOpen(false)}
                  className="text-gray-400 hover:text-white"
                  aria-label="Cerrar"
                >
                  ✕
                </button>
              </div>
              <p className="text-sm text-gray-400">Selecciona un archivo por cada sample para guardarlo en PocketBase (colección "sonidos").</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[{ key: 'sirena', label: 'Sirena' }, { key: 'scratch', label: 'Scratch' }, { key: 'riser', label: 'Riser' }, { key: 'drop', label: 'Drop' }, { key: 'clap', label: 'Clap' }, { key: 'kick', label: 'Kick' }, { key: 'hihat', label: 'Hi-Hat' }, { key: 'fx1', label: 'FX 1' }].map(({ key, label }) => {
                  const assignedName = padSoundNames[key];
                  return (
                  <div key={key} className="space-y-2">
                    <label className="text-sm text-gray-300 block">{label}</label>
                    <input
                      type="file"
                      accept="audio/*"
                      className="w-full text-sm text-gray-200"
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        if (file) {
                          const existingFile = soundFiles[key];
                          if (existingFile && existingFile.name === file.name) {
                            console.log(`File ${file.name} already uploaded, skipping...`);
                            return;
                          }
                        }
                        setSoundFiles(prev => ({ ...prev, [key]: file }));
                      }}
                    />
                    {soundFiles[key] && (
                      <p className="text-xs text-gray-400 truncate">{soundFiles[key]?.name}</p>
                    )}
                    {assignedName && !soundFiles[key] && (
                      <p className="text-xs text-emerald-300 truncate">Actual: {assignedName}</p>
                    )}
                  </div>
                )})}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setIsSoundConfigOpen(false)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm"
                >
                  Cancelar
                </button>
                <button
                  onClick={async () => {
                    try {
                      const existingRecords = await fetch(`${getPocketBaseUrl()}/api/collections/sonidos/records`).then(res => res.json());
                      const existingMap: Record<string, any> = {};
                      if (Array.isArray(existingRecords?.items)) {
                        existingRecords.items.forEach((item: any) => {
                          if (item?.nombre) {
                            existingMap[item.nombre.toLowerCase()] = item;
                          }
                        });
                      }

                      for (const [key, file] of Object.entries(soundFiles)) {
                        if (!file) continue;
                        const normalizedKey = key.toLowerCase();
                        const existing = existingMap[normalizedKey];

                        const formData = new FormData();
                        formData.append('nombre', key);
                        formData.append('file_path', file.name);
                        formData.append('file', file);

                        let record = existing;
                        if (existing) {
                          // Actualizar registro existente
                          record = await fetch(`${getPocketBaseUrl()}/api/collections/sonidos/records/${existing.id}`, {
                            method: 'PATCH',
                            body: formData,
                          }).then(res => res.json());
                        } else {
                          // Crear nuevo registro
                          record = await fetch(`${getPocketBaseUrl()}/api/collections/sonidos/records`, {
                            method: 'POST',
                            body: formData,
                          }).then(res => res.json());
                        }

                        if (record?.id && record?.file) {
                          const fileName = Array.isArray(record.file) ? record.file[0] : record.file;
                          const finalUrl = `${getPocketBaseUrl()}/api/files/${record.collectionId || 'sonidos'}/${record.id}/${fileName}`;
                          await fetch(`${getPocketBaseUrl()}/api/collections/sonidos/records/${record.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ file_path: finalUrl }),
                          });
                        }
                      }

                      await (async () => {
                        try {
                          const res = await fetch(`${getPocketBaseUrl()}/api/collections/sonidos/records`);
                          const data = await res.json();
                          if (data?.items) {
                            const map: Record<string, string> = {};
                            const names: Record<string, string> = {};
                            data.items.forEach((item: any) => {
                              const name = item.nombre?.toLowerCase();
                              if (name && item.file) {
                                const fileName = Array.isArray(item.file) ? item.file[0] : item.file;
                                const url = `${getPocketBaseUrl()}/api/files/${item.collectionId || 'sonidos'}/${item.id}/${fileName}`;
                                map[name] = url;
                                const displayName = derivePadSoundName(item);
                                if (displayName) {
                                  names[name] = displayName;
                                }
                              }
                            });
                            setPadSounds(map);
                            setPadSoundNames(names);
                          }
                        } catch (err) {
                          console.error('Error recargando sonidos:', err);
                        }
                      })();

                      setIsSoundConfigOpen(false);
                    } catch (err) {
                      console.error('Error subiendo sonidos:', err);
                    }
                  }}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm text-white"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Elementos de audio ocultos para cada deck */}
        <audio
          ref={(el) => {
            deckAudioRefs.current.A = el;
            if (el) {
              el.preload = 'auto';
              el.onended = () => setDeckA(prev => ({ ...prev, isPlaying: false }));
              el.ontimeupdate = () => setDeckA(prev => ({ ...prev, currentTime: el.currentTime }));
            }
          }}
          style={{ display: 'none' }}
        />
        <audio
          ref={(el) => {
            deckAudioRefs.current.B = el;
            if (el) {
              el.preload = 'auto';
              el.onended = () => setDeckB(prev => ({ ...prev, isPlaying: false }));
              el.ontimeupdate = () => setDeckB(prev => ({ ...prev, currentTime: el.currentTime }));
            }
          }}
          style={{ display: 'none' }}
        />

        {/* Track Library */}
        {isLibraryOpen && (
          <section className="container mx-auto px-4 mb-8">
            <TrackLibrary
              onLoadTrack={handleLoadTrack}
              onFileUpload={handleFileUpload}
              onAddTrack={(track) => {
                console.log('🎵 Adding track from library modal:', track.title);
                addSingleTrack(track);
              }}
              onSelectTrack={(track) => setSelectedTrackForEdit(track)}
              userTracks={userTracks}
              loadedTracks={loadedTracks}
            />
          </section>
        )}

        {/* Footer Spacer */}
        <div className="pb-20"></div>
      </main>

      <Footer />
    </>
  );
}
//tt