'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, onSnapshot, query, updateDoc, deleteDoc, where, addDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import { createPost } from '@/app/actions/content';
import { DashboardTabs } from '@/components/dashboard/DashboardTabs';

async function uploadToCloudinary(file: File, resourceType: 'image' | 'raw' = 'image') {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !preset) throw new Error('Cloudinary não configurado no .env.local');
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`, {
    method: 'POST',
    body: form,
  });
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeBottomTab, setActiveBottomTab] = useState<'members' | 'settings' | 'mod' | null>(null);

  // Estados do Editor Inline
  const [title, setTitle] = useState('');
  const [postType, setPostType] = useState<'article' | 'news'>('article');
  const [category, setCategory] = useState<'esportes' | 'cultura_pop' | 'animes_filmes_series' | 'politica' | 'opiniao' | 'outros'>('opiniao');
  const [coverUrl, setCoverUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [saving, setSaving] = useState(false);

  const coverInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      if (!u || !u.emailVerified) {
        router.push('/login');
        return;
      }
      const snap = await getDoc(doc(db, 'users', u.uid));
      if (snap.exists()) {
        const data = snap.data();
        setProfile({ uid: u.uid, ...data, avatarUrl: data.avatarUrl || u.photoURL || '' });
      }

      onSnapshot(query(collection(db, 'posts'), where('authorId', '==', u.uid)), (s) =>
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
    return () => unsub();
  }, [router]);

  const handleSavePost = async (status: 'draft' | 'published') => {
    if (!title.trim() || !bodyText.trim()) return alert('Preencha o Título e a Área do Texto.');
    setSaving(true);
    try {
      await createPost(
        {
          title,
          type: postType,
          category,
          content: bodyText,
          coverImageUrl: coverUrl || 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
          mediaUrl: pdfUrl || undefined,
          isPdfPublication: Boolean(pdfUrl),
          isExclusive: false,
          status,
        },
        { uid: profile.uid, name: profile.name, avatarUrl: profile.avatarUrl || '' }
      );
      setTitle('');
      setBodyText('');
      setCoverUrl('');
      setPdfUrl('');
      alert(status === 'draft' ? 'Rascunho salvo!' : 'Publicado com sucesso!');
    } catch (e: any) {
      alert(e.message || 'Erro ao salvar publicação.');
    } finally {
      setSaving(false);
    }
  };

  if (!profile) {
    return <div className="min-h-screen flex items-center justify-center font-black uppercase">Carregando...</div>;
  }

  const todayMMDD = new Date().toISOString().slice(5, 10);
  const birthdays = members.filter((m) => m.birthDate?.slice(5, 10) === todayMMDD);
  const myArticles = myPosts.filter((p) => p.type === 'article');
  const myNews = myPosts.filter((p) => p.type === 'news');

  return (
    <div className="min-h-screen bg-zinc-100 text-black flex flex-col overflow-x-hidden">
      {/* BARRA SUPERIOR DO WIREFRAME: ABAS + AVATAR NO CANTO SUPERIOR DIREITO */}
      <header className="bg-white border-b-4 border-black px-4 py-3 flex flex-wrap justify-between items-center gap-3 sticky top-0 z-40">
        <div className="flex flex-wrap gap-2 text-xs font-black uppercase">
          <Link href="/publicacoes?type=article" className="px-3 py-1.5 bg-yellow-300 border-2 border-black">ARTIGOS</Link>
          <Link href="/podcasts" className="px-3 py-1.5 bg-white hover:bg-gray-100 border-2 border-black">INDAGAS CASTS</Link>
          <Link href="/galeria" className="px-3 py-1.5 bg-white hover:bg-gray-100 border-2 border-black">GALERIA</Link>
          <Link href="/publicacoes?type=news" className="px-3 py-1.5 bg-white hover:bg-gray-100 border-2 border-black">NOTÍCIAS</Link>
          <Link href="/sugestoes" className="px-3 py-1.5 bg-white hover:bg-gray-100 border-2 border-black">SUGESTÕES</Link>
          <Link href="/eventos" className="px-3 py-1.5 bg-white hover:bg-gray-100 border-2 border-black">EVENTOS</Link>
        </div>

        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            title="Menu do Perfil"
            className="w-10 h-10 rounded-full border-2 border-black bg-yellow-300 font-black flex items-center justify-center overflow-hidden shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
          >
            {profile.avatarUrl ? (
              <img src={profile.avatarUrl} alt={profile.name} className="w-full h-full object-cover" />
            ) : (
              profile.name?.[0] || 'U'
            )}
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border-2 border-black p-3 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] space-y-2 z-50">
              <p className="text-xs font-black border-b border-black pb-1">{profile.name}</p>
              <button
                onClick={async () => {
                  const name = prompt('Novo nome:', profile.name);
                  if (name) {
                    await updateDoc(doc(db, 'users', profile.uid), { name });
                    setProfile({ ...profile, name });
                  }
                }}
                className="w-full text-left text-xs font-bold hover:underline"
              >
                ✏️ Editar Nome
              </button>
              <button
                onClick={async () => {
                  const birthDate = prompt('Aniversário (AAAA-MM-DD):', profile.birthDate);
                  if (birthDate) {
                    await updateDoc(doc(db, 'users', profile.uid), { birthDate });
                    setProfile({ ...profile, birthDate });
                  }
                }}
                className="w-full text-left text-xs font-bold hover:underline"
              >
                🎂 Editar Aniversário
              </button>
              <button
                onClick={() => {
                  setMenuOpen(false);
                  setActiveBottomTab('settings');
                }}
                className="w-full text-left text-xs font-bold hover:underline"
              >
                ⚙️ Configurações Completas
              </button>
              <button
                onClick={async () => {
                  await signOut(auth);
                  router.push('/');
                }}
                className="w-full text-left text-xs font-black text-red-600 hover:underline pt-1 border-t border-black"
              >
                Sair
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 space-y-5">
        {birthdays.length > 0 && (
          <div className="bg-yellow-300 border-2 border-black p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-black text-xs uppercase">
            🎉 Aniversariante(s) do dia: {birthdays.map((b) => b.name).join(', ')}!
          </div>
        )}

        {/* LINHA 1 DO WIREFRAME: SEUS ARTIGOS PUBLICADOS | SUAS NOTÍCIAS PUBLICADAS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white border-2 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-2">
            <h2 className="text-xs font-black uppercase border-b-2 border-black pb-1">SEUS ARTIGOS PUBLICADOS</h2>
            {myArticles.length === 0 ? (
              <p className="text-xs font-bold text-gray-500">Nenhum artigo publicado ainda.</p>
            ) : (
              myArticles.map((a) => (
                <Link
                  key={a.id}
                  href={`/publicacoes/${a.id}`}
                  className="flex justify-between items-center text-xs font-bold border border-black px-2.5 py-1.5 bg-zinc-50 hover:bg-yellow-50"
                >
                  <span className="truncate">TÍTULO: {a.title}</span>
                  <span className="shrink-0 font-black ml-2">| COMENTÁRIOS: {a.commentsCount || 0}</span>
                </Link>
              ))
            )}
          </div>

          <div className="bg-white border-2 border-black p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-2">
            <h2 className="text-xs font-black uppercase border-b-2 border-black pb-1">SUAS NOTÍCIAS PUBLICADAS</h2>
            {myNews.length === 0 ? (
              <p className="text-xs font-bold text-gray-500">Nenhuma notícia publicada ainda.</p>
            ) : (
              myNews.map((n) => (
                <Link
                  key={n.id}
                  href={`/publicacoes/${n.id}`}
                  className="flex justify-between items-center text-xs font-bold border border-black px-2.5 py-1.5 bg-zinc-50 hover:bg-yellow-50"
                >
                  <span className="truncate">TÍTULO: {n.title}</span>
                  <span className="shrink-0 font-black ml-2">★★★★ ({(n.averageRating || 0).toFixed(1)})</span>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* LINHA 2 DO WIREFRAME: EDITOR DE TEXTO À ESQUERDA + PERFIL / INDAGAS CAST / INDAGAS CHAT À DIREITA */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* EDITOR INLINE (7 COLUNAS) */}
          <div className="lg:col-span-7 bg-white border-2 border-black p-4 shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="TÍTULO:"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="p-2 border-2 border-black text-xs font-extrabold uppercase"
              />
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as 'article' | 'news')}
                className="p-2 border-2 border-black text-xs font-extrabold uppercase bg-white"
              >
                <option value="article">O ARTIGO DE OPINIÃO</option>
                <option value="news">O NOTÍCIA</option>
              </select>

              {/* BOTÃO REAL DE UPLOAD DA CAPA */}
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
                  className="w-full p-2 border-2 border-black text-xs font-black uppercase bg-gray-100 hover:bg-yellow-200 truncate"
                >
                  {uploadingCover ? 'ENVIANDO CAPA...' : coverUrl ? '✅ CAPA ANEXADA' : 'FAZER UPLOAD DA CAPA'}
                </button>
              </div>

              {/* BOTÃO REAL DE UPLOAD DE PDF */}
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
                  className="w-full p-2 border-2 border-black text-xs font-black uppercase bg-gray-100 hover:bg-yellow-200 truncate"
                >
                  {uploadingPdf ? 'ENVIANDO PDF...' : pdfUrl ? '✅ PDF ANEXADO' : 'ANEXAR ARQUIVO PDF'}
                </button>
              </div>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="sm:col-span-2 p-2 border-2 border-black text-xs font-extrabold uppercase bg-white"
              >
                <option value="opiniao">CATEGORIA: OPINIÃO</option>
                <option value="esportes">CATEGORIA: ESPORTES</option>
                <option value="cultura_pop">CATEGORIA: CULTURA POP</option>
                <option value="animes_filmes_series">CATEGORIA: ANIMES / FILMES / SÉRIES</option>
                <option value="politica">CATEGORIA: POLÍTICA</option>
                <option value="outros">CATEGORIA: OUTROS</option>
              </select>
            </div>

            <textarea
              placeholder="ÁREA DO TEXTO..."
              rows={8}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              className="w-full p-3 border-2 border-black font-serif text-sm flex-1"
            />

            <div className="flex justify-between items-center pt-1">
              <button
                disabled={saving}
                onClick={() => handleSavePost('draft')}
                className="px-4 py-2 bg-zinc-200 hover:bg-zinc-300 border-2 border-black font-black text-xs uppercase rounded-full"
              >
                SALVAR RASCUNHO
              </button>
              <button
                disabled={saving}
                onClick={() => handleSavePost('published')}
                className="px-5 py-2 bg-yellow-300 hover:bg-yellow-400 border-2 border-black font-black text-xs uppercase rounded-full shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
              >
                PUBLICAR
              </button>
            </div>
          </div>

          {/* PAINÉIS LATERAIS DO WIREFRAME (5 COLUNAS): BIO + INDAGAS CAST + INDAGAS CHAT */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-white border-2 border-black p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-2">
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.name}
                  className="w-14 h-14 rounded-full border-2 border-black object-cover mx-auto"
                />
              ) : (
                <div className="w-14 h-14 rounded-full border-2 border-black bg-yellow-300 flex items-center justify-center font-black text-lg mx-auto">
                  {profile.name?.[0] || 'U'}
                </div>
              )}
              <p className="text-xs font-black uppercase border-b border-black pb-1 text-center">NOME: {profile.name}</p>
              <p className="text-xs font-serif leading-relaxed">
                <strong>BIO:</strong> {profile.bio || 'Membro da comunidade Indagas Ltda.'}
              </p>
            </div>

            <Link
              href="/podcasts"
              className="bg-white border-2 border-black p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between items-center text-center hover:bg-yellow-50"
            >
              <span className="text-xs font-black uppercase">INDAGAS CAST</span>
              <div className="my-3">
                <div className="text-2xl">🎥</div>
                <span className="inline-block mt-1 px-2 py-0.5 bg-red-600 text-white text-[10px] font-black uppercase border border-black">
                  ON GRAVANDO!
                </span>
              </div>
              <span className="text-[10px] font-extrabold underline">Entrar na Sala</span>
            </Link>

            <div className="bg-white border-2 border-black p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex flex-col justify-between">
              <span className="text-xs font-black uppercase text-center border-b border-black pb-1">INDAGAS CHAT</span>
              <div className="grid grid-cols-2 gap-2 my-3 place-items-center">
                {members.slice(0, 6).map((m) =>
                  m.avatarUrl ? (
                    <img
                      key={m.uid}
                      src={m.avatarUrl}
                      alt={m.name}
                      title={m.name}
                      className="w-9 h-9 rounded-full border-2 border-black object-cover bg-white"
                    />
                  ) : (
                    <div
                      key={m.uid}
                      title={m.name}
                      className="w-9 h-9 rounded-full border-2 border-black bg-green-200 flex items-center justify-center text-xs font-black"
                    >
                      {m.name?.[0] || 'M'}
                    </div>
                  )
                )}
              </div>
              <button
                onClick={() => setActiveBottomTab('members')}
                className="text-[10px] font-black uppercase bg-black text-white py-1 border border-black"
              >
                Abrir Chat
              </button>
            </div>
          </div>
        </div>

        {/* LINHA 3 DO WIREFRAME: FAIXA HORIZONTAL DE SUGESTÕES COM ESTRELAS */}
        <section className="space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-xs font-black uppercase">SUGESTÕES</h3>
            <div className="flex gap-2">
              <button
                onClick={async () => {
                  const recTitle = prompt('Nome do Anime, Filme ou Série:');
                  if (!recTitle) return;
                  const recType = prompt('Tipo (anime, movie ou series):', 'anime') || 'anime';
                  const docRef = await addDoc(collection(db, 'recommendations'), {
                    title: recTitle,
                    mediaType: recType,
                    recommendedBy: profile.name,
                    averageRating: 5,
                    createdAt: new Date().toISOString(),
                  });
                  setRecommendations([{ id: docRef.id, title: recTitle, mediaType: recType, averageRating: 5 }, ...recommendations]);
                }}
                className="px-2.5 py-1 bg-yellow-300 border-2 border-black text-[10px] font-black uppercase"
              >
                + Indicar Obra
              </button>
              <Link href="/sugestoes" className="text-xs font-extrabold underline">Ver todas</Link>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(recommendations.length > 0 ? recommendations.slice(0, 4) : [
              { title: 'Indicação da Comunidade #1', rating: 5 },
              { title: 'Indicação da Comunidade #2', rating: 4 },
            ]).map((rec: any, i: number) => (
              <Link
                key={rec.id || i}
                href="/sugestoes"
                className="bg-white hover:bg-yellow-50 border-2 border-black p-3 shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="text-xs font-black text-yellow-600">★★★★☆</div>
                <p className="text-xs font-bold mt-1 line-clamp-2">{rec.title}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* PAINEL EXPANSÍVEL PARA MEMBROS / DENUNCIAR / CONFIGURAÇÕES / MODERADOR */}
        {activeBottomTab && (
          <DashboardTabs
            initialTab={activeBottomTab}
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
      </main>

      {/* BARRA INFERIOR DO WIREFRAME: MEMBROS | DENUNCIAR | INDAGAS CHAT | CONFIGURAÇÕES */}
      <footer className="bg-white border-t-4 border-black px-4 py-3 mt-6">
        <div className="max-w-7xl mx-auto flex flex-wrap justify-between items-center gap-3">
          <button
            onClick={() => setActiveBottomTab(activeBottomTab === 'members' ? null : 'members')}
            className="px-4 py-2 bg-white hover:bg-yellow-300 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            MEMBROS
          </button>
          <button
            onClick={() => setActiveBottomTab('members')}
            className="px-4 py-2 bg-white hover:bg-red-100 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            DENUNCIAR
          </button>
          <button
            onClick={() => setActiveBottomTab('members')}
            className="px-4 py-2 bg-white hover:bg-green-100 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            INDAGAS CHAT
          </button>
          <button
            onClick={() => setActiveBottomTab(activeBottomTab === 'settings' ? null : 'settings')}
            className="px-4 py-2 bg-white hover:bg-zinc-200 border-2 border-black font-black text-xs uppercase shadow-[3px_3px_0px_0px_rgba(0,0,0,1)]"
          >
            CONFIGURAÇÕES {profile.role === 'admin' ? '/ MODERADOR' : ''}
          </button>
        </div>
      </footer>
    </div>
  );
}