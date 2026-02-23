export const APP_NAME = 'MixStation Dual';
export const APP_SLOGAN = 'Tu estudio de DJ en el navegador. Mezcla, crea y guarda.';
export const APP_VERSION = '1.0.0';

// Color palette
export const COLORS = {
  // Background gradients
  BACKGROUND_START: '#1a1a2e',
  BACKGROUND_END: '#16213e',
  
  // Accent colors
  NEON_RED: '#ff003c',
  ELECTRIC_BLUE: '#00eeff',
  ACTIVE_GREEN: '#00ff88',
  WARNING_YELLOW: '#ffcc00',
  
  // UI elements
  METAL_BRUSHED: 'linear-gradient(135deg, #4a5568 0%, #2d3748 100%)',
  RUBBER_KNOB: 'linear-gradient(135deg, #2d3748 0%, #1a202c 100%)',
  GLASS_EFFECT: 'linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
  
  // Frequency visualization
  BASS_RED: '#ff003c',
  MID_BLUE: '#0066ff',
  TREBLE_CYAN: '#00eeff',
  
  // Text colors
  TEXT_PRIMARY: '#ffffff',
  TEXT_SECONDARY: '#a0aec0',
  TEXT_DISABLED: '#718096',
} as const;

// Audio constants
export const AUDIO = {
  SAMPLE_RATE: 44100,
  BUFFER_SIZE: 2048,
  FFT_SIZE: 2048,
  
  // EQ frequency ranges
  EQ_BANDS: {
    LOW: { min: 20, max: 250, label: 'Low' },
    MID: { min: 250, max: 4000, label: 'Mid' },
    HIGH: { min: 4000, max: 20000, label: 'High' },
  },
  
  // Pitch control
  PITCH_RANGE: { min: -10, max: 10, step: 0.1 }, // +/- 10%
  
  // Volume levels
  VOLUME_MIN: -60, // dB
  VOLUME_MAX: 6,   // dB
  VOLUME_DEFAULT: -3,
  
  // Crossfader
  CROSSFADER_RANGE: { min: -100, max: 100, step: 1 }, // -100 left, +100 right
  
  // Effects parameters
  EFFECTS: {
    DELAY: { minTime: 50, maxTime: 2000, defaultTime: 500 }, // ms
    ECHO: { minFeedback: 0.1, maxFeedback: 0.9, defaultFeedback: 0.5 },
    FLANGER: { minDepth: 0.1, maxDepth: 1, defaultDepth: 0.5 },
    REVERB: { minDecay: 0.5, maxDecay: 10, defaultDecay: 3 }, // seconds
    FILTER: { minFrequency: 20, maxFrequency: 20000, defaultFrequency: 1000 }, // Hz
    BITCRUSHER: { minBits: 1, maxBits: 16, defaultBits: 8 },
    PHASER: { minRate: 0.1, maxRate: 20, defaultRate: 1 }, // Hz
    CHORUS: { minDepth: 0.1, maxDepth: 1, defaultDepth: 0.3 },
    TREMOLO: { minSpeed: 0.1, maxSpeed: 20, defaultSpeed: 5 }, // Hz
    DISTORTION: { minGain: 0.1, maxGain: 10, defaultGain: 1 },
    COMPRESSOR_THRESHOLD_MIN: -60,
    COMPRESSOR_THRESHOLD_MAX: -10,
    COMPRESSOR_RATIO_MIN: 1,
    COMPRESSOR_RATIO_MAX: 20,
    COMPRESSOR_KNEE_MIN: 0,
    COMPRESSOR_KNEE_MAX: 40,
    COMPRESSOR_ATTACK_MIN: 0,
    COMPRESSOR_ATTACK_MAX: 1,
    COMPRESSOR_RELEASE_MIN: 0,
    COMPRESSOR_RELEASE_MAX: 1,
    LIMITER_THRESHOLD_MIN: -20,
    LIMITER_THRESHOLD_MAX: -1,
    LIMITER_RELEASE_MIN: 0.001,
    LIMITER_RELEASE_MAX: 2,
    PANNER_MIN_PAN_VALUE : -1,
    PANNER_MAX_PAN_VALUE :  1,
    PANNER_DEFAULT_PAN_VALUE :  0,
    CONVOLVER_IMPULSE_RESPONSES : [
      { name : 'Small Room', url : '/impulses/small_room.wav' },
      { name : 'Large Hall', url : '/impulses/large_hall.wav' },
      { name : 'Cathedral', url : '/impulses/cathedral.wav' },
      { name : 'Plate Reverb', url : '/impulses/plate_reverb.wav' },
      { name : 'Spring Reverb', url : '/impulses/spring_reverb.wav' },
      { name : 'Tunnel', url : '/impulses/tunnel.wav' },
      { name : 'Cave', url : '/impulses/cave.wav' },
      { name : 'Chamber', url : '/impulses/chamber.wav' },
      { name : 'Arena', url : '/impulses/arena.wav' },
      { name : 'Studio', url : '/impulses/studio.wav' }
    ]
    
},
  
} as const;

// Deck constants
export const DECKS = {
  COUNT: 2,
  
} as const;

// File handling
export const FILE = {
  
} as const;

// Recording constants
export const RECORDING = {
  
} as const;

// UI dimensions and spacing
export const UI = {
  
} as const;

// Animation constants
export const ANIMATION = {
  
} as const;

// Performance constants
export const PERFORMANCE = {
  
} as const;

// Storage constants
export const STORAGE = {
  
} as const;

// Error messages
export const ERRORS = {
  
} as const;

// Validation constants
export const VALIDATION = {
  
} as const;

// Feature flags (for A/B testing or gradual rollout)
export const FEATURE_FLAGS = {
  
} as const;

// Environment-specific constants
export const ENV = {
  
} as const;

// API endpoints (if using PocketBase or similar)
export const API = {
  
} as const;

// Web Audio API node names for consistent reference
export const WEB_AUDIO_NODES = {
  
} as const;

// Default settings for first-time users
export const DEFAULT_SETTINGS = {
  
} as const;

// Keyboard shortcuts mapping
export const KEYBOARD_SHORTCUTS = {
  
} as const;

// Time constants (in milliseconds)
export const TIMING = {
  
} as const;

// Breakpoints for responsive design (matches Tailwind defaults)
export const BREAKPOINTS = {
  
} as const;

// Z-index layers for proper stacking context
export const Z_INDEX = {
  
} as const;

// Accessibility constants
export const ACCESSIBILITY = {
  
} as const;

// Analytics event names (if implementing analytics)
export const ANALYTICS_EVENTS = {
  
} as const;

// Localization keys (if implementing i18n)
export const I18N_KEYS = {
  
} as const;

// Export all types for these constants
export type ColorPalette = typeof COLORS;
export type AudioConfig = typeof AUDIO;
export type DeckConfig = typeof DECKS;