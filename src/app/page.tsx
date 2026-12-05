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

    // Busca episódios publicados OU episódios cujo prazo de 24h já expirou (auto-publicados)
    getDocs(collection(db, 'podcasts'))
      .then((s) => {
        const now = Date.now();
        const ready = s.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((ep: any) => {
            const expired = ep.expiresAt && new Date(ep.expiresAt).getTime() <= now;
            return (ep.status === 'published' || expired) && (ep.clipsCount || 0) > 0;
          });
        setPodcasts(ready);
      })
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
    <div className="relative min-h-screen w-full max-w-full bg-[#0b0d10] text-gray-100 flex flex-col overflow-x-hidden">
      {/* CAPA FULLSCREEN TRANSLÚCIDA AO FUNDO */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        {heroCoverUrl ? (
          <img
            src={heroCoverUrl}
            alt="Capa Estúdio Indagas Ltda."
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full bg-[radial-gradient(circle_at_top,#1b2436_0%,#0b0d10_85%)]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0b0d10]/45 via-[#0b0d10]/70 to-[#0b0d10]/92" />
      </div>

      {/* BARRA SUPERIOR DISCRETA */}
      <header className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-5 flex items-center justify-between">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#12151b]/70 border border-white/15 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-[11px] font-semibold uppercase tracking-widest text-gray-200">
            Portal Oficial
          </span>
        </div>
        <Link href="/login" className="btn-editorial-primary">
          Entrar
        </Link>
      </header>

      {/* HERO FOCADO NA IMAGEM COM TÍTULO TODO BRANCO */}
      <section className="relative z-10 max-w-6xl w-full mx-auto px-4 sm:px-8 pt-14 pb-14 sm:pt-20 sm:pb-20 text-center">
        <h1 className="text-4xl sm:text-6xl md:text-7xl font-serif font-bold tracking-tight text-white drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
          INDAGAS LTDA.
        </h1>
        <p className="text-xs sm:text-sm text-gray-200/90 max-w-xl mx-auto mt-3 drop-shadow">
         {/* Um slogan legal para ser adiconado no futuro*/}
        </p>
      </section>

      {/* CAMADAS DE BOLO TRANSLÚCIDAS E DISCRETAS */}
      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-8 pb-12 space-y-6">
        {/* CAMADA 1: NOTÍCIAS & ARTIGOS */}
        <section className="bg-[#12151b]/72 backdrop-blur-md border border-white/12 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">
              Notícias &amp; Artigos
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/publicacoes" className="btn-editorial-secondary text-xs">
                Ver tudo
              </Link>
              <button onClick={() => scrollRow(postsRef, -1)} className="hidden md:flex btn-editorial-secondary px-2.5">◄</button>
              <button onClick={() => scrollRow(postsRef, 1)} className="hidden md:flex btn-editorial-secondary px-2.5">►</button>
            </div>
          </div>

          <div
            ref={postsRef}
            className="flex gap-4 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {(posts.length > 0 ? posts : [
              { title: 'Bem-vindo à vitrine editorial da Indagas Ltda.', category: 'Editorial', authorName: 'Equipe Indagas', type: 'article', content: 'Clique em Entrar no topo para acessar a redação.' },
            ]).map((item: any, idx: number) => {
              const authorImg = resolveAvatar(item);
              return (
                <div
                  key={item.id || idx}
                  onClick={() => setSelectedPost(item)}
                  className="snap-start shrink-0 w-[82vw] max-w-[295px] h-52 bg-[#161a22]/85 hover:bg-[#1b202b] border border-white/10 hover:border-amber-400/60 cursor-pointer rounded-xl p-4 flex flex-col justify-between transition"
                >
                  <div>
                    <div className="flex justify-between items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/25 truncate">
                        {item.type === 'news' ? 'Notícia' : 'Artigo'} • {item.category || 'Geral'}
                      </span>
                      {item.isPdfPublication && (
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30 shrink-0">
                          PDF
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif font-bold text-base text-white mt-3 line-clamp-3 leading-snug">{item.title}</h3>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-white/10">
                    <div className="flex items-center gap-2 min-w-0">
                      {authorImg ? (
                        <img
                          src={authorImg}
                          alt={item.authorName || 'Autor'}
                          className="w-7 h-7 rounded-full border border-amber-400/50 object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-amber-500 text-black flex items-center justify-center font-bold text-xs shrink-0">
                          {(item.authorName || 'I')[0]}
                        </div>
                      )}
                      <span className="text-xs text-gray-300 font-medium truncate">{item.authorName || 'Membro'}</span>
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
        <section className="bg-[#12151b]/72 backdrop-blur-md border border-white/12 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">
              Indagas Casts
            </h2>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/podcasts" className="btn-editorial-secondary text-xs">
                Abrir Estúdio
              </Link>
              <button onClick={() => scrollRow(castsRef, -1)} className="hidden md:flex btn-editorial-secondary px-2.5">◄</button>
              <button onClick={() => scrollRow(castsRef, 1)} className="hidden md:flex btn-editorial-secondary px-2.5">►</button>
            </div>
          </div>

          <div
            ref={castsRef}
            className="flex gap-4 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {(podcasts.length > 0 ? podcasts : [
              { title: 'Mesa Redonda Assíncrona (24h)', status: 'published', participants: ['M1', 'M2', 'M3'] },
            ]).map((pod: any, idx: number) => (
              <Link
                key={pod.id || idx}
                href={pod.id ? `/podcasts/${pod.id}` : '/podcasts'}
                className="snap-start shrink-0 w-[82vw] max-w-[295px] h-44 bg-[#161a22]/85 hover:bg-[#1b202b] border border-white/10 hover:border-amber-400/60 rounded-xl p-4 flex flex-col justify-between transition"
              >
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                    🎙️ Episódio Publicado
                  </span>
                  <h3 className="font-serif font-bold text-base text-white mt-3 line-clamp-2 leading-snug">{pod.title}</h3>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-white/10">
                  <div className="flex -space-x-2">
                    {(pod.participants || ['A', 'B', 'C']).slice(0, 6).map((p: any, n: number) => {
                      const pAvatar = p?.avatarUrl || (p?.uid ? avatarsByUid[p.uid] : typeof p === 'string' ? avatarsByUid[p] : '');
                      const label = p?.name || (typeof p === 'string' ? p : `P${n + 1}`);
                      return pAvatar ? (
                        <img
                          key={n}
                          src={pAvatar}
                          alt={label}
                          className="w-7 h-7 rounded-full border-2 border-[#161a22] object-cover bg-gray-800"
                        />
                      ) : (
                        <div key={n} className="w-7 h-7 rounded-full border-2 border-[#161a22] bg-gray-800 text-gray-200 flex items-center justify-center text-[10px] font-bold">
                          {label[0]}
                        </div>
                      );
                    })}
                  </div>
                  <span className="text-[11px] font-semibold text-amber-400">Assistir →</span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* CAMADA 3: FUTEBOL DA SEMANA */}
        <section className="bg-[#12151b]/72 backdrop-blur-md border border-white/12 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
            <div>
              <h2 className="text-sm sm:text-base font-bold uppercase tracking-wider text-white">
                Futebol da Semana
              </h2>
              <p className="text-[11px] text-gray-300">
                Resultados recentes e próximos jogos em até 7 dias ({matches.length} partidas)
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => scrollRow(gamesRef, -1)} className="btn-editorial-secondary px-2.5">◄</button>
              <button onClick={() => scrollRow(gamesRef, 1)} className="btn-editorial-secondary px-2.5">►</button>
            </div>
          </div>

          <div
            ref={gamesRef}
            className="flex gap-3.5 overflow-x-auto pb-1 snap-x snap-mandatory scroll-smooth no-scrollbar"
          >
            {matches.map((m: any, idx: number) => {
              const homeName = m.homeTeam?.shortName || m.homeTeam?.name || m.homeTeam || 'TIME A';
              const awayName = m.awayTeam?.shortName || m.awayTeam?.name || m.awayTeam || 'TIME B';
              const matchTitle = `${homeName} vs ${awayName}`;
              const isFinished = m.status === 'FINISHED';
              const isLive = m.status === 'IN_PLAY' || m.status === 'PAUSED';
              const dateLabel = m.utcDate
                ? new Date(m.utcDate).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
                : '';

              return (
                <div
                  key={m.id || idx}
                  className="snap-start shrink-0 w-[210px] bg-[#161a22]/85 border border-white/10 rounded-xl p-3.5 text-center space-y-2"
                >
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase">
                    <span
                      className={`px-1.5 py-0.5 rounded ${
                        isLive
                          ? 'bg-red-500/20 text-red-300 border border-red-400/30'
                          : isFinished
                          ? 'bg-white/10 text-gray-300'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                      }`}
                    >
                      {isLive ? '● AO VIVO' : isFinished ? 'ENCERRADO' : 'EM BREVE'}
                    </span>
                    <span className="text-gray-400">{dateLabel}</span>
                  </div>

                  <div className="overflow-hidden whitespace-nowrap border-y border-white/10 py-1.5">
                    <div className="animate-indagas-marquee text-xs font-bold uppercase text-gray-100">
                      <span className="pr-8">{matchTitle}</span>
                      <span className="pr-8" aria-hidden="true">{matchTitle}</span>
                    </div>
                  </div>

                  <div className="text-2xl font-extrabold tracking-widest text-white">
                    {isFinished || isLive
                      ? `${m.score?.fullTime?.home ?? 0} × ${m.score?.fullTime?.away ?? 0}`
                      : 'VS'}
                  </div>

                  <div className="text-[10px] font-medium text-amber-300 bg-[#0b0d10]/80 px-2 py-1 rounded border border-white/10 truncate">
                    🏆 {m.broadcastChannel || m.channel || 'Campeonato Oficial'}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* RODAPÉ DISCRETO */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0b0d10]/85 backdrop-blur-md px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2.5">
            <Link href="/login" className="btn-editorial-secondary">
              Área de Membros
            </Link>
            <button onClick={() => setSupportOpen(true)} className="btn-editorial-secondary">
              Suporte Técnico
            </button>
          </div>

          <div className="flex flex-col items-center md:items-end gap-1.5 text-center">
            <a
              href="https://uup-site.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 rounded-md bg-white/5 hover:border-amber-400 border border-white/15 text-[11px] font-bold tracking-wider uppercase text-gray-200 hover:text-amber-400 transition"
            >
              UUP Software Solutions ↗
            </a>
            <div className="flex gap-4 text-[11px] text-gray-400">
              <Link href="/privacidade" className="hover:text-white">Privacidade</Link>
              <Link href="/termos" className="hover:text-white">Termos</Link>
              <Link href="/cookies" className="hover:text-white">Cookies</Link>
            </div>
          </div>
        </div>
      </footer>

      {/* MODAL DE LEITURA RÁPIDA */}
      {selectedPost && (
        <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-[#12151b] border border-white/15 rounded-t-2xl sm:rounded-xl p-5 sm:p-6 max-w-3xl w-full max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-start gap-3 border-b border-white/10 pb-3 sticky top-0 bg-[#12151b] z-10">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-amber-500/15 text-amber-300">
                  {selectedPost.type === 'news' ? 'Notícia' : 'Artigo'} • {selectedPost.category || 'Editorial'}
                </span>
                <h2 className="text-lg sm:text-2xl font-serif font-bold text-white mt-1.5 leading-tight">{selectedPost.title}</h2>
                <p className="text-xs text-gray-400 mt-1">Por {selectedPost.authorName || 'Membro Indagas'}</p>
              </div>
              <button onClick={() => setSelectedPost(null)} className="btn-editorial-danger shrink-0">
                Fechar
              </button>
            </div>

            <div className="font-serif text-sm sm:text-base text-gray-200 leading-relaxed whitespace-pre-wrap">{selectedPost.content}</div>

            {selectedPost.isPdfPublication && selectedPost.mediaUrl && (
              <div className="border border-white/15 rounded-lg overflow-hidden">
                <div className="bg-[#181c24] px-3 py-2 text-xs font-semibold flex justify-between items-center">
                  <span>Documento PDF Anexo</span>
                  <a href={selectedPost.mediaUrl} target="_blank" rel="noreferrer" className="text-amber-400 hover:underline">
                    Abrir PDF ↗
                  </a>
                </div>
                <iframe src={selectedPost.mediaUrl} className="w-full h-72 sm:h-96 bg-white" title="PDF Viewer" />
              </div>
            )}

            {selectedPost.id && selectedPost.type === 'news' && (
              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-300">Avaliar:</span>
                {[1, 2, 3, 4, 5].map((s) => (
                  <button key={s} onClick={() => handleRateNews(s)} className="btn-editorial-secondary px-2.5 py-1 text-xs">
                    {s} ★
                  </button>
                ))}
                <span className="text-xs text-amber-400 ml-1">Média: {(selectedPost.averageRating || 0).toFixed(1)}</span>
              </div>
            )}

            {selectedPost.id && (
              <div className="pt-3 border-t border-white/10 space-y-3 pb-4 sm:pb-0">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">Comentários ({comments.length})</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {comments.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-lg border border-white/10 bg-[#0e1116] text-xs text-gray-200">
                      <strong className="text-amber-400">{c.authorName}:</strong> {c.text}
                    </div>
                  ))}
                </div>
                <form onSubmit={handleAddComment} className="flex flex-col sm:flex-row gap-2">
                  <input
                    placeholder="Seu nome"
                    value={commentAuthor}
                    onChange={(e) => setCommentAuthor(e.target.value)}
                    className="input-editorial sm:w-40"
                  />
                  <input
                    placeholder="Escreva um comentário..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="input-editorial flex-1"
                  />
                  <button type="submit" className="btn-editorial-primary shrink-0">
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
        <div className="fixed inset-0 bg-black/80 flex items-end sm:items-center justify-center p-0 sm:p-4 z-50">
          <div className="bg-[#12151b] border border-white/15 rounded-t-2xl sm:rounded-xl p-5 sm:p-6 max-w-md w-full space-y-3.5">
            <h3 className="text-base font-bold text-white">Suporte Técnico — Indagas Ltda.</h3>
            <input
              type="text"
              placeholder="Seu nome completo"
              value={supName}
              onChange={(e) => setSupName(e.target.value)}
              className="input-editorial"
            />
            <textarea
              placeholder="Descreva sua dúvida ou problema..."
              rows={4}
              value={supDesc}
              onChange={(e) => setSupDesc(e.target.value)}
              className="input-editorial"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button onClick={() => setSupportOpen(false)} className="btn-editorial-secondary">
                Cancelar
              </button>
               <button
                disabled={sendingSupport}
                onClick={async () => {
                  if (!supName.trim() || !supDesc.trim()) return alert('Preencha nome e descrição.');
                  setSendingSupport(true);
                  try {
                    await addDoc(collection(db, 'support_tickets'), {
                      fullName: supName.trim(),
                      description: supDesc.trim(),
                      status: 'open',
                      createdAt: new Date().toISOString(),
                    });

                    fetch('/api/notifications', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        type: 'support',
                        authorName: supName.trim(),
                        description: supDesc.trim(),
                      }),
                    }).catch(() => {});

                    setSupName('');
                    setSupDesc('');
                    setSupportOpen(false);
                    alert('Mensagem enviada ao suporte com sucesso!');
                  } catch (err: any) {
                    alert(err.message || 'Erro ao enviar mensagem.');
                  } finally {
                    setSendingSupport(false);
                  }
                }}
                className="btn-editorial-primary"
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