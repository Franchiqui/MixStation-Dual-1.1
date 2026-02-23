'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import type React from 'react';
import { Search, Filter, Music, Clock, Zap, ChevronDown, ChevronUp, Upload, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Progress } from '@/components/ui/progress';
import { Modal } from '@/components/ui/modal';
import TrackSettingsModal from './TrackSettingsModal';
import SimpleUploadModal from './SimpleUploadModal';

export interface Track {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  key: string;
  duration: number;
  url: string;
  waveform?: number[];
  genre: string;
  energy: number;
  addedDate: string;
  plays: number;
  file?: File; // Archivo real para subir a PocketBase
}

interface TrackLibraryProps {
  onSelectTrack?: (track: Track) => void;
  selectedTrackId?: string;
  onLoadTrack: (track: Track, deck: 'A' | 'B') => void;
  onFileUpload?: (event: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  onAddTrack?: (track: Track) => void;
  userTracks?: Track[];
  loadedTracks?: {
    deckA?: Track | null;
    deckB?: Track | null;
  };
}

const SAMPLE_TRACKS: Track[] = [
  {
    id: '1',
    title: 'Midnight City',
    artist: 'M83',
    bpm: 128,
    key: 'C#m',
    duration: 244,
    url: '/tracks/midnight-city.mp3',
    genre: 'Synthwave',
    energy: 85,
    addedDate: '2024-01-15',
    plays: 1245,
    waveform: [0.2, 0.5, 0.8, 0.9, 0.7, 0.4, 0.3, 0.6, 0.8, 0.9, 0.7, 0.5, 0.3, 0.4, 0.6]
  },
  {
    id: '2',
    title: 'Strobe',
    artist: 'Deadmau5',
    bpm: 128,
    key: 'Am',
    duration: 638,
    url: '/tracks/strobe.mp3',
    genre: 'Progressive House',
    energy: 75,
    addedDate: '2024-01-10',
    plays: 892,
    waveform: [0.1, 0.3, 0.5, 0.7, 0.9, 0.8, 0.6, 0.4, 0.5, 0.7, 0.9, 0.8, 0.6, 0.4, 0.2]
  },
  {
    id: '3',
    title: 'Levels',
    artist: 'Avicii',
    bpm: 126,
    key: 'Fm',
    duration: 342,
    url: '/tracks/levels.mp3',
    genre: 'Progressive House',
    energy: 95,
    addedDate: '2024-01-05',
    plays: 2103,
    waveform: [0.3, 0.6, 0.8, 0.9, 0.7, 0.5, 0.4, 0.6, 0.8, 0.9, 0.8, 0.6, 0.4, 0.3, 0.5]
  },
  {
    id: '4',
    title: 'One More Time',
    artist: 'Daft Punk',
    bpm: 122,
    key: 'Gm',
    duration: 320,
    url: '/tracks/one-more-time.mp3',
    genre: 'French House',
    energy: 90,
    addedDate: '2024-01-12',
    plays: 1789,
    waveform: [0.4, 0.7, 0.9, 0.8, 0.6, 0.4, 0.5, 0.7, 0.9, 0.8, 0.7, 0.5, 0.3, 0.4, 0.6]
  },
  {
    id: '5',
    title: 'Sandstorm',
    artist: 'Darude',
    bpm: 136,
    key: 'Dm',
    duration: 225,
    url: '/tracks/sandstorm.mp3',
    genre: 'Trance',
    energy: 98,
    addedDate: '2024-01-08',
    plays: 1567,
    waveform: [0.5, 0.8, 0.9, 0.7, 0.5, 0.3, 0.4, 0.6, 0.8, 0.9, 0.7, 0.5, 0.3, 0.4, 0.6]
  },
  {
    id: '6',
    title: 'Silent Shout',
    artist: 'The Knife',
    bpm: 124,
    key: 'Em',
    duration: 412,
    url: '/tracks/silent-shout.mp3',
    genre: 'Electropop',
    energy: 80,
    addedDate: '2024-01-20',
    plays: 654,
    waveform: [0.2, 0.4, 0.6, 0.8, 0.7, 0.5, 0.3, 0.4, 0.6, 0.8, 0.7, 0.5, 0.3, 0.2, 0.4]
  },
  {
    id: '7',
    title: 'Blue Monday',
    artist: 'New Order',
    bpm: 132,
    key: 'Bm',
    duration: 452,
    url: '/tracks/blue-monday.mp3',
    genre: 'Synthpop',
    energy: 88,
    addedDate: '2024-01-18',
    plays: 987,
    waveform: [0.3, 0.5, 0.7, 0.9, 0.8, 0.6, 0.4, 0.5, 0.7, 0.9, 0.8, 0.6, 0.4, 0.3, 0.5]
  },
  {
    id: '8',
    title: 'Windowlicker',
    artist: 'Aphex Twin',
    bpm: 140,
    key: 'F#m',
    duration: 368,
    url: '/tracks/windowlicker.mp3',
    genre: 'IDM',
    energy: 82,
    addedDate: '2024-01-22',
    plays: 543,
    waveform: [0.4, 0.6, 0.8, 0.9, 0.7, 0.5, 0.3, 0.4, 0.6, 0.8, 0.9, 0.7, 0.5, 0.3, 0.4]
  }
];

const GENRES = ['All', 'Synthwave', 'Progressive House', 'French House', 'Trance', 'Electropop', 'Synthpop', 'IDM'];
const BPM_RANGES = [
  { label: 'All', min: 0, max: 200 },
  { label: 'Slow (100-120)', min: 100, max: 120 },
  { label: 'Medium (120-130)', min: 120, max: 130 },
  { label: 'Fast (130-150)', min: 130, max: 150 }
];

export default function TrackLibrary({ onSelectTrack, selectedTrackId, onLoadTrack, onFileUpload, onAddTrack, userTracks = [] }: TrackLibraryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [selectedBpmRange, setSelectedBpmRange] = useState('All');
  const [sortBy, setSortBy] = useState < 'addedDate' | 'plays' | 'bpm' | 'energy' | 'title' | 'artist' | 'key' | 'duration' > ('addedDate');
  const [sortOrder, setSortOrder] = useState < 'asc' | 'desc' > ('desc');
  const [energyFilter, setEnergyFilter] = useState([0, 100]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [selectedTrackForEdit, setSelectedTrackForEdit] = useState<Track | null>(null);
  const [selectedTrackForUpload, setSelectedTrackForUpload] = useState<Track | null>(null);
  const [tracks, setTracks] = useState<Track[]>([...userTracks, ...SAMPLE_TRACKS]);

  useEffect(() => {
    if (selectedTrackForEdit) {
      setIsModalOpen(true);
    }
  }, [selectedTrackForEdit]);

  const handleSaveTrack = (updatedTrack: Track) => {
    // Update the track in the local state
    setTracks(prevTracks => prevTracks.map(track => track.id === updatedTrack.id ? updatedTrack : track));
    setIsModalOpen(false);
    setSelectedTrackForEdit(null);
  };

  const handleTrackUpload = (track: Track) => {
    console.log('🎵 Uploading new track:', track.title);
    
    // Add to userTracks in parent component
    if (onAddTrack) {
      onAddTrack(track);
    }
    
    // Upsert in local tracks to avoid duplicate keys
    setTracks(prevTracks => {
      const withoutSameId = prevTracks.filter(t => t.id !== track.id);
      return [track, ...withoutSameId];
    });
  };

  const openUploadModal = (track?: Track) => {
    setSelectedTrackForUpload(track ?? null);
    setIsUploadModalOpen(true);
  };

  const filteredTracks = useMemo(() => {
    let filtered = [...tracks];

    // Apply search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(track =>
        track.title.toLowerCase().includes(query) ||
        track.artist.toLowerCase().includes(query) ||
        track.genre.toLowerCase().includes(query)
      );
    }

    // Apply genre filter
    if (selectedGenre !== 'All') {
      filtered = filtered.filter(track => track.genre === selectedGenre);
    }

    // Apply BPM filter
    if (selectedBpmRange !== 'All') {
      const range = BPM_RANGES.find(r => r.label === selectedBpmRange);
      if (range) {
        filtered = filtered.filter(track => track.bpm >= range.min && track.bpm <= range.max);
      }
    }

    // Apply energy filter
    filtered = filtered.filter(track =>
      track.energy >= energyFilter[0] && track.energy <= energyFilter[1]
    );

    // Apply sorting
    filtered.sort((a, b) => {
      let aValue: number | string | Date = a[sortBy];
      let bValue: number | string | Date = b[sortBy];

      if (sortBy === 'addedDate') {
        aValue = new Date(a.addedDate);
        bValue = new Date(b.addedDate);
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
      }

      if (aValue instanceof Date && bValue instanceof Date) {
        return sortOrder === 'asc' ? aValue.getTime() - bValue.getTime() : bValue.getTime() - aValue.getTime();
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        const comparison = aValue.localeCompare(bValue, undefined, { sensitivity: 'base' });
        return sortOrder === 'asc' ? comparison : -comparison;
      }

      return 0;
    });

    return filtered;
  }, [searchQuery, selectedGenre, selectedBpmRange, sortBy, sortOrder, energyFilter, tracks]);

  const handleSort = (field: typeof sortBy) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const SortButton = ({ field, label }: { field: typeof sortBy; label: string }) => (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => handleSort(field)}
      className="flex items-center gap-1"
    >
      {label}
      {sortBy === field && (
        sortOrder === 'asc' ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />
      )}
    </Button>
  );

  return (
    <div className="h-full flex flex-col bg-gradient-to-b from-gray-900 to-black rounded-xl border border-gray-800">
      {/* Header */}
      <div className="p-6 border-b border-gray-800">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-white">Track Library</h2>
            <p className="text-gray-400">Browse and load tracks to your decks</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-blue-500/20 text-blue-300">
              {filteredTracks.length} tracks
            </Badge>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            type="search"
            placeholder="Search tracks, artists, or genres..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-gray-800 border-gray-700 text-white placeholder-gray-400"
          />
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-gray-400" />
            <select
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              {GENRES.map(genre => (
                <option key={genre} value={genre}>{genre}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <Music className="h-4 w-4 text-gray-400" />
            <select
              value={selectedBpmRange}
              onChange={(e) => setSelectedBpmRange(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-white"
            >
              {BPM_RANGES.map(range => (
                <option key={range.label} value={range.label}>{range.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 flex-1 min-w-[200px]">
            <Zap className="h-4 w-4 text-gray-400" />
            <div className="flex-1">
              <Slider
                value={energyFilter}
                onValueChange={setEnergyFilter}
                min={0}
                max={100}
                step={5}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>Low Energy</span>
                <span>{energyFilter}%</span>
                <span>High Energy</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-full">
          {/* Table Header */}
          <div className="sticky top-0 bg-gray-900 border-b border-gray-800 z-10">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 text-sm font-medium text-gray-400">
              <div className="col-span-5">
                <SortButton field="title" label="Track" />
              </div>
              <div className="col-span-2">
                <SortButton field="artist" label="Artist" />
              </div>
              <div className="col-span-1">
                <SortButton field="bpm" label="BPM" />
              </div>
              <div className="col-span-1">
                <SortButton field="key" label="Key" />
              </div>
              <div className="col-span-1">
                <SortButton field="duration" label="Time" />
              </div>
              <div className="col-span-2 text-right">
                Actions
              </div>
            </div>
          </div>

          {/* Table Body */}
          <div className="divide-y divide-gray-800/50">
            {filteredTracks.map((track) => (
              <div
                key={`${track.id}-${track.url ?? 'no-url'}`}
                className="grid grid-cols-12 gap-4 px-6 py-4 hover:bg-gray-800/30 transition-colors"
              >
                <div className="col-span-5 flex items-center gap-3">
                  <div className="relative w-10 h-10 flex-shrink-0">
                    <div className="absolute inset-0 bg-gradient-to-br from-purple-500/20 to-blue-500/20 rounded-lg" />
                    <div className="absolute inset-1 bg-gray-900 rounded flex items-center justify-center">
                      <Music className="h-4 w-4 text-purple-400" />
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-white truncate">{track.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="outline" className="text-xs border-gray-700 text-gray-300">
                        {track.genre}
                      </Badge>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.floor(track.energy / 20) }).map((_, i) => (
                          <div key={i} className="w-1 h-3 bg-green-500 rounded-full" />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-span-2 flex items-center">
                  <p className="text-gray-300">{track.artist}</p>
                </div>

                <div className="col-span-1 flex items-center">
                  <Badge className="bg-blue-500/20 text-blue-300 hover:bg-blue-500/30">
                    {track.bpm}
                  </Badge>
                </div>

                <div className="col-span-1 flex items-center">
                  <Badge variant="outline" className="border-gray-700 text-gray-300">
                    {track.key}
                  </Badge>
                </div>

                <div className="col-span-1 flex items-center">
                  <p className="text-gray-400">{formatDuration(track.duration)}</p>
                </div>

                <div className="col-span-2 flex items-center justify-end gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onLoadTrack(track, 'A')}
                    className="border-gray-700 hover:bg-gray-800"
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    Deck A
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onLoadTrack(track, 'B')}
                    className="border-gray-700 hover:bg-gray-800"
                  >
                    <Upload className="h-3 w-3 mr-1" />
                    Deck B
                  </Button>
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => openUploadModal(track)}
                    className="border-gray-700 hover:bg-gray-800"
                    title="Subir/actualizar esta pista"
                  >
                    <Upload className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {filteredTracks.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-gray-500">
              <Search className="h-12 w-12 mb-4" />
              <p className="text-lg">No tracks found</p>
              <p className="text-sm mt-1">Try adjusting your search or filters</p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-800 bg-gray-900/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <span className="text-xs text-gray-400">High Energy</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-yellow-500" />
              <span className="text-xs text-gray-400">Medium Energy</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <span className="text-xs text-gray-400">Low Energy</span>
            </div>
          </div>
          <div className="text-sm text-gray-400">
            Showing {filteredTracks.length} of {tracks.length} tracks
          </div>
        </div>
      </div>

      {selectedTrackForEdit && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedTrackForEdit(null);
          }}
          title="Track Settings"
        >
          <TrackSettingsModal
            track={selectedTrackForEdit}
            onSave={handleSaveTrack}
            onClose={() => {
              setIsModalOpen(false);
              setSelectedTrackForEdit(null);
            }}
          />
        </Modal>
      )}

      {/* Simple Upload Modal */}
      <SimpleUploadModal
        key={selectedTrackForUpload?.id ?? 'upload-new'}
        isOpen={isUploadModalOpen}
        onClose={() => {
          setIsUploadModalOpen(false);
          setSelectedTrackForUpload(null);
        }}
        onUpload={handleTrackUpload}
        track={selectedTrackForUpload}
      />
    </div>
  );
}

