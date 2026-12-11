'use client';

import EditorialRichEditor from '@/components/editorial/EditorialRichEditor';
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

async function uploadToCloudinary(
  file: File,
  resourceType: 'image' | 'raw' | 'auto' = 'auto'
) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !preset) throw new Error('Cloudinary não configurado.');

  const effectiveType =
    resourceType === 'raw' || file.type === 'application/pdf'
      ? 'auto'
      : resourceType;

  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', preset);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${effectiveType}/upload`,
    {
      method: 'POST',
      body: form,
    }
  );
  const data = await res.json();
  if (!res.ok) throw new Error(data.error?.message || 'Falha no upload');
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

  // Popup de Boas-Vindas & Regras
  const [welcomeOpen, setWelcomeOpen] = useState(false);
  const [dontShowWelcomeAgain, setDontShowWelcomeAgain] = useState(false);

  const [editingDraftId, setEditingDraftId] = useState<string | null>(null);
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

      // Verifica se este participante marcou "Não mostrar novamente"
      const hideKey = `indagas_hide_welcome_${u.uid}`;
      if (localStorage.getItem(hideKey) !== 'true') {
        setWelcomeOpen(true);
      }

      const snap = await getDoc(doc(db, 'users', u.uid));
      if (snap.exists()) {
        const data = snap.data();
        setProfile({ uid: u.uid, ...data, avatarUrl: data.avatarUrl || u.photoURL || '' });
      } else {
        setProfile({ uid: u.uid, name: u.displayName || 'Membro', email: u.email || '', role: 'member' });
      }

      unsubPosts = onSnapshot(query(collection(db, 'posts'), where('authorId', '==', u.uid)), (s) =>
        setMyPosts(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      );

      getDocs(collection(db, 'recommendations')).then((s) =>
        setRecommendations(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      );
      getDocs(collection(db, 'users')).then((s) =>
        setMembers(s.docs.map((d) => ({ uid: d.id, ...d.data() })))
      );
      getDocs(collection(db, 'reports')).then((s) =>
        setReports(s.docs.map((d) => ({ id: d.id, ...d.data() })))
      );
    });

    return () => {
      unsubAuth();
      if (unsubPosts) unsubPosts();
    };
  }, [router]);

  const handleCloseWelcome = () => {
    if (dontShowWelcomeAgain && profile?.uid) {
      localStorage.setItem(`indagas_hide_welcome_${profile.uid}`, 'true');
    }
    setWelcomeOpen(false);
  };

  const openSection = (tab: 'members' | 'settings' | 'admin') => {
    setActivePanel(tab);
    setMobileMenuOpen(false);
    setProfileMenuOpen(false);
    setTimeout(() => {
      panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const resetEditor = () => {
    setEditingDraftId(null);
    setTitle('');
    setPostType('article');
    setCategory('opiniao');
    setBodyText('');
    setCoverUrl('');
    setPdfUrl('');
  };

  const handleLoadDraft = (draft: any) => {
    setEditingDraftId(draft.id);
    setTitle(draft.title || '');
    setPostType(draft.type || 'article');
    setCategory(draft.category || 'opiniao');
    setBodyText(draft.content || '');
    setCoverUrl(
      draft.coverImageUrl && draft.coverImageUrl !== 'https://res.cloudinary.com/demo/image/upload/sample.jpg'
        ? draft.coverImageUrl
        : ''
    );
    setPdfUrl(draft.mediaUrl || '');
  };

  const handlePublishDraftNow = async (draft: any) => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'posts', draft.id), {
        status: 'published',
        updatedAt: new Date().toISOString(),
      });

      fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'post',
          title: draft.title,
          authorName: profile.name || 'Membro',
          authorEmail: profile.email || '',
          linkPath: `/publicacoes/${draft.id}`,
        }),
      }).catch(() => {});

      if (editingDraftId === draft.id) {
        resetEditor();
      }

      alert('Rascunho publicado com sucesso!');
    } catch (e: any) {
      alert(e.message || 'Erro ao publicar rascunho.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePost = async (status: 'draft' | 'published') => {
    if (!title.trim() || !bodyText.trim()) return alert('Preencha o Título e o Texto.');
    setSaving(true);
    try {
      const cleanTitle = title.trim();
      let postId = editingDraftId;

      if (editingDraftId) {
        await updateDoc(doc(db, 'posts', editingDraftId), {
          title: cleanTitle,
          type: postType,
          category,
          content: bodyText.trim(),
          coverImageUrl: coverUrl || 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          mediaUrl: pdfUrl || null,
          isPdfPublication: Boolean(pdfUrl),
          status,
          updatedAt: new Date().toISOString(),
        });
      } else {
        const docRef = await addDoc(collection(db, 'posts'), {
          title: cleanTitle,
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
        postId = docRef.id;
      }

      if (status === 'published' && postId) {
        fetch('/api/notifications', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 'post',
            title: cleanTitle,
            authorName: profile.name || 'Membro',
            authorEmail: profile.email || '',
            linkPath: `/publicacoes/${postId}`,
          }),
        }).catch(() => {});
      }

      resetEditor();
      alert(status === 'draft' ? 'Rascunho salvo!' : 'Publicado com sucesso!');
    } catch (e: any) {
      alert(e.message || 'Erro ao publicar.');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#0b0d10] text-gray-300 flex items-center justify-center text-xs uppercase tracking-widest">
        Carregando redação...
      </div>
    );
  }

  const todayMMDD = new Date().toISOString().slice(5, 10);
  const birthdays = members.filter((m) => m.birthDate?.slice(5, 10) === todayMMDD);
  const myDrafts = myPosts.filter((p) => p.status === 'draft');
  const myArticles = myPosts.filter((p) => p.type === 'article' && p.status !== 'draft');
  const myNews = myPosts.filter((p) => p.type === 'news' && p.status !== 'draft');

  const navLinks = [
    { href: '/publicacoes?type=article', label: 'Artigos' },
    { href: '/podcasts', label: 'Indagas Casts' },
    { href: '/galeria', label: 'Galeria' },
    { href: '/publicacoes?type=news', label: 'Notícias' },
    { href: '/sugestoes', label: 'Sugestões' },
    { href: '/eventos', label: 'Eventos' },
  ];

  return (
    <div className="min-h-screen w-full max-w-full bg-[#0b0d10] text-gray-100 flex flex-col overflow-x-hidden">
      {/* HEADER: SANDUÍCHE ESTRITAMENTE OCULTO NO DESKTOP */}
      <header className="sticky top-0 z-40 bg-[#12151b]/95 backdrop-blur-md border-b border-[#242934] px-4 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Oculto no PC via classe dedicada + md:hidden */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
              className="mobile-only-hamburger md:hidden btn-editorial-secondary p-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            <Link href="/" className="font-serif font-bold tracking-tight text-base sm:text-lg text-white">
              INDAGAS LTDA.
            </Link>

            <nav className="hidden md:flex items-center gap-1.5 ml-4">
              {navLinks.map((item) => (
                <Link key={item.href} href={item.href} className="btn-editorial-secondary">
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDontShowWelcomeAgain(false);
                setWelcomeOpen(true);
              }}
              title="Regras e Guia da Plataforma"
              className="btn-editorial-secondary px-2.5"
            >
              ?
            </button>

            {profile.role === 'admin' && (
              <button
                type="button"
                onClick={() => openSection('admin')}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-400/40 transition"
              >
                🛡️ Admin Geral
              </button>
            )}

            <button
              type="button"
              onClick={() => openSection('members')}
              className="hidden sm:inline-flex btn-editorial-secondary"
            >
              Chat &amp; Membros
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen(!profileMenuOpen)}
                className="w-9 h-9 rounded-full border border-amber-400/70 bg-[#181c24] font-bold text-xs flex items-center justify-center overflow-hidden"
              >
                {profile.avatarUrl ? (
                  <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
                ) : (
                  profile.name?.[0] || 'U'
                )}
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-52 editorial-sheet rounded-xl p-3 space-y-2 z-50 shadow-2xl">
                  <p className="text-xs font-bold text-white border-b border-[#242934] pb-1.5 truncate">{profile.name}</p>
                  <button
                    type="button"
                    onClick={() => openSection('settings')}
                    className="w-full text-left text-xs text-gray-300 hover:text-amber-400 py-1"
                  >
                    ⚙️ Configurações &amp; Capa
                  </button>
                  <button
                    type="button"
                    onClick={() => openSection('members')}
                    className="w-full text-left text-xs text-gray-300 hover:text-amber-400 py-1"
                  >
                    💬 Indagas Chat &amp; Membros
                  </button>
                  {profile.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => openSection('admin')}
                      className="w-full text-left text-xs text-amber-300 hover:text-white py-1"
                    >
                      🛡️ Painel Admin Geral
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut(auth);
                      router.push('/');
                    }}
                    className="w-full text-left text-xs font-semibold text-red-400 hover:text-red-300 pt-1.5 border-t border-[#242934]"
                  >
                    Sair
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* DRAWER SANDUÍCHE MOBILE */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/75" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] bg-[#12151b] border-r border-[#242934] h-full p-5 flex flex-col justify-between z-10 overflow-y-auto">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-[#242934] pb-3">
                <span className="font-serif font-bold text-sm text-white">INDAGAS MENU</span>
                <button type="button" onClick={() => setMobileMenuOpen(false)} className="btn-editorial-secondary px-2.5 py-1">
                  ✕
                </button>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-2">Seções</p>
                {navLinks.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block px-3 py-2.5 rounded-lg text-xs font-medium text-gray-200 hover:bg-[#181c24] hover:text-amber-400"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>

              <div className="space-y-1 pt-2 border-t border-[#242934]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 px-2">Conta</p>
                <button
                  type="button"
                  onClick={() => openSection('members')}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium text-gray-200 hover:bg-[#181c24]"
                >
                  💬 Membros &amp; Indagas Chat
                </button>
                <button
                  type="button"
                  onClick={() => openSection('settings')}
                  className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-medium text-gray-200 hover:bg-[#181c24]"
                >
                  ⚙️ Configurações &amp; Capa
                </button>
                {profile.role === 'admin' && (
                  <button
                    type="button"
                    onClick={() => openSection('admin')}
                    className="w-full text-left px-3 py-2.5 rounded-lg text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-400/30 mt-1"
                  >
                    🛡️ Painel Admin Geral
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={async () => {
                await signOut(auth);
                router.push('/');
              }}
              className="btn-editorial-danger w-full mt-6"
            >
              Sair da Conta
            </button>
          </aside>
        </div>
      )}

      {/* POPUP PERSONALIZADO DE BOAS-VINDAS, RECURSOS E REGRAS */}
      {welcomeOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#12151b] border border-amber-400/40 rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-[#242934] pb-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 border border-amber-400/30">
                  Guia do Participante
                </span>
                <h2 className="text-xl sm:text-2xl font-serif font-bold text-white mt-1.5">
                  Bem-vindo à Indagas Ltda., {profile.name?.split(' ')[0]}!
                </h2>
              </div>
              <button
                type="button"
                onClick={handleCloseWelcome}
                className="btn-editorial-secondary px-2.5 py-1 text-xs shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs text-gray-300 leading-relaxed">
              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Recursos Disponíveis na Plataforma
                </h3>
                <ul className="space-y-1.5 bg-[#0e1116] border border-[#242934] rounded-xl p-3.5">
                  <li>
                    <strong className="text-white">✍️ Redação (Artigos &amp; Notícias):</strong> Publique textos de opinião, notícias com avaliação por estrelas ou anexe documentos em PDF.
                  </li>
                  <li>
                    <strong className="text-white">🎙️ Indagas Cast (24h):</strong> Inicie um episódio em vídeo ou participe de uma sala aberta. Cada membro grava até 1 minuto e, após 24 horas, o episódio fecha e vai ao ar automaticamente.
                  </li>
                  <li>
                    <strong className="text-white">📸 Galeria, Eventos &amp; Sugestões:</strong> Compartilhe fotos do dispositivo, organize encontros e recomende filmes, séries ou animes.
                  </li>
                  <li>
                    <strong className="text-white">💬 Indagas Chat:</strong> Converse em tempo real com os demais participantes da comunidade.
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Regras de Convivência &amp; Publicação
                </h3>
                <ul className="space-y-1.5 bg-[#0e1116] border border-[#242934] rounded-xl p-3.5">
                  <li>• Respeite todos os membros da família e amigos nos comentários, no chat e nos episódios do Indagas Cast.</li>
                  <li>• Não publique conteúdos ofensivos, ilegais ou informações privadas de terceiros sem autorização.</li>
                  <li>• Conteúdos denunciados ou fora das diretrizes podem ser removidos pela Administração Geral.</li>
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-[#242934] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dontShowWelcomeAgain}
                  onChange={(e) => setDontShowWelcomeAgain(e.target.checked)}
                  className="accent-amber-500"
                />
                Não mostrar novamente
              </label>

              <button type="button" onClick={handleCloseWelcome} className="btn-editorial-primary">
                Entendi, acessar painel
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
        {birthdays.length > 0 && (
          <div className="editorial-sheet rounded-xl p-3 border-amber-400/40 text-xs text-amber-300 mb-5">
            🎉 Aniversariante(s) do dia: <strong className="text-white">{birthdays.map((b) => b.name).join(', ')}</strong>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* BARRA VERTICAL ESQUERDA NO DESKTOP (NO MOBILE FICA NO FINAL VIA ORDER-2) */}
          <aside className="order-2 lg:order-1 lg:col-span-3 editorial-sheet rounded-xl p-4 flex flex-col lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)]">
            <div className="flex items-center justify-between gap-2 border-b border-[#242934] pb-3 shrink-0">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                Sugestões da Comunidade
              </h3>
              <Link href="/sugestoes" className="text-[11px] text-amber-400 hover:underline shrink-0">
                Ver todas
              </Link>
            </div>

            <button
              type="button"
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
              className="btn-editorial-primary w-full text-[11px] py-1.5 mt-3 shrink-0"
            >
              + Indicar Obra
            </button>

            <div className="mt-3 space-y-2.5 overflow-y-auto pr-1 flex-1">
              {(recommendations.length > 0
                ? recommendations
                : [
                    { title: 'Indicação da Comunidade #1', rating: 5 },
                    { title: 'Indicação da Comunidade #2', rating: 4 },
                  ]
              ).map((rec: any, i: number) => (
                <Link
                  key={rec.id || i}
                  href="/sugestoes"
                  className="block editorial-card rounded-lg p-3 hover:border-amber-400/60 transition"
                >
                  <div className="text-xs font-semibold text-amber-400">★★★★☆</div>
                  <p className="text-xs font-medium text-gray-200 mt-1 line-clamp-2">{rec.title}</p>
                  {rec.recommendedBy && (
                    <span className="block text-[10px] text-gray-400 mt-1 truncate">
                      Por {rec.recommendedBy}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </aside>

          {/* CONTEÚDO CENTRAL E DIREITO */}
          <div className="order-1 lg:order-2 lg:col-span-9 space-y-5">
            {/* PUBLICAÇÕES DO MEMBRO (MANTIDAS NO TOPO) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="editorial-sheet rounded-xl p-4 space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-300 border-b border-[#242934] pb-2">
                  Seus Artigos Publicados
                </h2>
                {myArticles.length === 0 ? (
                  <p className="text-xs text-gray-500">Nenhum artigo publicado ainda.</p>
                ) : (
                  myArticles.map((a) => (
                    <Link
                      key={a.id}
                      href={`/publicacoes/${a.id}`}
                      className="flex justify-between items-center text-xs font-medium rounded-lg border border-[#242934] px-3 py-2 bg-[#151921] hover:border-amber-400"
                    >
                      <span className="truncate text-gray-200">{a.title}</span>
                      <span className="shrink-0 text-amber-400 ml-2">💬 {a.commentsCount || 0}</span>
                    </Link>
                  ))
                )}
              </div>

              <div className="editorial-sheet rounded-xl p-4 space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-gray-300 border-b border-[#242934] pb-2">
                  Suas Notícias Publicadas
                </h2>
                {myNews.length === 0 ? (
                  <p className="text-xs text-gray-500">Nenhuma notícia publicada ainda.</p>
                ) : (
                  myNews.map((n) => (
                    <Link
                      key={n.id}
                      href={`/publicacoes/${n.id}`}
                      className="flex justify-between items-center text-xs font-medium rounded-lg border border-[#242934] px-3 py-2 bg-[#151921] hover:border-amber-400"
                    >
                      <span className="truncate text-gray-200">{n.title}</span>
                      <span className="shrink-0 text-amber-400 ml-2">★ {(n.averageRating || 0).toFixed(1)}</span>
                    </Link>
                  ))
                )}
              </div>
            </div>

            {/* EDITOR + BLOCOS EMPILHADOS À DIREITA */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* EDITOR DE TEXTO */}
              <div className="lg:col-span-8 editorial-sheet rounded-xl p-4 sm:p-5 flex flex-col space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    placeholder="Título da publicação..."
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="input-editorial"
                  />
                  <select
                    value={postType}
                    onChange={(e) => setPostType(e.target.value as 'article' | 'news')}
                    className="input-editorial"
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
                    <button type="button" onClick={() => coverInputRef.current?.click()} className="btn-editorial-secondary w-full">
                      {uploadingCover ? 'Enviando capa...' : coverUrl ? '✓ Capa anexada' : '🖼️ Carregar Capa'}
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
                    <button type="button" onClick={() => pdfInputRef.current?.click()} className="btn-editorial-secondary w-full">
                      {uploadingPdf ? 'Enviando PDF...' : pdfUrl ? '✓ PDF anexado' : '📄 Anexar PDF'}
                    </button>
                  </div>

                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="sm:col-span-2 input-editorial"
                  >
                    <option value="opiniao">Categoria: Opinião</option>
                    <option value="esportes">Categoria: Esportes</option>
                    <option value="cultura_pop">Categoria: Cultura Pop</option>
                    <option value="animes_filmes_series">Categoria: Animes / Filmes / Séries</option>
                    <option value="politica">Categoria: Política</option>
                    <option value="outros">Categoria: Outros</option>
                  </select>
                </div>

                <EditorialRichEditor
                  value={bodyText}
                  onChange={setBodyText}
                  placeholder="Escreva seu artigo ou notícia aqui..."
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {editingDraftId ? (
                    <button
                      type="button"
                      onClick={resetEditor}
                      className="text-xs text-gray-400 hover:text-white underline"
                    >
                      Cancelar edição do rascunho
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="flex items-center gap-2">
                    <button type="button" disabled={saving} onClick={() => handleSavePost('draft')} className="btn-editorial-secondary">
                      {editingDraftId ? 'Atualizar Rascunho' : 'Salvar Rascunho'}
                    </button>
                    <button type="button" disabled={saving} onClick={() => handleSavePost('published')} className="btn-editorial-primary">
                      Publicar
                    </button>
                  </div>
                </div>

                {myDrafts.length > 0 && (
                  <div className="pt-4 mt-2 border-t border-[#242934] space-y-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400">
                      📝 Meus Rascunhos Salvos ({myDrafts.length})
                    </h3>
                    <div className="space-y-2">
                      {myDrafts.map((draft) => (
                        <div
                          key={draft.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#242934] bg-[#0e1116] p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-semibold text-white truncate">{draft.title}</p>
                            <span className="text-[11px] text-gray-400">
                              {draft.type === 'news' ? 'Notícia' : 'Artigo'} • {draft.category || 'Editorial'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleLoadDraft(draft)}
                              className="btn-editorial-secondary text-xs px-2.5 py-1"
                            >
                              Continuar Editando
                            </button>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handlePublishDraftNow(draft)}
                              className="btn-editorial-primary text-xs px-2.5 py-1"
                            >
                              Publicar Agora
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* COLUNA DIREITA: CARDS EMPILHADOS (1. BIOGRAFIA, 2. INDAGAS CAST, 3. INDAGAS CHAT) */}
              <div className="lg:col-span-4 flex flex-col gap-4">
                {/* 1. BIOGRAFIA */}
                <div className="editorial-sheet rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-3 border-b border-[#242934] pb-3">
                    {profile.avatarUrl ? (
                      <img
                        src={profile.avatarUrl}
                        alt={profile.name}
                        className="w-12 h-12 rounded-full border border-amber-400 object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-amber-500 text-black flex items-center justify-center font-bold text-base shrink-0">
                        {profile.name?.[0] || 'U'}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">{profile.name}</p>
                      <span className="text-[11px] text-amber-400">Redação Indagas Ltda.</span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-300 leading-relaxed">
                    {profile.bio || 'Membro da redação Indagas Ltda.'}
                  </p>
                  <button type="button" onClick={() => openSection('settings')} className="btn-editorial-secondary w-full text-[11px]">
                    Editar Perfil
                  </button>
                </div>

                {/* 2. INDAGAS CAST */}
               <div className="editorial-sheet rounded-xl p-5 flex flex-col justify-between min-h-[140px]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-200">
                      Indagas Cast
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                      No ar
                    </span>
                  </div>

                  <div className="my-auto pt-4 pb-1 flex justify-center">
                    <Link
                      href="/podcasts"
                      className="inline-flex items-center justify-center rounded-lg border border-amber-400/70 bg-amber-500/10 px-5 py-2 text-xs font-bold text-amber-300 shadow-sm transition hover:bg-amber-500 hover:text-zinc-950 hover:border-amber-400"
                    >
                      Abrir Estúdio
                    </Link>
                  </div>
                </div>

                {/* 3. INDAGAS CHAT */}
                <div className="editorial-sheet rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-[#242934] pb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-200">
                      Indagas Chat
                    </span>
                    <span className="text-[11px] text-gray-400">{members.length} membros</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {members.slice(0, 8).map((m) =>
                      m.avatarUrl ? (
                        <img
                          key={m.uid}
                          src={m.avatarUrl}
                          alt={m.name}
                          title={m.name}
                          className="w-9 h-9 rounded-full border border-[#2d3442] object-cover"
                        />
                      ) : (
                        <div
                          key={m.uid}
                          title={m.name}
                          className="w-9 h-9 rounded-full bg-[#181c24] border border-[#2d3442] flex items-center justify-center text-xs font-bold text-gray-200"
                        >
                          {m.name?.[0] || 'M'}
                        </div>
                      )
                    )}
                  </div>
                  <button type="button" onClick={() => openSection('members')} className="btn-editorial-primary w-full text-[11px]">
                    Abrir Chat
                  </button>
                </div>
              </div>
            </div>

            {/* PAINEL EXPANSÍVEL */}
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
          </div>
        </div>
      </main>
    </div>
  );
}