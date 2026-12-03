'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { addDoc, collection, doc, getDoc, getDocs, increment, onSnapshot, orderBy, query, updateDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/client';
import { sendSupportTicket } from '@/app/actions/system';
import CookieBanner from '@/components/CookieBanner';

export default function VisitorHomePage() {
  const [heroCoverUrl, setHeroCoverUrl] = useState('');
  const [posts, setPosts] = useState<any[]>([]);
  const [podcasts, setPodcasts] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [avatarsByUid, setAvatarsByUid] = useState<Record<string, string>>({});
  const [selectedPost, setSelectedPost] = useState<any | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentText, setCommentText] = useState('');
  const [supportOpen, setSupportOpen] = useState(false);
  const [supName, setSupName] = useState('');
  const [supDesc, setSupDesc] = useState('');
  const [sendingSupport, setSendingSupport] = useState(false);

  const postsRef = useRef<HTMLDivElement>(null);
  const castsRef = useRef<HTMLDivElement>(null);
  const gamesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getDoc(doc(db, 'settings', 'general'))
      .then((s) => {
        if (s.exists() && s.data().heroCoverUrl) setHeroCoverUrl(s.data().heroCoverUrl);
      })
      .catch(() => {});

    getDocs(collection(db, 'users'))
      .then((s) => {
        const map: Record<string, string> = {};
        s.docs.forEach((d) => {
          const data = d.data();
          if (data.avatarUrl) map[d.id] = data.avatarUrl;
        });
        setAvatarsByUid(map);
      })
      .catch(() => {});

    getDocs(query(collection(db, 'posts'), where('status', '==', 'published'), where('isExclusive', '==', false)))
      .then((s) => setPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => {});

    getDocs(query(collection(db, 'podcasts'), where('status', '==', 'published')))
      .then((s) => setPodcasts(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => {});

    fetch('/api/football')
      .then((r) => r.json())
      .then((d) => setMatches(d.matches || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedPost?.id) {
      setComments([]);
      return;
    }
    const q = query(collection(db, 'posts', selectedPost.id, 'comments'), orderBy('createdAt', 'asc'));
    return onSnapshot(q, (s) => setComments(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
  }, [selectedPost]);

  const scrollRow = (ref: React.RefObject<HTMLDivElement | null>, dir: -1 | 1) => {
    ref.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const handleRateNews = async (stars: number) => {
    if (!selectedPost?.id) return;
    const key = `rated_${selectedPost.id}`;
    if (localStorage.getItem(key)) return alert('Você já avaliou esta notícia neste navegador.');
    const count = (selectedPost.ratingsCount || 0) + 1;
    const avg = ((selectedPost.averageRating || 0) * (selectedPost.ratingsCount || 0) + stars) / count;
    await updateDoc(doc(db, 'posts', selectedPost.id), { averageRating: avg, ratingsCount: count });
    localStorage.setItem(key, String(stars));
    setSelectedPost({ ...selectedPost, averageRating: avg, ratingsCount: count });
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost?.id || !commentText.trim()) return;
    await addDoc(collection(db, 'posts', selectedPost.id, 'comments'), {
      authorName: commentAuthor.trim() || 'Visitante',
      text: commentText.trim(),
      createdAt: new Date().toISOString(),
    });
    await updateDoc(doc(db, 'posts', selectedPost.id), { commentsCount: increment(1) });
    setCommentText('');
  };

  const resolveAvatar = (item: any) => item?.authorAvatar || (item?.authorId ? avatarsByUid[item.authorId] : '');

  return (
    <div className="min-h-screen bg-white text-black flex flex-col overflow-x-hidden">
      <style>{`
        @keyframes indagas-marquee {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-indagas-marquee {
          display: inline-flex;
          width: max-content;
          animation: indagas-marquee 9s linear infinite;
        }
        .animate-indagas-marquee:hover {
          animation-play-state: paused;
        }
      `}</style>

      {/* HERO: FOTO GRANDE DA CAPA + BOTÃO ENTRAR NO CANTO SUPERIOR DIREITO */}
      <section className="relative w-full h-72 md:h-96 bg-zinc-200 border-b-4 border-black flex items-center justify-center overflow-hidden">
        {heroCoverUrl ? (
          <>
            <img
              src={heroCoverUrl}
              alt="Capa Indagas Ltda."
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-black/35" />
          </>
        ) : (
          <div
            className="absolute inset-0 opacity-20"
            style={{ backgroundImage: 'radial-gradient(#000 1.5px, transparent 1.5px)', backgroundSize: '18px 18px' }}
          />
        )}

        <div className="relative z-10 text-center px-4">
          <h1
            className={`text-4xl md:text-6xl font-black tracking-tight uppercase ${
              heroCoverUrl ? 'text-white drop-shadow-[4px_4px_0px_rgba(0,0,0,1)]' : 'text-black'
            }`}
          >
            INDAGAS LTDA.
          </h1>
          <p className="text-xs md:text-sm font-extrabold uppercase mt-2 bg-yellow-300 text-black inline-block px-3 py-1 border-2 border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            Portal Oficial
          </p>
        </div>

        <Link
          href="/login"
          className="absolute top-5 right-6 z-20 px-6 py-2.5 bg-white hover:bg-yellow-300 text-black font-black uppercase text-sm border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] transition"
        >
          ENTRAR
        </Link>
      </section>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-8 space-y-10">
        {/* SEÇÃO 1: NOTÍCIAS & ARTIGOS */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black uppercase tracking-wide">NOTÍCIAS &amp; ARTIGOS</h2>
            <div className="flex items-center gap-2">
              <Link href="/publicacoes" className="text-xs font-extrabold underline mr-2">Ver tudo</Link>
              <button onClick={() => scrollRow(postsRef, -1)} className="w-8 h-8 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">◄</button>
              <button onClick={() => scrollRow(postsRef, 1)} className="w-8 h-8 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">►</button>
            </div>
          </div>

          <div ref={postsRef} className="flex gap-4 overflow-x-auto pb-3 scroll-smooth">
            {(posts.length > 0 ? posts : [
              { title: 'Bem-vindo à vitrine editorial da Indagas Ltda.', category: 'Editorial', authorName: 'Equipe Indagas', type: 'article', content: 'Clique em ENTRAR no topo para cadastrar-se ou acessar a área de membros.' },
            ]).map((item: any, idx: number) => {
              const authorImg = resolveAvatar(item);
              return (
                <div
                  key={item.id || idx}
                  onClick={() => setSelectedPost(item)}
                  className="min-w-[270px] md:min-w-[290px] h-52 bg-white hover:bg-yellow-50 cursor-pointer border-2 border-black rounded-xl p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-center gap-1">
                      <span className="text-[10px] font-black uppercase bg-gray-100 px-2 py-0.5 border border-black">
                        {item.type === 'news' ? 'Notícia' : 'Artigo'} • {item.category || 'Geral'}
                      </span>
                      {item.isPdfPublication && (
                        <span className="text-[10px] font-black uppercase bg-red-200 px-1.5 py-0.5 border border-black">PDF</span>
                      )}
                    </div>
                    <h3 className="font-extrabold text-sm mt-2 line-clamp-3">{item.title}</h3>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-black/20">
                    <div className="flex items-center gap-2 min-w-0">
                      {authorImg ? (
                        <img
                          src={authorImg}
                          alt={item.authorName || 'Autor'}
                          className="w-8 h-8 rounded-full border-2 border-black object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full border-2 border-black bg-yellow-300 flex items-center justify-center font-black text-xs shrink-0">
                          {(item.authorName || 'I')[0]}
                        </div>
                      )}
                      <span className="text-xs font-bold truncate">{item.authorName || 'Membro'}</span>
                    </div>
                    {item.type === 'news' && <span className="text-xs font-black">★ {(item.averageRating || 0).toFixed(1)}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* SEÇÃO 2: INDAGAS CASTS */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black uppercase tracking-wide">INDAGAS CASTS</h2>
            <div className="flex items-center gap-2">
              <Link href="/podcasts" className="text-xs font-extrabold underline mr-2">Abrir Salas</Link>
              <button onClick={() => scrollRow(castsRef, -1)} className="w-8 h-8 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">◄</button>
              <button onClick={() => scrollRow(castsRef, 1)} className="w-8 h-8 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">►</button>
            </div>
          </div>

          <div ref={castsRef} className="flex gap-4 overflow-x-auto pb-3 scroll-smooth">
            {(podcasts.length > 0 ? podcasts : [
              { title: 'Mesa Redonda Assíncrona (24h)', status: 'published', participants: ['M1', 'M2', 'M3'] },
            ]).map((pod: any, idx: number) => (
              <Link
                key={pod.id || idx}
                href={pod.id ? `/podcasts/${pod.id}` : '/podcasts'}
                className="min-w-[270px] md:min-w-[290px] h-48 bg-zinc-50 hover:bg-green-50 border-2 border-black rounded-xl p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between"
              >
                <div>
                  <span className="text-[10px] font-black uppercase bg-green-300 px-2 py-0.5 border border-black">EPISÓDIO PUBLICADO</span>
                  <h3 className="font-extrabold text-sm mt-2 line-clamp-2">{pod.title}</h3>
                </div>
                <div className="flex -space-x-2">
                  {(pod.participants || ['A', 'B', 'C']).slice(0, 6).map((p: any, n: number) => {
                    const pAvatar = p?.avatarUrl || (p?.uid ? avatarsByUid[p.uid] : typeof p === 'string' ? avatarsByUid[p] : '');
                    const label = p?.name || (typeof p === 'string' ? p : `P${n + 1}`);
                    return pAvatar ? (
                      <img
                        key={n}
                        src={pAvatar}
                        alt={label}
                        className="w-8 h-8 rounded-full border-2 border-black object-cover bg-white"
                      />
                    ) : (
                      <div key={n} className="w-8 h-8 rounded-full border-2 border-black bg-white flex items-center justify-center text-[10px] font-black">
                        {label[0]}
                      </div>
                    );
                  })}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* SEÇÃO 3: FUTEBOL DA SEMANA (PLACARES) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black uppercase tracking-wide">FUTEBOL DA SEMANA</h2>
            <div className="flex items-center gap-2">
              <button onClick={() => scrollRow(gamesRef, -1)} className="w-8 h-8 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">◄</button>
              <button onClick={() => scrollRow(gamesRef, 1)} className="w-8 h-8 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">►</button>
            </div>
          </div>

          <div ref={gamesRef} className="flex gap-4 overflow-x-auto pb-3 scroll-smooth">
            {(matches.length > 0 ? matches : [
              { homeTeam: 'BRASIL', awayTeam: 'ESPANHA', score: '2 X 1', channel: 'TV Aberta / Stream' },
              { homeTeam: 'INGLATERRA', awayTeam: 'FRANÇA', score: '3 X 0', channel: 'ESPN / Disney+' },
              { homeTeam: 'FLAMENGO', awayTeam: 'PALMEIRAS', score: '0 X 0', channel: 'Premiere' },
              { homeTeam: 'REAL MADRID', awayTeam: 'BARCELONA', score: '0 X 0', channel: 'Max' },
            ]).map((m: any, idx: number) => {
              const matchTitle = `${m.homeTeam?.shortName || m.homeTeam?.name || m.homeTeam || 'TIME A'} vs ${m.awayTeam?.shortName || m.awayTeam?.name || m.awayTeam || 'TIME B'}`;
              return (
                <div key={m.id || idx} className="min-w-[210px] max-w-[210px] bg-white border-2 border-black rounded-xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-center space-y-2">
                  <div className="overflow-hidden whitespace-nowrap border-b border-black pb-1">
                    <div className="animate-indagas-marquee text-[11px] font-black uppercase">
                      <span className="pr-8">{matchTitle}</span>
                      <span className="pr-8" aria-hidden="true">{matchTitle}</span>
                    </div>
                  </div>
                  <div className="text-2xl font-black tracking-widest">
                    {m.score?.fullTime ? `${m.score.fullTime.home ?? 0} X ${m.score.fullTime.away ?? 0}` : m.score || '0 X 0'}
                  </div>
                  <div className="text-[10px] font-bold bg-gray-100 px-2 py-0.5 border border-black truncate">
                    📺 {m.broadcastChannel || m.channel || 'Transmissão Oficial'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* RODAPÉ FIEL AO WIREFRAME: MEMBROS | SUPORTE TÉCNICO | UUP SOFTWARE DE SOLUÇÕES */}
      <footer className="border-t-4 border-black bg-zinc-100 px-6 py-5 mt-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <Link href="/login" className="px-4 py-2 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            MEMBROS
          </Link>

          <button onClick={() => setSupportOpen(true)} className="px-4 py-2 bg-yellow-300 hover:bg-yellow-400 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]">
            SUPORTE TÉCNICO
          </button>

          <div className="flex flex-col items-center md:items-end gap-1">
            <span className="px-3 py-1 bg-white border-2 border-black font-black text-xs uppercase">UUP SOFTWARE DE SOLUÇÕES</span>
            <div className="flex gap-3 text-[10px] font-bold uppercase underline">
              <Link href="/privacidade">Privacidade</Link>
              <Link href="/termos">Termos</Link>
              <Link href="/cookies">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL DE LEITURA RÁPIDA + PDF + ESTRELAS + COMENTÁRIOS */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white border-4 border-black rounded-2xl p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-4">
            <div className="flex justify-between items-start gap-4 border-b-2 border-black pb-3">
              <div>
                <span className="text-[10px] font-black uppercase bg-yellow-300 px-2 py-0.5 border border-black">
                  {selectedPost.type === 'news' ? 'Notícia' : 'Artigo'} • {selectedPost.category || 'Editorial'}
                </span>
                <h2 className="text-2xl font-black mt-1">{selectedPost.title}</h2>
                <div className="flex items-center gap-2 mt-1">
                  {resolveAvatar(selectedPost) && (
                    <img
                      src={resolveAvatar(selectedPost)}
                      alt={selectedPost.authorName}
                      className="w-6 h-6 rounded-full border border-black object-cover"
                    />
                  )}
                  <p className="text-xs font-bold text-gray-600">Por {selectedPost.authorName || 'Membro Indagas'}</p>
                </div>
              </div>
              <button onClick={() => setSelectedPost(null)} className="px-3 py-1 bg-red-600 text-white font-black text-xs border-2 border-black rounded-lg">
                FECHAR
              </button>
            </div>

            <div className="font-serif text-base leading-relaxed whitespace-pre-wrap">{selectedPost.content}</div>

            {selectedPost.isPdfPublication && selectedPost.mediaUrl && (
              <div className="border-2 border-black rounded-xl overflow-hidden">
                <div className="bg-zinc-900 text-white px-4 py-2 text-xs font-black uppercase flex justify-between">
                  <span>Documento PDF Anexo</span>
                  <a href={selectedPost.mediaUrl} target="_blank" rel="noreferrer" className="underline text-yellow-300">Abrir em nova guia</a>
                </div>
                <iframe src={selectedPost.mediaUrl} className="w-full h-96" title="PDF Viewer" />
              </div>
            )}

            {selectedPost.id && selectedPost.type === 'news' && (
              <div className="pt-2 border-t-2 border-black flex items-center gap-2">
                <span className="text-xs font-black uppercase">Avaliar Notícia:</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => handleRateNews(s)} className="px-2 py-1 bg-yellow-200 hover:bg-yellow-300 border border-black font-black text-xs">
                    {s} ★
                  </button>
                ))}
                <span className="text-xs font-bold ml-2">Média: {(selectedPost.averageRating || 0).toFixed(1)}</span>
              </div>
            )}

            {selectedPost.id && (
              <div className="pt-3 border-t-2 border-black space-y-3">
                <h3 className="text-xs font-black uppercase">Comentários ({comments.length})</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {comments.map((c) => (
                    <div key={c.id} className="p-2 border border-black bg-gray-50 text-xs">
                      <strong>{c.authorName}:</strong> {c.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input placeholder="Seu nome" value={commentAuthor} onChange={(e) => setCommentAuthor(e.target.value)} className="w-36 p-2 border-2 border-black text-xs font-bold" />
                  <input placeholder="Escreva um comentário..." value={commentText} onChange={(e) => setCommentText(e.target.value)} className="flex-1 p-2 border-2 border-black text-xs font-bold" />
                  <button type="submit" className="px-4 py-2 bg-black text-white font-black text-xs uppercase border-2 border-black">Enviar</button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL SUPORTE TÉCNICO */}
      {supportOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50">
          <div className="bg-white border-4 border-black rounded-2xl p-6 max-w-md w-full shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] space-y-4">
            <h3 className="text-lg font-black uppercase">Suporte Técnico — Indagas Ltda.</h3>
            <input type="text" placeholder="Seu nome completo" value={supName} onChange={(e) => setSupName(e.target.value)} className="w-full p-2.5 border-2 border-black rounded-xl text-sm" />
            <textarea placeholder="Descreva sua dúvida ou problema..." rows={4} value={supDesc} onChange={(e) => setSupDesc(e.target.value)} className="w-full p-2.5 border-2 border-black rounded-xl text-sm" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setSupportOpen(false)} className="px-4 py-2 border-2 border-black font-extrabold text-xs uppercase rounded-xl">Cancelar</button>
              <button
                disabled={sendingSupport}
                onClick={async () => {
                  if (!supName.trim() || !supDesc.trim()) return alert('Preencha nome e descrição.');
                  setSendingSupport(true);
                  await sendSupportTicket({ fullName: supName, description: supDesc });
                  setSupName('');
                  setSupDesc('');
                  setSendingSupport(false);
                  setSupportOpen(false);
                  alert('Mensagem enviada ao suporte!');
                }}
                className="px-4 py-2 bg-black text-white border-2 border-black font-extrabold text-xs uppercase rounded-xl"
              >
                {sendingSupport ? 'Enviando...' : 'Enviar'}
              </button>
            </div>
          </div>
        </div>
      )}
      <CookieBanner />
    </div>
  );
}