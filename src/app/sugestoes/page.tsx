'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function SuggestionsPage() {
  const [user, setUser] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [mediaType, setMediaType] = useState<'anime' | 'movie' | 'series'>('anime');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setUser(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid, name: u.displayName || 'Membro' });
      }
    });

    const unsubRecs = onSnapshot(query(collection(db, 'recommendations'), orderBy('createdAt', 'desc')), (s) =>
      setItems(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubAuth();
      unsubRecs();
    };
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Faça login para indicar uma obra.');
    if (!title.trim()) return;
    setSaving(true);
    try {
      await addDoc(collection(db, 'recommendations'), {
        title: title.trim(),
        mediaType,
        notes: notes.trim(),
        recommendedBy: user.name || 'Membro',
        authorId: user.uid,
        averageRating: 5,
        ratingsCount: 1,
        createdAt: new Date().toISOString(),
      });
      setTitle('');
      setNotes('');
    } finally {
      setSaving(false);
    }
  };

  const handleVote = async (item: any, stars: number) => {
    const key = `rec_vote_${item.id}`;
    if (localStorage.getItem(key)) return alert('Você já avaliou esta obra.');
    const count = (item.ratingsCount || 1) + 1;
    const avg = ((item.averageRating || 5) * (item.ratingsCount || 1) + stars) / count;
    await updateDoc(doc(db, 'recommendations', item.id), { averageRating: avg, ratingsCount: count });
    localStorage.setItem(key, String(stars));
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="studio-panel rounded-2xl p-5">
          <Link href="/dashboard" className="text-xs text-[#00d4ff] hover:underline">
            ← Voltar ao Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-white mt-1">Sugestões Culturais 🎬</h1>
          <p className="text-xs text-slate-400">Animes, filmes e séries recomendados e avaliados pelos membros.</p>
        </div>

        {user && (
          <form onSubmit={handleAdd} className="studio-panel rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              required
              placeholder="Nome da obra..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-studio sm:col-span-2"
            />
            <select value={mediaType} onChange={(e) => setMediaType(e.target.value as any)} className="input-studio">
              <option value="anime">Anime</option>
              <option value="movie">Filme</option>
              <option value="series">Série</option>
            </select>
            <button type="submit" disabled={saving} className="btn-studio-primary">
              {saving ? 'Salvando...' : '+ Indicar'}
            </button>
            <input
              placeholder="Por que vale a pena assistir?"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="input-studio sm:col-span-4"
            />
          </form>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {items.map((item) => (
            <div key={item.id} className="studio-card rounded-2xl p-4 flex flex-col justify-between space-y-3">
              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30">
                    {item.mediaType === 'movie' ? 'Filme' : item.mediaType === 'series' ? 'Série' : 'Anime'}
                  </span>
                  <span className="text-xs font-bold text-amber-400">★ {(item.averageRating || 5).toFixed(1)}</span>
                </div>
                <h2 className="text-base font-bold text-white">{item.title}</h2>
                {item.notes && <p className="text-xs text-slate-300">{item.notes}</p>}
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
                <span className="text-[11px] text-slate-400 truncate">Por {item.recommendedBy || 'Membro'}</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      onClick={() => handleVote(item, s)}
                      className="text-[11px] px-1.5 py-0.5 rounded bg-white/5 hover:bg-amber-400/20 text-amber-300 border border-white/10"
                    >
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