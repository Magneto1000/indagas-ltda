'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { onAuthStateChanged } from 'firebase/auth';
import { addDoc, collection, doc, getDoc, increment, onSnapshot, orderBy, query, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';

function SinglePublicationContent() {
  const params = useParams();
  const id = params?.id as string;

  const [post, setPost] = useState<any>(null);
  const [user, setUser] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (u) {
        const snap = await getDoc(doc(db, 'users', u.uid));
        const profile = snap.exists() ? snap.data() : { name: u.displayName || 'Membro' };
        setUser({ uid: u.uid, ...profile });
        setCommentAuthor(profile.name || u.displayName || '');
      }
    });

    if (!id) return;
    getDoc(doc(db, 'posts', id)).then((s) => {
      if (s.exists()) setPost({ id: s.id, ...s.data() });
    });

    const unsubComments = onSnapshot(
      query(collection(db, 'posts', id, 'comments'), orderBy('createdAt', 'asc')),
      (s) => setComments(s.docs.map((d) => ({ id: d.id, ...d.data() })))
    );

    return () => {
      unsubAuth();
      unsubComments();
    };
  }, [id]);

  const handleRate = async (stars: number) => {
    if (!post?.id) return;
    const key = `rated_${post.id}`;
    if (localStorage.getItem(key)) return alert('Você já avaliou esta notícia.');
    const count = (post.ratingsCount || 0) + 1;
    const avg = ((post.averageRating || 0) * (post.ratingsCount || 0) + stars) / count;
    await updateDoc(doc(db, 'posts', post.id), { averageRating: avg, ratingsCount: count });
    localStorage.setItem(key, String(stars));
    setPost({ ...post, averageRating: avg, ratingsCount: count });
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post?.id || !commentText.trim()) return;
    await addDoc(collection(db, 'posts', post.id, 'comments'), {
      authorId: user?.uid || 'visitor',
      authorName: commentAuthor.trim() || 'Visitante',
      text: commentText.trim(),
      createdAt: new Date().toISOString(),
    });
    await updateDoc(doc(db, 'posts', post.id), { commentsCount: increment(1) });
    setCommentText('');
  };

  if (!post) {
    return (
      <div className="min-h-screen bg-[#0b0d10] text-gray-300 flex items-center justify-center text-xs">
        Carregando publicação...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0d10] text-gray-100 p-4 sm:p-8">
      <article className="max-w-3xl mx-auto editorial-sheet rounded-xl p-5 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#242934] pb-4">
          <div className="flex items-center gap-3">
            <Link href={user ? '/dashboard' : '/'} className="text-xs font-semibold text-amber-400 hover:underline">
              ← Início
            </Link>
            <span className="text-gray-600">•</span>
            <Link href="/publicacoes" className="text-xs text-gray-300 hover:underline">
              Todas as Publicações
            </Link>
          </div>
          <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
            {post.type === 'news' ? 'Notícia' : 'Artigo'} • {post.category || 'Editorial'}
          </span>
        </div>

        <header className="space-y-3">
          <h1 className="text-2xl sm:text-4xl font-serif font-bold text-white leading-tight">{post.title}</h1>
          <p className="text-xs text-gray-400">
            Publicado por <strong className="text-gray-200">{post.authorName || 'Membro Indagas'}</strong>
          </p>
        </header>

        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt={post.title}
            className="w-full max-h-96 object-cover rounded-lg border border-[#242934]"
          />
        )}

        <div className="font-serif text-sm sm:text-base text-gray-200 leading-relaxed whitespace-pre-wrap">{post.content}</div>

        {post.isPdfPublication && post.mediaUrl && (
          <div className="border border-[#242934] rounded-lg overflow-hidden">
            <div className="bg-[#181c24] px-4 py-2.5 text-xs font-semibold flex justify-between items-center">
              <span>Documento PDF Anexo</span>
              <a href={post.mediaUrl} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline">
                Abrir PDF ↗
              </a>
            </div>
            <iframe src={post.mediaUrl} className="w-full h-96 bg-white" title="PDF Viewer" />
          </div>
        )}

        {post.type === 'news' && (
          <div className="pt-4 border-t border-[#242934] flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-gray-300">Avaliar Notícia:</span>
            {[1, 2, 3, 4, 5].map((s) => (
              <button key={s} onClick={() => handleRate(s)} className="btn-editorial-secondary px-2.5 py-1 text-xs">
                {s} ★
              </button>
            ))}
            <span className="text-xs text-amber-400 ml-2">
              Média: {(post.averageRating || 0).toFixed(1)} ({post.ratingsCount || 0} votos)
            </span>
          </div>
        )}

        <section className="pt-4 border-t border-[#242934] space-y-4">
          <h2 className="text-xs font-bold uppercase tracking-wider text-gray-300">
            Comentários ({comments.length})
          </h2>
          <div className="space-y-2.5">
            {comments.map((c) => (
              <div key={c.id} className="p-3 rounded-lg border border-[#242934] bg-[#0e1116] text-xs text-gray-200">
                <strong className="text-amber-400">{c.authorName}:</strong> {c.text}
              </div>
            ))}
          </div>
          <form onSubmit={handleComment} className="flex flex-col sm:flex-row gap-2">
            <input
              placeholder="Seu nome"
              value={commentAuthor}
              onChange={(e) => setCommentAuthor(e.target.value)}
              className="input-editorial sm:w-44"
            />
            <input
              placeholder="Escreva um comentário..."
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              className="input-editorial flex-1"
            />
            <button type="submit" className="btn-editorial-primary shrink-0">
              Comentar
            </button>
          </form>
        </section>
      </article>
    </div>
  );
}

export default function SinglePublicationPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0b0d10] text-gray-300 flex items-center justify-center text-xs">Carregando publicação...</div>}>
      <SinglePublicationContent />
    </Suspense>
  );
}