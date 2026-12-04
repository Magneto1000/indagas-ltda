'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, arrayUnion, collection, doc, getDoc, increment, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

async function uploadAudioToCloudinary(blob: Blob) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Cloudinary não configurado.');
  const fd = new FormData();
  fd.append('file', blob, `clip_${Date.now()}.webm`);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/video/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Erro ao enviar áudio');
  return data.secure_url as string;
}

export default function PodcastRoomPage() {
  const params = useParams();
  const id = params?.id as string;

  const [user, setUser] = useState<any>(null);
  const [episode, setEpisode] = useState<any>(null);
  const [clips, setClips] = useState<any[]>([]);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [uploading, setUploading] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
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
      if (s.exists()) setEpisode({ id: s.id, ...s.data() });
    });
    const unsubClips = onSnapshot(
      query(collection(db, 'podcasts', id, 'clips'), orderBy('createdAt', 'asc')),
      (s) => setClips(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubAuth();
      unsubEp();
      unsubClips();
    };
  }, [id]);

  const startRecording = async () => {
    if (!user) return alert('Faça login para gravar.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      secondsRef.current = 0;
      setSeconds(0);

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mr.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (timerRef.current) clearInterval(timerRef.current);
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const dur = Math.min(60, Math.max(1, secondsRef.current));
        setUploading(true);
        try {
          const audioUrl = await uploadAudioToCloudinary(blob);
          await addDoc(collection(db, 'podcasts', id, 'clips'), {
            authorId: user.uid,
            authorName: user.name || 'Membro',
            authorAvatar: user.avatarUrl || '',
            audioUrl,
            durationSeconds: dur,
            createdAt: new Date().toISOString(),
          });
          await updateDoc(doc(db, 'podcasts', id), {
            clipsCount: increment(1),
            participants: arrayUnion({ uid: user.uid, name: user.name || 'Membro', avatarUrl: user.avatarUrl || '' }),
          });
        } catch (err: any) {
          alert(err.message || 'Erro ao salvar clipe.');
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
      alert('Permita o acesso ao microfone no navegador para gravar.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const handlePublishEpisode = async () => {
    if (clips.length === 0) return alert('Grave pelo menos um clipe de áudio antes de publicar.');
    await updateDoc(doc(db, 'podcasts', id), { status: 'published', publishedAt: new Date().toISOString() });
    alert('Episódio publicado na vitrine do portal!');
  };

  if (!episode) {
    return <div className="min-h-screen bg-[#07090f] text-slate-300 flex items-center justify-center text-xs">Carregando sala...</div>;
  }

  return (
    <div className="min-h-screen bg-[#07090f] text-slate-100 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <Link href="/podcasts" className="text-xs text-[#00d4ff] hover:underline">← Todos os Episódios</Link>
            <span className="text-[11px] font-semibold uppercase px-2.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30">
              {episode.status === 'published' ? 'Publicado' : 'Estúdio Aberto'}
            </span>
          </div>

          <h1 className="text-xl sm:text-2xl font-bold text-white">{episode.title}</h1>
          {episode.description && <p className="text-xs text-slate-300">{episode.description}</p>}

          {user && (
            <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-3">
              {!recording ? (
                <button onClick={startRecording} disabled={uploading} className="btn-studio-primary">
                  {uploading ? 'Enviando áudio...' : '🎙️ Gravar Clipe (até 60s)'}
                </button>
              ) : (
                <button onClick={stopRecording} className="btn-studio-danger">
                  ⏹️ Parar e Enviar ({seconds}s / 60s)
                </button>
              )}

              {episode.status !== 'published' && (
                <button onClick={handlePublishEpisode} className="btn-studio-ghost">
                  🚀 Publicar Episódio
                </button>
              )}
            </div>
          )}
        </div>

        <div className="studio-panel rounded-2xl p-5 space-y-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300">
            Clipes Gravados ({clips.length})
          </h2>
          {clips.length === 0 ? (
            <p className="text-xs text-slate-500">Nenhuma fala gravada ainda. Clique em Gravar Clipe acima.</p>
          ) : (
            clips.map((c, idx) => (
              <div key={c.id} className="p-3 rounded-xl border border-white/10 bg-white/5 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold text-[#00d4ff]">#{idx + 1} • {c.authorName}</span>
                  <span className="text-slate-400">{c.durationSeconds}s</span>
                </div>
                <audio controls src={c.audioUrl} className="w-full h-9" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}