'use client';

import React, { useState, useEffect, use } from 'react';
import { db } from '@/lib/firebase/client';
import { doc, getDoc, collection, getDocs, orderBy, query } from 'firebase/firestore';
import { RecordingStudio } from '@/components/podcast/RecordingStudio';
import { VideoConferencePlayer } from '@/components/podcast/VideoConferencePlayer';
import { usePodcastPresence } from '@/hooks/usePodcastPresence';
import Link from 'next/link';

interface PodcastDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function PodcastDetailPage({ params }: PodcastDetailPageProps) {
  const resolvedParams = use(params);
  const podcastId = resolvedParams.id;

  const [podcast, setPodcast] = useState<any>(null);
  const [clips, setClips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Mock currentUser para testes/simulação ou autenticado real
  const currentUser = {
    uid: 'user_mock_123',
    name: 'Membro Teste',
    avatarUrl: 'https://via.placeholder.com/150',
  };

  const onlineMembers = usePodcastPresence(podcastId, currentUser);

  useEffect(() => {
    const fetchPodcastData = async () => {
      try {
        const docRef = doc(db, 'podcasts', podcastId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          setPodcast({ id: docSnap.id, ...docSnap.data() });

          const clipsQuery = query(collection(db, `podcasts/${podcastId}/clips`), orderBy('turnOrder', 'asc'));
          const clipsSnap = await getDocs(clipsQuery);
          const clipsList: any[] = [];
          clipsSnap.forEach((c) => clipsList.push({ id: c.id, ...c.data() }));
          setClips(clipsList);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPodcastData();
  }, [podcastId]);

  if (loading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center font-extrabold text-xs uppercase">Carregando sala...</div>;
  }

  if (!podcast) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6">
        <h2 className="text-xl font-extrabold mb-2">Episódio não encontrado</h2>
        <Link href="/podcasts" className="px-4 py-2 bg-black text-white font-extrabold text-xs rounded-xl border-2 border-black">
          Voltar para Indagas Cast
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/podcasts" className="px-4 py-2 bg-white text-black font-extrabold text-xs rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            ← Voltar
          </Link>
          <span className="text-xs font-extrabold uppercase px-3 py-1 bg-yellow-300 border-2 border-black rounded-xl">
            Status: {podcast.status}
          </span>
        </div>

        <div className="bg-white border-2 border-black rounded-2xl p-6 md:p-8 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] mb-6">
          <span className="text-[10px] md:text-xs font-extrabold uppercase px-3 py-1 bg-blue-100 border-2 border-black rounded-lg">
            {podcast.category}
          </span>
          <h1 className="text-2xl md:text-3xl font-extrabold text-black tracking-tight mt-3 mb-2">
            {podcast.title}
          </h1>

          {/* Presença Online Realtime */}
          <div className="flex items-center gap-3 mt-4 pt-4 border-t-2 border-black">
            <span className="text-xs font-extrabold uppercase">Membros Online na Sala Agora:</span>
            <div className="flex items-center -space-x-2">
              {onlineMembers.map((m) => (
                <img
                  key={m.uid}
                  src={m.avatarUrl || 'https://via.placeholder.com/30'}
                  alt={m.name}
                  title={m.name}
                  className="w-7 h-7 rounded-full border-2 border-black object-cover bg-white"
                />
              ))}
              {onlineMembers.length === 0 && (
                <span className="text-xs font-extrabold text-gray-500 uppercase">Apenas você</span>
              )}
            </div>
          </div>
        </div>

        {/* Condicional: Se publicado, exibe o VideoConferencePlayer. Se waiting ou recording, RecordingStudio */}
        {podcast.status === 'published' ? (
          <VideoConferencePlayer participants={podcast.participantsSnapshot || []} clips={clips} />
        ) : (
          <RecordingStudio
            podcastId={podcastId}
            currentUser={currentUser}
            existingClips={clips}
            status={podcast.status}
            expiresAt={podcast.expiresAt}
          />
        )}
      </div>
    </div>
  );
}
