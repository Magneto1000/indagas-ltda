'use client';

import React, { useState, useRef, useEffect } from 'react';
import { uploadPodcastClip } from '@/app/actions/podcast';

interface Clip {
  id: string;
  authorId: string;
  authorName: string;
  authorAvatar: string;
  videoUrl: string;
  durationSeconds: number;
  turnOrder: number;
}

interface RecordingStudioProps {
  podcastId: string;
  currentUser: { uid: string; name: string; avatarUrl: string };
  existingClips: Clip[];
  status: string;
  expiresAt: any;
}

export function RecordingStudio({
  podcastId,
  currentUser,
  existingClips,
  status,
  expiresAt,
}: RecordingStudioProps) {
  const [recording, setRecording] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const userClipsCount = existingClips.filter((c: Clip) => c.authorId === currentUser.uid).length;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg('');
    setRecordedBlob(null);
    setVideoFile(null);
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8,opus' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setPreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setRecording(true);
      setSecondsLeft(60);

      let timeLeft = 60;
      timerRef.current = setInterval(() => {
        timeLeft -= 1;
        setSecondsLeft(timeLeft);
        if (timeLeft <= 0) {
          stopRecording();
        }
      }, 1000);
    } catch (err: any) {
      setErrorMsg('Erro ao acessar câmera/microfone: ' + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
      if (timerRef.current) clearInterval(timerRef.current);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        setErrorMsg('O arquivo de vídeo deve ter no máximo 50MB.');
        return;
      }
      setVideoFile(file);
      setRecordedBlob(null);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUploadAndSubmit = async () => {
    setErrorMsg('');
    setUploading(true);

    try {
      const targetBlob = recordedBlob || videoFile;
      if (!targetBlob) {
        throw new Error('Nenhum vídeo gravado ou selecionado.');
      }

      const formData = new FormData();
      formData.append('file', targetBlob);
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'indagas_preset');

      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'demo';
      const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/video/upload`, {
        method: 'POST',
        body: formData,
      });

      const data = await res.json();
      if (!data.secure_url) {
        throw new Error('Falha no upload do vídeo para o Cloudinary.');
      }

      const duration = data.duration || 30;

      const result = await uploadPodcastClip({
        podcastId,
        uid: currentUser.uid,
        authorName: currentUser.name,
        authorAvatar: currentUser.avatarUrl,
        videoUrl: data.secure_url,
        durationSeconds: Math.round(duration),
      });

      if (!result.success) {
        throw new Error((result as any).error || 'Erro desconhecido');
      }

      setSuccessMsg('Clipe enviado com sucesso! Atualizando página...');
      setTimeout(() => {
        window.location.reload();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erro ao enviar clipe.');
      setUploading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 my-6">
      <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]">
        <h3 className="text-xl font-extrabold text-black mb-2">Estúdio de Gravação (Máx 60s)</h3>
        <p className="text-xs font-extrabold text-gray-700 uppercase mb-4">
          Seus clipes enviados: {userClipsCount} / 3
        </p>

        {errorMsg && (
          <div className="p-3 mb-4 bg-red-100 border-2 border-black rounded-xl text-xs font-extrabold text-red-900">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 mb-4 bg-green-100 border-2 border-black rounded-xl text-xs font-extrabold text-green-900">
            {successMsg}
          </div>
        )}

        {userClipsCount >= 3 ? (
          <div className="p-4 bg-blue-50 border-2 border-black rounded-xl text-xs font-extrabold text-blue-900 text-center">
            Você já atingiu o limite de 3 clipes neste episódio. Assista às réplicas na playlist ao lado!
          </div>
        ) : (
          <>
            <div className="relative w-full h-64 bg-black border-2 border-black rounded-xl overflow-hidden mb-4 flex items-center justify-center">
              {recording ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white">
                  <div className="w-4 h-4 rounded-full bg-red-500 animate-ping mb-2" />
                  <span className="text-lg font-extrabold">GRAVANDO... {secondsLeft}s</span>
                  <div className="w-3/4 bg-white/20 h-2 rounded-full mt-4 overflow-hidden">
                    <div
                      className="bg-red-500 h-full transition-all duration-1000"
                      style={{ width: `${(secondsLeft / 60) * 100}%` }}
                    />
                  </div>
                </div>
              ) : previewUrl ? (
                <video src={previewUrl} controls className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs font-extrabold text-white uppercase px-4 text-center">
                  Clique em &quot;Gravar com Câmera&quot; ou envie um arquivo curto.
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-3 mb-4">
              {!recording ? (
                <button
                  onClick={startRecording}
                  className="px-4 py-2 bg-red-500 text-white font-extrabold text-xs rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition"
                >
                  🔴 Gravar com Câmera
                </button>
              ) : (
                <button
                  onClick={stopRecording}
                  className="px-4 py-2 bg-black text-white font-extrabold text-xs rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition"
                >
                  ⏹️ Parar Gravação
                </button>
              )}

              <label className="px-4 py-2 bg-yellow-300 text-black font-extrabold text-xs rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition cursor-pointer inline-flex items-center">
                📁 Enviar Arquivo (&lt;=60s)
                <input type="file" accept="video/*" onChange={handleFileChange} className="hidden" />
              </label>
            </div>

            {(recordedBlob || videoFile) && (
              <button
                onClick={handleUploadAndSubmit}
                disabled={uploading}
                className="w-full py-3 bg-black text-white font-extrabold text-xs uppercase rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:translate-y-1 transition disabled:opacity-50"
              >
                {uploading ? 'Enviando Clipe...' : '🚀 Enviar Clipe para a Sala'}
              </button>
            )}
          </>
        )}
      </div>

      <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col">
        <h3 className="text-xl font-extrabold text-black mb-2">Playlist de Clipes ({existingClips.length}/18)</h3>
        <p className="text-xs font-extrabold text-gray-700 uppercase mb-4">
          Assista aos clipes enviados na ordem:
        </p>

        <div className="flex-1 overflow-y-auto max-h-[400px] space-y-3 pr-2">
          {existingClips.length === 0 ? (
            <div className="text-xs font-extrabold text-gray-500 text-center py-10 uppercase">
              Nenhum clipe enviado ainda.
            </div>
          ) : (
            existingClips.map((clip) => (
              <div
                key={clip.id}
                className="p-3 bg-blue-50 border-2 border-black rounded-xl flex items-center justify-between gap-3 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="flex items-center gap-3">
                  <img
                    src={clip.authorAvatar || 'https://via.placeholder.com/40'}
                    alt={clip.authorName}
                    className="w-10 h-10 rounded-full border-2 border-black object-cover bg-white"
                  />
                  <div>
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-yellow-300 border border-black rounded">
                      Turno #{clip.turnOrder}
                    </span>
                    <h4 className="text-xs font-extrabold text-black mt-1">{clip.authorName}</h4>
                  </div>
                </div>

                <video src={clip.videoUrl} controls className="w-24 h-16 object-cover border-2 border-black rounded-lg" />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

