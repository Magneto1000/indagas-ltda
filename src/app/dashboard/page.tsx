'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import { DashboardTabs } from '@/components/dashboard/DashboardTabs';

async function uploadToCloudinary(file: File, resourceType: 'image' | 'raw' = 'image') {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !preset) {
    throw new Error('Configure NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME e NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET nas variáveis de ambiente.');
  }
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Falha no upload para o Cloudinary.');
  return data.secure_url as string;
}

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<'members' | 'settings' | 'admin' | null>(null);

  // Estados do Editor Inline
  const [title, setTitle] = useState('');
  const [postType, setPostType] = useState<'article' | 'news'>('article');
  const [category, setCategory] = useState<
    'esportes' | 'cultura_pop' | 'animes_filmes_series' | 'politica' | 'opiniao' | 'outros'
  >('opiniao');
  const [coverUrl, setCoverUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [saving, setSaving] = useState(false);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let unsubPosts: (() => void) | undefined;

    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (!u || !u.emailVerified) {
        router.push('/login');
        return;
      }

      const snap = await getDoc(doc(db, 'users', u.uid));
      if (snap.exists()) {
        const data = snap.data();
        setProfile({ uid: u.uid, ...data, avatarUrl: data.avatarUrl || u.photoURL || '' });
      } else {
        setProfile({
          uid: u.uid,
          name: u.displayName || 'Membro Indagas',
          email: u.email || '',
          role: 'member',
          avatarUrl: u.photoURL || '',
        });
      }

      unsubPosts = onSnapshot(query(collection(db, 'posts'), where('authorId', '==', u.uid)), (s) =>
        setMyPosts(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      );

      getDocs(collection(db, 'recommendations'))
        .then((s) => setRecommendations(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
        .catch(() => {});

      getDocs(collection(db, 'users'))
        .then((s) => setMembers(s.docs.map((d) => ({ uid: d.id, ...d.data() }))))
        .catch(() => {});

      getDocs(collection(db, 'reports'))
        .then((s) => setReports(s.docs.map((d) => ({ id: d.id, ...d.data() }))))
        .catch(() => {});
    });

    return () => {
      unsubAuth();
      if (unsubPosts) unsubPosts();
    };
  }, [router]);

  const openSection = (tab: 'members' | 'settings' | 'admin') => {
    setActivePanel(tab);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleSavePost = async (status: 'draft' | 'published') => {
    if (!title.trim() || !bodyText.trim()) {
      return alert('Preencha o Título e o Texto da publicação.');
    }
    setSaving(true);
    try {
      await addDoc(collection(db, 'posts'), {
        title: title.trim(),
        type: postType,
        category,
        content: bodyText.trim(),
        coverImageUrl: coverUrl || 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        mediaUrl: pdfUrl || null,
        isPdfPublication: Boolean(pdfUrl),
        isExclusive: false,
        status,
        authorId: profile.uid,
        authorName: profile.name || 'Membro',
        authorAvatar: profile.avatarUrl || '',
        averageRating: 0,
        ratingsCount: 0,
        commentsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setTitle('');
      setBodyText('');
      setCoverUrl('');
      setPdfUrl('');
      alert(status === 'draft' ? 'Rascunho salvo com sucesso!' : 'Publicado com sucesso!');
    } catch (e: any) {
      alert(e.message || 'Erro ao salvar publicação.');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#07090f] text-slate-300 flex items-center justify-center text-xs font-semibold uppercase tracking-widest">
        Carregando estúdio...
      </div>
    );
  }

  const todayMMDD = new Date().toISOString().slice(5, 10);
  const birthdays = members.filter((m) => m.birthDate?.slice(5, 10) === todayMMDD);
  const myArticles = myPosts.filter((p) => p.type === 'article');
  const myNews = myPosts.filter((p) => p.type === 'news');

  const navLinks = [
    { href: '/publicacoes?type=article', label: 'Artigos' },
    { href: '/podcasts', label: 'Indagas Casts' },
    { href: '/galeria', label: 'Galeria' },
    { href: '/publicacoes?type=news', label: 'Notícias' },
    { href: '/sugestoes', label: 'Sugestões' },
    { href: '/eventos', label: 'Eventos' },
  ];

  return (
    <div className="min-h-screen w-full max-w-full bg-[#07090f] text-slate-100 flex flex-col overflow-x-hidden">
      {/* HEADER COM MENU SANDUÍCHE MOBILE + BOTÃO ADMIN SEPARADO */}
      <header className="sticky top-0 z-40 bg-[#0b0f1a]/90 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Botão Sanduíche exclusivo para Mobile */}
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="lg:hidden btn-studio-ghost p-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link href="/" className="font-extrabold tracking-tight text-sm sm:text-base text-white">
              INDAGAS <span className="text-[#00d4ff]">LTDA.</span>
            </Link>

            {/* Links Desktop */}
            <nav className="hidden lg:flex items-center gap-1.5 ml-4">
              {navLinks.map((item) => (
                <Link key={item.href} href={item.href} className="btn-studio-ghost text-xs py-1.5 px-3">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            {/* BOTÃO SEPARADO DO ADMIN GERAL */}
            {profile.role === 'admin' && (
              <button
                onClick={() => openSection('admin')}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-violet-600/20 hover:bg-violet-600/35 text-violet-300 border border-violet-400/40 shadow-[0_0_15px_rgba(139,92,246,0.2)] transition"
              >
                🛡️ Painel Admin
              </button>
            )}

            <button
              onClick={() => openSection('members')}
              className="hidden sm:inline-flex btn-studio-ghost text-xs py-1.5"
            >
              Chat &amp; Membros
            </button>

            {/* Avatar do Usuário */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="w-9 h-9 rounded-full border border-[#00d4ff]/60 bg-slate-800 font-bold text-xs flex items-center justify-center overflow-hidden"
              >
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  profile.name?.[0] || 'U'
                )}
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 studio-panel rounded-xl p-3 space-y-2 z-50">
                  <p className="text-xs font-bold text-white border-b border-white/10 pb-1.5 truncate">{profile.name}</p>
                  <button
                    onClick={() => openSection('settings')}
                    className="w-full text-left text-xs text-slate-300 hover:text-[#00d4ff] py-1"
                  >
                    ⚙️ Configurações do Perfil
                  </button>
                  <button
                    onClick={() => openSection('members')}
                    className="w-full text-left text-xs text-slate-300 hover:text-[#00d4ff] py-1"
                  >
                    💬 Indagas Chat &amp; Membros
                  </button>
                  {profile.role === 'admin' && (
                    <button
                      onClick={() => openSection('admin')}
                      className="w-full text-left text-xs text-violet-300 hover:text-white py-1"
                    >
                      🛡️ Administração Geral
                    </button>
                  )}
                  <button
                    onClick={async () => {
                      await signOut(auth);
                      router.push('/');
                    }}
                    className="w-full text-left text-xs font-semibold text-red-400 hover:text-red-300 pt-1.5 border-t border-white/10"
                  >
                    Sair da conta
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* MENU SANDUÍCHE (DRAWER MOBILE) */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/75 backdrop-blur-xs" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[#0c111e] border-r border-white/15 h-full p-5 flex flex-col justify-between z-10 overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="font-extrabold text-sm text-white">
                  INDAGAS <span className="text-[#00d4ff]">MENU</span>
                </span>
                <button onClick={() => setMobileMenuOpen(false)} className="btn-studio-ghost px-2.5 py-1 text-xs">
                  ✕
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2">Navegação</p>
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-[#00d4ff]"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="space-y-1 pt-2 border-t border-white/10">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 px-2">
                  Recursos da Conta
                </p>
                <button
                  onClick={() => openSection('members')}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  💬 Membros &amp; Indagas Chat
                </button>
                <button
                  onClick={() => openSection('settings')}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium text-slate-200 hover:bg-white/10"
                >
                  ⚙️ Configurações &amp; Capa
                </button>
                {profile.role === 'admin' && (
                  <button
                    onClick={() => openSection('admin')}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold bg-violet-600/20 text-violet-300 border border-violet-400/30 mt-1"
                  >
                    🛡️ Painel Admin Geral
                  </button>
                )}
              </div>
            </div>

            <button
              onClick={async () => {
                await signOut(auth);
                router.push('/');
              }}
              className="btn-studio-danger w-full mt-6"
            >
              Sair
            </button>
          </aside>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {birthdays.length > 0 && (
          <div className="studio-panel rounded-xl p-3 border-[#00d4ff]/40 text-xs font-medium text-[#00d4ff]">
            🎉 Aniversariante(s) do dia:{' '}
            <strong className="text-white">{birthdays.map((b) => b.name).join(', ')}</strong>
          </div>
        )}

        {/* CAMADA 1: PUBLICAÇÕES DO USUÁRIO */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="studio-panel rounded-2xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-white/10 pb-2">
              Seus Artigos Publicados
            </h2>
            {myArticles.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum artigo publicado ainda.</p>
            ) : (
              myArticles.map((a) => (
                <Link
                  key={a.id}
                  href={`/publicacoes/${a.id}`}
                  className="flex justify-between items-center text-xs font-medium rounded-lg border border-white/10 px-3 py-2 bg-white/5 hover:border-[#00d4ff]/40"
                >
                  <span className="truncate text-slate-200">{a.title}</span>
                  <span className="shrink-0 text-[#00d4ff] ml-2">💬 {a.commentsCount || 0}</span>
                </Link>
              ))
            )}
          </div>

          <div className="studio-panel rounded-2xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-300 border-b border-white/10 pb-2">
              Suas Notícias Publicadas
            </h2>
            {myNews.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma notícia publicada ainda.</p>
            ) : (
              myNews.map((n) => (
                <Link
                  key={n.id}
                  href={`/publicacoes/${n.id}`}
                  className="flex justify-between items-center text-xs font-medium rounded-lg border border-white/10 px-3 py-2 bg-white/5 hover:border-[#00d4ff]/40"
                >
                  <span className="truncate text-slate-200">{n.title}</span>
                  <span className="shrink-0 text-amber-400 ml-2">★ {(n.averageRating || 0).toFixed(1)}</span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* CAMADA 2: EDITOR + PERFIL / CAST / CHAT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 studio-panel rounded-2xl p-4 sm:p-5 flex flex-col justify-between space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Título da publicação..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="input-studio"
              />
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as 'article' | 'news')}
                className="input-studio"
              >
                <option value="article">Artigo de Opinião</option>
                <option value="news">Notícia</option>
              </select>

              <div>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingCover(true);
                    try {
                      const url = await uploadToCloudinary(file, 'image');
                      setCoverUrl(url);
                    } catch (err: any) {
                      alert(err.message);
                    } finally {
                      setUploadingCover(false);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  className="btn-studio-ghost w-full"
                >
                  {uploadingCover ? 'Enviando capa...' : coverUrl ? '✅ Capa anexada' : '🖼️ Upload da Capa'}
                </button>
              </div>

              <div>
                <input
                  ref={pdfInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingPdf(true);
                    try {
                      const url = await uploadToCloudinary(file, 'raw');
                      setPdfUrl(url);
                    } catch (err: any) {
                      alert(err.message);
                    } finally {
                      setUploadingPdf(false);
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={() => pdfInputRef.current?.click()}
                  className="btn-studio-ghost w-full"
                >
                  {uploadingPdf ? 'Enviando PDF...' : pdfUrl ? '✅ PDF anexado' : '📄 Anexar PDF'}
                </button>
              </div>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="sm:col-span-2 input-studio"
              >
                <option value="opiniao">Categoria: Opinião</option>
                <option value="esportes">Categoria: Esportes</option>
                <option value="cultura_pop">Categoria: Cultura Pop</option>
                <option value="animes_filmes_series">Categoria: Animes / Filmes / Séries</option>
                <option value="politica">Categoria: Política</option>
                <option value="outros">Categoria: Outros</option>
              </select>
            </div>

            <textarea
              placeholder="Escreva seu texto aqui..."
              rows={7}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="input-studio leading-relaxed flex-1"
            />

            <div className="flex justify-end gap-2 pt-1">
              <button disabled={saving} onClick={() => handleSavePost('draft')} className="btn-studio-ghost">
                Salvar Rascunho
              </button>
              <button disabled={saving} onClick={() => handleSavePost('published')} className="btn-studio-primary">
                Publicar
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="studio-panel rounded-2xl p-4 space-y-2.5 flex flex-col justify-between">
              <div className="space-y-2">
                {profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    className="w-14 h-14 rounded-full border border-[#00d4ff]/60 object-cover mx-auto"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#00d4ff] to-[#8b5cf6] text-slate-950 flex items-center justify-center font-bold text-lg mx-auto">
                    {profile.name?.[0] || 'U'}
                  </div>
                )}
                <p className="text-xs font-bold text-white border-b border-white/10 pb-1.5 text-center truncate">
                  {profile.name}
                </p>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {profile.bio || 'Membro da comunidade Indagas Ltda.'}
                </p>
              </div>
              <button onClick={() => openSection('settings')} className="btn-studio-ghost w-full text-[11px]">
                Editar Perfil
              </button>
            </div>

            <Link
              href="/podcasts"
              className="studio-card rounded-2xl p-4 flex flex-col justify-between items-center text-center"
            >
              <span className="text-xs font-bold uppercase tracking-wider text-slate-200">Indagas Cast</span>
              <div className="my-3">
                <div className="text-2xl">🎙️</div>
                <span className="inline-block mt-1.5 px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30 text-[10px] font-semibold">
                  NO AR
                </span>
              </div>
              <span className="text-[11px] font-medium text-[#00d4ff]">Entrar na Sala →</span>
            </Link>

            <div className="studio-panel rounded-2xl p-4 flex flex-col justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-center text-slate-200 border-b border-white/10 pb-1.5">
                Indagas Chat
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-2 gap-2 my-3 place-items-center">
                {members.slice(0, 6).map((m) =>
                  m.avatarUrl ? (
                    <img
                      key={m.uid}
                      src={m.avatarUrl}
                      alt={m.name}
                      title={m.name}
                      className="w-9 h-9 rounded-full border border-white/20 object-cover"
                    />
                  ) : (
                    <div
                      key={m.uid}
                      title={m.name}
                      className="w-9 h-9 rounded-full bg-slate-800 border border-white/15 flex items-center justify-center text-xs font-bold text-slate-200"
                    >
                      {m.name?.[0] || 'M'}
                    </div>
                  )
                )}
              </div>
              <button onClick={() => openSection('members')} className="btn-studio-primary w-full text-[11px]">
                Abrir Chat
              </button>
            </div>
          </div>
        </div>

        {/* CAMADA 3: SUGESTÕES */}
        <section className="studio-panel rounded-2xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">Sugestões da Comunidade</h3>
            <div className="flex items-center gap-2">
              <button
                onClick={async () => {
                  const recTitle = prompt('Nome do Anime, Filme ou Série:');
                  if (!recTitle) return;
                  const recType = prompt('Tipo (anime, movie ou series):', 'anime') || 'anime';
                  const docRef = await addDoc(collection(db, 'recommendations'), {
                    title: recTitle,
                    mediaType: recType,
                    recommendedBy: profile.name,
                    authorId: profile.uid,
                    averageRating: 5,
                    createdAt: new Date().toISOString(),
                  });
                  setRecommendations([
                    { id: docRef.id, title: recTitle, mediaType: recType, averageRating: 5 },
                    ...recommendations,
                  ]);
                }}
                className="btn-studio-primary text-[11px] py-1 px-2.5"
              >
                + Indicar Obra
              </button>
              <Link href="/sugestoes" className="btn-studio-ghost text-[11px] py-1 px-2.5">
                Ver todas
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            {(recommendations.length > 0
              ? recommendations.slice(0, 4)
              : [
                  { title: 'Indicação da Comunidade #1', rating: 5 },
                  { title: 'Indicação da Comunidade #2', rating: 4 },
                ]
            ).map((rec: any, i: number) => (
              <Link key={rec.id || i} href="/sugestoes" className="studio-card rounded-xl p-3">
                <div className="text-xs font-semibold text-amber-400">★★★★☆</div>
                <p className="text-xs font-medium text-slate-200 mt-1 line-clamp-2">{rec.title}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* PAINEL EXPANSÍVEL (MEMBROS / CONFIGURAÇÕES / ADMIN GERAL) */}
        <div ref={panelRef}>
          {activePanel && (
            <DashboardTabs
              initialTab={activePanel}
              currentUser={profile}
              members={members}
              reports={reports}
              onUpdateProfile={async (data) => {
                await updateDoc(doc(db, 'users', profile.uid), data);
                const updated = { ...profile, ...data };
                setProfile(updated);
                setMembers((prev) => prev.map((m) => (m.uid === profile.uid ? { ...m, ...data } : m)));
              }}
              onDeleteAccount={async () => {
                await deleteDoc(doc(db, 'users', profile.uid));
                await signOut(auth);
                router.push('/');
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}