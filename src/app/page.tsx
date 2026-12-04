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
    ref.current?.scrollBy({ left: dir * 300, behavior: 'smooth' });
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
    <div className="relative min-h-screen w-full max-w-full bg-[#07090f] text-slate-100 flex flex-col overflow-x-hidden">
      {/* IMAGEM DA CAPA OCUPANDO TODA A PÁGINA COMO FUNDO IMERSIVO */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {heroCoverUrl ? (
          <img
            src={heroCoverUrl}
            alt="Estúdio Indagas Ltda."
            className="w-full h-full object-cover object-center scale-[1.01]"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,#122240_0%,#07090f_75%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#07090f]/45 via-[#07090f]/75 to-[#07090f]/95" />
      </div>

      {/* TOPBAR DISCRETA */}
      <header className="relative z-20 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff]" />
          <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-slate-300">
            NO AR • ESTÚDIO DIGITAL
          </span>
        </div>
        <Link href="/login" className="btn-studio-primary">
          Entrar
        </Link>
      </header>

      {/* HERO FOCADO NA IMAGEM DA CAPA */}
      <section className="relative z-10 max-w-7xl w-full mx-auto px-4 sm:px-8 pt-14 pb-16 sm:pt-20 sm:pb-24 text-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/15 backdrop-blur-md text-[11px] font-medium text-[#00d4ff] mb-4">
          <span>Portal Oficial</span>
          <span className="text-white/30">•</span>
          <span className="text-violet-300">Comunidade &amp; Editorial</span>
        </div>
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
          INDAGAS <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#00d4ff] to-[#8b5cf6]">LTDA.</span>
        </h1>
        <p className="max-w-xl mx-auto mt-3 text-xs sm:text-sm text-slate-300/90 font-normal">
          Artigos, análises, episódios assíncronos do Indagas Cast e placares da semana em um só ambiente.
        </p>
      </section>

      {/* CAMADAS ESTRUTURADAS DAS ÁREAS */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-8 pb-12 space-y-6">
        {/* CAMADA 1: NOTÍCIAS & ARTIGOS */}
        <section className="studio-panel rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-5 rounded-full bg-[#00d4ff]" />
              <h2 className="text-sm sm:text-base font-bold tracking-wide uppercase text-white">Notícias &amp; Artigos</h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/publicacoes" className="btn-studio-ghost text-xs">
                Ver tudo
              </Link>
              <button onClick={() => scrollRow(postsRef, -1)} className="hidden md:flex btn-studio-ghost px-2.5">◄</button>
              <button onClick={() => scrollRow(postsRef, 1)} className="hidden md:flex btn-studio-ghost px-2.5">►</button>
            </div>
          </div>

          <div
            ref={postsRef}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {(posts.length > 0 ? posts : [
              { title: 'Bem-vindo à vitrine editorial da Indagas Ltda.', category: 'Editorial', authorName: 'Equipe Indagas', type: 'article', content: 'Clique em Entrar no topo para cadastrar-se ou acessar a área de membros.' },
            ]).map((item: any, idx: number) => {
              const authorImg = resolveAvatar(item);
              return (
                <div
                  key={item.id || idx}
                  onClick={() => setSelectedPost(item)}
                  className="snap-start shrink-0 w-[82vw] max-w-[290px] h-48 studio-card cursor-pointer rounded-xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex justify-between items-center gap-1.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#00d4ff]/10 text-[#00d4ff] border border-[#00d4ff]/25 truncate">
                        {item.type === 'news' ? 'Notícia' : 'Artigo'} • {item.category || 'Geral'}
                      </span>
                      {item.isPdfPublication && (
                        <span className="text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30 shrink-0">
                          PDF
                        </span>
                      )}
                    </div>
                    <h3 className="font-semibold text-sm text-slate-100 mt-3 line-clamp-3 leading-snug">{item.title}</h3>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-white/10">
                    <div className="flex items-center gap-2 min-w-0">
                      {authorImg ? (
                        <img
                          src={authorImg}
                          alt={item.authorName || 'Autor'}
                          className="w-7 h-7 rounded-full border border-[#00d4ff]/50 object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#8b5cf6] text-slate-950 flex items-center justify-center font-bold text-xs shrink-0">
                          {(item.authorName || 'I')[0]}
                        </div>
                      )}
                      <span className="text-xs text-slate-300 font-medium truncate">{item.authorName || 'Membro'}</span>
                    </div>
                    {item.type === 'news' && (
                      <span className="text-xs font-semibold text-amber-400 shrink-0">★ {(item.averageRating || 0).toFixed(1)}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* CAMADA 2: INDAGAS CASTS */}
        <section className="studio-panel rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-5 rounded-full bg-[#8b5cf6]" />
              <h2 className="text-sm sm:text-base font-bold tracking-wide uppercase text-white">Indagas Casts</h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/podcasts" className="btn-studio-ghost text-xs">
                Abrir Salas
              </Link>
              <button onClick={() => scrollRow(castsRef, -1)} className="hidden md:flex btn-studio-ghost px-2.5">◄</button>
              <button onClick={() => scrollRow(castsRef, 1)} className="hidden md:flex btn-studio-ghost px-2.5">►</button>
            </div>
          </div>

          <div
            ref={castsRef}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {(podcasts.length > 0 ? podcasts : [
              { title: 'Mesa Redonda Assíncrona (24h)', status: 'published', participants: ['M1', 'M2', 'M3'] },
            ]).map((pod: any, idx: number) => (
              <Link
                key={pod.id || idx}
                href={pod.id ? `/podcasts/${pod.id}` : '/podcasts'}
                className="snap-start shrink-0 w-[82vw] max-w-[290px] h-44 studio-card rounded-xl p-4 flex flex-col justify-between"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-400/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-400 animate-pulse" />
                    Episódio Publicado
                  </span>
                  <h3 className="font-semibold text-sm text-slate-100 mt-3 line-clamp-2 leading-snug">{pod.title}</h3>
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
                        className="w-8 h-8 rounded-full border-2 border-[#121829] object-cover bg-slate-800"
                      />
                    ) : (
                      <div key={n} className="w-8 h-8 rounded-full border-2 border-[#121829] bg-slate-800 text-slate-200 flex items-center justify-center text-[10px] font-bold">
                        {label[0]}
                      </div>
                    );
                  })}
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CAMADA 3: FUTEBOL DA SEMANA */}
        <section className="studio-panel rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-5 rounded-full bg-emerald-400" />
              <h2 className="text-sm sm:text-base font-bold tracking-wide uppercase text-white">Futebol da Semana</h2>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => scrollRow(gamesRef, -1)} className="hidden md:flex btn-studio-ghost px-2.5">◄</button>
              <button onClick={() => scrollRow(gamesRef, 1)} className="hidden md:flex btn-studio-ghost px-2.5">►</button>
            </div>
          </div>

          <div
            ref={gamesRef}
            className="flex gap-3.5 sm:gap-4 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {(matches.length > 0 ? matches : [
              { homeTeam: 'BRASIL', awayTeam: 'ESPANHA', score: '2 X 1', channel: 'TV Aberta / Stream' },
              { homeTeam: 'INGLATERRA', awayTeam: 'FRANÇA', score: '3 X 0', channel: 'ESPN / Disney+' },
              { homeTeam: 'FLAMENGO', awayTeam: 'PALMEIRAS', score: '0 X 0', channel: 'Premiere' },
              { homeTeam: 'REAL MADRID', awayTeam: 'BARCELONA', score: '0 X 0', channel: 'Max' },
            ]).map((m: any, idx: number) => {
              const matchTitle = `${m.homeTeam?.shortName || m.homeTeam?.name || m.homeTeam || 'TIME A'} vs ${m.awayTeam?.shortName || m.awayTeam?.name || m.awayTeam || 'TIME B'}`;
              return (
                <div
                  key={m.id || idx}
                  className="snap-start shrink-0 w-[190px] sm:w-[210px] studio-card rounded-xl p-3.5 text-center space-y-2"
                >
                  <div className="overflow-hidden whitespace-nowrap border-b border-white/10 pb-1.5">
                    <div className="animate-indagas-marquee text-[11px] font-semibold uppercase text-slate-300">
                      <span className="pr-8">{matchTitle}</span>
                      <span className="pr-8" aria-hidden="true">{matchTitle}</span>
                    </div>
                  </div>
                  <div className="text-xl sm:text-2xl font-extrabold tracking-widest text-white">
                    {m.score?.fullTime ? `${m.score.fullTime.home ?? 0} × ${m.score.fullTime.away ?? 0}` : m.score || '0 × 0'}
                  </div>
                  <div className="text-[10px] font-medium text-[#00d4ff] bg-[#00d4ff]/10 px-2 py-0.5 rounded border border-[#00d4ff]/20 truncate">
                    📺 {m.broadcastChannel || m.channel || 'Transmissão Oficial'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* RODAPÉ ELEGANTE COM LINK CLICÁVEL DA UUP SOFTWARE SOLUTIONS */}
      <footer className="relative z-10 border-t border-white/10 bg-[#07090f]/90 backdrop-blur-md px-4 sm:px-8 py-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Link href="/login" className="btn-studio-ghost">
              Área de Membros
            </Link>
            <button onClick={() => setSupportOpen(true)} className="btn-studio-ghost">
              Suporte Técnico
            </button>
          </div>

          <div className="flex flex-col items-center md:items-end gap-1.5 text-center">
            <a
              href="https://uup-software.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 rounded-lg bg-white/5 hover:bg-[#00d4ff]/15 border border-white/15 hover:border-[#00d4ff]/50 text-[11px] font-semibold tracking-wider uppercase text-slate-200 hover:text-[#00d4ff] transition"
            >
              UUP Software Solutions ↗
            </a>
            <div className="flex gap-4 text-[11px] text-slate-400">
              <Link href="/privacidade" className="hover:text-white transition">Privacidade</Link>
              <Link href="/termos" className="hover:text-white transition">Termos</Link>
              <Link href="/cookies" className="hover:text-white transition">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL DE LEITURA RÁPIDA */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-[#0e1320] border border-white/15 rounded-t-2xl sm:rounded-2xl p-4 sm:p-6 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex justify-between items-start gap-3 border-b border-white/10 pb-3 sticky top-0 bg-[#0e1320] z-10">
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded bg-[#00d4ff]/15 text-[#00d4ff]">
                  {selectedPost.type === 'news' ? 'Notícia' : 'Artigo'} • {selectedPost.category || 'Editorial'}
                </span>
                <h2 className="text-lg sm:text-2xl font-bold text-white mt-1.5 leading-tight">{selectedPost.title}</h2>
                <div className="flex items-center gap-2 mt-1.5">
                  {resolveAvatar(selectedPost) && (
                    <img
                      src={resolveAvatar(selectedPost)}
                      alt={selectedPost.authorName}
                      className="w-6 h-6 rounded-full border border-white/20 object-cover shrink-0"
                    />
                  )}
                  <p className="text-xs text-slate-400 truncate">Por {selectedPost.authorName || 'Membro Indagas'}</p>
                </div>
              </div>
              <button onClick={() => setSelectedPost(null)} className="btn-studio-danger shrink-0">
                Fechar
              </button>
            </div>

            <div className="text-sm sm:text-base text-slate-200 leading-relaxed whitespace-pre-wrap">{selectedPost.content}</div>

            {selectedPost.isPdfPublication && selectedPost.mediaUrl && (
              <div className="border border-white/15 rounded-xl overflow-hidden">
                <div className="bg-white/5 text-slate-200 px-3 py-2 text-xs font-semibold flex justify-between items-center">
                  <span>Documento PDF Anexo</span>
                  <a href={selectedPost.mediaUrl} target="_blank" rel="noreferrer" className="text-[#00d4ff] hover:underline">
                    Abrir PDF ↗
                  </a>
                </div>
                <iframe src={selectedPost.mediaUrl} className="w-full h-72 sm:h-96 bg-white" title="PDF Viewer" />
              </div>
            )}

            {selectedPost.id && selectedPost.type === 'news' && (
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-slate-300">Avaliar:</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => handleRateNews(s)} className="btn-studio-ghost px-2.5 py-1 text-xs">
                    {s} ★
                  </button>
                ))}
                <span className="text-xs text-amber-400 ml-1">Média: {(selectedPost.averageRating || 0).toFixed(1)}</span>
              </div>
            )}

            {selectedPost.id && (
              <div className="pt-3 border-t border-white/10 space-y-3 pb-4 sm:pb-0">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Comentários ({comments.length})</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {comments.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-lg border border-white/10 bg-white/5 text-xs text-slate-200">
                      <strong className="text-[#00d4ff]">{c.authorName}:</strong> {c.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Seu nome"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    className="input-studio sm:w-40"
                  />
                  <input
                    placeholder="Escreva um comentário..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="input-studio flex-1"
                  />
                  <button type="submit" className="btn-studio-primary shrink-0">
                    Enviar
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL SUPORTE TÉCNICO */}
      {supportOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-[#0e1320] border border-white/15 rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 max-w-md w-full shadow-2xl space-y-3.5">
            <h3 className="text-base font-bold text-white">Suporte Técnico — Indagas Ltda.</h3>
            <input
              type="text"
              placeholder="Seu nome completo"
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              className="input-studio"
            />
            <textarea
              placeholder="Descreva sua dúvida ou problema..."
              rows={4}
              value={supDesc}
              onChange={(e) => setSupDesc(e.target.value)}
              className="input-studio"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setSupportOpen(false)} className="btn-studio-ghost">
                Cancelar
              </button>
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
                className="btn-studio-primary"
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