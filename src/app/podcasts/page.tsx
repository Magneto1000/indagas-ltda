'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, onSnapshot, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

function formatRemaining24h(expiresAt?: string) {
  if (!expiresAt) return '24h';
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Encerrado';
  const hrs = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hrs}h ${mins}m restantes`;
}

export default function PodcastsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [episodes, setEpisodes] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setUser(
          snap.exists()
            ? { uid: u.uid, email: u.email || '', ...snap.data() }
            : { uid: u.uid, email: u.email || '', name: u.displayName || 'Membro' }
        );
      }
    });

    const unsubEps = onSnapshot(collection(db, 'podcasts'), (s) => {
      const now = Date.now();
      const list = s.docs.map((d) => {
        const data = d.data();
        const isExpired = data.expiresAt && new Date(data.expiresAt).getTime() <= now;
        // Fecha e publica automaticamente após 24h
        if (isExpired && data.status === 'recording') {
          updateDoc(doc(db, 'podcasts', d.id), {
            status: 'published',
            publishedAt: data.expiresAt,
          }).catch(() => {});
        }
        return {
          id: d.id,
          ...data,
          effectiveStatus: isExpired || data.status === 'published' ? 'published' : 'recording',
        };
      });
      list.sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setEpisodes(list);
    });

    return () => {
      unsubAuth();
      unsubEps();
    };
  }, []);

  const handleCreateEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Faça login para iniciar um podcast.');
    if (!title.trim()) return alert('Informe o título do episódio.');
    setCreating(true);
    try {
      const cleanTitle = title.trim();
      const now = new Date();
      const expires = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      const docRef = await addDoc(collection(db, 'podcasts'), {
        title: cleanTitle,
        description: description.trim(),
        status: 'recording',
        creatorId: user.uid,
        creatorName: user.name || 'Membro',
        participants: [{ uid: user.uid, name: user.name || 'Membro', avatarUrl: user.avatarUrl || '' }],
        clipsCount: 0,
        createdAt: now.toISOString(),
        expiresAt: expires.toISOString(),
      });

      // Notifica todos os membros cadastrados que um novo Indagas Cast está no ar por 24h
      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'podcast',
          title: cleanTitle,
          authorName: user.name || 'Membro',
          authorEmail: user.email || '',
          linkPath: `/podcasts/${docRef.id}`,
        }),
      }).catch(() => {});

      setModalOpen(false);
      setTitle('');
      setDescription('');
      router.push(`/podcasts/${docRef.id}`);
    } catch (err: any) {
      alert(err.message || 'Erro ao iniciar podcast.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="editorial-sheet rounded-xl p-5 flex flex-wrap justify-between items-center gap-3">
          <div>
            <Link href={user ? '/dashboard' : '/'} className="text-xs font-semibold text-amber-400 hover:underline">
              ← Início
            </Link>
            <h1 className="text-2xl font-serif font-bold text-white mt-1">Indagas Cast 🎙️</h1>
            <p className="text-xs text-gray-400">
              Inicie um episódio e deixe-o aberto por 24 horas para outros membros gravarem vídeos de até 1 minuto. Após 24h, ele fecha e vai ao ar automaticamente.
            </p>
          </div>
          {user && (
            <button onClick={() => setModalOpen(true)} className="btn-editorial-primary">
              + Iniciar Novo Podcast (24h)
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {episodes.length === 0 ? (
            <div className="editorial-sheet rounded-xl p-6 text-xs text-gray-400 md:col-span-2">
              Nenhum episódio criado ainda. Clique em <strong>+ Iniciar Novo Podcast (24h)</strong> para abrir a gravação.
            </div>
          ) : (
            episodes.map((ep) => {
              const isOpen = ep.effectiveStatus === 'recording';
              return (
                <Link key={ep.id} href={`/podcasts/${ep.id}`} className="editorial-card rounded-xl p-5 space-y-3 block">
                  <div className="flex justify-between items-center gap-2">
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border ${
                        isOpen
                          ? 'bg-red-500/15 text-red-300 border-red-400/30'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                      }`}
                    >
                      {isOpen ? `● Aberto • ${formatRemaining24h(ep.expiresAt)}` : '✓ Finalizado e No Ar'}
                    </span>
                    <span className="text-[11px] text-gray-400">{ep.clipsCount || 0} vídeos</span>
                  </div>
                  <h2 className="text-base font-serif font-bold text-white">{ep.title}</h2>
                  {ep.description && <p className="text-xs text-gray-400 line-clamp-2">{ep.description}</p>}
                  <p className="text-[11px] text-amber-400 font-semibold">
                    {isOpen ? 'Entrar e gravar minha participação (máx. 1 min) →' : 'Assistir episódio completo →'}
                  </p>
                </Link>
              );
            })
          )}
        </div>

        {modalOpen && (
          <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
            <form onSubmit={handleCreateEpisode} className="bg-[#12151b] border border-[#242934] rounded-t-2xl sm:rounded-xl p-5 w-full max-w-md space-y-4">
              <div className="flex justify-between items-center border-b border-[#242934] pb-2.5">
                <h3 className="text-sm font-bold uppercase text-white">Iniciar Episódio (Janela de 24h)</h3>
                <button type="button" onClick={() => setModalOpen(false)} className="btn-editorial-secondary px-2.5 py-1">
                  ✕
                </button>
              </div>
              <input
                required
                placeholder="Título do episódio..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-editorial"
              />
              <textarea
                rows={3}
                placeholder="Tema ou pergunta para os participantes responderem em até 1 minuto..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="input-editorial"
              />
              <button type="submit" disabled={creating} className="btn-editorial-primary w-full py-2.5">
                {creating ? 'Abrindo sala...' : 'Iniciar e Gravar Primeiro Vídeo'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}