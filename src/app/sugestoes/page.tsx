'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { addDoc, collection, doc, getDocs, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function SugestoesPage() {
  const [items, setItems] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState<'anime' | 'movie' | 'series'>('anime');
  const [synopsis, setSynopsis] = useState('');

  useEffect(() => {
    getDocs(collection(db, 'recommendations')).then((s) => setItems(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = auth.currentUser;
    if (!u) return alert('Faça login para indicar obras.');
    if (!title.trim()) return;
    const payload = {
      title,
      mediaType,
      synopsis,
      recommendedBy: u.displayName || 'Membro',
      averageRating: 5,
      ratingsCount: 1,
      createdAt: new Date().toISOString(),
    };
    const ref = await addDoc(collection(db, 'recommendations'), payload);
    setItems([{ id: ref.id, ...payload }, ...items]);
    setTitle('');
    setSynopsis('');
  };

  const handleRate = async (item: any, stars: number) => {
    const key = `rated_rec_${item.id}`;
    if (localStorage.getItem(key)) return alert('Você já avaliou esta indicação.');
    const count = (item.ratingsCount || 0) + 1;
    const avg = ((item.averageRating || 0) * (item.ratingsCount || 0) + stars) / count;
    await updateDoc(doc(db, 'recommendations', item.id), { averageRating: avg, ratingsCount: count });
    localStorage.setItem(key, String(stars));
    setItems(items.map((x) => (x.id === item.id ? { ...x, averageRating: avg, ratingsCount: count } : x)));
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-black p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b-4 border-black pb-4">
          <h1 className="text-3xl font-black uppercase">SUGESTÕES: ANIMES, FILMES &amp; SÉRIES</h1>
          <Link href="/dashboard" className="px-4 py-2 bg-white border-2 border-black font-black text-xs uppercase">Painel</Link>
        </div>

        <form onSubmit={handleAdd} className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] grid grid-cols-1 md:grid-cols-4 gap-3">
          <input placeholder="Nome da obra *" value={title} onChange={(e) => setTitle(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <select value={mediaType} onChange={(e) => setMediaType(e.target.value as any)} className="p-2 border-2 border-black text-xs font-black uppercase bg-white">
            <option value="anime">Anime</option>
            <option value="movie">Filme</option>
            <option value="series">Série</option>
          </select>
          <input placeholder="Por que você recomenda?" value={synopsis} onChange={(e) => setSynopsis(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <button type="submit" className="bg-yellow-300 border-2 border-black font-black text-xs uppercase">+ Publicar Sugestão</button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {items.map((it) => (
            <div key={it.id} className="bg-white border-2 border-black rounded-xl p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] font-black uppercase bg-yellow-300 px-2 py-0.5 border border-black">{it.mediaType}</span>
                <h2 className="text-lg font-black mt-2">{it.title}</h2>
                <p className="text-xs font-serif text-gray-700 mt-1">{it.synopsis}</p>
              </div>
              <div className="pt-2 border-t border-black space-y-2">
                <div className="flex justify-between text-xs font-bold">
                  <span>Indicado por {it.recommendedBy}</span>
                  <span>★ {(it.averageRating || 0).toFixed(1)}</span>
                </div>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button key={s} onClick={() => handleRate(it, s)} className="px-2 py-0.5 bg-gray-100 hover:bg-yellow-300 border border-black text-[10px] font-black">
                      {s}★
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}