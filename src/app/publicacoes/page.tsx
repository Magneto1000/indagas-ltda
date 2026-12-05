'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';

export default function PublicationsPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [filterType, setFilterType] = useState<'all' | 'article' | 'news'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('type');
    if (t === 'article' || t === 'news') setFilterType(t);

    getDocs(query(collection(db, 'posts'), orderBy('createdAt', 'desc')))
      .then((s) => {
        setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p: any) => p.status === 'published'));
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = posts.filter((p) => {
    const matchType = filterType === 'all' || p.type === filterType;
    const matchSearch =
      !search.trim() ||
      p.title?.toLowerCase().includes(search.toLowerCase()) ||
      p.authorName?.toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="editorial-sheet rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="text-xs font-semibold text-amber-400 hover:underline">
              ← Início (Dashboard)
            </Link>
            <h1 className="text-2xl font-serif font-bold text-white mt-1">Notícias &amp; Artigos</h1>
            <p className="text-xs text-gray-400">Acervo editorial publicado pelos membros da Indagas Ltda.</p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'article', label: 'Artigos' },
              { id: 'news', label: 'Notícias' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterType(f.id as any)}
                className={filterType === f.id ? 'btn-editorial-primary' : 'btn-editorial-secondary'}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="editorial-sheet rounded-xl p-4">
          <input
            type="text"
            placeholder="Buscar por título ou autor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-editorial"
          />
        </div>

        {loading ? (
          <p className="text-xs text-gray-400 text-center py-10">Carregando publicações...</p>
        ) : filtered.length === 0 ? (
          <div className="editorial-sheet rounded-xl p-8 text-center text-xs text-gray-400">
            Nenhuma publicação encontrada para esse filtro.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <Link
                key={item.id}
                href={`/publicacoes/${item.id}`}
                className="editorial-card rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {item.coverImageUrl && (
                    <img
                      src={item.coverImageUrl}
                      alt={item.title}
                      className="w-full h-40 object-cover border-b border-[#242934]"
                    />
                  )}
                  <div className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                        {item.type === 'news' ? 'Notícia' : 'Artigo'} • {item.category || 'Geral'}
                      </span>
                      {item.isPdfPublication && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                          PDF
                        </span>
                      )}
                    </div>
                    <h2 className="font-serif font-bold text-base text-white line-clamp-2 leading-snug">{item.title}</h2>
                    <p className="text-xs text-gray-400 line-clamp-2">{item.content}</p>
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#242934] flex items-center justify-between text-xs">
                  <span className="text-gray-300 font-medium truncate">Por {item.authorName || 'Membro'}</span>
                  {item.type === 'news' ? (
                    <span className="text-amber-400 font-semibold">★ {(item.averageRating || 0).toFixed(1)}</span>
                  ) : (
                    <span className="text-amber-400 font-semibold">💬 {item.commentsCount || 0}</span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}