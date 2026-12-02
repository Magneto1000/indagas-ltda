'use client';

import React, { useState, useEffect, useRef } from 'react';

interface Participant {
  uid: string;
  name: string;
  avatarUrl: string;
}

interface Clip {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  videoUrl: string;
  durationSeconds: number;
  turnOrder: number;
}

interface VideoConferencePlayerProps {
  participants: Participant[];
  clips: Clip[];
}

export function VideoConferencePlayer({ participants, clips }: VideoConferencePlayerProps) {
  const [currentClipIndex, setCurrentClipIndex] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const sortedClips = [...clips].sort((a, b) => a.turnOrder - b.turnOrder);
  const currentClip = sortedClips[currentClipIndex];

  useEffect(() => {
    if (videoRef.current && currentClip) {
      videoRef.current.load();
      videoRef.current.play().catch(() => {});
    }
  }, [currentClipIndex, currentClip]);

  const handleVideoEnded = () => {
    if (currentClipIndex < sortedClips.length - 1) {
      setCurrentClipIndex((prev) => prev + 1);
    } else {
      setCurrentClipIndex(0); // Loop playlist or stop
    }
  };

  return (
    <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] my-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-xl font-extrabold text-black">
          Player de Videoconferência Pós-24h
        </h3>
        <span className="text-xs font-extrabold uppercase px-3 py-1 bg-yellow-300 border-2 border-black rounded-xl">
          Clipe {currentClipIndex + 1} de {sortedClips.length}
        </span>
      </div>

      {/* Grade de Participantes (Até 6) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {participants.slice(0, 6).map((participant) => {
          const isSpeaking = currentClip && currentClip.authorId === participant.uid;
          const participantClip = isSpeaking ? currentClip : sortedClips.find((c) => c.authorId === participant.uid);

          return (
            <div
              key={participant.uid}
              className={`relative bg-black border-4 rounded-2xl overflow-hidden h-56 flex items-center justify-center transition-all ${
                isSpeaking ? 'border-red-500 shadow-[6px_6px_0px_0px_rgba(239,68,68,1)] scale-[1.02]' : 'border-black'
              }`}
            >
              {isSpeaking && currentClip ? (
                <video
                  ref={videoRef}
                  src={currentClip.videoUrl}
                  autoPlay
                  playsInline
                  onEnded={handleVideoEnded}
                  className="w-full h-full object-cover"
                />
              ) : participantClip ? (
                <div className="w-full h-full relative">
                  <video src={participantClip.videoUrl} className="w-full h-full object-cover opacity-60" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 text-white text-xs font-extrabold">
                    {participant.name}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-white p-4 text-center">
                  <img
                    src={participant.avatarUrl || 'https://via.placeholder.com/60'}
                    alt={participant.name}
                    className="w-16 h-16 rounded-full border-2 border-white object-cover mb-2"
                  />
                  <span className="text-xs font-extrabold">{participant.name}</span>
                  <span className="text-[10px] text-gray-300 uppercase">Sem clipe ativo</span>
                </div>
              )}

              {/* Tag de quem está falando */}
              <div className="absolute bottom-3 left-3 px-3 py-1 bg-black/80 text-white text-[10px] font-extrabold uppercase border border-white rounded-lg flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${isSpeaking ? 'bg-red-500 animate-ping' : 'bg-gray-400'}`} />
                {participant.name} {isSpeaking ? '🗣️ FALANDO' : ''}
              </div>
            </div>
          );
        })}
      </div>

      {/* Playlist Controls */}
      <div className="flex items-center justify-between bg-blue-50 border-2 border-black rounded-xl p-4">
        <button
          onClick={() => setCurrentClipIndex((prev) => Math.max(0, prev - 1))}
          disabled={currentClipIndex === 0}
          className="px-4 py-2 bg-black text-white font-extrabold text-xs rounded-xl border-2 border-black disabled:opacity-50"
        >
          ◀ Clipe Anterior
        </button>

        <span className="text-xs font-extrabold uppercase text-blue-900">
          Turno #{currentClip?.turnOrder || 1} • Autor: {currentClip?.authorName || 'N/A'}
        </span>

        <button
          onClick={() => setCurrentClipIndex((prev) => Math.min(sortedClips.length - 1, prev + 1))}
          disabled={currentClipIndex >= sortedClips.length - 1}
          className="px-4 py-2 bg-black text-white font-extrabold text-xs rounded-xl border-2 border-black disabled:opacity-50"
        >
          Próximo Clipe ▶
        </button>
      </div>
    </div>
  );
}
