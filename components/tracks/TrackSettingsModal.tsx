'use client';

import { useState, useEffect } from 'react';
import type { Track } from './TrackLibrary';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TrackSettingsModalProps {
  track: Track;
  onSave: (track: Track) => void;
  onClose: () => void;
}

export default function TrackSettingsModal({ track, onSave, onClose }: TrackSettingsModalProps) {
  const [editedTrack, setEditedTrack] = useState<Track>(track);

  useEffect(() => {
    setEditedTrack(track);
  }, [track]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const filePath = URL.createObjectURL(file);
      setEditedTrack(prev => ({ ...prev, url: filePath }));
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setEditedTrack(prev => ({ ...prev, [name]: value }));
  };

  const handleSave = () => {
    onSave(editedTrack);
  };

  return (
    <div className="p-1">
      <div className="space-y-4">
        <div>
          <Label htmlFor="file-upload">Track Audio File</Label>
          <Input id="file-upload" type="file" accept="audio/*" onChange={handleFileChange} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="title">Title</Label>
          <Input id="title" name="title" value={editedTrack.title} onChange={handleInputChange} className="mt-1" />
        </div>
        <div>
          <Label htmlFor="artist">Artist</Label>
          <Input id="artist" name="artist" value={editedTrack.artist} onChange={handleInputChange} className="mt-1" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="bpm">BPM</Label>
            <Input id="bpm" name="bpm" type="number" value={editedTrack.bpm} onChange={handleInputChange} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="key">Key</Label>
            <Input id="key" name="key" value={editedTrack.key} onChange={handleInputChange} className="mt-1" />
          </div>
        </div>
        <div>
          <Label htmlFor="genre">Genre</Label>
          <Input id="genre" name="genre" value={editedTrack.genre} onChange={handleInputChange} className="mt-1" />
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={handleSave}>Save Changes</Button>
      </div>
    </div>
  );
}
