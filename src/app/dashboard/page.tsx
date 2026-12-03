'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, doc, getDoc, getDocs, onSnapshot, query, updateDoc, deleteDoc, where } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase/client';
import PostEditor from '@/components/content/PostEditor';
import { IndagasChat } from '@/components/chat/IndagasChat';
import { DashboardTabs } from '@/components/dashboard/DashboardTabs';
import { createPost } from '@/app/actions/content';

export default function DashboardPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [myPosts, setMyPosts] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [showEditor, setShowEditor] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (u) => {
      if (!u || !u.emailVerified) {
        router.push('/login');
        return;
      }
      const snap = await getDoc(doc(db, 'users', u.uid));
      if (snap.exists()) setProfile({ uid: u.uid, ...snap.data() });

      const qPosts = query(collection(db, 'posts'), where('authorId', '==', u.uid));
      onSnapshot(qPosts, (s) => setMyPosts(s.docs.map((d) => ({ id: d.id, ...d.data() }))));

      const mSnap = await getDocs(collection(db, 'users'));
      setMembers(mSnap.docs.map((d) => ({ uid: d.id, ...d.data() })));

      const rSnap = await getDocs(collection(db, 'reports'));
      setReports(rSnap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsubAuth();
  }, [router]);

  if (!profile) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center font-extrabold">Carregando Indagas Ltda...</div>;
  }

  const todayMMDD = new Date().toISOString().slice(5, 10);
  const birthdays = members.filter((m) => m.birthDate?.slice(5, 10) === todayMMDD);

  return (
    <div className="min-h-screen bg-gray-50 overflow-x-hidden">
      <header className="bg-white border-b-2 border-black px-6 py-4 flex justify-between items-center sticky top-0 z-40">
        <Link href="/dashboard" className="text-2xl font-extrabold tracking-tight text-black">INDAGAS LTDA.</Link>
        <nav className="hidden md:flex gap-4 text-xs font-extrabold uppercase">
          <Link href="/podcasts" className="hover:underline">Indagas Casts</Link>
          <Link href="/publicacoes" className="hover:underline">Artigos & Notícias</Link>
          <Link href="/sugestoes" className="hover:underline">Sugestões</Link>
          <Link href="/eventos" className="hover:underline">Eventos</Link>
        </nav>
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-xl border-2 border-black font-extrabold text-xs"
          >
            <span>{profile.name}</span>
          </button>
          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border-2 border-black rounded-xl p-3 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] space-y-2">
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
                  const birthDate = prompt('Data de nascimento (AAAA-MM-DD):', profile.birthDate);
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
                onClick={async () => {
                  await signOut(auth);
                  router.push('/');
                }}
                className="w-full text-left text-xs font-extrabold text-red-600 hover:underline pt-1 border-t border-black"
              >
                Sair da Conta
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {birthdays.length > 0 && (
          <div className="bg-yellow-300 border-2 border-black rounded-2xl p-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] font-extrabold text-sm">
            🎉 Aniversariante(s) do dia: {birthdays.map((b) => b.name).join(', ')}!
          </div>
        )}

        <div className="flex justify-between items-center">
          <h1 className="text-2xl font-extrabold text-black">Painel do Membro</h1>
          <button
            onClick={() => setShowEditor(!showEditor)}
            className="px-5 py-2.5 bg-black text-white font-extrabold text-xs uppercase rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
          >
            {showEditor ? 'Fechar Editor' : '+ Nova Publicação / PDF'}
          </button>
        </div>

        {showEditor && (
       <PostEditor
         onCancel={() => setShowEditor(false)}
         onSubmit={async (data) => {
           await createPost(data, {
             uid: profile.uid,
             name: profile.name,
             avatarUrl: profile.avatarUrl || '',
           });
           setShowEditor(false);
         }}
       />
     )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border-2 border-black rounded-2xl p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] space-y-3">
            <h2 className="text-lg font-extrabold uppercase">Meus Materiais & Comentários</h2>
            {myPosts.length === 0 ? (
              <p className="text-xs font-bold text-gray-600">Você ainda não publicou artigos ou notícias.</p>
            ) : (
              myPosts.map((p) => (
                <div key={p.id} className="p-3 border-2 border-black rounded-xl bg-gray-50 flex justify-between items-center">
                  <span className="font-bold text-sm truncate pr-2">{p.title}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.type === 'news' && (
                      <span className="text-[10px] font-extrabold bg-yellow-200 px-2 py-1 rounded border border-black">
                        ★ {(p.averageRating || 0).toFixed(1)}
                      </span>
                    )}
                    <span className="text-[10px] font-extrabold bg-blue-100 px-2 py-1 rounded border border-black">
                      💬 {p.commentsCount || 0}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

        <IndagasChat
         user={{
           uid: profile.uid,
           name: profile.name,
           avatarUrl: profile.avatarUrl || '',
           allowDirectMessages: profile.allowDirectMessages ?? true,
         }}
       />
      </div>

        <DashboardTabs
          currentUser={{ uid: profile.uid, name: profile.name, role: profile.role }}
          members={members}
          reports={reports}
          onUpdateProfile={async (data) => {
            await updateDoc(doc(db, 'users', profile.uid), data);
            setProfile({ ...profile, ...data });
          }}
          onDeleteAccount={async () => {
            await deleteDoc(doc(db, 'users', profile.uid));
            await signOut(auth);
            router.push('/');
          }}
        />
      </main>
    </div>
  );
}