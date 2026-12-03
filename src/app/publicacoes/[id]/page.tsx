'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { addDoc, collection, doc, getDoc, increment, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

function PublicacaoConteudo() {
  const params = useParams();
  const id = params?.id as string;
  const [post, setPost] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [authorName, setAuthorName] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    if (!id) return;
    getDoc(doc(db, 'posts', id)).then((s) => {
      if (s.exists()) setPost({ id: s.id, ...s.data() });
    });
    return onSnapshot(query(collection(db, 'posts', id, 'comments'), orderBy('createdAt', 'asc')), (s) =>
      setComments(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );
  }, [id]);

  if (!post) {
    return (
      <div className="min-h-screen flex items-center justify-center font-black uppercase">
        Carregando publicação...
      </div>
    );
  }

  const handleRate = async (stars: number) => {
    const key = `rated_${id}`;
    if (localStorage.getItem(key)) return alert('Você já avaliou esta notícia.');
    const count = (post.ratingsCount || 0) + 1;
    const avg = ((post.averageRating || 0) * (post.ratingsCount || 0) + stars) / count;
    await updateDoc(doc(db, 'posts', id), { averageRating: avg, ratingsCount: count });
    localStorage.setItem(key, String(stars));
    setPost({ ...post, averageRating: avg, ratingsCount: count });
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    const user = auth.currentUser;
    await addDoc(collection(db, 'posts', id, 'comments'), {
      authorName: user?.displayName || authorName.trim() || 'Visitante',
      text: text.trim(),
      createdAt: new Date().toISOString(),
    });
    await updateDoc(doc(db, 'posts', id), { commentsCount: increment(1) });
    setText('');
  };

  return (
    <div className="min-h-screen bg-zinc-100 text-black p-4 md:p-8">
      <article className="max-w-3xl mx-auto bg-white border-4 border-black rounded-2xl p-6 md:p-8 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-6">
        <div className="flex justify-between items-center border-b-2 border-black pb-3">
          <span className="text-xs font-black uppercase bg-yellow-300 px-2.5 py-1 border border-black">
            {post.type === 'news' ? 'Notícia' : 'Artigo de Opinião'} • {post.category}
          </span>
          <Link href="/publicacoes" className="text-xs font-black underline uppercase">← Voltar</Link>
        </div>

        <h1 className="text-3xl md:text-4xl font-black leading-tight">{post.title}</h1>
        <p className="text-xs font-bold text-gray-600">Publicado por {post.authorName}</p>

        {post.coverImageUrl && (
          <img src={post.coverImageUrl} alt={post.title} className="w-full max-h-96 object-cover border-2 border-black rounded-xl" />
        )}

        <div className="font-serif text-lg leading-relaxed whitespace-pre-wrap">{post.content}</div>

        {post.isPdfPublication && post.mediaUrl && (
          <div className="border-2 border-black rounded-xl overflow-hidden">
            <div className="bg-black text-white px-4 py-2 text-xs font-black uppercase flex justify-between">
              <span>Leitor de PDF Integrado</span>
              <a href={post.mediaUrl} target="_blank" rel="noreferrer" className="underline text-yellow-300">Baixar / Abrir PDF</a>
            </div>
            <iframe src={post.mediaUrl} className="w-full h-[500px]" title="PDF" />
          </div>
        )}

        {post.type === 'news' && (
          <div className="pt-4 border-t-2 border-black flex flex-wrap items-center gap-2">
            <span className="text-xs font-black uppercase">Avaliação Anônima:</span>
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => handleRate(s)} className="px-3 py-1 bg-yellow-200 hover:bg-yellow-300 border-2 border-black font-black text-xs">
                {s} ★
              </button>
            ))}
            <span className="text-xs font-black ml-2">Média: {(post.averageRating || 0).toFixed(1)} ({post.ratingsCount || 0} votos)</span>
          </div>
        )}

        <div className="pt-4 border-t-2 border-black space-y-4">
          <h2 className="text-sm font-black uppercase">Comentários ({comments.length})</h2>
          <div className="space-y-2">
            {comments.map((c) => (
              <div key={c.id} className="p-3 border-2 border-black bg-zinc-50 text-xs">
                <strong>{c.authorName}:</strong> {c.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} className="flex flex-col sm:flex-row gap-2">
            {!auth.currentUser && (
              <input placeholder="Seu nome" value={authorName} onChange={(e) => setAuthorName(e.target.value)} className="p-2.5 border-2 border-black text-xs font-bold" />
            )}
            <input placeholder="Escreva seu comentário..." value={text} onChange={(e) => setText(e.target.value)} className="flex-1 p-2.5 border-2 border-black text-xs font-bold" />
            <button type="submit" className="px-5 py-2.5 bg-black text-white font-black text-xs uppercase border-2 border-black">Comentar</button>
          </form>
        </div>
      </article>
    </div>
  );
}

export default function PublicacaoDetalhePage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center font-black uppercase">Carregando...</div>}>
      <PublicacaoConteudo />
    </Suspense>
  );
}