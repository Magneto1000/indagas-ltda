'use client';

import React from 'react';
import Link from 'next/link';

interface AuthorSnapshot {
  name: string;
  avatarUrl: string;
}

interface PostCardProps {
  id: string;
  type: 'article' | 'news' | 'short_video' | 'photo' | 'forum';
  category: string;
  title: string;
  coverImageUrl: string;
  isExclusive: boolean;
  isPdfPublication?: boolean;
  averageRating?: number;
  ratingsCount?: number;
  commentsCount: number;
  authorSnapshot: AuthorSnapshot;
  onAuthorClick?: () => void;
}

const categoryLabels: Record<string, string> = {
  esportes: 'Esportes',
  cultura_pop: 'Cultura Pop',
  animes_filmes_series: 'Animes & Filmes',
  politica: 'Política',
  opiniao: 'Opinião',
  outros: 'Outros',
};

const typeLabels: Record<string, string> = {
  article: 'Artigo',
  news: 'Notícia',
  short_video: 'Vídeo Curto',
  photo: 'Foto',
  forum: 'Fórum',
};

export default function PostCard({
  id,
  type,
  category,
  title,
  coverImageUrl,
  isExclusive,
  isPdfPublication,
  averageRating,
  ratingsCount,
  commentsCount,
  authorSnapshot,
  onAuthorClick,
}: PostCardProps) {
  return (
    <div className="bg-white rounded-2xl border-2 border-black md:shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col overflow-hidden hover:-translate-y-1 transition duration-200">
      <div className="relative h-48 w-full border-b-2 border-black overflow-hidden bg-gray-100">
        <img
          src={coverImageUrl || 'https://via.placeholder.com/600x400'}
          alt={title}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          <span className="px-3 py-1 bg-black text-white text-[10px] md:text-xs font-extrabold uppercase rounded-lg border-2 border-black">
            {typeLabels[type] || type}
          </span>
          <span className="px-3 py-1 bg-white text-black text-[10px] md:text-xs font-extrabold uppercase rounded-lg border-2 border-black">
            {categoryLabels[category] || category}
          </span>
          {isExclusive && (
            <span className="px-3 py-1 bg-yellow-300 text-black text-[10px] md:text-xs font-extrabold uppercase rounded-lg border-2 border-black">
              Exclusivo Membros
            </span>
          )}
          {isPdfPublication && (
            <span className="px-3 py-1 bg-blue-100 text-blue-900 text-[10px] md:text-xs font-extrabold uppercase rounded-lg border-2 border-black">
              📄 PDF
            </span>
          )}
        </div>
      </div>

      <div className="p-5 flex flex-col flex-grow justify-between">
        <div>
          <Link href={`/publicacoes/${id}`}>
            <h3 className="font-extrabold text-black text-lg md:text-xl tracking-tight line-clamp-2 hover:underline">
              {title}
            </h3>
          </Link>

          {type === 'news' && averageRating !== undefined && ratingsCount !== undefined && (
            <div className="flex items-center gap-2 mt-3 bg-yellow-50 border-2 border-black rounded-lg px-3 py-1 w-fit">
              <span className="text-yellow-500 font-bold">★</span>
              <span className="text-xs font-extrabold text-black">
                {averageRating.toFixed(1)} ({ratingsCount} {ratingsCount === 1 ? 'voto' : 'votos'})
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between mt-6 pt-4 border-t-2 border-black">
          <div className="text-xs font-extrabold text-gray-700">
            💬 {commentsCount} {commentsCount === 1 ? 'comentário' : 'comentários'}
          </div>

          <button
            onClick={onAuthorClick}
            className="flex items-center gap-2 hover:opacity-80 transition text-left"
            title="Ver perfil do autor"
          >
            <img
              src={authorSnapshot.avatarUrl || 'https://via.placeholder.com/40'}
              alt={authorSnapshot.name}
              className="w-8 h-8 rounded-full border-2 border-black object-cover bg-white"
            />
            <span className="text-xs font-extrabold text-black truncate max-w-[120px]">
              {authorSnapshot.name}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
