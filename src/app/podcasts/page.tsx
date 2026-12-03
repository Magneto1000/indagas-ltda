'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { db, auth } from '@/lib/firebase/client';
import { collection, getDocs, orderBy, query, limit } from 'firebase/firestore';
import { PodcastCard } from '@/components/podcast/PodcastCard';
import { createPodcastEpisode } from '@/app/actions/podcast';
import { onAuthStateChanged } from 'firebase/auth';

interface PodcastItem {
  id: string;
  title: string;
  category: string;
  status: 'waiting' | 'recording' | 'published';
  clipsCount: number;
  previewVideoUrl?: string;
  participantsSnapshot: Array<{ uid: string; name: string; avatarUrl: string }>;
  expiresAt?: unknown;
}

export default function PodcastsPage() {
  const [podcasts, setPodcasts] = useState<PodcastItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('esportes');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    async function fetchPodcasts() {
      try {
        const q = query(collection(db, 'podcasts'), orderBy('createdAt', 'desc'), limit(20));
        const snap = await getDocs(q);
        setPodcasts(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PodcastItem)));
      } catch (err) {
        console.error('Erro ao buscar podcasts:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchPodcasts();
  }, []);

  const handleCreateEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    try {
      await createPodcastEpisode({ title, category, authorId: currentUser.uid });
      setIsModalOpen(false);
      setTitle('');
      window.location.reload();
    } catch (err: any) {
      alert('Erro ao criar episódio: ' + err.message);
    }
  };


  return (
    <div className="min-h-screen bg-gray-50 text-black font-sans pb-20">
      <header className="border-b-2 border-black bg-white sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/dashboard" className="text-xl font-extrabold tracking-tighter bg-black text-white px-3 py-1 rounded-xl border-2 border-black">
              INDAGAS
            </Link>
            <span className="text-xs font-extrabold uppercase tracking-wider text-black">Indagas Cast</span>
          </div>
          <div className="flex items-center gap-3">
            {currentUser && (
              <button onClick={() => setIsModalOpen(true)} className="px-5 py-2 bg-black text-white text-xs font-extrabold uppercase tracking-wider rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition">
                + Novo Episódio
              </button>
            )}
            <Link href="/dashboard" className="px-4 py-2 bg-white text-black text-xs font-extrabold uppercase tracking-wider rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
              Dashboard
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-10 space-y-8">
        <div className="bg-white border-2 border-black rounded-3xl p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <h1 className="text-3xl font-extrabold tracking-tight text-black mb-3">Indagas Cast 🎙️</h1>
          <p className="text-sm font-bold text-gray-700">
            Podcast assíncrono da comunidade. Grave até 3 clipes de 60 segundos por episódio e participe do debate em formato de videoconferência.
          </p>
        </div>

        {loading ? (
          <p className="text-xs font-bold text-gray-500">Carregando episódios...</p>
        ) : podcasts.length === 0 ? (
          <div className="bg-white border-2 border-black rounded-2xl p-8 text-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
            <p className="text-sm font-bold text-gray-700">Nenhum episódio cadastrado ainda.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {podcasts.map(pod => (
              <PodcastCard
                key={pod.id}
                id={pod.id}
                title={pod.title}
                category={pod.category}
                status={pod.status}
                clipsCount={pod.clipsCount}
                previewVideoUrl={pod.previewVideoUrl}
                participantsSnapshot={pod.participantsSnapshot}
                expiresAt={pod.expiresAt}
              />
            ))}
          </div>
        )}

      </main>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-black rounded-3xl p-6 md:p-8 max-w-lg w-full shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
            <div className="flex justify-between items-center mb-6 border-b-2 border-black pb-3">
              <h3 className="text-lg font-extrabold uppercase tracking-tight text-black">Novo Episódio Indagas Cast</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-sm font-extrabold px-3 py-1 bg-black text-white rounded-xl border-2 border-black">X</button>
            </div>
            <form onSubmit={handleCreateEpisode} className="space-y-4">
              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-black block mb-1">Título do Episódio</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-50 border-2 border-black rounded-xl text-xs font-bold text-black focus:outline-none"
                  placeholder="Ex: Resenha da Rodada e Filmes do Ano"
                />
              </div>
              <div>
                <label className="text-[10px] font-extrabold uppercase tracking-wider text-black block mb-1">Categoria</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2 bg-gray-50 border-2 border-black rounded-xl text-xs font-bold text-black focus:outline-none"
                >
                  <option value="esportes">Esportes</option>
                  <option value="cultura_pop">Cultura Pop</option>
                  <option value="animes_filmes_series">Animes, Filmes & Séries</option>
                  <option value="politica">Política</option>
                  <option value="opiniao">Opinião</option>
                  <option value="outros">Outros</option>
                </select>
              </div>
              <button type="submit" className="w-full py-3 bg-black text-white text-xs font-extrabold uppercase tracking-wider rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition">
                Criar Sala de Gravação 🎙️
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

