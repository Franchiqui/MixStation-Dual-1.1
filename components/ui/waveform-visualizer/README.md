# Waveform Visualizer

Un componente ligero y personalizable para visualizar formas de onda de audio en aplicaciones React.

![Waveform Visualizer Demo](https://via.placeholder.com/800x200/1a1a1a/00ffaa?text=Waveform+Visualizer+Demo)

## Características

- 🎵 Visualización de formas de onda de audio en tiempo real
- 🎨 Personalizable: colores, tamaños y estilos
- ⚡ Alto rendimiento con requestAnimationFrame
- 📦 Sin dependencias (excepto React)
- 📱 Diseño responsivo
- 🎨 Soporte para TypeScript
- 🔊 Fácil integración con Web Audio API

## Instalación

```bash
npm install @your-username/waveform-visualizer
# o
yarn add @your-username/waveform-visualizer
```

## Uso Básico

### Configuración Inicial

Primero, necesitas configurar el contexto de audio y el analizador:

```tsx
import { useState, useEffect } from 'react';
import { WaveformVisualizer } from '@your-username/waveform-visualizer';

function App() {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);

  // Inicializar el contexto de audio y el analizador
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analizador = ctx.createAnalyser();
      analizador.fftSize = 2048; // Ajusta este valor según necesites
      setAudioContext(ctx);
      setAnalyser(analizador);
      
      return () => {
        analizador.disconnect();
        if (ctx.state !== 'closed') {
          ctx.close();
        }
      };
    }
  }, []);

  // Función para cargar y reproducir audio
  const cargarYReproducirAudio = async (archivoAudio: File) => {
    if (!audioContext || !analyser) return;
    
    const buffer = await archivoAudio.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(buffer);
    
    const fuente = audioContext.createBufferSource();
    fuente.buffer = audioBuffer;
    
    // Conectar: fuente -> analizador -> salida
    fuente.connect(analyser);
    analyser.connect(audioContext.destination);
    
    fuente.start();
    
    return () => {
      fuente.stop();
      fuente.disconnect();
    };
  };
  
  return (
    <div>
      <WaveformVisualizer
        analyser={analyser}
        width={800}
        height={200}
        lineColor="#00ffaa"
        lineWidth={2}
        backgroundColor="#1a1a1a"
      />
    </div>
  );
}
```

## Props

| Prop | Tipo | Por defecto | Descripción |
|------|------|------------|-------------|
| `analyser` | `AnalyserNode \| null` | **Requerido** | El nodo AnalyserNode de la Web Audio API para visualizar |
| `width` | `number` | `800` | Ancho de la visualización en píxeles |
| `height` | `number` | `128` | Alto de la visualización en píxeles |
| `lineColor` | `string` | `"#00ffaa"` | Color de la línea de la forma de onda |
| `lineWidth` | `number` | `2` | Ancho de la línea de la forma de onda en píxeles |
| `backgroundColor` | `string` | `"transparent"` | Color de fondo de la visualización |
| `className` | `string` | `""` | Clase CSS adicional para el contenedor |

## Uso con Reproductores de Audio

Aquí tienes un ejemplo de cómo integrar el visualizador con un reproductor de audio básico:

```tsx
function ReproductorAudio() {
  const [audioContext] = useState(() => 
    new (window.AudioContext || (window as any).webkitAudioContext)()
  );
  const [analyser] = useState(() => {
    const a = audioContext.createAnalyser();
    a.fftSize = 2048;
    return a;
  });
  const [reproduciendo, setReproduciendo] = useState(false);
  const fuenteRef = useRef<AudioBufferSourceNode | null>(null);
  
  const manejarArchivo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;
    
    try {
      const arrayBuffer = await archivo.arrayBuffer();
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
      
      // Detener reproducción anterior si existe
      if (fuenteRef.current) {
        fuenteRef.current.stop();
        fuenteRef.current.disconnect();
      }
      
      // Crear nueva fuente
      const fuente = audioContext.createBufferSource();
      fuente.buffer = audioBuffer;
      fuente.connect(analyser);
      analyser.connect(audioContext.destination);
      
      fuenteRef.current = fuente;
      fuente.onended = () => {
        setReproduciendo(false);
        fuenteRef.current = null;
      };
      fuente.start();
      setReproduciendo(true);
      
    } catch (error) {
      console.error('Error al cargar el archivo de audio:', error);
    }
  };
  
  const alternarReproduccion = () => {
    if (!fuenteRef.current) return;

    if (reproduciendo) {
      audioContext.suspend();
      setReproduciendo(false);
    } else {
      audioContext.resume();
      setReproduciendo(true);
    }
  };
  
  return (
    <div>
      <input type="file" accept="audio/*" onChange={manejarArchivo} />
      <button onClick={alternarReproduccion}>
        {reproduciendo ? 'Pausar' : 'Reproducir'}
      </button>
      
      <div style={{ marginTop: '20px' }}>
        <WaveformVisualizer
          analyser={analyser}
          width={800}
          height={200}
          lineColor="#4CAF50"
          backgroundColor="#121212"
        />
      </div>
    </div>
  );
}
```

## Desarrollo

1. Clona el repositorio
2. Instala las dependencias: `npm install`
3. Inicia el servidor de desarrollo: `npm run dev`
4. Construye para producción: `npm run build`

## Publicación

1. Actualiza la versión en `package.json`
2. Ejecuta `npm run build`
3. Publica con `npm publish --access public`

## Licencia

MIT © [Tu Nombre]
