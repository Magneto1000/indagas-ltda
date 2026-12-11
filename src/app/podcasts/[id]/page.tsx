'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, arrayUnion, collection, doc, getDoc, increment, onSnapshot, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

async function uploadMediaToCloudinary(blob: Blob) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Cloudinary não configurado.');
  const fd = new FormData();
  fd.append('file', blob, `indagas_cast_${Date.now()}.webm`);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/video/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Erro ao enviar gravação.');
  return data.secure_url as string;
}

function PodcastRoomContent() {
  const params = useParams();
  const id = params?.id as string;

  const [user, setUser] = useState<any>(null);
  const [episode, setEpisode] = useState<any>(null);
  const [clips, setClips] = useState<any[]>([]);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [timeLeftText, setTimeLeftText] = useState('');

  // Player sequencial (reproduz na ordem do primeiro ao último vídeo)
  const [activeClipIndex, setActiveClipIndex] = useState(0);
  const [autoPlaySequence, setAutoPlaySequence] = useState(false);

  const liveVideoRef = useRef<HTMLVideoElement | null>(null);
  const sequencePlayerRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setUser(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid, name: u.displayName || 'Membro' });
      }
    });

    if (!id) return;
    const unsubEp = onSnapshot(doc(db, 'podcasts', id), (s) => {
      if (s.exists()) {
        const data = s.data();
        const isExpired = data.expiresAt && new Date(data.expiresAt).getTime() <= Date.now();
        if (isExpired && data.status === 'recording') {
          updateDoc(doc(db, 'podcasts', id), {
            status: 'published',
            publishedAt: data.expiresAt,
          }).catch(() => {});
        }
        setEpisode({
          id: s.id,
          ...data,
          effectiveStatus: isExpired || data.status === 'published' ? 'published' : 'recording',
        });
      }
    });

    const unsubClips = onSnapshot(collection(db, 'podcasts', id, 'clips'), (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a: any, b: any) => (a.createdAt || '').localeCompare(b.createdAt || ''));
      setClips(list);
    });

    return () => {
      unsubAuth();
      unsubEp();
      unsubClips();
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, [id]);

  // Atualiza contagem regressiva das 24h
  useEffect(() => {
    if (!episode?.expiresAt) return;
    const updateClock = () => {
      const diff = new Date(episode.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeftText('Prazo de 24h encerrado • Episódio fechado e no ar');
        return;
      }
      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeftText(`Aberto por mais ${hrs}h ${mins}m ${secs}s`);
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [episode?.expiresAt]);

  useEffect(() => {
    if (recording && liveVideoRef.current && streamRef.current) {
      liveVideoRef.current.srcObject = streamRef.current;
      liveVideoRef.current.play().catch(() => {});
    }
  }, [recording]);

  useEffect(() => {
    if (autoPlaySequence && sequencePlayerRef.current && clips[activeClipIndex]) {
      sequencePlayerRef.current.load();
      sequencePlayerRef.current.play().catch(() => {});
    }
  }, [activeClipIndex, autoPlaySequence, clips]);

  const startRecording = async () => {
    if (!user) return alert('Faça login para gravar.');
    if (episode?.effectiveStatus !== 'recording') {
      return alert('As 24 horas deste episódio já encerraram. Ele está fechado para novas gravações.');
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      streamRef.current = stream;
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      secondsRef.current = 0;
      setSeconds(0);

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (timerRef.current) clearInterval(timerRef.current);

        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const dur = Math.min(60, Math.max(1, secondsRef.current));
        setUploading(true);
        try {
          const mediaUrl = await uploadMediaToCloudinary(blob);
          await addDoc(collection(db, 'podcasts', id, 'clips'), {
            authorId: user.uid,
            authorName: user.name || 'Membro',
            authorAvatar: user.avatarUrl || '',
            audioUrl: mediaUrl,
            videoUrl: mediaUrl,
            durationSeconds: dur,
            createdAt: new Date().toISOString(),
          });
          await updateDoc(doc(db, 'podcasts', id), {
            clipsCount: increment(1),
            participants: arrayUnion({ uid: user.uid, name: user.name || 'Membro', avatarUrl: user.avatarUrl || '' }),
          });
          fetch('/api/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              type: 'podcast_clip',
              title: episode?.title || 'Indagas Cast',
              authorName: user.name || 'Membro',
              authorEmail: user.email || '',
              linkPath: `/podcasts/${id}`,
            }),
          }).catch(() => {});
        } catch (err: any) {
          alert(err.message || 'Erro ao salvar vídeo.');
        } finally {
          setUploading(false);
        }
      };

      mr.start();
      mediaRecorderRef.current = mr;
      setRecording(true);

      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= 60) {
          mr.stop();
          setRecording(false);
        }
      }, 1000);
    } catch {
      alert('Permita o acesso à câmera e ao microfone no navegador para gravar.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  if (!episode) {
    return (
      <div className="min-h-screen bg-[#0b0d10] text-gray-300 flex items-center justify-center text-xs">
        Carregando estúdio...
      </div>
    );
  }

  const isOpen = episode.effectiveStatus === 'recording';
  const currentClip = clips[activeClipIndex];

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="editorial-sheet rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-[#242934] pb-3">
            <Link href="/podcasts" className="text-xs font-semibold text-amber-400 hover:underline">
              ← Todos os Episódios
            </Link>
            <div className="flex items-center gap-2">
              <span className="text-xs text-gray-400">{timeLeftText}</span>
              <span
                className={`text-[11px] font-bold uppercase px-2.5 py-0.5 rounded border ${
                  isOpen
                    ? 'bg-red-500/15 text-red-300 border-red-400/30'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                }`}
              >
                {isOpen ? '● No Ar para Gravação' : '✓ Fechado e Publicado'}
              </span>
            </div>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-serif font-bold text-white">{episode.title}</h1>
            {episode.description && <p className="text-xs text-gray-300 mt-1">{episode.description}</p>}
          </div>

          {/* MONITOR DE VÍDEO AO VIVO */}
          {recording && (
            <div className="relative rounded-xl overflow-hidden border-2 border-red-500 bg-black aspect-video max-h-80 mx-auto">
              <video ref={liveVideoRef} muted playsInline className="w-full h-full object-cover scale-x-[-1]" />
              <div className="absolute top-3 left-3 inline-flex items-center gap-2 px-2.5 py-1 rounded bg-red-600 text-white text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-white animate-ping" />
                GRAVANDO VÍDEO • {seconds}s / 60s (máx. 1 min)
              </div>
            </div>
          )}

          {user && isOpen && (
            <div className="pt-2 flex flex-wrap items-center gap-3">
              {!recording ? (
                <button onClick={startRecording} disabled={uploading} className="btn-editorial-primary">
                  {uploading ? 'Enviando vídeo...' : '🎥 Gravar Minha Participação (máx. 1 min)'}
                </button>
              ) : (
                <button onClick={stopRecording} className="btn-editorial-danger">
                  ⏹️ Encerrar e Enviar Vídeo ({seconds}s)
                </button>
              )}
            </div>
          )}
        </div>

        {/* REPRODUÇÃO NA ORDEM CRONOLÓGICA */}
        {clips.length > 0 && (
          <div className="editorial-sheet rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242934] pb-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Vídeos na Ordem ({activeClipIndex + 1} de {clips.length})
                </h2>
                <p className="text-xs text-gray-300 mt-0.5">
                  Participante: <strong>{currentClip?.authorName}</strong> ({currentClip?.durationSeconds}s)
                </p>
              </div>
              <button
                onClick={() => {
                  setActiveClipIndex(0);
                  setAutoPlaySequence(true);
                }}
                className="btn-editorial-primary text-xs"
              >
                ▶ Reproduzir Tudo em Ordem
              </button>
            </div>

            <div className="rounded-xl overflow-hidden border border-[#242934] bg-black aspect-video max-h-96">
              <video
                ref={sequencePlayerRef}
                controls
                playsInline
                src={currentClip?.videoUrl || currentClip?.audioUrl}
                onEnded={() => {
                  if (activeClipIndex + 1 < clips.length) {
                    setActiveClipIndex((prev) => prev + 1);
                  } else {
                    setAutoPlaySequence(false);
                  }
                }}
                className="w-full h-full object-contain"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {clips.map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setActiveClipIndex(idx);
                    setAutoPlaySequence(true);
                  }}
                  className={`p-3 rounded-lg border text-left transition ${
                    idx === activeClipIndex
                      ? 'bg-amber-500/15 border-amber-400 text-white'
                      : 'bg-[#0e1116] border-[#242934] text-gray-300 hover:border-gray-500'
                  }`}
                >
                  <div className="flex justify-between items-center text-[11px] font-bold">
                    <span className="text-amber-400">Vídeo #{idx + 1}</span>
                    <span>{c.durationSeconds}s</span>
                  </div>
                  <p className="text-xs font-semibold truncate mt-1">{c.authorName}</p>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function PodcastRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#0b0d10] text-gray-300 flex items-center justify-center text-xs">
          Carregando estúdio...
        </div>
      }
    >
      <PodcastRoomContent />
    </Suspense>
  );
}