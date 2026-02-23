'use client';

'use client';

import React, { memo, useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, 
  Pause, 
  Volume2, 
  Music, 
  Upload, 
  Download,
  Settings,
  X,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Clock,
  Zap,
  Layers,
  Radio
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Track {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  duration: number;
  key: string;
  color: string;
}

interface Mix {
  id: string;
  name: string;
  date: Date;
  duration: number;
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onTrackSelect: (track: Track, deck: 'left' | 'right') => void;
  onLoadSample: (sampleId: string) => void;
  onRecordingToggle: () => void;
  isRecording: boolean;
}

const Sidebar = memo(function Sidebar({
  isOpen,
  onClose,
  onTrackSelect,
  onLoadSample,
  onRecordingToggle,
  isRecording
}: SidebarProps) {
  const [activeTab, setActiveTab] = useState<'library' | 'mixes' | 'samples'>('library');
  const [tracks, setTracks] = useState<Track[]>([
    { id: '1', title: 'Deep House Groove', artist: 'Unknown', bpm: 128, duration: 245, key: 'Am', color: '#ff003c' },
    { id: '2', title: 'Techno Pulse', artist: 'DJ Mix', bpm: 132, duration: 320, key: 'Fm', color: '#00eeff' },
    { id: '3', title: 'Drum & Bass', artist: 'Bassline', bpm: 174, duration: 195, key: 'Gm', color: '#ff6b6b' },
    { id: '4', title: 'Trance Anthem', artist: 'Euphoria', bpm: 138, duration: 280, key: 'Bm', color: '#4ecdc4' },
    { id: '5', title: 'Hip Hop Beat', artist: 'Urban', bpm: 92, duration: 210, key: 'Cm', color: '#ffe66d' },
  ]);
  
  const [mixes, setMixes] = useState<Mix[]>([
    { id: '1', name: 'Sunset Session', date: new Date('2024-01-15'), duration: 1245 },
    { id: '2', name: 'Midnight Mix', date: new Date('2024-01-10'), duration: 980 },
    { id: '3', name: 'Morning Vibes', date: new Date('2024-01-05'), duration: 1560 },
  ]);
  
  const [samples, setSamples] = useState([
    { id: 's1', name: 'Kick', color: '#ff003c', category: 'drums' },
    { id: 's2', name: 'Snare', color: '#00eeff', category: 'drums' },
    { id: 's3', name: 'Hi-Hat', color: '#4ecdc4', category: 'drums' },
    { id: 's4', name: 'Clap', color: '#ffe66d', category: 'drums' },
    { id: 's5', name: 'Siren', color: '#ff6b6b', category: 'fx' },
    { id: 's6', name: 'Riser', color: '#9d4edd', category: 'fx' },
    { id: 's7', name: 'Scratch', color: '#f72585', category: 'fx' },
    { id: 's8', name: 'Drop', color: '#7209b7', category: 'fx' },
  ]);
  
  const [dragOverDeck, setDragOverDeck] = useState<'left' | 'right' | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files) return;
    
    Array.from(files).forEach((file) => {
      const newTrack: Track = {
        id: Date.now().toString(),
        title: file.name.replace(/\.[^/.]+$/, ""),
        artist: 'Uploaded',
        bpm: Math.floor(Math.random() * (180 - 80 + 1)) + 80,
        duration: Math.floor(Math.random() * (300 - 120 + 1)) + 120,
        key: ['Am', 'Cm', 'Em', 'Gm'][Math.floor(Math.random() * 4)],
        color: `#${Math.floor(Math.random()*16777215).toString(16)}`
      };
      
      setTracks(prev => [newTrack, ...prev]);
    });
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);
  
  const handleDragStart = useCallback((event: React.DragEvent, trackId: string) => {
    event.dataTransfer.setData('trackId', trackId);
    event.dataTransfer.effectAllowed = 'move';
  }, []);
  
  const handleDragOver = useCallback((event: React.DragEvent, deck?: 'left' | 'right') => {
    event.preventDefault();
    if (deck) {
      setDragOverDeck(deck);
    }
    event.dataTransfer.dropEffect = 'move';
  }, []);
  
  const handleDragLeave = useCallback(() => {
    setDragOverDeck(null);
  }, []);
  
  const handleDrop = useCallback((event: React.DragEvent, deck?: 'left' | 'right') => {
    event.preventDefault();
    const trackId = event.dataTransfer.getData('trackId');
    
    if (trackId && deck) {
      const track = tracks.find(t => t.id === trackId);
      if (track) {
        onTrackSelect(track, deck);
      }
    }
    
    setDragOverDeck(null);
  }, [tracks, onTrackSelect]);
  
  const handleDownloadMix = useCallback((mixId: string) => {
    console.log('Downloading mix:', mixId);
    // Implementation for mix download
  }, []);
  
  const formatDuration = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);
  
  const formatDate = useCallback((date: Date) => {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }, []);
  
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);
  
  return null;
});

Sidebar.displayName = 'Sidebar';