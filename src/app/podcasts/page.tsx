'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, getDocs, orderBy, query } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function PodcastsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setUser(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid, name: u.displayName || 'Membro' });
      }
    });

    getDocs(query(collection(db, 'podcasts'), orderBy('createdAt', 'desc')))
      .then((s) => setEpisodes(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => {});

    return () => unsub();
  }, []);

  const handleCreateEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Faça login para criar um episódio.');
    if (!title.trim()) return alert('Informe o título do episódio.');
    setCreating(true);
    try {
      const now = new Date();
      const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const docRef = await addDoc(collection(db, 'podcasts'), {
        title: title.trim(),
        description: description.trim(),
        status: 'recording',
        creatorId: user.uid,
        creatorName: user.name || 'Membro',
        participants: [{ uid: user.uid, name: user.name || 'Membro', avatarUrl: user.avatarUrl || '' }],
        clipsCount: 0,
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
      });
      setModalOpen(false);
      setTitle('');
      setDescription('');
      router.push(`/podcasts/${docRef.id}`);
    } catch (err: any) {
      alert(err.message || 'Erro ao criar episódio.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="studio-panel rounded-2xl p-5 flex flex-wrap justify-between items-center gap-3">
          <div>
            <Link href="/dashboard" className="text-xs text-[#00d4ff] hover:underline">← Voltar ao Dashboard</Link>
            <h1 className="text-2xl font-bold text-white mt-1">Indagas Cast 🎙️</h1>
            <p className="text-xs text-slate-400">Podcast assíncrono da comunidade. Grave clipes de até 60s e publique o episódio.</p>
          </div>
          {user && (
            <button onClick={() => setModalOpen(true)} className="btn-studio-primary">
              + Novo Episódio
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {episodes.length === 0 ? (
            <div className="studio-panel rounded-2xl p-6 text-xs text-slate-400 md:col-span-2">
              Nenhum episódio criado ainda. Clique em <strong>+ Novo Episódio</strong> para iniciar a gravação!
            </div>
          ) : (
            episodes.map((ep) => (
              <Link key={ep.id} href={`/podcasts/${ep.id}`} className="studio-card rounded-2xl p-5 space-y-3 block">
                <div className="flex justify-between items-center">
                  <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded border ${
                    ep.status === 'published'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                      : 'bg-violet-500/15 text-violet-300 border-violet-400/30'
                  }`}>
                    {ep.status === 'published' ? 'Publicado' : 'Em Gravação (24h)'}
                  </span>
                  <span className="text-[11px] text-slate-400">{ep.clipsCount || 0} clipes</span>
                </div>
                <h2 className="text-base font-bold text-white">{ep.title}</h2>
                {ep.description && <p className="text-xs text-slate-400 line-clamp-2">{ep.description}</p>}
              </Link>
            ))
          )}
        </div>

        {modalOpen && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
            <form onSubmit={handleCreateEpisode} className="bg-[#0e1320] border border-white/15 rounded-t-2xl sm:rounded-2xl p-5 w-full max-w-md space-y-4">
              <div className="flex justify-between items-center border-b border-white/10 pb-2.5">
                <h3 className="text-sm font-bold uppercase text-white">Novo Episódio Indagas Cast</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-studio-ghost px-2.5 py-1 text-xs">✕</button>
              </div>
              <input
                required
                placeholder="Título do episódio..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-studio"
              />
              <textarea
                rows={3}
                placeholder="Pauta ou descrição curta..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-studio"
              />
              <button type="submit" disabled={creating} className="btn-studio-primary w-full py-2.5">
                {creating ? 'Criando sala...' : 'Criar e Abrir Estúdio'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}