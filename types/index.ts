export interface AppConfig {
  name: string;
  slogan: string;
  version: string;
  theme: ThemeConfig;
}

export interface ThemeConfig {
  primary: string;
  secondary: string;
  accent: string;
  background: {
    from: string;
    to: string;
  };
  text: {
    primary: string;
    secondary: string;
  };
}

// Audio and Track types
export interface AudioTrack {
  id: string;
  title: string;
  artist?: string;
  album?: string;
  duration: number; // in seconds
  bpm: number;
  key?: string;
  fileUrl: string;
  fileSize: number;
  format: 'mp3' | 'wav' | 'ogg';
  waveform?: number[]; // normalized waveform data
  createdAt: Date;
  updatedAt: Date;
}

export interface TrackMetadata {
  duration: number;
  bpm: number;
  key?: string;
  sampleRate: number;
  bitDepth: number;
  channels: number;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

// Deck and Mixer types
export type DeckId = 'deckA' | 'deckB';

export interface DeckState {
  id: DeckId;
  trackId?: string;
  isPlaying: boolean;
  currentTime: number; // in seconds
  playbackRate: number; // 0.9 to 1.1 for +/-10%
  volume: number; // 0 to 1
  eq: {
    low: number; // -12 to +12 dB
    mid: number; // -12 to +12 dB
    high: number; // -12 to +12 dB
  };
  pitch: number; // -10 to +10%
  keyLock: boolean;
  cuePoint?: number; // in seconds
}

export interface MixerState {
  crossfader: number; // -1 (deckA) to +1 (deckB)
  masterVolume: number; // 0 to 1
  headphonesVolume: number; // 0 to 1
}

export interface EffectState {
  type?: 'delay' | 'echo' | 'flanger' | 'reverb';
  intensity: number; // 0 to 1
  wetDryMix: number; // 0 to 1
}

// Recording types
export interface Recording {
  id: string;
  name: string;
  duration: number; // in seconds
  fileSize: number;
  format: 'wav' | 'webm';
  audioData?: ArrayBuffer;
  createdAt: Date;
  saveDirectory?: string; // Add this line
}

export interface RecordingState {
  isRecording: boolean;
  startTime?: Date;
  recordedChunks: Blob[];
}

// Sound Bank types
export interface SoundSample {
  id: string;
  name: string;
  category: 'fx' | 'drums' | 'vocals' | 'instruments';
  duration: number; // in seconds
  fileUrl: string;
  waveform?: number[];
  color?: string; // for visual representation
}

export interface PadBank {
  id: string;
  name: string;
  samples: SoundSample[];
}

// UI State types
export interface UIState {
  activePanel?: 'library' | 'effects' | 'recording' | 'settings';
  isLibraryOpen: boolean;
  isEffectsPanelOpen: boolean;
  isRecordingPanelOpen: boolean;
}

// Audio Analysis types
export interface AudioAnalysis {
  waveformData: Float32Array;
  spectrumData: Float32Array; // FFT data
  bpm?: number;
}

// Event types
export type AudioEventType = 
  | 'trackLoaded'
  | 'playbackStarted'
  | 'playbackPaused'
  | 'cueSet'
  | 'effectApplied'
  | 'recordingStarted'
  | 'recordingStopped'
  | 'mixSaved';

export interface AudioEvent {
  type: AudioEventType;
  deckId?: DeckId;
  trackId?: string;
  timestamp: Date;
  data?: Record<string, unknown>;
}

// Form and Validation types
export interface TrackUploadFormData {
  file: File;
}

export interface RecordingSaveFormData {
  name: string;
}

// Store types for Zustand
export interface AppStore {
  // Tracks and Library
  tracks: Record<string, AudioTrack>;
  
  // Deck States
  deckA: DeckState;
  deckB: DeckState;
  
  // Mixer State
  mixer: MixerState;
  
  // Effects
  effectsA: EffectState[];
  
  // Recordings
  recordings: Record<string, Recording>;
  
}