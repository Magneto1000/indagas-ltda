'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';

export default function PublicacoesPage() {
  const [posts, setPosts] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState<'all' | 'article' | 'news'>('all');
  const [catFilter, setCatFilter] = useState<string>('all');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get('type');
    if (t === 'article' || t === 'news') setTypeFilter(t);

    getDocs(query(collection(db, 'posts'), where('status', '==', 'published'))).then((s) =>
      setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
  }, []);

  const filtered = posts.filter((p) => {
    if (typeFilter !== 'all' && p.type !== typeFilter) return false;
    if (catFilter !== 'all' && p.category !== catFilter) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-zinc-100 text-black p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-3 border-b-4 border-black pb-4">
          <h1 className="text-3xl font-black uppercase">ARTIGOS &amp; NOTÍCIAS</h1>
          <div className="flex gap-2">
            <Link href="/dashboard" className="px-4 py-2 bg-yellow-300 border-2 border-black font-black text-xs uppercase">+ Escrever no Painel</Link>
            <Link href="/" className="px-4 py-2 bg-white border-2 border-black font-black text-xs uppercase">Início</Link>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'article', 'news'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`px-3 py-1.5 border-2 border-black text-xs font-black uppercase ${typeFilter === t ? 'bg-black text-white' : 'bg-white'}`}
            >
              {t === 'all' ? 'Todos' : t === 'article' ? 'Artigos de Opinião' : 'Notícias'}
            </button>
          ))}
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3 py-1.5 border-2 border-black text-xs font-black uppercase bg-white"
          >
            <option value="all">Todas Categorias</option>
            <option value="opiniao">Opinião</option>
            <option value="esportes">Esportes</option>
            <option value="cultura_pop">Cultura Pop</option>
            <option value="animes_filmes_series">Animes / Filmes / Séries</option>
            <option value="politica">Política</option>
            <option value="outros">Outros</option>
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {filtered.length === 0 ? (
            <p className="text-sm font-bold col-span-3">Nenhuma publicação encontrada neste filtro.</p>
          ) : (
            filtered.map((p) => (
              <Link
                key={p.id}
                href={`/publicacoes/${p.id}`}
                className="bg-white hover:bg-yellow-50 border-2 border-black rounded-xl p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex justify-between items-center">
                    <span className="text-[10px] font-black uppercase bg-yellow-300 px-2 py-0.5 border border-black">
                      {p.type === 'news' ? 'Notícia' : 'Artigo'} • {p.category}
                    </span>
                    {p.isPdfPublication && <span className="text-[10px] font-black bg-red-200 px-1.5 py-0.5 border border-black">PDF</span>}
                  </div>
                  <h2 className="text-lg font-black mt-2">{p.title}</h2>
                  <p className="text-xs font-serif text-gray-700 mt-1 line-clamp-3">{p.content}</p>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-black text-xs font-bold">
                  <span>Por {p.authorName}</span>
                  <span>{p.type === 'news' ? `★ ${(p.averageRating || 0).toFixed(1)}` : `💬 ${p.commentsCount || 0}`}</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}