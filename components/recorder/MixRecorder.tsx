import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import AudioVisualizer from '@/components/audio/AudioVisualizer';
import { useToast } from '@/hooks/use-toast';
import { Recording, RecordingState } from '@/types';
import { FolderOpen } from 'lucide-react';
import path from 'path';

declare global {
  interface Window {
    electronAPI?: {
      showSaveDialog: () => Promise<string | undefined>;
      saveRecording: (filePath: string, data: ArrayBuffer) => Promise<{ success: boolean; error?: string }>;
      getDesktopSources: () => Promise<{ id: string; name: string; display_id?: string; constraints: MediaStreamConstraints }[]>;
      platform?: string;
    };
  }
}

type MixRecorderProps = {
  onRecordingComplete?: (recording: Recording) => void;
  className?: string;
};

export default function MixRecorder({ onRecordingComplete, className }: MixRecorderProps) {
  const [recordingState, setRecordingState] = useState<RecordingState>({
    isRecording: false,
    recordedChunks: [],
  });
  const [recordingName, setRecordingName] = useState('');
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioStream, setAudioStream] = useState<MediaStream | null>(null);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);
  const [saveDirectory, setSaveDirectory] = useState<string | null>(null);
  const [desktopSources, setDesktopSources] = useState<{ id: string; name: string; display_id?: string; constraints: MediaStreamConstraints }[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);

  const { toast } = useToast();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    // Set default save directory if running in Electron
    if (window.electronAPI && !saveDirectory) {
      const defaultDir = window.electronAPI.platform === 'win32' ? 'C:\\Users\\Public\\Music' : '/tmp';
      setSaveDirectory(defaultDir);
    }
    
    // Get audio devices directly
    const getAudioDevices = async () => {
      try {
        const allDevices = await navigator.mediaDevices.enumerateDevices();
        const audioInputs = allDevices.filter(device => device.kind === 'audioinput');
        
        console.log('Available audio devices:', audioInputs.map(d => ({ 
          label: d.label, 
          deviceId: d.deviceId,
          kind: d.kind 
        })));
        
        // Create mock desktop sources for compatibility
        const mockSources = audioInputs.map(device => ({
          id: device.deviceId,
          name: device.label || `Audio Input ${device.deviceId.slice(0, 8)}`,
          display_id: '',
          constraints: {
            audio: {
              deviceId: device.deviceId,
              autoGainControl: false,
              echoCancellation: false,
              noiseSuppression: false
            }
          }
        }));
        
        console.log('Mock sources created:', mockSources);
        setDesktopSources(mockSources);
        
        // Auto-select first device or prefer system audio devices
        const systemDevice = mockSources.find(source => 
          source.name.toLowerCase().includes('stereo mix') ||
          source.name.toLowerCase().includes('what you hear') ||
          source.name.toLowerCase().includes('hisense') ||
          source.name.toLowerCase().includes('speakers') ||
          source.name.toLowerCase().includes('system')
        );
        
        if (systemDevice) {
          console.log('Auto-selecting system device:', systemDevice.name);
          setSelectedSourceId(systemDevice.id);
        } else if (mockSources.length > 0) {
          console.log('Auto-selecting first device:', mockSources[0].name);
          setSelectedSourceId(mockSources[0].id);
        }
        
      } catch (error) {
        console.error('Failed to get audio devices:', error);
      }
    };
    
    getAudioDevices();
  }, [saveDirectory]);

  // Debug desktopSources state
  useEffect(() => {
    console.log('DesktopSources state updated:', {
      count: desktopSources.length,
      sources: desktopSources,
      selectedSourceId,
      hasElectronAPI: !!window.electronAPI
    });
  }, [desktopSources, selectedSourceId]);

  // Inicializar grabación de audio
  const initializeRecording = async () => {
    try {
      let stream: MediaStream;
      const selectedSource = desktopSources.find(s => s.id === selectedSourceId);

      if (selectedSource && selectedSource.constraints) {
        // Use the selected audio device directly
        console.log('Using audio device:', selectedSource.name);
        try {
          stream = await navigator.mediaDevices.getUserMedia(selectedSource.constraints);
          console.log('Audio stream obtained:', stream.getAudioTracks().length, 'audio tracks');
          
          // Check if we actually got audio
          const audioTracks = stream.getAudioTracks();
          if (audioTracks.length > 0) {
            const track = audioTracks[0];
            console.log('Audio track details:', {
              label: track.label,
              enabled: track.enabled,
              muted: track.muted,
              readyState: track.readyState
            });
          }
        } catch (deviceError) {
          console.warn('Selected device failed, trying default:', deviceError);
          stream = await navigator.mediaDevices.getUserMedia({ 
            audio: {
              autoGainControl: false,
              echoCancellation: false,
              noiseSuppression: false
            } 
          });
        }
        
        toast({
          title: 'Audio Ready',
          description: `Recording from: ${selectedSource.name}`,
        });
      } else {
        // Fallback to default microphone
        console.log('Using default audio device.');
        stream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            autoGainControl: false,
            echoCancellation: false,
            noiseSuppression: false
          } 
        });
        
        console.log('Default audio stream obtained:', stream.getAudioTracks().length, 'audio tracks');
        toast({
          title: 'Audio Input Ready',
          description: 'Using default audio input device.',
        });
      }
      
      // Verify we have audio tracks
      const audioTracks = stream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error('No audio tracks found in the stream');
      }
      
      // Enable all audio tracks
      audioTracks.forEach(track => {
        track.enabled = true;
        console.log('Audio track enabled:', track.label);
      });
      
      setAudioStream(stream);

      const recorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });
      const chunks: Blob[] = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          console.log('Recording chunk received:', event.data.size, 'bytes');
          chunks.push(event.data);
        }
      };

      recorder.onstop = async () => {
        console.log('Recorder stopped, processing', chunks.length, 'chunks');
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });

        console.log('AudioBlob created:', { size: audioBlob.size, type: audioBlob.type });

        if (audioBlob.size === 0) {
          toast({
            title: 'Recording Failed',
            description: 'No audio data was captured. Please check your audio source and make sure audio is playing.',
            variant: 'destructive',
          });
          return;
        }

        const arrayBuffer = await audioBlob.arrayBuffer();

        const recordingFileName = `${recordingName || `Recording_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}`}.webm`;
        let fullPath = '';

        if (saveDirectory && window.electronAPI) {
          fullPath = path.join(saveDirectory, recordingFileName);
          console.log('Attempting to save recording via Electron API:', { fullPath, arrayBufferSize: arrayBuffer.byteLength });
          const result = await window.electronAPI.saveRecording(fullPath, arrayBuffer);
          console.log('Result from saveRecording Electron API:', result);

          if (result.success) {
            toast({
              title: 'Recording saved',
              description: `Recording "${recordingFileName}" saved successfully to ${saveDirectory}.`,
            });
          } else {
            toast({
              title: 'Failed to save recording',
              description: `Error: ${result.error}`,
              variant: 'destructive',
            });
          }
        } else {
          // Fallback for web or if saveDirectory not set, or Electron API not available
          const url = URL.createObjectURL(audioBlob);
          const a = document.createElement('a');
          a.href = url;
          a.download = recordingFileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);

          toast({
            title: 'Recording prepared for download',
            description: `Recording "${recordingFileName}" downloaded to your browser's default location.`,
          });
        }

        const recording: Recording = {
          id: `rec_${Date.now()}`,
          name: recordingName || `Recording_${new Date().toISOString().slice(0, 10)}`,
          duration: recordingDuration,
          fileSize: audioBlob.size,
          format: 'webm',
          createdAt: new Date(),
          saveDirectory: saveDirectory || undefined,
        };

        if (onRecordingComplete) {
          onRecordingComplete(recording);
        }

        setRecordingState({ isRecording: false, recordedChunks: [] });
        setRecordingDuration(0);
      };

      setMediaRecorder(recorder);

      // Configurar análisis de audio para visualización
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      setAudioContext(audioCtx);
      setAnalyserNode(analyser);

    } catch (error) {
      console.error('Error accessing audio source:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast({
        title: 'Audio Access Failed',
        description: `Please check your audio source permissions and try again. Error: ${errorMessage}`,
        variant: 'destructive',
      });
    }
  };

  // Iniciar grabación
  const startRecording = () => {
    if (!mediaRecorder) return;

    mediaRecorder.start();
    setRecordingState({ isRecording: true, startTime: new Date(), recordedChunks: [] });

    // Iniciar temporizador
    timerRef.current = setInterval(() => {
      setRecordingDuration(prev => prev + 1);
    }, 1000);

    toast({
      title: 'Recording started',
      description: 'Recording is now in progress.',
    });
  };

  // Detener grabación
  const stopRecording = () => {
    if (!mediaRecorder || !recordingState.isRecording) return;

    mediaRecorder.stop();

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    toast({
      title: 'Recording stopped',
      description: 'Processing your recording...',
    });
  };

  const handleChooseSaveDirectory = async () => {
    if (window.electronAPI) {
      try {
        const selectedDirectory = await window.electronAPI.showSaveDialog();
        
        if (selectedDirectory) {
          setSaveDirectory(selectedDirectory);
          toast({
            title: 'Save directory selected',
            description: `Recordings will be saved to: ${selectedDirectory}`,
          });
        }
      } catch (error) {
        console.error('Error selecting directory:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        toast({
          title: 'Folder Selection Error',
          description: `Failed to select folder: ${errorMessage}`,
          variant: 'destructive',
        });
      }
    } else {
      toast({
        title: 'Feature not available',
        description: 'Folder selection is only available in the desktop application.',
        variant: 'destructive',
      });
    }
  };

  // Limpiar recursos
  const cleanup = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (audioStream) {
      audioStream.getTracks().forEach(track => track.stop());
    }

    if (audioContext && audioContext.state !== 'closed') {
      try {
        audioContext.close();
      } catch (error) {
        console.warn('AudioContext already closed:', error);
      }
    }
  };

  useEffect(() => {
    // Re-initialize recording whenever the selected source changes
    cleanup(); // Clean up existing stream/context
    initializeRecording();

    return cleanup;
  }, [selectedSourceId]); // Depend on selectedSourceId

  // Formatear duración
  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Mix Recorder</CardTitle>
        <CardDescription>
          Record your audio mixes directly from your microphone
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Visualizador de audio */}
        <div className="h-32 bg-muted rounded-lg overflow-hidden">
          {analyserNode ? (
            <AudioVisualizer
              audioContext={audioContext ?? undefined}
              audioSource={analyserNode}
              isPlaying={recordingState.isRecording}
              showWaveform={false}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Initializing audio visualization...
            </div>
          )}
        </div>

        {/* Controles de grabación */}
        <div className="flex flex-col gap-4">
          <div className="space-y-1">
            <Label htmlFor="recording-name">Recording Name</Label>
            <Input
              id="recording-name"
              placeholder="Enter recording name"
              value={recordingName}
              onChange={(e) => setRecordingName(e.target.value)}
              disabled={recordingState.isRecording}
            />
          </div>

          {/* Audio Source Selection */}
          <div className="space-y-1">
            <Label htmlFor="audio-source">Audio Source</Label>
            <select
              id="audio-source"
              value={selectedSourceId || ''}
              onChange={(e) => setSelectedSourceId(e.target.value)}
              disabled={recordingState.isRecording}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <option value="">Default Microphone</option>
              {desktopSources.map(source => (
                <option key={source.id} value={source.id}>
                  {source.name} {source.display_id ? `(Screen ${source.display_id})` : ''}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              {window.electronAPI && desktopSources.length > 0 
                ? `Found ${desktopSources.length} audio sources. Select system audio or use default microphone`
                : `Using default microphone (desktopSources: ${desktopSources.length}, electronAPI: ${!!window.electronAPI})`
              }
            </p>
          </div>

          <div className="space-y-1">
            <Label htmlFor="save-directory">Save to Folder</Label>
            <div className="flex gap-2">
              <Input
                id="save-directory"
                value={saveDirectory || 'Select a folder...'}
                readOnly
                placeholder="Select a folder..."
                className="flex-1"
                disabled={recordingState.isRecording}
              />
              <Button
                onClick={handleChooseSaveDirectory}
                disabled={recordingState.isRecording}
                variant="outline"
                size="icon"
              >
                <FolderOpen className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        <div className="text-center">
          <div className="text-2xl font-bold">{formatDuration(recordingDuration)}</div>
          <div className="text-sm text-muted-foreground">Duration</div>
        </div>

        {/* Barra de progreso */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Recording Progress</span>
            <span>{recordingDuration > 0 ? `${recordingDuration}s` : 'Ready'}</span>
          </div>
          <Progress value={recordingDuration > 0 ? (recordingDuration / 60) * 100 : 0} />
        </div>

        {/* Botones de control */}
        <div className="flex gap-2">
          <Button
            onClick={() => {
              console.log('Start Recording clicked. Conditions:', {
                isRecording: recordingState.isRecording,
                hasMediaRecorder: !!mediaRecorder,
                hasSaveDirectory: !!saveDirectory,
                hasElectron: !!window.electronAPI,
                hasSelectedSourceId: !!selectedSourceId,
                saveDirectory: saveDirectory,
                selectedSourceId: selectedSourceId
              });
              startRecording();
            }}
            disabled={recordingState.isRecording || !mediaRecorder || !saveDirectory}
            className="flex-1"
          >
            {recordingState.isRecording ? 'Recording...' : 'Start Recording'}
          </Button>

          <Button
            onClick={stopRecording}
            disabled={!recordingState.isRecording}
            variant="destructive"
            className="flex-1"
          >
            Stop Recording
          </Button>
        </div>

        {/* Estado */}
        <div className="text-center text-sm text-muted-foreground">
          {recordingState.isRecording ? (
            <span className="text-destructive font-medium">● Recording in progress</span>
          ) : (
            <span>Ready to record</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}