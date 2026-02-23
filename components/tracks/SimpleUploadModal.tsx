'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import type { Track } from './TrackLibrary';

interface SimpleUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpload: (track: Track) => void;
  track?: Track | null;
}

export default function SimpleUploadModal({ isOpen, onClose, onUpload, track }: SimpleUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [bpm, setBpm] = useState(120);
  const [key, setKey] = useState('Am');
  const [genre, setGenre] = useState('Unknown');
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    if (track) {
      setTitle(track.title || '');
      setArtist(track.artist || '');
      setBpm(track.bpm || 120);
      setKey(track.key || 'Am');
      setGenre(track.genre || 'Unknown');
      setDuration(track.duration || 0);
    } else {
      setTitle('');
      setArtist('');
      setBpm(120);
      setKey('Am');
      setGenre('Unknown');
      setDuration(0);
    }
    setFile(null);
  }, [track, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!file && !track) return; // Necesita archivo o contexto de pista

    const nowId = track?.id ?? `upload-${Date.now()}`;
    const fileUrl = file ? URL.createObjectURL(file) : track?.url;

    const trackToUpload: Track = {
      ...(track ?? {}),
      id: nowId,
      title: title || file?.name.replace(/\.[^/.]+$/, '') || track?.title || 'Untitled',
      artist: artist || track?.artist || 'Unknown Artist',
      bpm,
      key,
      duration, // intentamos mantener/capturar metadata
      url: fileUrl || track?.url || '',
      waveform: track?.waveform ?? Array.from({ length: 15 }, () => Math.random() * 0.8 + 0.2),
      genre,
      energy: track?.energy ?? 50,
      addedDate: track?.addedDate ?? new Date().toISOString(),
      plays: track?.plays ?? 0,
      file: file ?? track?.file
    };

    onUpload(trackToUpload);
    onClose();
    
    // Reset form
    setFile(null);
    setTitle('');
    setArtist('');
    setBpm(120);
    setKey('Am');
    setGenre('Unknown');
    setDuration(0);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      // Siempre rellenamos el título con el nombre del archivo nuevo
      setTitle(selectedFile.name.replace(/\.[^/.]+$/, ''));
      // Mantener artista si ya lo escribió, si no poner uno por defecto
      setArtist((prev) => prev || 'Unknown Artist');
      setGenre((prev) => prev || 'Unknown');
      setBpm((prev) => prev || 120);
      setKey((prev) => prev || 'Am');
      // Capturar duración desde metadata del audio
      const audio = new Audio();
      audio.src = URL.createObjectURL(selectedFile);
      audio.addEventListener('loadedmetadata', () => {
        const dur = Math.floor(audio.duration || 0);
        if (dur > 0) {
          setDuration(dur);
        }
      });
    }
  };

  if (!isOpen) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="bg-gray-900 rounded-xl p-6 border border-gray-700 max-w-md w-full">
        <h3 className="text-xl font-bold text-white mb-4">Upload Track</h3>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="file" className="text-gray-300">Audio File</Label>
            <Input
              id="file"
              type="file"
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
              onChange={handleFileChange}
              className="bg-gray-800 border-gray-700 text-white"
              required
            />
          </div>

          <div>
            <Label htmlFor="title" className="text-gray-300">Title</Label>
            <Input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="bg-gray-800 border-gray-700 text-white"
              placeholder="Enter track title"
              required
            />
          </div>

          <div>
            <Label htmlFor="artist" className="text-gray-300">Artist</Label>
            <Input
              id="artist"
              type="text"
              value={artist}
              onChange={(e) => setArtist(e.target.value)}
              className="bg-gray-800 border-gray-700 text-white"
              placeholder="Enter artist name"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="bpm" className="text-gray-300">BPM</Label>
              <Input
                id="bpm"
                type="number"
                value={bpm}
                onChange={(e) => setBpm(parseInt(e.target.value) || 120)}
                className="bg-gray-800 border-gray-700 text-white"
                min="60"
                max="200"
              />
            </div>

            <div>
              <Label htmlFor="key" className="text-gray-300">Key</Label>
              <select
                id="key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                className="w-full h-10 rounded-md border border-gray-700 bg-gray-800 text-white px-3"
              >
                <option value="C">C</option>
                <option value="C#">C#</option>
                <option value="D">D</option>
                <option value="D#">D#</option>
                <option value="E">E</option>
                <option value="F">F</option>
                <option value="F#">F#</option>
                <option value="G">G</option>
                <option value="G#">G#</option>
                <option value="A">A</option>
                <option value="A#">A#</option>
                <option value="B">B</option>
                <option value="Cm">Cm</option>
                <option value="C#m">C#m</option>
                <option value="Dm">Dm</option>
                <option value="D#m">D#m</option>
                <option value="Em">Em</option>
                <option value="Fm">Fm</option>
                <option value="F#m">F#m</option>
                <option value="Gm">Gm</option>
                <option value="G#m">G#m</option>
                <option value="Am">Am</option>
                <option value="A#m">A#m</option>
                <option value="Bm">Bm</option>
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="genre" className="text-gray-300">Genre</Label>
            <Input
              id="genre"
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="bg-gray-800 border-gray-700 text-white"
              placeholder="e.g., House, Techno, Trance"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              onClick={onClose}
              variant="outline"
              className="flex-1 border-gray-700 text-gray-300 hover:bg-gray-800"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
            >
              Upload Track
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
