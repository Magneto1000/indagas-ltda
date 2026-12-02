'use client';

import React from 'react';
import Link from 'next/link';

interface Participant {
  uid: string;
  name: string;
  avatarUrl: string;
}

interface PodcastCardProps {
  id: string;
  title: string;
  category: string;
  status: 'waiting' | 'recording' | 'published';
  clipsCount: number;
  previewVideoUrl?: string;
  participantsSnapshot: Participant[];
  expiresAt?: any;
}

export function PodcastCard({
  id,
  title,
  category,
  status,
  clipsCount,
  previewVideoUrl,
  participantsSnapshot,
  expiresAt,
}: PodcastCardProps) {
  // Status badge styling
  let badgeText = 'AGUARDANDO 1º VÍDEO';
  let badgeColor = 'bg-yellow-300 text-black';

  if (status === 'recording') {
    badgeText = `ON - GRAVANDO! (${clipsCount}/18)`;
    badgeColor = 'bg-red-500 text-white animate-pulse';
  } else if (status === 'published') {
    badgeText = `PUBLICADO (${clipsCount} CLIPES)`;
    badgeColor = 'bg-green-400 text-black';
  }

  const maxAvatars = 5;
  const visibleAvatars = participantsSnapshot.slice(0, maxAvatars);
  const extraCount = participantsSnapshot.length - maxAvatars;

  return (
    <div className="bg-white border-2 border-black rounded-2xl p-5 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between transition hover:-translate-y-1">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className="text-[10px] md:text-xs font-extrabold uppercase px-2.5 py-1 bg-blue-100 border-2 border-black rounded-lg">
            {category}
          </span>
          <span className={`text-[10px] md:text-xs font-extrabold uppercase px-2.5 py-1 border-2 border-black rounded-lg ${badgeColor}`}>
            {badgeText}
          </span>
        </div>

        <h3 className="text-lg md:text-xl font-extrabold text-black tracking-tight mb-3 line-clamp-2">
          {title}
        </h3>

        {/* Preview Video / Thumbnail */}
        <div className="relative w-full h-44 bg-black border-2 border-black rounded-xl overflow-hidden mb-4">
          {previewVideoUrl ? (
            <video
              src={previewVideoUrl}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-blue-50 text-blue-900 font-extrabold text-xs uppercase p-4 text-center">
              Aguardando o 1º participante enviar o clipe de estreia...
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between pt-3 border-t-2 border-black">
        {/* Avatars Pile */}
        <div className="flex items-center -space-x-2 overflow-hidden">
          {visibleAvatars.map((p, idx) => (
            <img
              key={p.uid || idx}
              src={p.avatarUrl || 'https://via.placeholder.com/40'}
              alt={p.name}
              title={p.name}
              className="w-8 h-8 rounded-full border-2 border-black object-cover bg-white"
            />
          ))}
          {extraCount > 0 && (
            <div className="w-8 h-8 rounded-full border-2 border-black bg-yellow-300 text-black font-extrabold text-[10px] flex items-center justify-center">
              +{extraCount}
            </div>
          )}
          {participantsSnapshot.length === 0 && (
            <span className="text-xs font-extrabold text-gray-500 uppercase">Nenhum participante ainda</span>
          )}
        </div>

        <Link
          href={`/podcasts/${id}`}
          className="px-4 py-2 bg-black text-white text-xs font-extrabold rounded-xl border-2 border-black hover:bg-yellow-300 hover:text-black transition shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
        >
          {status === 'published' ? 'Assistir Sala' : 'Entrar na Sala'}
        </Link>
      </div>
    </div>
  );
}
