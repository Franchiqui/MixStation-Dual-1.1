import { z } from 'zod';

// Constantes para validaciones
export const AUDIO_FILE_TYPES = ['audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/mp3'] as const;
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
export const SUPPORTED_AUDIO_FORMATS = ['mp3', 'wav'] as const;

// Tipos base
export type AudioFileType = typeof AUDIO_FILE_TYPES[number];
export type SupportedAudioFormat = typeof SUPPORTED_AUDIO_FORMATS[number];

// Esquemas de validación
export const audioFileSchema = z.object({
  file: z
    .instanceof(File)
    .refine((file) => file.size <= MAX_FILE_SIZE, {
      message: `El archivo es demasiado grande. Tamaño máximo: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    })
    .refine((file) => AUDIO_FILE_TYPES.includes(file.type as AudioFileType), {
      message: 'Formato de archivo no soportado. Usa MP3 o WAV',
    }),
  name: z.string().min(1).max(100),
  bpm: z.number().min(20).max(300).optional(),
  key: z.string().max(10).optional(),
  duration: z.number().positive().optional(),
});

export const trackMetadataSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  artist: z.string().max(100).optional(),
  bpm: z.number().min(20).max(300),
  key: z.string().max(10),
  duration: z.number().positive(),
  format: z.enum(SUPPORTED_AUDIO_FORMATS),
  size: z.number().positive(),
  uploadedAt: z.date(),
  waveformData: z.array(z.number()).optional(),
});

export const mixerSettingsSchema = z.object({
  volume: z.number().min(0).max(1).default(0.8),
  low: z.number().min(-12).max(12).default(0),
  mid: z.number().min(-12).max(12).default(0),
  high: z.number().min(-12).max(12).default(0),
  pitch: z.number().min(-10).max(10).default(0),
  keyLock: z.boolean().default(false),
});

export const deckSettingsSchema = z.object({
  deckId: z.enum(['deckA', 'deckB']),
  mixer: mixerSettingsSchema,
  isPlaying: z.boolean().default(false),
  currentTime: z.number().min(0).default(0),
  cuePoint: z.number().min(0).optional(),
  syncEnabled: z.boolean().default(false),
});

export const effectSettingsSchema = z.object({
  type: z.enum(['delay', 'echo', 'flanger']),
  intensity: z.number().min(0).max(1).default(0.5),
  wetDry: z.number().min(0).max(1).default(0.5),
  enabled: z.boolean().default(false),
});

export const samplePadSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(50),
  category: z.enum(['siren', 'scratch', 'riser', 'drop', 'fx']),
  duration: z.number().positive(),
  waveformData: z.array(z.number()).length(128).optional(),
});

export const recordingSettingsSchema = z.object({
  format: z.enum(['wav', 'mp3']).default('wav'),
  bitDepth: z.enum(['16', '24', '32']).default('24'),
  sampleRate: z.enum(['44100', '48000', '96000']).default('48000'),
});

export const sessionSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(100),
  decks: z.array(deckSettingsSchema).length(2),
  masterVolume: z.number().min(0).max(1).default(0.8),
  crossfader: z.number().min(-1).max(1).default(0),
  effects: z.array(effectSettingsSchema).max(3),
  recordingSettings: recordingSettingsSchema,
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const userProfileSchema = z.object({
  id: z.string().uuid(),
  username: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_]+$/),
  email: z.string().email(),
  preferences: z.object({
    theme: z.enum(['dark', 'light']).default('dark'),
    defaultBpm: z.number().min(60).max(180).default(128),
    autoSync: z.boolean().default(false),
    metronomeEnabled: z.boolean().default(false),
    showWaveforms: z.boolean().default(true),
    showSpectrumAnalyzer: z.boolean().default(true),
  }),
});

// Validadores de utilidad
export const validateAudioFile = (file: File): { valid: boolean; errors?: string[] } => {
  const errors: string[] = [];

  if (file.size > MAX_FILE_SIZE) {
    errors.push(`Tamaño máximo excedido (${MAX_FILE_SIZE / 1024 / 1024}MB)`);
  }

  if (!AUDIO_FILE_TYPES.includes(file.type as AudioFileType)) {
    errors.push('Formato no soportado. Usa MP3 o WAV');
  }

  const extension = file.name.split('.').pop()?.toLowerCase();
  if (!extension || !SUPPORTED_AUDIO_FORMATS.includes(extension as SupportedAudioFormat)) {
    errors.push('Extensión de archivo no válida');
  }

  return {
    valid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
  };
};

export const validateBPM = (bpm: number): boolean => {
  return bpm >= 20 && bpm <= 300;
};

export const validatePitch = (pitch: number): boolean => {
  return pitch >= -10 && pitch <= 10;
};

export const validateEQValue = (value: number, band: 'low' | 'mid' | 'high'): boolean => {
  return value >= -12 && value <= 12;
};

export const validateCrossfader = (value: number): boolean => {
  return value >= -1 && value <= 1;
};

export const validateVolume = (volume: number): boolean => {
  return volume >= 0 && volume <= 1;
};

export const validateEffectIntensity = (intensity: number): boolean => {
  return intensity >= 0 && intensity <= 1;
};

// Funciones de transformación
export const normalizeVolume = (value: number): number => {
  return Math.max(0, Math.min(1, value));
};

export const normalizeEQ = (value: number): number => {
  return Math.max(-12, Math.min(12, value));
};

export const normalizePitch = (value: number): number => {
  return Math.max(-10, Math.min(10, value));
};

export const normalizeCrossfader = (value: number): number => {
  return Math.max(-1, Math.min(1, value));
};

// Validación de estado de sesión
export const validateSessionState = (session: unknown) => {
  try {
    return sessionSchema.parse(session);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Error de validación de sesión:', error.errors);
    }
    throw new Error('Estado de sesión inválido');
  }
};

// Validación de metadatos de pista
export const validateTrackMetadata = (metadata: unknown) => {
  try {
    return trackMetadataSchema.parse(metadata);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Error de validación de metadatos:', error.errors);
    }
    throw new Error('Metadatos de pista inválidos');
  }
};

// Tipos exportados
export type AudioFileInput = z.infer<typeof audioFileSchema>;
export type TrackMetadata = z.infer<typeof trackMetadataSchema>;
export type MixerSettings = z.infer<typeof mixerSettingsSchema>;
export type DeckSettings = z.infer<typeof deckSettingsSchema>;
export type EffectSettings = z.infer<typeof effectSettingsSchema>;
export type SamplePad = z.infer<typeof samplePadSchema>;
export type RecordingSettings = z.infer<typeof recordingSettingsSchema>;
export type Session = z.infer<typeof sessionSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;