'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, onSnapshot, query, where } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

async function uploadPhotoFromDevice(file: File) {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error('Cloudinary não configurado.');
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: 'POST', body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Erro no envio da foto');
  return data.secure_url as string;
}

export default function GalleryPage() {
  const [user, setUser] = useState<any>(null);
  const [photos, setPhotos] = useState<any[]>([]);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [lightbox, setLightbox] = useState<any>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        setUser(snap.exists() ? { uid: u.uid, ...snap.data() } : { uid: u.uid, name: u.displayName || 'Membro' });
      }
    });

    const unsubPhotos = onSnapshot(query(collection(db, 'posts'), where('type', '==', 'gallery')), (s) => {
      const list = s.docs.map((d) => ({ id: d.id, ...d.data() }));
      list.sort((a: any, b: any) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setPhotos(list);
    });

    return () => {
      unsubAuth();
      unsubPhotos();
    };
  }, []);

  const handleDeviceUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setUploading(true);
    try {
      const url = await uploadPhotoFromDevice(file);
      await addDoc(collection(db, 'posts'), {
        title: caption.trim() || 'Registro da Comunidade',
        type: 'gallery',
        category: 'galeria',
        content: caption.trim() || 'Foto compartilhada na Galeria Indagas.',
        coverImageUrl: url,
        status: 'published',
        isExclusive: false,
        authorId: user.uid,
        authorName: user.name || 'Membro',
        createdAt: new Date().toISOString(),
      });
      setCaption('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (err: any) {
      alert(err.message || 'Falha ao publicar foto.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="editorial-sheet rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="text-xs font-semibold text-amber-400 hover:underline">
              ← Início (Dashboard)
            </Link>
            <h1 className="text-2xl font-serif font-bold text-white mt-1">Galeria Indagas 📸</h1>
            <p className="text-xs text-gray-400">Carregue fotos diretamente do seu dispositivo para o mural da comunidade.</p>
          </div>

          {user && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Legenda da foto (opcional)..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="input-editorial sm:w-56"
              />
              <input ref={fileRef} type="file" accept="image/*" onChange={handleDeviceUpload} className="hidden" />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                className="btn-editorial-primary shrink-0"
              >
                {uploading ? 'Enviando foto...' : '📷 Selecionar Foto do Dispositivo'}
              </button>
            </div>
          )}
        </div>

        {photos.length === 0 ? (
          <div className="editorial-sheet rounded-xl p-8 text-center text-xs text-gray-400">
            Nenhuma foto publicada na galeria ainda.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {photos.map((p) => (
              <div
                key={p.id}
                onClick={() => setLightbox(p)}
                className="editorial-card rounded-xl overflow-hidden cursor-pointer group"
              >
                <div className="aspect-square overflow-hidden bg-[#0e1116]">
                  <img
                    src={p.coverImageUrl}
                    alt={p.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                  />
                </div>
                <div className="p-2.5">
                  <p className="text-xs font-semibold text-white truncate">{p.title}</p>
                  <p className="text-[10px] text-gray-400 truncate">Por {p.authorName}</p>
                </div>
              </div>
            ))}
          </div>
        )}

        {lightbox && (
          <div
            onClick={() => setLightbox(null)}
            className="fixed inset-0 bg-black/85 flex items-center justify-center p-4 z-50"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="editorial-sheet rounded-xl p-4 max-w-2xl w-full space-y-3"
            >
              <img src={lightbox.coverImageUrl} alt={lightbox.title} className="w-full max-h-[72vh] object-contain rounded-lg bg-black" />
              <div className="flex justify-between items-center gap-3">
                <div>
                  <p className="text-sm font-bold text-white">{lightbox.title}</p>
                  <p className="text-xs text-gray-400">Enviada por {lightbox.authorName}</p>
                </div>
                <button onClick={() => setLightbox(null)} className="btn-editorial-danger">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}