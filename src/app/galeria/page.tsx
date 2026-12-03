'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { addDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

export default function GaleriaPage() {
  const [items, setItems] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'photo' | 'short_video'>('photo');

  useEffect(() => {
    getDocs(query(collection(db, 'posts'), where('type', 'in', ['photo', 'short_video']))).then((s) =>
      setItems(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const u = auth.currentUser;
    if (!u) return alert('Faça login para adicionar mídias à galeria.');
    if (!title || !mediaUrl) return;
    const docRef = await addDoc(collection(db, 'posts'), {
      title,
      type: mediaType,
      category: 'cultura_pop',
      content: title,
      coverImageUrl: mediaUrl,
      mediaUrl,
      authorId: u.uid,
      authorName: u.displayName || 'Membro',
      status: 'published',
      isExclusive: false,
      createdAt: new Date().toISOString(),
    });
    setItems([{ id: docRef.id, title, type: mediaType, mediaUrl, authorName: u.displayName || 'Membro' }, ...items]);
    setTitle('');
    setMediaUrl('');
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-black p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex justify-between items-center border-b-4 border-black pb-4">
          <h1 className="text-3xl font-black uppercase">GALERIA DA COMUNIDADE</h1>
          <Link href="/dashboard" className="px-4 py-2 bg-white border-2 border-black font-black text-xs uppercase">Painel</Link>
        </div>

        <form onSubmit={handleAdd} className="bg-white border-2 border-black p-4 rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] grid grid-cols-1 md:grid-cols-4 gap-3">
          <input placeholder="Legenda da foto/vídeo" value={title} onChange={(e) => setTitle(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <input placeholder="URL da imagem ou vídeo (Cloudinary)" value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} className="p-2 border-2 border-black text-xs font-bold" />
          <select value={mediaType} onChange={(e) => setMediaType(e.target.value as any)} className="p-2 border-2 border-black text-xs font-black uppercase bg-white">
            <option value="photo">Foto</option>
            <option value="short_video">Vídeo Curto</option>
          </select>
          <button type="submit" className="bg-yellow-300 border-2 border-black font-black text-xs uppercase">Publicar na Galeria</button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {items.map((it) => (
            <div key={it.id} className="bg-white border-2 border-black rounded-xl overflow-hidden shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
              {it.type === 'short_video' ? (
                <video src={it.mediaUrl} controls className="w-full h-56 object-cover bg-black" />
              ) : (
                <img src={it.mediaUrl} alt={it.title} className="w-full h-56 object-cover" />
              )}
              <div className="p-3">
                <p className="font-black text-sm">{it.title}</p>
                <p className="text-xs font-bold text-gray-600">Por {it.authorName}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}